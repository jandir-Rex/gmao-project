const pool = require('../config/db');

// ============================================================
// GET /api/checklist-plantillas/maquina/:id_maquina
// Trae las plantillas propias de la maquina + las globales
// ============================================================
async function listarPorMaquina(req, res) {
  try {
    const { id_maquina } = req.params;
    const [rows] = await pool.query(
      `SELECT p.*, COUNT(pi.id_item) AS total_items
       FROM checklist_plantillas p
       LEFT JOIN checklist_plantilla_items pi ON pi.id_plantilla = p.id_plantilla
       WHERE p.activo = 1 AND (p.id_maquina = ? OR p.id_maquina IS NULL)
       GROUP BY p.id_plantilla
       ORDER BY p.id_maquina IS NULL DESC, p.created_at DESC`,
      [id_maquina]
    );
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar las hojas de chequeo', detalle: error.message });
  }
}

// ============================================================
// GET /api/checklist-plantillas/:id
// Trae la plantilla con sus items completos (para vista previa/edicion)
// ============================================================
async function obtenerPlantilla(req, res) {
  try {
    const { id } = req.params;
    const [plantillaRows] = await pool.query(
      'SELECT * FROM checklist_plantillas WHERE id_plantilla = ?',
      [id]
    );
    if (plantillaRows.length === 0) {
      return res.status(404).json({ error: 'Hoja de chequeo no encontrada' });
    }

    const [items] = await pool.query(
      `SELECT ci.*
       FROM checklist_plantilla_items pi
       JOIN checklist_items ci ON ci.id_item = pi.id_item
       WHERE pi.id_plantilla = ?
       ORDER BY ci.orden ASC, ci.componente ASC`,
      [id]
    );

    res.json({ ...plantillaRows[0], items });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar la hoja de chequeo', detalle: error.message });
  }
}

// ============================================================
// POST /api/checklist-plantillas
// body: { id_maquina, nombre, descripcion, id_items: [1,2,3] }
// ============================================================
async function crearPlantilla(req, res) {
  const conn = await pool.getConnection();
  try {
    const { id_maquina, nombre, descripcion, id_items } = req.body;

    if (!id_maquina) return res.status(400).json({ error: 'La máquina es obligatoria' });
    if (!nombre || !nombre.trim()) return res.status(400).json({ error: 'El nombre es obligatorio' });
    if (!Array.isArray(id_items) || id_items.length === 0) {
      return res.status(400).json({ error: 'Selecciona al menos un ítem para la hoja' });
    }

    await conn.beginTransaction();

    const [result] = await conn.query(
      'INSERT INTO checklist_plantillas (id_maquina, nombre, descripcion) VALUES (?, ?, ?)',
      [id_maquina, nombre.trim(), descripcion || null]
    );
    const id_plantilla = result.insertId;

    const valores = id_items.map((id_item) => [id_plantilla, id_item]);
    await conn.query('INSERT INTO checklist_plantilla_items (id_plantilla, id_item) VALUES ?', [valores]);

    await conn.commit();
    res.status(201).json({ id_plantilla, mensaje: 'Hoja de chequeo creada correctamente' });
  } catch (error) {
    await conn.rollback();
    console.error(error);
    res.status(500).json({ error: 'Error al crear la hoja de chequeo', detalle: error.message });
  } finally {
    conn.release();
  }
}

// ============================================================
// PUT /api/checklist-plantillas/:id
// ============================================================
async function editarPlantilla(req, res) {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const { nombre, descripcion, id_items } = req.body;

    if (!nombre || !nombre.trim()) return res.status(400).json({ error: 'El nombre es obligatorio' });
    if (!Array.isArray(id_items) || id_items.length === 0) {
      return res.status(400).json({ error: 'Selecciona al menos un ítem para la hoja' });
    }

    await conn.beginTransaction();

    const [result] = await conn.query(
      'UPDATE checklist_plantillas SET nombre = ?, descripcion = ? WHERE id_plantilla = ?',
      [nombre.trim(), descripcion || null, id]
    );
    if (result.affectedRows === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Hoja de chequeo no encontrada' });
    }

    await conn.query('DELETE FROM checklist_plantilla_items WHERE id_plantilla = ?', [id]);
    const valores = id_items.map((id_item) => [id, id_item]);
    await conn.query('INSERT INTO checklist_plantilla_items (id_plantilla, id_item) VALUES ?', [valores]);

    await conn.commit();
    res.json({ mensaje: 'Hoja de chequeo actualizada correctamente' });
  } catch (error) {
    await conn.rollback();
    console.error(error);
    res.status(500).json({ error: 'Error al editar la hoja de chequeo', detalle: error.message });
  } finally {
    conn.release();
  }
}

// ============================================================
// DELETE /api/checklist-plantillas/:id
// Soft delete: se conservan los chequeos ya asignados con esta plantilla
// ============================================================
async function eliminarPlantilla(req, res) {
  try {
    const { id } = req.params;
    const [result] = await pool.query(
      'UPDATE checklist_plantillas SET activo = 0 WHERE id_plantilla = ?',
      [id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Hoja de chequeo no encontrada' });
    }
    res.json({ mensaje: 'Hoja de chequeo eliminada correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al eliminar la hoja de chequeo', detalle: error.message });
  }
}

module.exports = {
  listarPorMaquina,
  obtenerPlantilla,
  crearPlantilla,
  editarPlantilla,
  eliminarPlantilla,
};