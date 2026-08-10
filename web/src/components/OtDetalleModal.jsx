import { useEffect, useState } from 'react';
import api from '../services/api';
import { usePaleta } from '../context/paleta';
import { Wrench, X, Loader2, UserCog, Calendar, Package, ListChecks } from 'lucide-react';

function colorEstado(estado) {
  switch (estado) {
    case 'Pendiente':
      return { bg: 'bg-blue-500/10', text: 'text-blue-500' };
    case 'En Proceso':
      return { bg: 'bg-orange-500/10', text: 'text-orange-500' };
    case 'Completada':
      return { bg: 'bg-emerald-500/10', text: 'text-emerald-500' };
    case 'Cancelada':
      return { bg: 'bg-gray-500/10', text: 'text-gray-400' };
    default:
      return { bg: 'bg-gray-500/10', text: 'text-gray-400' };
  }
}

function formatearFecha(fechaStr) {
  if (!fechaStr) return '—';
  const f = new Date(fechaStr);
  return f.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
}

// Uso: <OtDetalleModal nroOt={1} onClose={...} />
export default function OtDetalleModal({ nroOt, onClose }) {
  const p = usePaleta();
  const [ot, setOt] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nroOt]);

  async function cargar() {
    setCargando(true);
    setError(null);
    try {
      const { data } = await api.get(`/ot/${nroOt}`);
      setOt(data);
    } catch {
      setError('No se pudo cargar el detalle de la OT.');
    } finally {
      setCargando(false);
    }
  }

  const colores = ot ? colorEstado(ot.estado) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      <div className={`relative ${p.modalFondo} rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto`}>
        <div className={`sticky top-0 ${p.modalFondo} border-b ${p.borde} px-6 py-4 flex items-center justify-between rounded-t-2xl z-10`}>
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-lg ${p.tarjeta} flex items-center justify-center`}>
              <Wrench size={15} className={p.textoPrincipal} />
            </div>
            <h2 className={`text-lg font-bold ${p.textoPrincipal}`}>
              OT #{nroOt}
            </h2>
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
            {/* Cabecera */}
            <div className={`${p.tarjeta} border ${p.borde} rounded-xl p-4`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className={`text-sm font-bold ${p.textoPrincipal}`}>{ot.nombre_maquina}</p>
                  <p className={`text-xs ${p.textoTerciario} mt-0.5`}>{ot.id_maquina}</p>
                </div>
                <span className={`text-xs px-3 py-1 rounded-full font-semibold shrink-0 ${colores.bg} ${colores.text}`}>
                  {ot.estado}
                </span>
              </div>
              <p className={`text-sm ${p.textoSecundario} mt-3`}>{ot.descripcion_tarea}</p>

              <div className={`flex flex-wrap gap-4 mt-3 text-xs ${p.textoTerciario}`}>
                <span className="flex items-center gap-1">
                  <UserCog size={12} /> {ot.nombre_tecnico}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar size={12} /> {formatearFecha(ot.fecha_programada)}
                </span>
                {ot.tipo_ot && <span>Tipo: {ot.tipo_ot}</span>}
                {ot.tipo_falla && <span>Falla: {ot.tipo_falla}</span>}
                {ot.criticidad && <span>Criticidad: {ot.criticidad}</span>}
                {ot.duracion_estimada_min && <span>{ot.duracion_estimada_min} min estimados</span>}
              </div>

              {(ot.solicitado_por || ot.autorizado_por) && (
                <div className={`flex flex-wrap gap-4 mt-2 text-xs ${p.textoTerciario} pt-2 border-t ${p.borde}`}>
                  {ot.solicitado_por && <span>Solicitado por: {ot.solicitado_por}</span>}
                  {ot.autorizado_por && <span>Autorizado por: {ot.autorizado_por}</span>}
                </div>
              )}
            </div>

            {/* Operaciones */}
            <div>
              <h3 className={`text-sm font-bold ${p.textoPrincipal} mb-2 flex items-center gap-1.5`}>
                <ListChecks size={14} />
                Operaciones
              </h3>
              {ot.operaciones?.length > 0 ? (
                <div className={`${p.tarjeta} border ${p.borde} rounded-xl overflow-hidden`}>
                  {ot.operaciones.map((o) => (
                    <div key={o.id_operacion} className={`px-4 py-2.5 border-b ${p.borde} last:border-b-0`}>
                      <p className={`text-xs font-medium ${p.textoPrincipal}`}>{o.orden}. {o.operacion}</p>
                      {(o.herramientas || o.repuestos || o.observaciones) && (
                        <div className={`flex flex-wrap gap-3 mt-1 text-[11px] ${p.textoTerciario}`}>
                          {o.herramientas && <span>Herr: {o.herramientas}</span>}
                          {o.repuestos && <span>Rep: {o.repuestos}</span>}
                          {o.observaciones && <span>Obs: {o.observaciones}</span>}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className={`text-xs ${p.textoTerciario} ${p.tarjeta} border ${p.borde} rounded-xl p-3 text-center`}>
                  Sin operaciones registradas.
                </p>
              )}
            </div>

            {/* Personal */}
            <div>
              <h3 className={`text-sm font-bold ${p.textoPrincipal} mb-2 flex items-center gap-1.5`}>
                <UserCog size={14} />
                Personal
              </h3>
              {ot.personal?.length > 0 ? (
                <div className={`${p.tarjeta} border ${p.borde} rounded-xl overflow-hidden`}>
                  {ot.personal.map((per) => (
                    <div key={per.id_personal} className={`px-4 py-2.5 border-b ${p.borde} last:border-b-0 flex items-center justify-between gap-3`}>
                      <p className={`text-xs ${p.textoSecundario}`}>{per.nombre}</p>
                      <span className={`text-[11px] ${p.textoTerciario} shrink-0`}>
                        {per.hrs_normales} h norm · {per.hrs_extra} h extra
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className={`text-xs ${p.textoTerciario} ${p.tarjeta} border ${p.borde} rounded-xl p-3 text-center`}>
                  Sin personal registrado.
                </p>
              )}
            </div>

            {/* Repuestos */}
            <div>
              <h3 className={`text-sm font-bold ${p.textoPrincipal} mb-2 flex items-center gap-1.5`}>
                <Package size={14} />
                Suministros
              </h3>
              {ot.repuestos?.length > 0 ? (
                <div className={`${p.tarjeta} border ${p.borde} rounded-xl overflow-hidden`}>
                  {ot.repuestos.map((r, i) => (
                    <div key={i} className={`px-4 py-2.5 border-b ${p.borde} last:border-b-0 flex items-center justify-between gap-3`}>
                      <p className={`text-xs ${p.textoSecundario}`}>{r.descripcion || 'Repuesto sin descripción'}</p>
                      <span className={`text-[11px] ${p.textoTerciario} shrink-0`}>
                        Est: {r.cantidad_estimada ?? 0} · Real: {r.cantidad_usada ?? 0}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className={`text-xs ${p.textoTerciario} ${p.tarjeta} border ${p.borde} rounded-xl p-3 text-center`}>
                  Sin suministros registrados.
                </p>
              )}
            </div>

            {ot.observaciones && (
              <div>
                <h3 className={`text-sm font-bold ${p.textoPrincipal} mb-2`}>Observaciones</h3>
                <p className={`text-xs ${p.textoSecundario} ${p.tarjeta} border ${p.borde} rounded-xl p-3`}>
                  {ot.observaciones}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}