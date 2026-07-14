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

async function fichaTecnica(req, res) {
  const { id } = req.params;
  try {
    const [maquina] = await pool.query('SELECT * FROM maquinas WHERE id_maquina = ?', [id]);
    if (maquina.length === 0) {
      return res.status(404).json({ error: 'Maquina no encontrada' });
    }
    const [tareas] = await pool.query('SELECT * FROM tareas_catalogo WHERE id_maquina = ?', [id]);
    const [historialOt] = await pool.query(
      `SELECT nro_ot, tipo_ot, descripcion_tarea, fecha_termino FROM ot
       WHERE id_maquina = ? AND estado = 'Completada' ORDER BY fecha_termino DESC LIMIT 5`,
      [id]
    );
    const [checklist] = await pool.query('SELECT * FROM checklist_items WHERE id_maquina = ? ORDER BY orden', [id]);
    res.json({ maquina: maquina[0], tareas_catalogo: tareas, ultimas_ot: historialOt, checklist_items: checklist });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener la ficha tecnica', detalle: error.message });
  }
}

module.exports = { listarMaquinas, fichaTecnica };
