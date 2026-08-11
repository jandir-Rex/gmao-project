const { crearChecklistEstandarParaMaquina } = require('../utils/checklistEstandar');
const pool = require('../config/db');

async function listarMaquinas(req, res) {
  try {
    const { estado, id_ambiente } = req.query;
    let sql = `
      SELECT
        m.*,
        a.nombre AS nombre_ambiente,
        tm.nombre AS nombre_tipo
      FROM maquinas m
      LEFT JOIN ambientes a ON a.id_ambiente = m.id_ambiente
      LEFT JOIN tipos_maquina tm ON tm.id_tipo = m.id_tipo_maquina
    `;
    const condiciones = [];
    const params = [];

    if (estado) {
      condiciones.push('m.estado = ?');
      params.push(estado);
    }
    if (id_ambiente) {
      condiciones.push('m.id_ambiente = ?');
      params.push(id_ambiente);
    }
    if (condiciones.length > 0) {
      sql += ' WHERE ' + condiciones.join(' AND ');
    }
    sql += ' ORDER BY a.nombre ASC, m.nombre ASC';

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar maquinas', detalle: error.message });
  }
}

async function fichaTecnica(req, res) {
  const { id } = req.params;
  try {
    const [maquina] = await pool.query(
      `SELECT m.*, a.nombre AS nombre_ambiente, tm.nombre AS nombre_tipo
       FROM maquinas m
       LEFT JOIN ambientes a ON a.id_ambiente = m.id_ambiente
       LEFT JOIN tipos_maquina tm ON tm.id_tipo = m.id_tipo_maquina
       WHERE m.id_maquina = ?`,
      [id]
    );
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

// ============================================================
// POST /api/maquinas
// id_maquina es el codigo de activo (ej: 'ME005'), lo ingresa el Admin
// a mano en vez de ser autoincremental.
// ============================================================
async function crearMaquina(req, res) {
  const connection = await pool.getConnection();
  try {
    const {
      id_maquina,
      nombre,
      id_ambiente,
      id_tipo_maquina,
      marca,
      modelo,
      en_pmp,
    } = req.body;

    // Limpia espacios/tabs invisibles que puedan colarse por copy-paste
    // o entrada manual (ej: 'ME002' vs '\tME002' rompen las busquedas exactas)
    const idMaquinaLimpio = (id_maquina || '').trim();

    if (!idMaquinaLimpio || !nombre || !id_ambiente) {
      connection.release();
      return res.status(400).json({ error: 'id_maquina, nombre e id_ambiente son obligatorios' });
    }

    await connection.beginTransaction();

    await connection.query(
      `INSERT INTO maquinas (id_maquina, nombre, id_ambiente, id_tipo_maquina, marca, modelo, estado, en_pmp)
       VALUES (?, ?, ?, ?, ?, ?, 'Operativo', ?)`,
      [idMaquinaLimpio, nombre.trim(), id_ambiente, id_tipo_maquina || null, marca || null, modelo || null, en_pmp ? 1 : 0]
    );

    // Cada maquina nueva nace ya con su checklist estandar de 26 items,
    // sin depender de que alguien corra un script aparte despues.
    const { totalItems } = await crearChecklistEstandarParaMaquina(connection, idMaquinaLimpio);

    await connection.commit();
    res.status(201).json({
      mensaje: `Máquina creada correctamente, con ${totalItems} ítems de checklist estándar asignados`,
    });
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Ya existe una máquina con ese código' });
    }
    console.error(error);
    res.status(500).json({ error: 'Error al crear la máquina', detalle: error.message });
  } finally {
    connection.release();
  }
}

// ============================================================
// PUT /api/maquinas/:id
// ============================================================
async function editarMaquina(req, res) {
  try {
    const { id } = req.params;
    const {
      codigo_anterior, id_ambiente, id_tipo_maquina, nombre, marca, modelo,
      nro_serie, estado, criticidad, en_pmp, foto_url,
    } = req.body;

    if (!id_ambiente || !nombre) {
      return res.status(400).json({ error: 'id_ambiente y nombre son obligatorios' });
    }

    const [result] = await pool.query(
      `UPDATE maquinas SET
        codigo_anterior = ?, id_ambiente = ?, id_tipo_maquina = ?, nombre = ?, marca = ?, modelo = ?,
        nro_serie = ?, estado = ?, criticidad = ?, en_pmp = ?, foto_url = ?
       WHERE id_maquina = ?`,
      [
        codigo_anterior || null, id_ambiente, id_tipo_maquina || null, nombre, marca || null, modelo || null,
        nro_serie || null, estado || 'Operativo', criticidad || null,
        en_pmp ? 1 : 0, foto_url || null, id,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Maquina no encontrada' });
    }

    res.json({ mensaje: 'Maquina actualizada correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al editar la maquina', detalle: error.message });
  }
}

module.exports = { listarMaquinas, fichaTecnica, crearMaquina, editarMaquina };