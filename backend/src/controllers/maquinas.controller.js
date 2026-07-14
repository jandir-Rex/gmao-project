const pool = require('../config/db');

async function listarMaquinas(req, res) {
  try {
    const [rows] = await pool.query('SELECT * FROM maquinas');
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar maquinas', detalle: error.message });
  }
}

module.exports = { listarMaquinas };
