const pool = require('../config/db');
const { crearNotificacionEvento } = require('./notificaciones.controller');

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

    // Detecta, ANTES de insertar, que repuestos vinculados al almacen no
    // tienen stock suficiente. No bloquea el envio (es una propuesta),
    // solo se usa despues del commit para notificar al Admin.
    const repuestosConStockInsuficiente = [];
    if (repuestos?.length) {
      const valores = repuestos.map((r) => [
        id_planificacion, r.id_repuesto || null, r.descripcion, Number(r.cantidad) || 0, Number(r.costo) || 0,
      ]);
      await conn.query(
        'INSERT INTO planificacion_repuestos (id_planificacion, id_repuesto, descripcion, cantidad, costo) VALUES ?',
        [valores]
      );

      for (const r of repuestos) {
        if (!r.id_repuesto) continue; // repuesto de texto libre, no vinculado al almacen
        const [[almacenRow]] = await conn.query(
          'SELECT descripcion, stock_actual FROM almacen WHERE id_repuesto = ?',
          [r.id_repuesto]
        );
        if (almacenRow && almacenRow.stock_actual < (Number(r.cantidad) || 0)) {
          repuestosConStockInsuficiente.push({
            descripcion: almacenRow.descripcion,
            solicitado: Number(r.cantidad) || 0,
            disponible: almacenRow.stock_actual,
          });
        }
      }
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

    // Notificacion al Admin si algun repuesto no tiene stock suficiente
    // (no bloqueante: si esto falla, la planificacion ya se guardo bien)
    if (repuestosConStockInsuficiente.length > 0) {
      try {
        const detalle = repuestosConStockInsuficiente
          .map((r) => `${r.descripcion} (pide ${r.solicitado}, hay ${r.disponible})`)
          .join('; ');
        await crearNotificacionEvento({
          tipo: 'planificacion_stock_insuficiente',
          titulo: 'Planificación con stock insuficiente',
          mensaje: `${nombre_trabajo.trim()}: ${detalle}`,
          referencia_id: String(id_planificacion),
          ruta_destino: '/planificaciones',
          rol_destino: 'Administrador',
        });
      } catch (notifError) {
        console.error('Error al crear notificación de stock insuficiente:', notifError);
      }
    }

    res.status(201).json({
      id_planificacion,
      mensaje: 'Planificación creada correctamente',
      repuestos_sin_stock: repuestosConStockInsuficiente,
    });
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
      `SELECT pr.*, a.stock_actual
       FROM planificacion_repuestos pr
       LEFT JOIN almacen a ON a.id_repuesto = pr.id_repuesto
       WHERE pr.id_planificacion = ?`,
      [id]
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
//
// Al APROBAR (estado='Completada'), se valida que todos los repuestos
// vinculados al almacen tengan stock suficiente. Si falta stock en
// cualquiera, se rechaza con 409 y el detalle de que repuesto(s) fallan,
// para que el Admin lo vea antes de continuar.
// ============================================================
async function cambiarEstadoPlanificacion(req, res) {
  try {
    const { id } = req.params;
    const { estado } = req.body;

    if (!['Pendiente', 'Completada'].includes(estado)) {
      return res.status(400).json({ error: 'Estado inválido' });
    }

    if (estado === 'Completada') {
      const [repuestos] = await pool.query(
        `SELECT pr.cantidad, a.id_repuesto, a.descripcion, a.stock_actual
         FROM planificacion_repuestos pr
         JOIN almacen a ON a.id_repuesto = pr.id_repuesto
         WHERE pr.id_planificacion = ? AND pr.id_repuesto IS NOT NULL`,
        [id]
      );

      const sinStock = repuestos.filter((r) => r.stock_actual < r.cantidad);
      if (sinStock.length > 0) {
        const detalle = sinStock
          .map((r) => `${r.descripcion} (pide ${r.cantidad}, hay ${r.stock_actual})`)
          .join('; ');
        return res.status(409).json({
          error: `No se puede aprobar: stock insuficiente en ${sinStock.length} repuesto(s)`,
          detalle,
          repuestos_sin_stock: sinStock.map((r) => ({
            id_repuesto: r.id_repuesto,
            descripcion: r.descripcion,
            solicitado: r.cantidad,
            disponible: r.stock_actual,
          })),
        });
      }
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

// ============================================================
// POST /api/planificaciones/fix-nombre-trabajo
// Amplia el limite de caracteres de nombre_trabajo. Endpoint temporal
// de mantenimiento, no forma parte del flujo normal.
// ============================================================
async function fixNombreTrabajo(req, res) {
  try {
    await pool.query(
      "ALTER TABLE planificaciones MODIFY COLUMN nombre_trabajo VARCHAR(500) NOT NULL"
    );
    res.json({ mensaje: 'Columna nombre_trabajo ampliada correctamente.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al ampliar la columna', detalle: error.message });
  }
}

module.exports = {
  crearPlanificacion,
  obtenerPlanificacion,
  listarPlanificaciones,
  cambiarEstadoPlanificacion,
  obtenerPorChequeo,
  fixNombreTrabajo,
};