const pool = require('../config/db');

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

async function obtenerOt(req, res) {
  const { id } = req.params;
  try {
    const [rows] = await pool.query('SELECT * FROM ot WHERE nro_ot = ?', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'OT no encontrada' });
    }
    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener la OT', detalle: error.message });
  }
}

async function listarOt(req, res) {
  const { estado } = req.query;
  try {
    let sql = `
      SELECT ot.nro_ot, ot.tipo_ot, ot.tipo_falla, ot.descripcion_tarea, ot.estado,
             ot.fecha_programada, ot.fecha_max_entrega, ot.fecha_inicio, ot.fecha_termino,
             m.id_maquina, m.nombre AS nombre_maquina,
             tec.id_usuario AS id_tecnico, tec.nombre AS nombre_tecnico,
             admin.nombre AS nombre_admin
      FROM ot
      JOIN maquinas m ON ot.id_maquina = m.id_maquina
      JOIN usuarios tec ON ot.id_tecnico = tec.id_usuario
      JOIN usuarios admin ON ot.id_admin = admin.id_usuario
    `;
    const params = [];
    if (estado) {
      sql += ' WHERE ot.estado = ?';
      params.push(estado);
    }
    sql += ' ORDER BY ot.fecha_programada DESC, ot.nro_ot DESC';

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al listar las OT', detalle: error.message });
  }
}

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

async function iniciarOt(req, res) {
  const { id } = req.params;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [otRows] = await connection.query('SELECT id_maquina, estado FROM ot WHERE nro_ot = ? FOR UPDATE', [id]);
    if (otRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'OT no encontrada' });
    }
    if (otRows[0].estado !== 'Pendiente') {
      await connection.rollback();
      return res.status(409).json({ error: `No se puede iniciar: la OT esta en estado '${otRows[0].estado}'` });
    }
    await connection.query(`UPDATE ot SET estado = 'En Proceso', fecha_inicio = NOW() WHERE nro_ot = ?`, [id]);
    await connection.query(`UPDATE maquinas SET estado = 'En Reparacion' WHERE id_maquina = ?`, [otRows[0].id_maquina]);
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

async function reasignarOt(req, res) {
  const { id } = req.params;
  const { id_tecnico } = req.body;

  if (!id_tecnico) {
    return res.status(400).json({ error: 'id_tecnico es obligatorio' });
  }

  try {
    const [otRows] = await pool.query('SELECT estado FROM ot WHERE nro_ot = ?', [id]);
    if (otRows.length === 0) {
      return res.status(404).json({ error: 'OT no encontrada' });
    }
    if (otRows[0].estado !== 'Pendiente') {
      return res.status(409).json({
        error: `No se puede reasignar: la OT esta en estado '${otRows[0].estado}' (solo se reasignan OT Pendientes)`,
      });
    }

    const [tecnicoRows] = await pool.query(
      `SELECT id_usuario FROM usuarios WHERE id_usuario = ? AND rol = 'Tecnico' AND activo = 1`,
      [id_tecnico]
    );
    if (tecnicoRows.length === 0) {
      return res.status(400).json({ error: 'El tecnico indicado no existe o no esta activo' });
    }

    await pool.query('UPDATE ot SET id_tecnico = ? WHERE nro_ot = ?', [id_tecnico, id]);
    res.json({ mensaje: 'OT reasignada correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al reasignar la OT', detalle: error.message });
  }
}

async function registrarRepuestos(req, res) {
  const { id } = req.params;
  const repuestos = req.body;
  if (!Array.isArray(repuestos) || repuestos.length === 0) {
    return res.status(400).json({ error: 'Debes enviar un array de repuestos' });
  }
  try {
    const [otRows] = await pool.query('SELECT estado FROM ot WHERE nro_ot = ?', [id]);
    if (otRows.length === 0) {
      return res.status(404).json({ error: 'OT no encontrada' });
    }
    if (otRows[0].estado === 'Completada' || otRows[0].estado === 'Cancelada') {
      return res.status(409).json({ error: `No se pueden registrar repuestos: la OT esta '${otRows[0].estado}'` });
    }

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

async function completarOt(req, res) {
  const { id } = req.params;
  const { id_usuario, horas_normales, horas_extra, costos_terceros } = req.body;
  if (!id_usuario) {
    return res.status(400).json({ error: 'id_usuario es obligatorio (temporalmente, hasta tener JWT)' });
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [otRows] = await connection.query('SELECT id_maquina, estado FROM ot WHERE nro_ot = ? FOR UPDATE', [id]);
    if (otRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'OT no encontrada' });
    }
    if (otRows[0].estado !== 'En Proceso') {
      await connection.rollback();
      return res.status(409).json({ error: `No se puede completar: la OT esta en estado '${otRows[0].estado}'` });
    }

    const id_maquina = otRows[0].id_maquina;
    const [repuestos] = await connection.query('SELECT id_repuesto, cantidad_usada FROM ot_repuestos WHERE nro_ot = ?', [id]);
    for (const r of repuestos) {
      await connection.query(
        `INSERT INTO movimientos_almacen (id_repuesto, tipo_movimiento, cantidad, id_usuario, nro_ot, motivo)
         VALUES (?, 'Salida', ?, ?, ?, 'Consumo OT')`,
        [r.id_repuesto, r.cantidad_usada, id_usuario, id]
      );
      await connection.query(`UPDATE almacen SET stock_actual = stock_actual - ? WHERE id_repuesto = ?`, [r.cantidad_usada, r.id_repuesto]);
    }
    await connection.query(
      `UPDATE ot SET estado = 'Completada', fecha_termino = NOW(), horas_normales = ?, horas_extra = ?, costos_terceros = ? WHERE nro_ot = ?`,
      [horas_normales || null, horas_extra || null, costos_terceros || 0, id]
    );
    await connection.query(`UPDATE maquinas SET estado = 'Operativo' WHERE id_maquina = ?`, [id_maquina]);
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
  obtenerOt,
  listarOt,
  crearOt,
  iniciarOt,
  reasignarOt,
  registrarRepuestos,
  completarOt,
};