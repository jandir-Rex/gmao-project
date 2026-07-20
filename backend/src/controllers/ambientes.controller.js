const pool = require('../config/db');

// ============================================================
// GET /api/ambientes
// Listado de las plantas/ambientes fisicos. Se usa para el
// dropdown de "a que planta pertenece" al crear/editar maquinas.
// ============================================================
async function listarAmbientes(req, res) {
  try {
    const [rows] = await pool.query('SELECT * FROM ambientes ORDER BY nombre ASC');
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar ambientes', detalle: error.message });
  }
}

// ============================================================
// GET /api/ambientes/:id
// ============================================================
async function obtenerAmbiente(req, res) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM ambientes WHERE id_ambiente = ?', [id]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Ambiente no encontrado' });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar el ambiente', detalle: error.message });
  }
}

// ============================================================
// GET /api/ambientes/:id/maquinas-count
// Cantidad de maquinas asociadas a un ambiente (util para el
// frontend antes de intentar eliminar)
// ============================================================
async function contarMaquinas(req, res) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(
      'SELECT COUNT(*) AS total FROM maquinas WHERE id_ambiente = ?',
      [id]
    );
    res.json({ total: rows[0].total });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al contar máquinas del ambiente', detalle: error.message });
  }
}

// ============================================================
// POST /api/ambientes
// ============================================================
async function crearAmbiente(req, res) {
  try {
    const { nombre, descripcion } = req.body;

    if (!nombre || !nombre.trim()) {
      return res.status(400).json({ error: 'El nombre es obligatorio' });
    }

    const [result] = await pool.query(
      'INSERT INTO ambientes (nombre, descripcion) VALUES (?, ?)',
      [nombre.trim(), descripcion || null]
    );

    res.status(201).json({ id_ambiente: result.insertId, mensaje: 'Ambiente creado correctamente' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Ya existe un ambiente con ese nombre' });
    }
    console.error(error);
    res.status(500).json({ error: 'Error al crear el ambiente', detalle: error.message });
  }
}

// ============================================================
// PUT /api/ambientes/:id
// ============================================================
async function editarAmbiente(req, res) {
  try {
    const { id } = req.params;
    const { nombre, descripcion } = req.body;

    if (!nombre || !nombre.trim()) {
      return res.status(400).json({ error: 'El nombre es obligatorio' });
    }

    const [result] = await pool.query(
      'UPDATE ambientes SET nombre = ?, descripcion = ? WHERE id_ambiente = ?',
      [nombre.trim(), descripcion || null, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Ambiente no encontrado' });
    }

    res.json({ mensaje: 'Ambiente actualizado correctamente' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Ya existe un ambiente con ese nombre' });
    }
    console.error(error);
    res.status(500).json({ error: 'Error al editar el ambiente', detalle: error.message });
  }
}

// ============================================================
// DELETE /api/ambientes/:id
// No se puede eliminar si tiene maquinas asociadas (FK RESTRICT
// en maquinas.id_ambiente)
// ============================================================
async function eliminarAmbiente(req, res) {
  try {
    const { id } = req.params;

    const [result] = await pool.query('DELETE FROM ambientes WHERE id_ambiente = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Ambiente no encontrado' });
    }

    res.json({ mensaje: 'Ambiente eliminado correctamente' });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_ROW_IS_REFERENCED') {
      return res.status(409).json({
        error: 'No se puede eliminar: este ambiente tiene máquinas asociadas. Reasígnalas o elimínalas primero.',
      });
    }
    console.error(error);
    res.status(500).json({ error: 'Error al eliminar el ambiente', detalle: error.message });
  }
}

module.exports = {
  listarAmbientes,
  obtenerAmbiente,
  contarMaquinas,
  crearAmbiente,
  editarAmbiente,
  eliminarAmbiente,
};