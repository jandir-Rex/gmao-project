const pool = require('../config/db');

// ============================================================
// Sincroniza el estado real del negocio contra la tabla de
// notificaciones. Se llama en cada GET (listar/contador) —
// evita depender de un cron externo y nunca se desactualiza.
// ============================================================
async function sincronizar() {
  // --- 1. Stock bajo (solo repuestos/consumibles, no herramientas) ---
  const [bajoStock] = await pool.query(
    'SELECT id_repuesto, descripcion, stock_actual, stock_minimo FROM almacen WHERE stock_actual <= stock_minimo AND es_herramienta = 0'
  );
  const idsBajoStock = bajoStock.map((r) => String(r.id_repuesto));

  for (const r of bajoStock) {
    const [existe] = await pool.query(
      `SELECT id_notificacion FROM notificaciones
       WHERE tipo = 'stock_bajo' AND referencia_id = ? AND resuelto = 0 AND rol_destino = 'Administrador'`,
      [String(r.id_repuesto)]
    );
    if (existe.length === 0) {
      const mensaje = `${r.descripcion}: quedan ${r.stock_actual} (mínimo ${r.stock_minimo})`;
      await pool.query(
        `INSERT INTO notificaciones (tipo, titulo, mensaje, referencia_id, ruta_destino, rol_destino)
         VALUES ('stock_bajo', 'Stock bajo', ?, ?, '/almacen', 'Administrador')`,
        [mensaje, String(r.id_repuesto)]
      );
      await pool.query(
        `INSERT INTO notificaciones (tipo, titulo, mensaje, referencia_id, ruta_destino, rol_destino)
         VALUES ('stock_bajo', 'Stock bajo', ?, ?, '/almacen', 'Almacenero')`,
        [mensaje, String(r.id_repuesto)]
      );
    }
  }
  if (idsBajoStock.length > 0) {
    await pool.query(
      `UPDATE notificaciones SET resuelto = 1
       WHERE tipo = 'stock_bajo' AND resuelto = 0 AND referencia_id NOT IN (?)`,
      [idsBajoStock]
    );
  } else {
    await pool.query(`UPDATE notificaciones SET resuelto = 1 WHERE tipo = 'stock_bajo' AND resuelto = 0`);
  }

  // --- 2. Planificaciones pendientes de aprobar ---
  const [planPendientes] = await pool.query(
    `SELECT pl.id_planificacion, pl.nombre_trabajo, m.nombre AS nombre_maquina
     FROM planificaciones pl JOIN maquinas m ON m.id_maquina = pl.id_maquina
     WHERE pl.estado = 'Pendiente'`
  );
  for (const p of planPendientes) {
    const [existe] = await pool.query(
      `SELECT id_notificacion FROM notificaciones
       WHERE tipo = 'planificacion_pendiente' AND referencia_id = ? AND resuelto = 0`,
      [String(p.id_planificacion)]
    );
    if (existe.length === 0) {
      await pool.query(
        `INSERT INTO notificaciones (tipo, titulo, mensaje, referencia_id, ruta_destino, rol_destino)
         VALUES ('planificacion_pendiente', 'Planificación por aprobar', ?, ?, '/planificaciones', 'Administrador')`,
        [`${p.nombre_trabajo} — ${p.nombre_maquina}`, String(p.id_planificacion)]
      );
    }
  }
  await pool.query(
    `UPDATE notificaciones n
     JOIN planificaciones pl ON pl.id_planificacion = n.referencia_id
     SET n.resuelto = 1
     WHERE n.tipo = 'planificacion_pendiente' AND n.resuelto = 0 AND pl.estado != 'Pendiente'`
  );

  // --- 3. Chequeos atrasados (Pendientes con fecha ya vencida) ---
  const [chequeosAtrasados] = await pool.query(
    `SELECT c.id_chequeo, c.fecha, m.nombre AS nombre_maquina
     FROM chequeos c JOIN maquinas m ON m.id_maquina = c.id_maquina
     WHERE c.estado = 'Pendiente' AND c.fecha < CURDATE()`
  );
  for (const c of chequeosAtrasados) {
    const [existe] = await pool.query(
      `SELECT id_notificacion FROM notificaciones
       WHERE tipo = 'chequeo_pendiente' AND referencia_id = ? AND resuelto = 0`,
      [String(c.id_chequeo)]
    );
    if (existe.length === 0) {
      const fechaStr = new Date(c.fecha).toISOString().slice(0, 10);
      await pool.query(
        `INSERT INTO notificaciones (tipo, titulo, mensaje, referencia_id, ruta_destino, rol_destino)
         VALUES ('chequeo_pendiente', 'Chequeo atrasado', ?, ?, '/checklist', 'Administrador')`,
        [`${c.nombre_maquina} — vencido desde ${fechaStr}`, String(c.id_chequeo)]
      );
    }
  }
  await pool.query(
    `UPDATE notificaciones n
     JOIN chequeos c ON c.id_chequeo = n.referencia_id
     SET n.resuelto = 1
     WHERE n.tipo = 'chequeo_pendiente' AND n.resuelto = 0 AND c.estado != 'Pendiente'`
  );

  // --- 4. Herramientas agotadas (0 disponibles) ---
  const [herramientasAgotadas] = await pool.query(
    `SELECT id_repuesto, descripcion FROM almacen WHERE es_herramienta = 1 AND stock_actual <= 0`
  );
  const idsAgotadas = herramientasAgotadas.map((r) => String(r.id_repuesto));

  for (const h of herramientasAgotadas) {
    const [existe] = await pool.query(
      `SELECT id_notificacion FROM notificaciones
       WHERE tipo = 'herramienta_agotada' AND referencia_id = ? AND resuelto = 0`,
      [String(h.id_repuesto)]
    );
    if (existe.length === 0) {
      await pool.query(
        `INSERT INTO notificaciones (tipo, titulo, mensaje, referencia_id, ruta_destino, rol_destino)
         VALUES ('herramienta_agotada', 'Herramienta agotada', ?, ?, '/almacen', 'Administrador')`,
        [`${h.descripcion}: 0 unidades disponibles (todas prestadas)`, String(h.id_repuesto)]
      );
    }
  }
  if (idsAgotadas.length > 0) {
    await pool.query(
      `UPDATE notificaciones SET resuelto = 1
       WHERE tipo = 'herramienta_agotada' AND resuelto = 0 AND referencia_id NOT IN (?)`,
      [idsAgotadas]
    );
  } else {
    await pool.query(`UPDATE notificaciones SET resuelto = 1 WHERE tipo = 'herramienta_agotada' AND resuelto = 0`);
  }
}

// ============================================================
// GET /api/notificaciones
// ============================================================
async function listar(req, res) {
  try {
    await sincronizar();
    const { rol } = req.user;
    const [rows] = await pool.query(
      `SELECT * FROM notificaciones WHERE rol_destino = ? AND resuelto = 0 ORDER BY leido ASC, created_at DESC LIMIT 50`,
      [rol]
    );
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al listar notificaciones', detalle: error.message });
  }
}

// ============================================================
// GET /api/notificaciones/contador  (liviano, para el polling del badge)
// ============================================================
async function contador(req, res) {
  try {
    await sincronizar();
    const { rol } = req.user;
    const [rows] = await pool.query(
      `SELECT COUNT(*) AS total FROM notificaciones WHERE rol_destino = ? AND leido = 0 AND resuelto = 0`,
      [rol]
    );
    res.json({ total: rows[0].total });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al contar notificaciones', detalle: error.message });
  }
}

async function marcarLeida(req, res) {
  try {
    const { id } = req.params;
    await pool.query('UPDATE notificaciones SET leido = 1 WHERE id_notificacion = ?', [id]);
    res.json({ mensaje: 'Notificación marcada como leída' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al marcar como leída', detalle: error.message });
  }
}

async function marcarTodasLeidas(req, res) {
  try {
    const { rol } = req.user;
    await pool.query('UPDATE notificaciones SET leido = 1 WHERE rol_destino = ? AND leido = 0', [rol]);
    res.json({ mensaje: 'Todas marcadas como leídas' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al marcar todas', detalle: error.message });
  }
}

// Helper para eventos puntuales (usado por ot.controller al completar una OT)
async function crearNotificacionEvento({ tipo, titulo, mensaje, referencia_id, ruta_destino, rol_destino }) {
  await pool.query(
    `INSERT INTO notificaciones (tipo, titulo, mensaje, referencia_id, ruta_destino, rol_destino)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [tipo, titulo, mensaje, referencia_id || null, ruta_destino || null, rol_destino]
  );
}

module.exports = { listar, contador, marcarLeida, marcarTodasLeidas, crearNotificacionEvento };