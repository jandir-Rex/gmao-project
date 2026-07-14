cat > src/controllers/ot.controller.js << 'EOF'
const pool = require('../config/db');

// GET /api/tecnico/:id/agenda?fecha=2026-07-13
async function agendaTecnico(req, res) {
  const { id } = req.params;
  const { fecha } = req.query;

  try {
    let sql = `
      SELECT ot.nro_ot, ot.tipo_ot, ot.descripcion_tarea, ot.estado,
             ot.fecha_programada, ot.fecha_max_entrega,
             m.id_maquina, m.nombre AS nombre_maquina, m.marca, m.modelo
      FROM ot
      JOIN maquinas m ON ot.id_maquina = m.id_maquina
      WHERE ot.id_tecnico = ?
    `;
    const params = [id];

    if (fecha) {
      sql += ' AND ot.fecha_programada = ?';
      params.push(fecha);
    }

    sql += ' ORDER BY ot.fecha_programada ASC';

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener la agenda', detalle: error.message });
  }
}

// POST /api/ot  -> crear OT (agendar)
async function crearOt(req, res) {
  const {
    id_maquina, id_tecnico, id_admin, tipo_ot, tipo_falla,
    centro_costos, descripcion_tarea, fecha_programada,
    fecha_max_entrega, duracion_estimada_min,
  } = req.body;

  if (!id_maquina || !id_tecnico || !id_admin || !descripcion_tarea || !fecha_programada) {
    return res.status(400).json({ error: 'Faltan campos obligatorios' });
  }

  try {
    const [result] = await pool.query(
      `INSERT INTO ot
        (id_maquina, id_tecnico, id_admin, tipo_ot, tipo_falla, centro_costos,
         descripcion_tarea, fecha_programada, fecha_max_entrega, duracion_estimada_min)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id_maquina, id_tecnico, id_admin, tipo_ot || 'Correctivo', tipo_falla || null,
       centro_costos || null, descripcion_tarea, fecha_programada,
       fecha_max_entrega || null, duracion_estimada_min || null]
    );
    res.status(201).json({ nro_ot: result.insertId, mensaje: 'OT creada correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al crear la OT', detalle: error.message });
  }
}

// POST /api/ot/:id/iniciar
async function iniciarOt(req, res) {
  const { id } = req.params;
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [otRows] = await connection.query('SELECT id_maquina FROM ot WHERE nro_ot = ?', [id]);
    if (otRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'OT no encontrada' });
    }

    await connection.query(
      `UPDATE ot SET estado = 'En Proceso', fecha_inicio = NOW() WHERE nro_ot = ?`,
      [id]
    );
    await connection.query(
      `UPDATE maquinas SET estado = 'En Reparacion' WHERE id_maquina = ?`,
      [otRows[0].id_maquina]
    );

    await connection.commit();
    res.json({ mensaje: 'OT iniciada, maquina marcada En Reparacion' });
  } catch (error) {
    await connection.rollback();
    console.error(error);
    res.status(500).json({ error: 'Error al iniciar la OT', detalle: error.message });
  } finally {
    connection.release();
  }
}

// POST /api/ot/:id/repuestos  -> registrar repuestos usados (aun no descuenta stock)
// body: [{ id_repuesto, cantidad_usada }, ...]
async function registrarRepuestos(req, res) {
  const { id } = req.params;
  const repuestos = req.body;

  if (!Array.isArray(repuestos) || repuestos.length === 0) {
    return res.status(400).json({ error: 'Debes enviar un array de repuestos' });
  }

  try {
    for (const r of repuestos) {
      await pool.query(
        `INSERT INTO ot_repuestos (nro_ot, id_repuesto, cantidad_usada)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE cantidad_usada = VALUES(cantidad_usada)`,
        [id, r.id_repuesto, r.cantidad_usada]
      );
    }
    res.json({ mensaje: 'Repuestos registrados en la OT' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al registrar repuestos', detalle: error.message });
  }
}

// POST /api/ot/:id/completar  -> LA TRANSACCION COMPLETA
// body: { id_usuario, horas_normales, horas_extra, costos_terceros }
async function completarOt(req, res) {
  const { id } = req.params;
  const { id_usuario, horas_normales, horas_extra, costos_terceros } = req.body;

  // TODO: cuando exista el middleware de auth, id_usuario debe venir de req.user.id_usuario
  if (!id_usuario) {
    return res.status(400).json({ error: 'id_usuario es obligatorio (temporalmente, hasta tener JWT)' });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [otRows] = await connection.query('SELECT id_maquina FROM ot WHERE nro_ot = ?', [id]);
    if (otRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'OT no encontrada' });
    }
    const id_maquina = otRows[0].id_maquina;

    const [repuestos] = await connection.query(
      'SELECT id_repuesto, cantidad_usada FROM ot_repuestos WHERE nro_ot = ?',
      [id]
    );

    for (const r of repuestos) {
      await connection.query(
        `INSERT INTO movimientos_almacen (id_repuesto, tipo_movimiento, cantidad, id_usuario, nro_ot, motivo)
         VALUES (?, 'Salida', ?, ?, ?, 'Consumo OT')`,
        [r.id_repuesto, r.cantidad_usada, id_usuario, id]
      );
      await connection.query(
        `UPDATE almacen SET stock_actual = stock_actual - ? WHERE id_repuesto = ?`,
        [r.cantidad_usada, r.id_repuesto]
      );
    }

    await connection.query(
      `UPDATE ot
       SET estado = 'Completada', fecha_termino = NOW(),
           horas_normales = ?, horas_extra = ?, costos_terceros = ?
       WHERE nro_ot = ?`,
      [horas_normales || null, horas_extra || null, costos_terceros || 0, id]
    );

    await connection.query(
      `UPDATE maquinas SET estado = 'Operativo' WHERE id_maquina = ?`,
      [id_maquina]
    );

    await connection.commit();
    res.json({ mensaje: 'OT completada, stock descontado y maquina liberada' });
  } catch (error) {
    await connection.rollback();
    console.error(error);
    res.status(500).json({ error: 'Error al completar la OT', detalle: error.message });
  } finally {
    connection.release();
  }
}

module.exports = {
  agendaTecnico,
  crearOt,
  iniciarOt,
  registrarRepuestos,
  completarOt,
};
EOF