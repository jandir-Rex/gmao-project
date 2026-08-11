import { useEffect, useState } from 'react';
import api from '../services/api';
import { usePaleta } from '../context/paleta';
import { FileText, X, Loader2, CheckCircle2, ClipboardList, AlertTriangle } from 'lucide-react';

// Uso: <PlanificacionDetalleModal planificacionResumen={pl} onClose={...} onAprobada={(id) => ...} />
export default function PlanificacionDetalleModal({ planificacionResumen, onClose, onAprobada }) {
  const p = usePaleta();
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [errorAprobacion, setErrorAprobacion] = useState(null);
  const [planificacion, setPlanificacion] = useState(null);
  const [chequeo, setChequeo] = useState(null);
  const [tiposResultado, setTiposResultado] = useState([]);
  const [aprobando, setAprobando] = useState(false);

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function cargar() {
    setCargando(true);
    setError(null);
    try {
      const { data: pl } = await api.get(`/planificaciones/${planificacionResumen.id_planificacion}`);
      setPlanificacion(pl);

      const { data: det } = await api.get(`/chequeos/${pl.id_chequeo_origen}/detalle`);
      setChequeo(det.chequeo);
      setTiposResultado(det.tipos_resultado);

      // Cruzamos resultados con items para mostrar hallazgos
      const resultadosPorItem = {};
      det.detalle_existente.forEach((d) => {
        resultadosPorItem[d.id_item] = d;
      });
      const itemsConResultado = det.items.map((it) => ({
        ...it,
        resultado: resultadosPorItem[it.id_item] || null,
      }));
      setChequeo((prev) => ({ ...prev, items: itemsConResultado }));
    } catch {
      setError('No se pudo cargar el detalle.');
    } finally {
      setCargando(false);
    }
  }

  async function aprobar() {
    setAprobando(true);
    setErrorAprobacion(null);
    try {
      await api.put(`/planificaciones/${planificacionResumen.id_planificacion}/estado`, { estado: 'Completada' });
      onAprobada(planificacionResumen.id_planificacion);
    } catch (err) {
      // El backend responde 409 cuando algun repuesto vinculado no tiene
      // stock suficiente; mostramos ese detalle en vez de un error generico.
      if (err.response?.status === 409) {
        setErrorAprobacion({
          mensaje: err.response.data.error,
          detalle: err.response.data.detalle,
          repuestos: err.response.data.repuestos_sin_stock || [],
        });
      } else {
        setErrorAprobacion({ mensaje: err.response?.data?.error || 'No se pudo aprobar la planificación.' });
      }
    } finally {
      setAprobando(false);
    }
  }

  function nombreResultado(idResultado) {
    const t = tiposResultado.find((tr) => tr.id_resultado === idResultado);
    return t ? t.nombre : '—';
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      <div className={`relative ${p.modalFondo} rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto`}>
        <div className={`sticky top-0 ${p.modalFondo} border-b ${p.borde} px-6 py-4 flex items-center justify-between rounded-t-2xl z-10`}>
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-lg ${p.tarjeta} flex items-center justify-center`}>
              <FileText size={15} className={p.textoPrincipal} />
            </div>
            <h2 className={`text-lg font-bold ${p.textoPrincipal}`}>Revisión de planificación</h2>
          </div>
          <button onClick={onClose} className={`${p.textoTerciario} ${p.hoverTexto}`}>
            <X size={20} />
          </button>
        </div>

        {cargando ? (
          <div className={`flex items-center justify-center py-16 ${p.textoTerciario}`}>
            <Loader2 size={22} className="animate-spin" />
          </div>
        ) : error ? (
          <div className="p-6">
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl p-3">{error}</div>
          </div>
        ) : (
          <div className="px-6 py-5 space-y-5">
            {/* Datos generales */}
            <div className={`${p.tarjeta} border ${p.borde} rounded-xl p-4`}>
              <p className={`text-sm font-bold ${p.textoPrincipal}`}>{planificacion.nombre_trabajo}</p>
              <p className={`text-xs ${p.textoTerciario} mt-0.5`}>
                {planificacion.nombre_maquina} · Técnico: {planificacion.nombre_tecnico}
                {planificacion.codigo ? ` · Código: ${planificacion.codigo}` : ''}
              </p>
              <div className="flex gap-4 mt-3 text-xs">
                <span className={p.textoSecundario}>H-H total: <strong className={p.textoPrincipal}>{planificacion.hh_total}</strong></span>
                <span className={p.textoSecundario}>Tiempo: <strong className={p.textoPrincipal}>{planificacion.tiempo_total_min} min</strong></span>
                <span className={p.textoSecundario}>Costo total: <strong className={p.textoPrincipal}>${Number(planificacion.costo_total).toFixed(2)}</strong></span>
              </div>
            </div>

            {/* Hallazgos del chequeo de origen */}
            {chequeo && (
              <div>
                <h3 className={`text-sm font-bold ${p.textoPrincipal} mb-2 flex items-center gap-1.5`}>
                  <ClipboardList size={14} />
                  Hoja de chequeo de origen
                </h3>
                <div className={`${p.tarjeta} border ${p.borde} rounded-xl overflow-hidden`}>
                  {chequeo.items?.map((it) => {
                    const esCorrecto = it.resultado && nombreResultado(it.resultado.id_resultado).toLowerCase() === 'correcto';
                    return (
                      <div key={it.id_item} className={`px-4 py-2.5 border-b ${p.borde} last:border-b-0 flex items-center justify-between gap-3`}>
                        <div className="min-w-0 flex-1">
                          <p className={`text-xs ${p.textoSecundario}`}>{it.componente} — {it.item}</p>
                          {it.resultado?.comentario && (
                            <p className={`text-[11px] ${p.textoTerciario} mt-0.5`}>{it.resultado.comentario}</p>
                          )}
                        </div>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-semibold shrink-0 ${
                            esCorrecto ? 'bg-emerald-500/10 text-emerald-500' : 'bg-orange-500/10 text-orange-500'
                          }`}
                        >
                          {it.resultado ? nombreResultado(it.resultado.id_resultado) : 'Sin marcar'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Actividades */}
            <div>
              <h3 className={`text-sm font-bold ${p.textoPrincipal} mb-2`}>Actividades</h3>
              <div className={`${p.tarjeta} border ${p.borde} rounded-xl overflow-hidden`}>
                {planificacion.actividades?.map((a) => (
                  <div key={a.id_actividad} className={`px-4 py-2.5 border-b ${p.borde} last:border-b-0 flex items-center justify-between gap-3`}>
                    <p className={`text-xs ${p.textoSecundario}`}>{a.orden}. {a.actividad}</p>
                    <span className={`text-[11px] ${p.textoTerciario} shrink-0`}>{a.hh} H-H · {a.tiempo_min} min</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Repuestos */}
            {planificacion.repuestos?.length > 0 && (
              <div>
                <h3 className={`text-sm font-bold ${p.textoPrincipal} mb-2`}>Repuestos</h3>
                <div className={`${p.tarjeta} border ${p.borde} rounded-xl overflow-hidden`}>
                  {planificacion.repuestos.map((r) => {
                    // stock_actual viene del backend solo cuando el repuesto esta
                    // vinculado al almacen (id_repuesto no nulo); si es texto libre, es null.
                    const sinStock = r.id_repuesto && r.stock_actual != null && r.stock_actual < r.cantidad;
                    return (
                      <div key={r.id_planif_repuesto} className={`px-4 py-2.5 border-b ${p.borde} last:border-b-0`}>
                        <div className="flex items-center justify-between gap-3">
                          <p className={`text-xs ${p.textoSecundario}`}>
                            {r.descripcion} {r.id_repuesto ? '· vinculado al almacén' : ''}
                          </p>
                          <span className={`text-[11px] ${p.textoTerciario} shrink-0`}>{r.cantidad} · ${Number(r.costo).toFixed(2)}</span>
                        </div>
                        {sinStock && (
                          <p className="text-[11px] text-orange-500 font-semibold mt-1 flex items-center gap-1">
                            <AlertTriangle size={11} />
                            Stock insuficiente: hay {r.stock_actual}, se pide {r.cantidad}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Personal */}
            {planificacion.personal?.length > 0 && (
              <div>
                <h3 className={`text-sm font-bold ${p.textoPrincipal} mb-2`}>Personal</h3>
                <div className={`${p.tarjeta} border ${p.borde} rounded-xl overflow-hidden`}>
                  {planificacion.personal.map((per) => (
                    <div key={per.id_personal} className={`px-4 py-2.5 border-b ${p.borde} last:border-b-0 flex items-center justify-between gap-3`}>
                      <p className={`text-xs ${p.textoSecundario}`}>{per.rol}</p>
                      <span className={`text-[11px] ${p.textoTerciario} shrink-0`}>{per.horas} h · ${Number(per.costo).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {errorAprobacion && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3">
                <p className="text-red-400 text-sm font-semibold flex items-center gap-1.5">
                  <AlertTriangle size={14} />
                  {errorAprobacion.mensaje}
                </p>
                {errorAprobacion.repuestos?.length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {errorAprobacion.repuestos.map((r) => (
                      <li key={r.id_repuesto} className="text-xs text-red-300">
                        • {r.descripcion}: pide {r.solicitado}, hay {r.disponible} disponible(s)
                      </li>
                    ))}
                  </ul>
                )}
                <p className="text-[11px] text-red-300/80 mt-2">
                  Registra entrada de stock en Almacén o pide al técnico que ajuste la cantidad antes de aprobar.
                </p>
              </div>
            )}

            {planificacion.estado === 'Pendiente' && (
              <button
                onClick={aprobar}
                disabled={aprobando}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-white text-sm font-semibold transition hover:opacity-90 disabled:opacity-60"
                style={{ background: p.botonPrimario }}
              >
                <CheckCircle2 size={16} />
                {aprobando ? 'Aprobando...' : 'Aprobar planificación'}
              </button>
            )}
            {planificacion.estado === 'Completada' && (
              <div className="flex items-center justify-center gap-2 py-2 text-emerald-500 text-sm font-semibold">
                <CheckCircle2 size={16} />
                Planificación aprobada
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}