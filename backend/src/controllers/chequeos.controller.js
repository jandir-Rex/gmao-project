const pool = require('../config/db');

// ============================================================
// POST /api/chequeos
// Asigna una hoja de chequeo (plantilla) a un tecnico
// body: { id_maquina, id_plantilla, id_responsable, frecuencia, fecha }
// ============================================================
async function crearChequeo(req, res) {
  try {
    const { id_maquina, id_plantilla, id_responsable, frecuencia, fecha } = req.body;

    if (!id_maquina) return res.status(400).json({ error: 'La máquina es obligatoria' });
    if (!id_plantilla) return res.status(400).json({ error: 'Debes elegir qué hoja de chequeo asignar' });
    if (!id_responsable) return res.status(400).json({ error: 'El técnico responsable es obligatorio' });
    if (!fecha) return res.status(400).json({ error: 'La fecha es obligatoria' });

    const [result] = await pool.query(
      `INSERT INTO chequeos (id_maquina, id_plantilla, id_responsable, frecuencia, fecha, estado)
       VALUES (?, ?, ?, ?, ?, 'Pendiente')`,
      [id_maquina, id_plantilla, id_responsable, frecuencia || null, fecha]
    );

    res.status(201).json({ id_chequeo: result.insertId, mensaje: 'Hoja de chequeo asignada correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al asignar la hoja de chequeo', detalle: error.message });
  }
}

// ============================================================
// GET /api/chequeos/maquina/:id_maquina
// ============================================================
async function listarPorMaquina(req, res) {
  try {
    const { id_maquina } = req.params;
    const [rows] = await pool.query(
      `SELECT c.*, u.nombre AS nombre_responsable, p.nombre AS nombre_plantilla
       FROM chequeos c
       JOIN usuarios u ON u.id_usuario = c.id_responsable
       LEFT JOIN checklist_plantillas p ON p.id_plantilla = c.id_plantilla
       WHERE c.id_maquina = ?
       ORDER BY c.fecha DESC`,
      [id_maquina]
    );
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar las hojas de chequeo', detalle: error.message });
  }
}

// ============================================================
// GET /api/chequeos/mias
// Para el tecnico en Flutter: sus chequeos (pendientes por defecto)
// ============================================================
async function listarMias(req, res) {
  try {
    const id_tecnico = req.user.id_usuario;
    const { estado } = req.query;

    let sql = `
      SELECT c.*, m.nombre AS nombre_maquina, p.nombre AS nombre_plantilla
      FROM chequeos c
      JOIN maquinas m ON m.id_maquina = c.id_maquina
      LEFT JOIN checklist_plantillas p ON p.id_plantilla = c.id_plantilla
      WHERE c.id_responsable = ?
    `;
    const params = [id_tecnico];

    if (estado) {
      sql += ' AND c.estado = ?';
      params.push(estado);
    }

    sql += ' ORDER BY c.fecha ASC';

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar tus hojas de chequeo', detalle: error.message });
  }
}

// ============================================================
// GET /api/chequeos/:id/detalle
// Trae el chequeo + los items de su plantilla + los tipos de resultado
// Para que el tecnico (Flutter) tenga todo lo necesario para llenarlo
// ============================================================
async function obtenerDetalle(req, res) {
  try {
    const { id } = req.params;

    const [chequeoRows] = await pool.query(
      `SELECT c.*, m.nombre AS nombre_maquina, p.nombre AS nombre_plantilla
       FROM chequeos c
       JOIN maquinas m ON m.id_maquina = c.id_maquina
       LEFT JOIN checklist_plantillas p ON p.id_plantilla = c.id_plantilla
       WHERE c.id_chequeo = ?`,
      [id]
    );
    if (chequeoRows.length === 0) {
      return res.status(404).json({ error: 'Hoja de chequeo no encontrada' });
    }
    const chequeo = chequeoRows[0];

    if (!chequeo.id_plantilla) {
      return res.status(409).json({
        error: 'Esta hoja de chequeo fue asignada sin una plantilla (dato antiguo). Elimínala y vuelve a asignarla desde el panel web.',
      });
    }

    const [items] = await pool.query(
      `SELECT ci.*
       FROM checklist_plantilla_items pi
       JOIN checklist_items ci ON ci.id_item = pi.id_item
       WHERE pi.id_plantilla = ?
       ORDER BY ci.orden ASC, ci.componente ASC`,
      [chequeo.id_plantilla]
    );

    const [tiposResultado] = await pool.query(
      'SELECT * FROM tipos_resultado_checklist ORDER BY id_resultado ASC'
    );

    const [detalleExistente] = await pool.query(
      'SELECT id_item, id_resultado, comentario FROM chequeo_detalle WHERE id_chequeo = ?',
      [id]
    );

    res.json({ chequeo, items, tipos_resultado: tiposResultado, detalle_existente: detalleExistente });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener el detalle de la hoja', detalle: error.message });
  }
}

// ============================================================
// POST /api/chequeos/:id/completar
// body: { resultados: [{ id_item, id_resultado, comentario }], comentarios_adicionales }
// ============================================================
async function completarChequeo(req, res) {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const { resultados, comentarios_adicionales } = req.body;

    if (!Array.isArray(resultados) || resultados.length === 0) {
      conn.release();
      return res.status(400).json({ error: 'Debes enviar el resultado de al menos un ítem' });
    }

    await conn.beginTransaction();

    const [chequeoRows] = await conn.query('SELECT id_chequeo FROM chequeos WHERE id_chequeo = ?', [id]);
    if (chequeoRows.length === 0) {
      await conn.rollback();
      conn.release();
      return res.status(404).json({ error: 'Hoja de chequeo no encontrada' });
    }

    await conn.query('DELETE FROM chequeo_detalle WHERE id_chequeo = ?', [id]);

    const valores = resultados.map((r) => [id, r.id_item, r.id_resultado, r.comentario || null]);
    await conn.query(
      'INSERT INTO chequeo_detalle (id_chequeo, id_item, id_resultado, comentario) VALUES ?',
      [valores]
    );

    await conn.query(
      "UPDATE chequeos SET estado = 'Completado', comentarios_adicionales = ? WHERE id_chequeo = ?",
      [comentarios_adicionales || null, id]
    );

    await conn.commit();
    res.json({ mensaje: 'Hoja de chequeo completada correctamente' });
  } catch (error) {
    await conn.rollback();
    console.error(error);
    res.status(500).json({ error: 'Error al completar la hoja de chequeo', detalle: error.message });
  } finally {
    conn.release();
  }
}

module.exports = {
  crearChequeo,
  listarPorMaquina,
  listarMias,
  obtenerDetalle,
  completarChequeo,
};