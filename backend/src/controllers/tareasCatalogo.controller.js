const pool = require('../config/db');

// ============================================================
// GET /api/tareas-catalogo/maquina/:id_maquina
// Lista de Trabajo completa de una maquina
// ============================================================
async function listarPorMaquina(req, res) {
  try {
    const { id_maquina } = req.params;
    const [rows] = await pool.query(
      'SELECT * FROM tareas_catalogo WHERE id_maquina = ? ORDER BY codigo ASC',
      [id_maquina]
    );
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar la lista de trabajo', detalle: error.message });
  }
}

// ============================================================
// GET /api/tareas-catalogo/:id/actividades
// Sub-actividades pre-cargadas de un codigo (para autocompletar
// la Hoja de Planificacion cuando el tecnico elige ese codigo)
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
// body: { id_maquina, codigo, nombre, tipo_trabajo, frecuencia,
//         duracion_estimada_min, asignacion_default,
//         actividades: [{ actividad, hh, tiempo_min }] }
// ============================================================
async function crearTarea(req, res) {
  const conn = await pool.getConnection();
  try {
    const {
      id_maquina, codigo, nombre, tipo_trabajo, frecuencia,
      duracion_estimada_min, asignacion_default, actividades,
    } = req.body;

    if (!id_maquina) return res.status(400).json({ error: 'La máquina es obligatoria' });
    if (!nombre || !nombre.trim()) return res.status(400).json({ error: 'El nombre es obligatorio' });
    if (!tipo_trabajo) return res.status(400).json({ error: 'El tipo de trabajo es obligatorio' });

    await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO tareas_catalogo
        (id_maquina, codigo, nombre, tipo_trabajo, frecuencia, duracion_estimada_min, asignacion_default)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id_maquina, codigo || null, nombre.trim(), tipo_trabajo, frecuencia || null,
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
  listarPorMaquina,
  obtenerActividades,
  crearTarea,
  editarTarea,
  eliminarTarea,
};