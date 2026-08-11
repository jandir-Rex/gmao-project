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

// ============================================================
// POST /api/tareas-catalogo/seed
// Carga las tareas estandar del catalogo de mantenimiento electrohidraulico
// y electroneumatico. Idempotente por codigo (UNIQUE): si el codigo ya
// existe, se salta sin error.
// ============================================================
async function seedTareasCatalogo(req, res) {
  const tareas = [
    ['RC-001', 'Limpieza: Mesas de trabajo y área de operación.', 'Limpieza', 'Diaria', 20, 'Operario'],
    ['RC-002', 'Limpieza: Componentes hidráulicos (válvulas, cilindros y electroválvulas).', 'Limpieza', 'Diaria', 15, 'Operario'],
    ['RC-003', 'Limpieza: Mangueras y conexiones hidráulicas.', 'Limpieza', 'Semanal', 30, 'Operario'],
    ['RC-004', 'Limpieza: Motor eléctrico.', 'Limpieza', 'Quincenal', 45, 'Mantenimiento'],
    ['RC-005', 'Limpieza: Tablero eléctrico y componentes eléctricos.', 'Limpieza', 'Quincenal', 60, 'Mantenimiento'],
    ['RC-006', 'Limpieza: Vitrinas, instrumentos y organización de herramientas.', 'Limpieza', 'Mensual', 30, 'Mantenimiento'],
    ['RI-001', 'Inspección visual general del sistema electrohidráulico.', 'Inspección', 'Diaria', 15, 'Operario'],
    ['RI-002', 'Inspección de componentes hidráulicos.', 'Inspección', 'Diaria', 15, 'Operario'],
    ['RI-003', 'Inspección de válvulas hidráulicas.', 'Inspección', 'Semanal', 30, 'Mantenimiento'],
    ['RI-004', 'Inspección de mangueras y organización.', 'Inspección', 'Diaria', 10, 'Operario'],
    ['RA-001', 'Ajuste de válvulas manuales y electroválvulas.', 'Ajuste', 'Semanal', 20, 'Operario'],
    ['RA-004', 'Ajuste de pernos de fijación y soportes.', 'Ajuste', 'Semanal', 30, 'Operario'],
    ['RL-001', 'Lubricación de ruedas, elementos móviles y puntos de giro.', 'Lubricación', 'Mensual', 30, 'Mantenimiento'],
    ['GC-001', 'Reparación de piezas oxidadas y tratamiento anticorrosivo.', 'Reparación', 'Quincenal', 120, 'Mantenimiento'],
    ['RC-4060', 'Limpieza: Mesa de Trabajo', 'Limpieza', 'Diaria', 20, 'Operario'],
    ['RC-4175', 'Reparación (electroneumática): componentes según diagnóstico.', 'Reparación', 'Quincenal', 45, 'Mantenimiento'],
    ['RL-2020', 'Inspección/limpieza: Componentes Neumáticos', 'Lubricación', 'Diaria', 10, 'Operario'],
    ['RA-3010', 'Inspección/limpieza: componentes de ajuste neumático.', 'Ajuste', 'Semanal', 10, 'Operario'],
    ['RA-3020', 'Limpieza: sistema de ajuste neumático.', 'Ajuste', 'Mensual', 30, 'Mantenimiento'],
    ['RI-1001', 'Inspección: sistema electroneumático general.', 'Inspección', 'Diaria', 5, 'Operario'],
    ['RI-1005', 'Inspección / limpieza de ruedas: Lubricación', 'Inspección', 'Semanal', 30, 'Mantenimiento'],
    ['GC-7060', 'Reparación general del módulo electroneumático.', 'Reparación', 'Anual', 960, 'Mantenimiento'],
  ];

  const creadas = [];
  const saltadas = [];

  for (const [codigo, nombre, tipo_trabajo, frecuencia, duracion, asignacion] of tareas) {
    try {
      await pool.query(
        'INSERT INTO tareas_catalogo (codigo, nombre, tipo_trabajo, frecuencia, duracion_estimada_min, asignacion_default) VALUES (?, ?, ?, ?, ?, ?)',
        [codigo, nombre, tipo_trabajo, frecuencia, duracion, asignacion]
      );
      creadas.push(codigo);
    } catch (error) {
      saltadas.push({ codigo, motivo: error.code === 'ER_DUP_ENTRY' ? 'ya existe' : error.message });
    }
  }

  res.json({
    mensaje: `${creadas.length} tareas creadas, ${saltadas.length} saltadas.`,
    creadas,
    saltadas,
  });
}

// ============================================================
// POST /api/tareas-catalogo/fix-enum
// Agrega 'Reparación' al ENUM de tipo_trabajo si todavia no esta.
// Endpoint temporal de mantenimiento, no forma parte del flujo normal.
// ============================================================
async function fixEnumTipoTrabajo(req, res) {
  try {
    await pool.query(
      "ALTER TABLE tareas_catalogo MODIFY COLUMN tipo_trabajo ENUM('Limpieza','Inspección','Ajuste','Lubricación','Reparación') NOT NULL"
    );
    res.json({ mensaje: 'Columna tipo_trabajo actualizada correctamente.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar la columna', detalle: error.message });
  }
}

module.exports = {
  listarTodas,
  obtenerActividades,
  listarActividadesTodas,
  crearTarea,
  editarTarea,
  eliminarTarea,
  seedTareasCatalogo,
  fixEnumTipoTrabajo,
};