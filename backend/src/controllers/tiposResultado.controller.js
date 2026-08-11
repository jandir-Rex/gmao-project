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

// ============================================================
// POST /api/tipos-resultado/seed
// Carga los tipos de resultado estandar si la tabla esta vacia.
// Idempotente: si ya hay datos, no hace nada.
// ============================================================
async function seedTiposResultado(req, res) {
  try {
    const [existentes] = await pool.query('SELECT COUNT(*) AS total FROM tipos_resultado_checklist');
    if (existentes[0].total > 0) {
      return res.json({ mensaje: 'Ya existen tipos de resultado, no se creó nada nuevo.' });
    }

    const tipos = [
      'Correcto',
      'Requiere Lubricación',
      'Requiere Ajuste',
      'Requiere Reemplazo',
      'Requiere Limpieza',
      'Excesiva Vibración',
      'Excesivo Calor',
    ];

    for (const nombre of tipos) {
      await pool.query('INSERT INTO tipos_resultado_checklist (nombre) VALUES (?)', [nombre]);
    }

    res.json({ mensaje: `${tipos.length} tipos de resultado creados correctamente.` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al crear los tipos de resultado', detalle: error.message });
  }
}

module.exports = { listarTiposResultado, seedTiposResultado };