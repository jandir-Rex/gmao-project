const pool = require('../config/db');

// ============================================================
// GET /api/tareas-catalogo
// Catalogo global, sin filtrar por maquina
// ============================================================
async function listarTodas(req, res) {
  try {
    const [rows] = await pool.query('SELECT * FROM tareas_catalogo ORDER BY codigo ASC');
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar la lista de trabajo', detalle: error.message });
  }
}

// ============================================================
// GET /api/tareas-catalogo/actividades-todas
// Lista plana de busqueda para Planificacion: incluye tanto las
// sub-actividades detalladas (como RC-001) como los codigos que
// todavia no tienen desglose (se usan con su nombre general)
// ============================================================
async function listarActividadesTodas(req, res) {
  try {
    const [rows] = await pool.query(`
      SELECT ta.id_actividad, ta.id_tarea, ta.actividad, ta.hh, ta.tiempo_min,
             tc.codigo, tc.nombre AS nombre_tarea
      FROM tarea_actividades ta
      JOIN tareas_catalogo tc ON tc.id_tarea = ta.id_tarea

      UNION ALL

      SELECT NULL AS id_actividad, tc.id_tarea, tc.nombre AS actividad,
             0 AS hh, COALESCE(tc.duracion_estimada_min, 0) AS tiempo_min,
             tc.codigo, tc.nombre AS nombre_tarea
      FROM tareas_catalogo tc
      WHERE NOT EXISTS (
        SELECT 1 FROM tarea_actividades ta2 WHERE ta2.id_tarea = tc.id_tarea
      )

      ORDER BY codigo ASC
    `);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar actividades', detalle: error.message });
  }
}

// ============================================================
// GET /api/tareas-catalogo/:id/actividades
// ============================================================
async function obtenerActividades(req, res) {
  try {
    const { id } = req.params;
    const [tareaRows] = await pool.query('SELECT * FROM tareas_catalogo WHERE id_tarea = ?', [id]);
    if (tareaRows.length === 0) {
      return res.status(404).json({ error: 'Tarea no encontrada' });
    }
    const [actividades] = await pool.query(
      'SELECT * FROM tarea_actividades WHERE id_tarea = ? ORDER BY orden ASC',
      [id]
    );
    res.json({ tarea: tareaRows[0], actividades });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar las actividades', detalle: error.message });
  }
}

// ============================================================
// POST /api/tareas-catalogo
// body: { codigo, nombre, tipo_trabajo, frecuencia,
//         duracion_estimada_min, asignacion_default,
//         actividades: [{ actividad, hh, tiempo_min }] }
// ============================================================
async function crearTarea(req, res) {
  const conn = await pool.getConnection();
  try {
    const {
      codigo, nombre, tipo_trabajo, frecuencia,
      duracion_estimada_min, asignacion_default, actividades,
    } = req.body;

    if (!nombre || !nombre.trim()) return res.status(400).json({ error: 'El nombre es obligatorio' });
    if (!tipo_trabajo) return res.status(400).json({ error: 'El tipo de trabajo es obligatorio' });

    await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO tareas_catalogo
        (id_maquina, codigo, nombre, tipo_trabajo, frecuencia, duracion_estimada_min, asignacion_default)
       VALUES (NULL, ?, ?, ?, ?, ?, ?)`,
      [codigo || null, nombre.trim(), tipo_trabajo, frecuencia || null,
       duracion_estimada_min || null, asignacion_default || 'Mantenimiento']
    );
    const id_tarea = result.insertId;

    const actividadesValidas = (actividades || []).filter((a) => a.actividad?.trim());
    if (actividadesValidas.length > 0) {
      const valores = actividadesValidas.map((a, i) => [
        id_tarea, i + 1, a.actividad.trim(), Number(a.hh) || 0, Number(a.tiempo_min) || 0,
      ]);
      await conn.query(
        'INSERT INTO tarea_actividades (id_tarea, orden, actividad, hh, tiempo_min) VALUES ?',
        [valores]
      );
    }

    await conn.commit();
    res.status(201).json({ id_tarea, mensaje: 'Tarea creada correctamente' });
  } catch (error) {
    await conn.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Ya existe una tarea con ese código' });
    }
    console.error(error);
    res.status(500).json({ error: 'Error al crear la tarea', detalle: error.message });
  } finally {
    conn.release();
  }
}

// ============================================================
// PUT /api/tareas-catalogo/:id
// ============================================================
async function editarTarea(req, res) {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const {
      codigo, nombre, tipo_trabajo, frecuencia,
      duracion_estimada_min, asignacion_default, actividades,
    } = req.body;

    if (!nombre || !nombre.trim()) return res.status(400).json({ error: 'El nombre es obligatorio' });

    await conn.beginTransaction();

    const [result] = await conn.query(
      `UPDATE tareas_catalogo SET
        codigo = ?, nombre = ?, tipo_trabajo = ?, frecuencia = ?,
        duracion_estimada_min = ?, asignacion_default = ?
       WHERE id_tarea = ?`,
      [codigo || null, nombre.trim(), tipo_trabajo, frecuencia || null,
       duracion_estimada_min || null, asignacion_default || 'Mantenimiento', id]
    );
    if (result.affectedRows === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Tarea no encontrada' });
    }

    if (Array.isArray(actividades)) {
      await conn.query('DELETE FROM tarea_actividades WHERE id_tarea = ?', [id]);
      const actividadesValidas = actividades.filter((a) => a.actividad?.trim());
      if (actividadesValidas.length > 0) {
        const valores = actividadesValidas.map((a, i) => [
          id, i + 1, a.actividad.trim(), Number(a.hh) || 0, Number(a.tiempo_min) || 0,
        ]);
        await conn.query(
          'INSERT INTO tarea_actividades (id_tarea, orden, actividad, hh, tiempo_min) VALUES ?',
          [valores]
        );
      }
    }

    await conn.commit();
    res.json({ mensaje: 'Tarea actualizada correctamente' });
  } catch (error) {
    await conn.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Ya existe una tarea con ese código' });
    }
    console.error(error);
    res.status(500).json({ error: 'Error al editar la tarea', detalle: error.message });
  } finally {
    conn.release();
  }
}

// ============================================================
// DELETE /api/tareas-catalogo/:id
// ============================================================
async function eliminarTarea(req, res) {
  try {
    const { id } = req.params;
    const [result] = await pool.query('DELETE FROM tareas_catalogo WHERE id_tarea = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Tarea no encontrada' });
    }
    res.json({ mensaje: 'Tarea eliminada correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al eliminar la tarea', detalle: error.message });
  }
}

module.exports = {
  listarTodas,
  obtenerActividades,
  listarActividadesTodas,
  crearTarea,
  editarTarea,
  eliminarTarea,
};