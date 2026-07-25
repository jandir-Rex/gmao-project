const pool = require('../config/db');

async function listarTiposResultado(req, res) {
  try {
    const [rows] = await pool.query('SELECT * FROM tipos_resultado_checklist ORDER BY id_resultado ASC');
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar tipos de resultado', detalle: error.message });
  }
}

module.exports = { listarTiposResultado };