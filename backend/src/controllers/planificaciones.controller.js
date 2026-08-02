const pool = require('../config/db');

// ============================================================
// POST /api/planificaciones
// El tecnico crea la planificacion despues de completar un chequeo
// body: {
//   id_chequeo_origen, id_maquina, nombre_trabajo, codigo,
//   actividades: [{ orden, actividad, hh, tiempo_min }],
//   repuestos: [{ id_repuesto, descripcion, cantidad, costo }],
//   personal: [{ rol, tarifa_hora, horas, costo }]
// }
// ============================================================
async function crearPlanificacion(req, res) {
  const conn = await pool.getConnection();
  try {
    const {
      id_chequeo_origen, id_maquina, nombre_trabajo, codigo,
      actividades, repuestos, personal,
    } = req.body;
    const id_tecnico = req.user.id_usuario;

    if (!id_chequeo_origen) return res.status(400).json({ error: 'Falta el chequeo de origen' });
    if (!id_maquina) return res.status(400).json({ error: 'Falta la máquina' });
    if (!nombre_trabajo || !nombre_trabajo.trim()) {
      return res.status(400).json({ error: 'El nombre del trabajo es obligatorio' });
    }
    if (!Array.isArray(actividades) || actividades.length === 0) {
      return res.status(400).json({ error: 'Agrega al menos una actividad' });
    }

    const hh_total = (actividades || []).reduce((s, a) => s + (Number(a.hh) || 0), 0);
    const tiempo_total_min = (actividades || []).reduce((s, a) => s + (Number(a.tiempo_min) || 0), 0);
    const costo_repuestos = (repuestos || []).reduce((s, r) => s + (Number(r.costo) || 0), 0);
    const costo_personal = (personal || []).reduce((s, p) => s + (Number(p.costo) || 0), 0);
    const costo_total = costo_repuestos + costo_personal;

    await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO planificaciones
        (id_chequeo_origen, id_maquina, nombre_trabajo, codigo, id_tecnico, estado, hh_total, tiempo_total_min, costo_total)
       VALUES (?, ?, ?, ?, ?, 'Pendiente', ?, ?, ?)`,
      [id_chequeo_origen, id_maquina, nombre_trabajo.trim(), codigo || null, id_tecnico, hh_total, tiempo_total_min, costo_total]
    );
    const id_planificacion = result.insertId;

    if (actividades?.length) {
      const valores = actividades.map((a, i) => [
        id_planificacion, a.orden ?? i + 1, a.actividad, Number(a.hh) || 0, Number(a.tiempo_min) || 0,
      ]);
      await conn.query(
        'INSERT INTO planificacion_actividades (id_planificacion, orden, actividad, hh, tiempo_min) VALUES ?',
        [valores]
      );
    }

    if (repuestos?.length) {
      const valores = repuestos.map((r) => [
        id_planificacion, r.id_repuesto || null, r.descripcion, Number(r.cantidad) || 0, Number(r.costo) || 0,
      ]);
      await conn.query(
        'INSERT INTO planificacion_repuestos (id_planificacion, id_repuesto, descripcion, cantidad, costo) VALUES ?',
        [valores]
      );
    }

    if (personal?.length) {
      const valores = personal.map((p) => [
        id_planificacion, p.rol, Number(p.tarifa_hora) || 0, Number(p.horas) || 0, Number(p.costo) || 0,
      ]);
      await conn.query(
        'INSERT INTO planificacion_personal (id_planificacion, rol, tarifa_hora, horas, costo) VALUES ?',
        [valores]
      );
    }

    await conn.commit();
    res.status(201).json({ id_planificacion, mensaje: 'Planificación creada correctamente' });
  } catch (error) {
    await conn.rollback();
    console.error(error);
    res.status(500).json({ error: 'Error al crear la planificación', detalle: error.message });
  } finally {
    conn.release();
  }
}

// ============================================================
// GET /api/planificaciones/:id
// ============================================================
async function obtenerPlanificacion(req, res) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(
      `SELECT pl.*, m.nombre AS nombre_maquina, u.nombre AS nombre_tecnico
       FROM planificaciones pl
       JOIN maquinas m ON m.id_maquina = pl.id_maquina
       JOIN usuarios u ON u.id_usuario = pl.id_tecnico
       WHERE pl.id_planificacion = ?`,
      [id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Planificación no encontrada' });

    const [actividades] = await pool.query(
      'SELECT * FROM planificacion_actividades WHERE id_planificacion = ? ORDER BY orden ASC', [id]
    );
    const [repuestos] = await pool.query(
      'SELECT * FROM planificacion_repuestos WHERE id_planificacion = ?', [id]
    );
    const [personal] = await pool.query(
      'SELECT * FROM planificacion_personal WHERE id_planificacion = ?', [id]
    );

    res.json({ ...rows[0], actividades, repuestos, personal });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar la planificación', detalle: error.message });
  }
}

// ============================================================
// GET /api/planificaciones?estado=Pendiente
// Para el Admin: listado general con filtro de estado
// ============================================================
async function listarPlanificaciones(req, res) {
  try {
    const { estado } = req.query;
    let sql = `
      SELECT pl.*, m.nombre AS nombre_maquina, u.nombre AS nombre_tecnico
      FROM planificaciones pl
      JOIN maquinas m ON m.id_maquina = pl.id_maquina
      JOIN usuarios u ON u.id_usuario = pl.id_tecnico
    `;
    const params = [];
    if (estado) {
      sql += ' WHERE pl.estado = ?';
      params.push(estado);
    }
    sql += ' ORDER BY pl.created_at DESC';

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar las planificaciones', detalle: error.message });
  }
}

// ============================================================
// PUT /api/planificaciones/:id/estado
// El Admin aprueba o rechaza (vuelve a Pendiente con nota implicita en frontend)
// body: { estado: 'Completada' | 'Pendiente' }
// ============================================================
async function cambiarEstadoPlanificacion(req, res) {
  try {
    const { id } = req.params;
    const { estado } = req.body;

    if (!['Pendiente', 'Completada'].includes(estado)) {
      return res.status(400).json({ error: 'Estado inválido' });
    }

    const [result] = await pool.query(
      'UPDATE planificaciones SET estado = ? WHERE id_planificacion = ?',
      [estado, id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Planificación no encontrada' });

    res.json({ mensaje: 'Estado actualizado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar el estado', detalle: error.message });
  }
}

// ============================================================
// GET /api/planificaciones/chequeo/:id_chequeo
// Para saber si un chequeo ya tiene planificacion (y no duplicar)
// ============================================================
async function obtenerPorChequeo(req, res) {
  try {
    const { id_chequeo } = req.params;
    const [rows] = await pool.query(
      'SELECT id_planificacion, estado FROM planificaciones WHERE id_chequeo_origen = ?',
      [id_chequeo]
    );
    res.json(rows[0] || null);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar', detalle: error.message });
  }
}

module.exports = {
  crearPlanificacion,
  obtenerPlanificacion,
  listarPlanificaciones,
  cambiarEstadoPlanificacion,
  obtenerPorChequeo,
};