const pool = require('../config/db');

async function listarUsuarios(req, res) {
  try {
    const { rol } = req.query;
    let sql = 'SELECT id_usuario, nombre, correo, rol, activo FROM usuarios WHERE activo = 1';
    const params = [];

    if (rol) {
      sql += ' AND rol = ?';
      params.push(rol);
    }

    sql += ' ORDER BY nombre ASC';

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al listar usuarios', detalle: error.message });
  }
}

module.exports = { listarUsuarios };