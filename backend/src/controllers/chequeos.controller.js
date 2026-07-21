const pool = require('../config/db');

// ============================================================
// POST /api/chequeos
// Asigna una hoja de chequeo a un tecnico para una maquina
// body: { id_maquina, id_responsable, frecuencia, fecha }
// ============================================================
async function crearChequeo(req, res) {
  try {
    const { id_maquina, id_responsable, frecuencia, fecha } = req.body;

    if (!id_maquina) return res.status(400).json({ error: 'La máquina es obligatoria' });
    if (!id_responsable) return res.status(400).json({ error: 'El técnico responsable es obligatorio' });
    if (!fecha) return res.status(400).json({ error: 'La fecha es obligatoria' });

    const [result] = await pool.query(
      `INSERT INTO chequeos (id_maquina, id_responsable, frecuencia, fecha, estado)
       VALUES (?, ?, ?, ?, 'Pendiente')`,
      [id_maquina, id_responsable, frecuencia || null, fecha]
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
      `SELECT c.*, u.nombre AS nombre_responsable
       FROM chequeos c
       JOIN usuarios u ON u.id_usuario = c.id_responsable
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
// Para el tecnico en Flutter: sus chequeos pendientes
// ============================================================
async function listarMias(req, res) {
  try {
    const id_tecnico = req.user.id_usuario;
    const [rows] = await pool.query(
      `SELECT c.*, m.nombre AS nombre_maquina
       FROM chequeos c
       JOIN maquinas m ON m.id_maquina = c.id_maquina
       WHERE c.id_responsable = ? AND c.estado = 'Pendiente'
       ORDER BY c.fecha ASC`,
      [id_tecnico]
    );
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar tus hojas de chequeo', detalle: error.message });
  }
}

module.exports = { crearChequeo, listarPorMaquina, listarMias };