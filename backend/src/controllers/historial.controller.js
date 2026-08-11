const pool = require('../config/db');

// ============================================================
// GET /api/historial/:id_maquina
// Historial de OTs completadas de una maquina, con costo acumulado
// ============================================================
async function historialMaquina(req, res) {
  try {
    const { id_maquina } = req.params;

    const [maquinaRows] = await pool.query(
      `SELECT m.*, a.nombre AS nombre_ambiente
       FROM maquinas m
       LEFT JOIN ambientes a ON a.id_ambiente = m.id_ambiente
       WHERE m.id_maquina = ?`,
      [id_maquina]
    );
    if (maquinaRows.length === 0) {
      return res.status(404).json({ error: 'Máquina no encontrada' });
    }

    const [ots] = await pool.query(
      `SELECT
         ot.nro_ot, ot.descripcion_tarea, ot.fecha_termino,
         ot.horas_normales, ot.horas_extra, ot.costos_terceros,
         (SELECT COUNT(*) FROM ot_repuestos otr WHERE otr.nro_ot = ot.nro_ot) AS repuestos_usados,
         COALESCE(
           (SELECT SUM(pr.costo)
            FROM planificaciones pl
            JOIN planificacion_repuestos pr ON pr.id_planificacion = pl.id_planificacion
            WHERE pl.nro_ot = ot.nro_ot),
           0
         ) AS costo_repuestos_plan,
         COALESCE(
           (SELECT SUM(pp.costo)
            FROM planificaciones pl
            JOIN planificacion_personal pp ON pp.id_planificacion = pl.id_planificacion
            WHERE pl.nro_ot = ot.nro_ot),
           0
         ) AS costo_personal_plan,
         (SELECT pl2.hh_total FROM planificaciones pl2 WHERE pl2.nro_ot = ot.nro_ot LIMIT 1) AS hh_total_plan
       FROM ot
       WHERE ot.id_maquina = ? AND ot.estado = 'Completada'
       ORDER BY ot.fecha_termino ASC`,
      [id_maquina]
    );

    let acumulado = 0;
    const historial = ots.map((o) => {
      // Si el tecnico registro horas manuales al completar la OT, se usan esas.
      // Si no (lo mas comun via la app), se cae al hh_total ya definido en la
      // planificacion de origen, para que la columna nunca quede en 0 sin motivo.
      const horasManuales = Number(o.horas_normales || 0) + Number(o.horas_extra || 0);
      const horas = horasManuales > 0 ? horasManuales : Number(o.hh_total_plan || 0);

      const costoRepuestos = Number(o.costo_repuestos_plan || 0);
      const costoPersonalPlan = Number(o.costo_personal_plan || 0);
      const costoTerceros = Number(o.costos_terceros || 0);
      const costoTotal = costoRepuestos + costoPersonalPlan + costoTerceros;
      acumulado += costoTotal;
      return {
        nro_ot: o.nro_ot,
        descripcion_tarea: o.descripcion_tarea,
        fecha_termino: o.fecha_termino,
        horas,
        costo_repuestos: costoRepuestos,
        costo_mano_obra: costoPersonalPlan + costoTerceros,
        costo_total: costoTotal,
        costo_acumulado: acumulado,
        repuestos_usados: o.repuestos_usados,
      };
    });

    res.json({ maquina: maquinaRows[0], historial });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al consultar el historial', detalle: error.message });
  }
}

module.exports = { historialMaquina };