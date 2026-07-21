const pool = require('../config/db');

// ============================================================
// GET /api/tipos-maquina
// ============================================================
async function listarTipos(req, res) {
  try {
    const [rows] = await pool.query('SELECT * FROM tipos_maquina ORDER BY nombre ASC');
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar tipos de máquina', detalle: error.message });
  }
}

// ============================================================
// POST /api/tipos-maquina
// ============================================================
async function crearTipo(req, res) {
  try {
    const { nombre } = req.body;
    if (!nombre || !nombre.trim()) {
      return res.status(400).json({ error: 'El nombre es obligatorio' });
    }

    const [result] = await pool.query(
      'INSERT INTO tipos_maquina (nombre) VALUES (?)',
      [nombre.trim()]
    );

    res.status(201).json({ id_tipo: result.insertId, mensaje: 'Tipo de máquina creado correctamente' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Ya existe un tipo de máquina con ese nombre' });
    }
    console.error(error);
    res.status(500).json({ error: 'Error al crear el tipo de máquina', detalle: error.message });
  }
}

// ============================================================
// PUT /api/tipos-maquina/:id
// ============================================================
async function editarTipo(req, res) {
  try {
    const { id } = req.params;
    const { nombre } = req.body;
    if (!nombre || !nombre.trim()) {
      return res.status(400).json({ error: 'El nombre es obligatorio' });
    }

    const [result] = await pool.query(
      'UPDATE tipos_maquina SET nombre = ? WHERE id_tipo = ?',
      [nombre.trim(), id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Tipo de máquina no encontrado' });
    }

    res.json({ mensaje: 'Tipo de máquina actualizado correctamente' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Ya existe un tipo de máquina con ese nombre' });
    }
    console.error(error);
    res.status(500).json({ error: 'Error al editar el tipo de máquina', detalle: error.message });
  }
}

// ============================================================
// DELETE /api/tipos-maquina/:id
// ============================================================
async function eliminarTipo(req, res) {
  try {
    const { id } = req.params;
    const [result] = await pool.query('DELETE FROM tipos_maquina WHERE id_tipo = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Tipo de máquina no encontrado' });
    }

    res.json({ mensaje: 'Tipo de máquina eliminado correctamente' });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_ROW_IS_REFERENCED') {
      return res.status(409).json({
        error: 'No se puede eliminar: hay máquinas o ítems de checklist usando este tipo.',
      });
    }
    console.error(error);
    res.status(500).json({ error: 'Error al eliminar el tipo de máquina', detalle: error.message });
  }
}

module.exports = { listarTipos, crearTipo, editarTipo, eliminarTipo };