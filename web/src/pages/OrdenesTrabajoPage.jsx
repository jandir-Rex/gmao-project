import { useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import AppLayout from '../components/AppLayout';
import CrearOtModal from '../components/CrearOtModal';
import { usePaleta } from '../context/paleta';
import {
  ClipboardList,
  Plus,
  Loader2,
  Inbox,
  Wrench,
  UserCog,
  Calendar,
  X,
} from 'lucide-react';

const FILTROS = ['Todas', 'Pendiente', 'En Proceso', 'Completada', 'Cancelada'];

function colorEstado(estado) {
  switch (estado) {
    case 'Pendiente':
      return { bg: 'bg-blue-500/10', text: 'text-blue-500', dot: 'bg-blue-500' };
    case 'En Proceso':
      return { bg: 'bg-orange-500/10', text: 'text-orange-500', dot: 'bg-orange-500' };
    case 'Completada':
      return { bg: 'bg-emerald-500/10', text: 'text-emerald-500', dot: 'bg-emerald-500' };
    case 'Cancelada':
      return { bg: 'bg-gray-500/10', text: 'text-gray-400', dot: 'bg-gray-400' };
    default:
      return { bg: 'bg-gray-500/10', text: 'text-gray-400', dot: 'bg-gray-400' };
  }
}

function formatearFecha(fechaStr) {
  if (!fechaStr) return '—';
  const f = new Date(fechaStr);
  return f.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function OrdenesTrabajoPage() {
  const p = usePaleta();
  const [ordenes, setOrdenes] = useState([]);
  const [tecnicos, setTecnicos] = useState([]);
  const [filtro, setFiltro] = useState('Todas');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const [vistaCrearActiva, setVistaCrearActiva] = useState(false);

  const [reasignandoId, setReasignandoId] = useState(null);
  const [nuevoTecnico, setNuevoTecnico] = useState('');
  const [guardandoReasignacion, setGuardandoReasignacion] = useState(false);
  const [errorReasignacion, setErrorReasignacion] = useState(null);

  useEffect(() => {
    cargarOrdenes();
    cargarTecnicos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtro]);

  async function cargarOrdenes() {
    setCargando(true);
    setError(null);
    try {
      const params = filtro !== 'Todas' ? { estado: filtro } : {};
      const { data } = await api.get('/ot', { params });
      setOrdenes(data);
    } catch {
      setError('No se pudieron cargar las órdenes de trabajo.');
    } finally {
      setCargando(false);
    }
  }

  async function cargarTecnicos() {
    try {
      const { data } = await api.get('/usuarios', { params: { rol: 'Tecnico' } });
      setTecnicos(data);
    } catch {
      // silencioso: si falla, el formulario de crear igual avisa que no hay tecnicos
    }
  }

  function abrirReasignar(ot) {
    setReasignandoId(ot.nro_ot);
    setNuevoTecnico(String(ot.id_tecnico));
    setErrorReasignacion(null);
  }

  function cerrarReasignar() {
    setReasignandoId(null);
    setNuevoTecnico('');
    setErrorReasignacion(null);
  }

  async function confirmarReasignacion(nro_ot) {
    if (!nuevoTecnico) return;
    setGuardandoReasignacion(true);
    setErrorReasignacion(null);
    try {
      await api.put(`/ot/${nro_ot}/reasignar`, { id_tecnico: Number(nuevoTecnico) });
      cerrarReasignar();
      cargarOrdenes();
    } catch (err) {
      setErrorReasignacion(err.response?.data?.error || 'No se pudo reasignar la OT');
    } finally {
      setGuardandoReasignacion(false);
    }
  }

  const resumen = useMemo(() => {
    return {
      pendientes: ordenes.filter((o) => o.estado === 'Pendiente').length,
      enProceso: ordenes.filter((o) => o.estado === 'En Proceso').length,
      completadas: ordenes.filter((o) => o.estado === 'Completada').length,
    };
  }, [ordenes]);

  // --- Vista: formulario de creación (reemplaza la lista, sidebar se mantiene) ---
  if (vistaCrearActiva) {
    return (
      <AppLayout>
        <CrearOtModal
          tecnicos={tecnicos}
          onClose={() => setVistaCrearActiva(false)}
          onCreada={() => {
            setVistaCrearActiva(false);
            cargarOrdenes();
          }}
        />
      </AppLayout>
    );
  }

  // --- Vista: lista de OT ---
  return (
    <AppLayout>
      <div className="min-h-screen" style={{ background: p.fondoPagina }}>
        <header className={`relative px-6 py-4 flex items-center justify-between border-b ${p.borde}`}>
          <div className="absolute bottom-0 left-0 w-full h-[2px]" style={{ background: p.lineaAcento }} />
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl ${p.tarjeta} flex items-center justify-center`}>
              <ClipboardList size={18} className={p.textoPrincipal} />
            </div>
            <div>
              <h1 className={`text-lg font-bold ${p.textoPrincipal} leading-tight`}>Órdenes de trabajo</h1>
              <p className={`text-xs ${p.textoTerciario}`}>Asignación y seguimiento de OT</p>
            </div>
          </div>
          <button
            onClick={() => setVistaCrearActiva(true)}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-sm font-semibold shadow-sm transition hover:opacity-90"
            style={{ background: p.botonPrimario, boxShadow: p.sombraBotonPrimario }}
          >
            <Plus size={16} />
            Nueva OT
          </button>
        </header>

        <main className="p-6 max-w-6xl mx-auto">
          {/* Resumen */}
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className={`${p.tarjeta} border ${p.borde} rounded-xl p-4`}>
              <p className={`text-xs ${p.textoTerciario} mb-1`}>Pendientes</p>
              <p className="text-2xl font-bold text-blue-500">{resumen.pendientes}</p>
            </div>
            <div className={`${p.tarjeta} border ${p.borde} rounded-xl p-4`}>
              <p className={`text-xs ${p.textoTerciario} mb-1`}>En proceso</p>
              <p className="text-2xl font-bold text-orange-500">{resumen.enProceso}</p>
            </div>
            <div className={`${p.tarjeta} border ${p.borde} rounded-xl p-4`}>
              <p className={`text-xs ${p.textoTerciario} mb-1`}>Completadas</p>
              <p className="text-2xl font-bold text-emerald-500">{resumen.completadas}</p>
            </div>
          </div>

          {/* Filtros por estado */}
          <div className="flex flex-wrap gap-2 mb-4">
            {FILTROS.map((f) => {
              const activo = filtro === f;
              return (
                <button
                  key={f}
                  onClick={() => setFiltro(f)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                    activo
                      ? 'text-white'
                      : `${p.tarjeta} border ${p.borde} ${p.textoSecundario} ${p.hoverFondo} ${p.hoverTexto}`
                  }`}
                  style={activo ? { background: p.botonPrimario } : undefined}
                >
                  {f}
                </button>
              );
            })}
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl p-3 mb-4">
              {error}
            </div>
          )}

          {/* Listado */}
          {cargando ? (
            <div className={`flex flex-col items-center justify-center py-16 gap-2 ${p.textoTerciario}`}>
              <Loader2 size={24} className={`animate-spin ${p.textoPrincipal}`} />
              <span className="text-xs">Cargando órdenes de trabajo...</span>
            </div>
          ) : ordenes.length === 0 ? (
            <div className={`flex flex-col items-center justify-center py-16 gap-2 ${p.textoTerciario} ${p.tarjeta} border ${p.borde} rounded-2xl`}>
              <Inbox size={28} className={p.textoTenue} />
              <span className="text-xs">
                {filtro === 'Todas' ? 'No hay órdenes de trabajo registradas.' : `No hay OT en estado "${filtro}".`}
              </span>
            </div>
          ) : (
            <div className="space-y-3">
              {ordenes.map((ot) => {
                const colores = colorEstado(ot.estado);
                const puedeReasignar = ot.estado === 'Pendiente';
                const enEdicion = reasignandoId === ot.nro_ot;

                return (
                  <div
                    key={ot.nro_ot}
                    className={`${p.tarjeta} border ${p.borde} rounded-2xl p-4 ${p.tarjetaHover} transition`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div className={`w-10 h-10 rounded-xl ${p.tarjeta} flex items-center justify-center shrink-0`}>
                          <Wrench size={16} className={p.textoPrincipal} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`text-xs font-bold ${p.textoTerciario}`}>#{ot.nro_ot}</span>
                            <span className={`font-semibold ${p.textoPrincipal} truncate`}>{ot.nombre_maquina}</span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${colores.bg} ${colores.text}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${colores.dot}`} />
                              {ot.estado}
                            </span>
                            <span className={`text-[11px] px-2 py-0.5 rounded-full ${p.tarjeta} ${p.textoTerciario}`}>
                              {ot.tipo_ot}
                            </span>
                          </div>
                          <p className={`text-sm ${p.textoSecundario} mt-1 truncate`}>{ot.descripcion_tarea}</p>

                          <div className={`flex items-center gap-4 mt-2 text-xs ${p.textoTerciario}`}>
                            <span className="flex items-center gap-1">
                              <UserCog size={12} />
                              {ot.nombre_tecnico}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar size={12} />
                              {formatearFecha(ot.fecha_programada)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {puedeReasignar && !enEdicion && (
                        <button
                          onClick={() => abrirReasignar(ot)}
                          className="shrink-0 text-xs font-medium text-[#7C3AED] hover:underline whitespace-nowrap"
                        >
                          Reasignar
                        </button>
                      )}
                    </div>

                    {enEdicion && (
                      <div className={`mt-3 pt-3 border-t ${p.borde} flex flex-wrap items-center gap-2`}>
                        <select
                          value={nuevoTecnico}
                          onChange={(e) => setNuevoTecnico(e.target.value)}
                          className={`px-3 py-2 rounded-lg border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} focus:border-[#7C3AED] outline-none text-sm`}
                        >
                          {tecnicos.map((t) => (
                            <option key={t.id_usuario} value={t.id_usuario} className={p.optionBg}>
                              {t.nombre}
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() => confirmarReasignacion(ot.nro_ot)}
                          disabled={guardandoReasignacion}
                          className="px-3 py-2 rounded-lg disabled:opacity-60 text-white text-xs font-semibold transition hover:opacity-90"
                          style={{ background: p.botonPrimario }}
                        >
                          {guardandoReasignacion ? 'Guardando...' : 'Confirmar'}
                        </button>
                        <button
                          onClick={cerrarReasignar}
                          className={`p-2 rounded-lg ${p.textoTerciario} ${p.hoverFondo} ${p.hoverTexto} transition`}
                        >
                          <X size={14} />
                        </button>
                        {errorReasignacion && (
                          <p className="text-xs text-red-400 w-full">{errorReasignacion}</p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </AppLayout>
  );
}