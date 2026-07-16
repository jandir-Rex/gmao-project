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

module.exports = { listarAmbientes };