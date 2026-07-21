const pool = require('../config/db');

// ============================================================
// GET /api/checklist-items/maquina/:id_maquina
// Trae los items activos aplicables a una maquina: los suyos
// propios + los de su tipo_maquina (union de ambos)
// ============================================================
async function listarPorMaquina(req, res) {
  try {
    const { id_maquina } = req.params;

    const [maquinaRows] = await pool.query(
      'SELECT id_tipo_maquina FROM maquinas WHERE id_maquina = ?',
      [id_maquina]
    );
    if (maquinaRows.length === 0) {
      return res.status(404).json({ error: 'Máquina no encontrada' });
    }
    const idTipo = maquinaRows[0].id_tipo_maquina;

    const [rows] = await pool.query(
      `SELECT ci.*, tm.nombre AS nombre_tipo
       FROM checklist_items ci
       LEFT JOIN tipos_maquina tm ON tm.id_tipo = ci.id_tipo_maquina
       WHERE ci.activo = 1
         AND (ci.id_maquina = ? OR (ci.id_tipo_maquina IS NOT NULL AND ci.id_tipo_maquina = ?))
       ORDER BY ci.orden ASC, ci.componente ASC`,
      [id_maquina, idTipo]
    );

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar los ítems del checklist', detalle: error.message });
  }
}

// ============================================================
// GET /api/checklist-items?id_maquina=X  o  ?id_tipo_maquina=Y
// Vista de administracion: incluye inactivos, filtra por origen exacto
// ============================================================
async function listarAdmin(req, res) {
  try {
    const { id_maquina, id_tipo_maquina } = req.query;
    let sql = `
      SELECT ci.*, tm.nombre AS nombre_tipo, m.nombre AS nombre_maquina
      FROM checklist_items ci
      LEFT JOIN tipos_maquina tm ON tm.id_tipo = ci.id_tipo_maquina
      LEFT JOIN maquinas m ON m.id_maquina = ci.id_maquina
    `;
    const condiciones = [];
    const params = [];

    if (id_maquina) {
      condiciones.push('ci.id_maquina = ?');
      params.push(id_maquina);
    }
    if (id_tipo_maquina) {
      condiciones.push('ci.id_tipo_maquina = ?');
      params.push(id_tipo_maquina);
    }
    if (condiciones.length > 0) {
      sql += ' WHERE ' + condiciones.join(' AND ');
    }

    sql += ' ORDER BY ci.orden ASC, ci.componente ASC';

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar los ítems del checklist', detalle: error.message });
  }
}

// ============================================================
// POST /api/checklist-items
// body: { id_maquina | id_tipo_maquina, componente, item, orden }
// ============================================================
async function crearItem(req, res) {
  try {
    const { id_maquina, id_tipo_maquina, componente, item, orden } = req.body;

    if (!componente || !componente.trim()) {
      return res.status(400).json({ error: 'El componente es obligatorio' });
    }
    if (!item || !item.trim()) {
      return res.status(400).json({ error: 'El ítem es obligatorio' });
    }
    if (!id_maquina && !id_tipo_maquina) {
      return res.status(400).json({ error: 'Debes indicar id_maquina o id_tipo_maquina' });
    }
    if (id_maquina && id_tipo_maquina) {
      return res.status(400).json({ error: 'Solo puede pertenecer a una máquina O a un tipo, no a ambos' });
    }

    const [result] = await pool.query(
      `INSERT INTO checklist_items (id_maquina, id_tipo_maquina, componente, item, orden, activo)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [id_maquina || null, id_tipo_maquina || null, componente.trim(), item.trim(), orden || 0]
    );

    res.status(201).json({ id_item: result.insertId, mensaje: 'Ítem de checklist creado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al crear el ítem de checklist', detalle: error.message });
  }
}

// ============================================================
// PUT /api/checklist-items/:id
// ============================================================
async function editarItem(req, res) {
  try {
    const { id } = req.params;
    const { componente, item, orden } = req.body;

    if (!componente || !componente.trim()) {
      return res.status(400).json({ error: 'El componente es obligatorio' });
    }
    if (!item || !item.trim()) {
      return res.status(400).json({ error: 'El ítem es obligatorio' });
    }

    const [result] = await pool.query(
      'UPDATE checklist_items SET componente = ?, item = ?, orden = ? WHERE id_item = ?',
      [componente.trim(), item.trim(), orden || 0, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Ítem no encontrado' });
    }

    res.json({ mensaje: 'Ítem actualizado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al editar el ítem', detalle: error.message });
  }
}

// ============================================================
// PUT /api/checklist-items/:id/activo
// body: { activo: true|false }  -> soft delete / restaurar
// ============================================================
async function cambiarActivo(req, res) {
  try {
    const { id } = req.params;
    const { activo } = req.body;

    const [result] = await pool.query(
      'UPDATE checklist_items SET activo = ? WHERE id_item = ?',
      [activo ? 1 : 0, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Ítem no encontrado' });
    }

    res.json({ mensaje: activo ? 'Ítem habilitado correctamente' : 'Ítem deshabilitado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al cambiar el estado del ítem', detalle: error.message });
  }
}

// ============================================================
// DELETE /api/checklist-items/:id
// Borrado fisico. Solo funcionara si el item nunca se uso en un
// chequeo_detalle (por el FK); si ya tiene historial, fallara y
// el frontend debe usar cambiarActivo (soft delete) en su lugar.
// ============================================================
async function eliminarItem(req, res) {
  try {
    const { id } = req.params;
    const [result] = await pool.query('DELETE FROM checklist_items WHERE id_item = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Ítem no encontrado' });
    }

    res.json({ mensaje: 'Ítem eliminado correctamente' });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_ROW_IS_REFERENCED') {
      return res.status(409).json({
        error: 'No se puede eliminar: este ítem ya tiene historial de chequeos. Deshabílitalo en su lugar.',
      });
    }
    console.error(error);
    res.status(500).json({ error: 'Error al eliminar el ítem', detalle: error.message });
  }
}

module.exports = {
  listarPorMaquina,
  listarAdmin,
  crearItem,
  editarItem,
  cambiarActivo,
  eliminarItem,
};