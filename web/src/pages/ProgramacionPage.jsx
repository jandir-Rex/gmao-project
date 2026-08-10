import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import AppLayout from '../components/AppLayout';
import CrearOtModal from '../components/CrearOtModal';
import OtDetalleModal from '../components/OtDetalleModal';
import { usePaleta } from '../context/paleta';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X,
  FileText,
  Wrench,
  UserCog,
  Plus,
} from 'lucide-react';

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];
const DIAS_SEMANA = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

function hoyLocalISO() {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60 * 1000);
  return local.toISOString().split('T')[0];
}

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

export default function ProgramacionPage() {
  const p = usePaleta();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const idPlanificacion = searchParams.get('id_planificacion');

  const hoy = new Date();
  const [mes, setMes] = useState(hoy.getMonth() + 1);
  const [anio, setAnio] = useState(hoy.getFullYear());

  const [diasConOt, setDiasConOt] = useState({});
  const [otsDelMes, setOtsDelMes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const [planificacion, setPlanificacion] = useState(null);
  const [cargandoPlan, setCargandoPlan] = useState(false);

  const [tecnicos, setTecnicos] = useState([]);
  const [modalOtAbierto, setModalOtAbierto] = useState(false);
  const [fechaElegida, setFechaElegida] = useState(null);

  // Dia seleccionado que ya tiene OTs: muestra la lista para elegir cual ver
  const [fechaConLista, setFechaConLista] = useState(null);
  const [nroOtDetalle, setNroOtDetalle] = useState(null);

  const hoyISO = hoyLocalISO();

  useEffect(() => {
    cargarCalendario();
    cargarTecnicos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mes, anio]);

  useEffect(() => {
    if (idPlanificacion) cargarPlanificacion(idPlanificacion);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idPlanificacion]);

  async function cargarCalendario() {
    setCargando(true);
    setError(null);
    try {
      const [calRes, listRes] = await Promise.all([
        api.get('/ot/calendario', { params: { mes, anio } }),
        api.get('/ot', { params: { mes, anio } }),
      ]);
      const mapa = {};
      calRes.data.forEach((row) => {
        const fecha = row.fecha_programada.split('T')[0];
        mapa[fecha] = { total: row.total_ot, nros: row.nros_ot };
      });
      setDiasConOt(mapa);
      setOtsDelMes(listRes.data);
    } catch {
      setError('No se pudo cargar el calendario.');
    } finally {
      setCargando(false);
    }
  }

  async function cargarTecnicos() {
    try {
      const { data } = await api.get('/usuarios', { params: { rol: 'Tecnico' } });
      setTecnicos(data);
    } catch {
      // silencioso, el modal avisa si no hay tecnicos
    }
  }

  async function cargarPlanificacion(id) {
    setCargandoPlan(true);
    try {
      const { data } = await api.get(`/planificaciones/${id}`);
      setPlanificacion(data);
    } catch {
      setError('No se pudo cargar la planificación indicada.');
    } finally {
      setCargandoPlan(false);
    }
  }

  function limpiarPlanificacion() {
    setPlanificacion(null);
    searchParams.delete('id_planificacion');
    setSearchParams(searchParams);
  }

  function cambiarMes(delta) {
    let nuevoMes = mes + delta;
    let nuevoAnio = anio;
    if (nuevoMes > 12) {
      nuevoMes = 1;
      nuevoAnio++;
    } else if (nuevoMes < 1) {
      nuevoMes = 12;
      nuevoAnio--;
    }
    setMes(nuevoMes);
    setAnio(nuevoAnio);
  }

  const diasDelMes = useMemo(() => {
    const primerDia = new Date(anio, mes - 1, 1);
    const ultimoDia = new Date(anio, mes, 0);
    const inicioOffset = primerDia.getDay(); // 0=domingo

    const celdas = [];
    for (let i = 0; i < inicioOffset; i++) celdas.push(null);
    for (let d = 1; d <= ultimoDia.getDate(); d++) {
      const fecha = `${anio}-${String(mes).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      celdas.push({ dia: d, fecha });
    }
    return celdas;
  }, [mes, anio]);

  function otsDeFecha(fecha) {
    return otsDelMes.filter((o) => o.fecha_programada?.split('T')[0] === fecha);
  }

  function elegirDia(fecha) {
    const otsEseDia = otsDeFecha(fecha);

    if (otsEseDia.length > 0) {
      // Ya hay OTs ese dia: mostramos la lista para elegir cual ver
      setFechaConLista(fecha);
      return;
    }

    // Sin OTs: solo se puede crear una nueva si es hoy o futuro
    if (fecha < hoyISO) return;
    setFechaElegida(fecha);
    setModalOtAbierto(true);
  }

  function cerrarModalOt() {
    setModalOtAbierto(false);
    setFechaElegida(null);
  }

  function otCreada() {
    cerrarModalOt();
    setFechaConLista(null);
    cargarCalendario();
    if (idPlanificacion) {
      limpiarPlanificacion();
      navigate('/programacion', { replace: true });
    }
  }

  const otsDelDiaSeleccionado = fechaConLista ? otsDeFecha(fechaConLista) : [];

  return (
    <AppLayout>
      <div className="min-h-screen" style={{ background: p.fondoPagina }}>
        <header className={`relative px-6 py-4 flex items-center justify-between border-b ${p.borde}`}>
          <div className="absolute bottom-0 left-0 w-full h-[2px]" style={{ background: p.lineaAcento }} />
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl ${p.tarjeta} flex items-center justify-center`}>
              <Calendar size={18} className={p.textoPrincipal} />
            </div>
            <div>
              <h1 className={`text-lg font-bold ${p.textoPrincipal} leading-tight`}>Programación</h1>
              <p className={`text-xs ${p.textoTerciario}`}>Calendario mensual de órdenes de trabajo</p>
            </div>
          </div>
        </header>

        <main className="p-6 max-w-5xl mx-auto">
          {/* Banner de planificacion en curso */}
          {(idPlanificacion) && (
            <div className={`mb-4 rounded-2xl p-4 border ${p.borde}`} style={{ background: `${p.botonPrimario}14` }}>
              {cargandoPlan ? (
                <div className="flex items-center gap-2">
                  <Loader2 size={16} className="animate-spin" style={{ color: '#2C5282' }} />
                  <span className={`text-sm ${p.textoSecundario}`}>Cargando planificación...</span>
                </div>
              ) : planificacion ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${p.botonPrimario}22` }}>
                      <FileText size={16} style={{ color: '#2C5282' }} />
                    </div>
                    <div>
                      <p className={`text-sm font-semibold ${p.textoPrincipal}`}>
                        Programando: {planificacion.nombre_trabajo}
                      </p>
                      <p className={`text-xs ${p.textoTerciario}`}>
                        {planificacion.nombre_maquina} · Elige un día libre en el calendario
                      </p>
                    </div>
                  </div>
                  <button onClick={limpiarPlanificacion} className={`${p.textoTerciario} ${p.hoverTexto} shrink-0`}>
                    <X size={16} />
                  </button>
                </div>
              ) : null}
            </div>
          )}

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl p-3 mb-4">{error}</div>
          )}

          {/* Navegacion de mes */}
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => cambiarMes(-1)}
              className={`p-2 rounded-xl ${p.tarjeta} border ${p.borde} ${p.textoSecundario} ${p.hoverFondo} ${p.hoverTexto} transition`}
            >
              <ChevronLeft size={18} />
            </button>
            <h2 className={`text-lg font-bold ${p.textoPrincipal}`}>
              {MESES[mes - 1]} {anio}
            </h2>
            <button
              onClick={() => cambiarMes(1)}
              className={`p-2 rounded-xl ${p.tarjeta} border ${p.borde} ${p.textoSecundario} ${p.hoverFondo} ${p.hoverTexto} transition`}
            >
              <ChevronRight size={18} />
            </button>
          </div>

          {/* Calendario grande */}
          <div className={`${p.tarjeta} border ${p.borde} rounded-2xl overflow-hidden`}>
            <div className={`grid grid-cols-7 border-b ${p.borde}`}>
              {DIAS_SEMANA.map((d, i) => (
                <div key={i} className={`py-3 text-center text-xs font-bold uppercase ${p.textoTerciario}`}>
                  {d}
                </div>
              ))}
            </div>

            {cargando ? (
              <div className={`flex items-center justify-center py-24 ${p.textoTerciario}`}>
                <Loader2 size={24} className="animate-spin" />
              </div>
            ) : (
              <div className="grid grid-cols-7">
                {diasDelMes.map((celda, i) => {
                  if (!celda) {
                    return <div key={`vacio-${i}`} className={`min-h-[100px] border-r border-b ${p.borde}`} />;
                  }

                  const info = diasConOt[celda.fecha];
                  const esHoy = celda.fecha === hoyISO;
                  const esPasado = celda.fecha < hoyISO;
                  const tieneOt = Boolean(info);
                  // Los dias pasados solo se deshabilitan si ademas estan libres
                  // (un dia pasado CON ot se puede consultar igual)
                  const deshabilitado = esPasado && !tieneOt;

                  return (
                    <button
                      key={celda.fecha}
                      onClick={() => elegirDia(celda.fecha)}
                      disabled={deshabilitado}
                      className={`min-h-[100px] p-2.5 border-r border-b ${p.borde} text-left transition relative ${
                        deshabilitado
                          ? 'opacity-30 cursor-not-allowed'
                          : `${p.hoverFondo} cursor-pointer`
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-sm font-semibold ${
                            esHoy
                              ? 'w-6 h-6 rounded-full flex items-center justify-center text-white'
                              : p.textoPrincipal
                          }`}
                          style={esHoy ? { background: p.botonPrimario } : undefined}
                        >
                          {celda.dia}
                        </span>
                      </div>

                      {tieneOt && (
                        <div className="mt-2 space-y-1">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              info.total >= 3
                                ? 'bg-red-500/10 text-red-400'
                                : info.total === 2
                                ? 'bg-orange-500/10 text-orange-400'
                                : 'bg-blue-500/10 text-blue-400'
                            }`}
                          >
                            {info.total} OT{info.total > 1 ? 's' : ''}
                          </span>
                        </div>
                      )}

                      {!tieneOt && !esPasado && (
                        <span className="text-[10px] text-emerald-500/70 font-medium mt-2 block">Libre</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Leyenda */}
          <div className="flex items-center gap-4 mt-4 text-xs">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-400" /> <span className={p.textoTerciario}>1 OT</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-400" /> <span className={p.textoTerciario}>2 OT</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-red-400" /> <span className={p.textoTerciario}>3+ OT</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> <span className={p.textoTerciario}>Día libre</span>
            </span>
          </div>
        </main>

        {/* Lista de OTs del dia seleccionado */}
        {fechaConLista && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/50" onClick={() => setFechaConLista(null)} />
            <div className={`relative ${p.modalFondo} rounded-2xl shadow-2xl w-full max-w-md max-h-[85vh] overflow-y-auto`}>
              <div className={`sticky top-0 ${p.modalFondo} border-b ${p.borde} px-6 py-4 flex items-center justify-between rounded-t-2xl z-10`}>
                <div>
                  <h2 className={`text-base font-bold ${p.textoPrincipal}`}>
                    {new Date(fechaConLista + 'T00:00:00').toLocaleDateString('es-PE', {
                      weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
                    })}
                  </h2>
                  <p className={`text-xs ${p.textoTerciario}`}>
                    {otsDelDiaSeleccionado.length} OT{otsDelDiaSeleccionado.length === 1 ? '' : 's'} programada{otsDelDiaSeleccionado.length === 1 ? '' : 's'}
                  </p>
                </div>
                <button onClick={() => setFechaConLista(null)} className={`${p.textoTerciario} ${p.hoverTexto}`}>
                  <X size={20} />
                </button>
              </div>

              <div className="px-6 py-4 space-y-2">
                {otsDelDiaSeleccionado.map((ot) => {
                  const colores = colorEstado(ot.estado);
                  return (
                    <button
                      key={ot.nro_ot}
                      onClick={() => {
                        setNroOtDetalle(ot.nro_ot);
                        setFechaConLista(null);
                      }}
                      className={`w-full text-left ${p.tarjeta} border ${p.borde} rounded-xl p-3 ${p.hoverFondo} transition`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Wrench size={13} className={p.textoTerciario} />
                          <span className={`text-xs font-bold ${p.textoTerciario} shrink-0`}>#{ot.nro_ot}</span>
                          <span className={`text-sm font-semibold ${p.textoPrincipal} truncate`}>{ot.nombre_maquina}</span>
                        </div>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold shrink-0 ${colores.bg} ${colores.text}`}>
                          {ot.estado}
                        </span>
                      </div>
                      <p className={`text-xs ${p.textoSecundario} mt-1 truncate`}>{ot.descripcion_tarea}</p>
                      <p className={`text-[11px] ${p.textoTerciario} mt-1 flex items-center gap-1`}>
                        <UserCog size={10} /> {ot.nombre_tecnico}
                      </p>
                    </button>
                  );
                })}

                {fechaConLista >= hoyISO && (
                  <button
                    onClick={() => {
                      setFechaElegida(fechaConLista);
                      setModalOtAbierto(true);
                      setFechaConLista(null);
                    }}
                    className={`w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl border-2 border-dashed transition ${p.borde} ${p.textoTerciario} hover:opacity-80`}
                  >
                    <Plus size={15} />
                    <span className="text-xs font-semibold">Agregar otra OT este día</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {nroOtDetalle && (
          <OtDetalleModal nroOt={nroOtDetalle} onClose={() => setNroOtDetalle(null)} />
        )}

        {modalOtAbierto && (
          <div className="fixed inset-0 z-50 overflow-y-auto" style={{ background: p.fondoPagina }}>
            <CrearOtModal
              tecnicos={tecnicos}
              fechaInicial={fechaElegida}
              planificacion={planificacion}
              onClose={cerrarModalOt}
              onCreada={otCreada}
            />
          </div>
        )}
      </div>
    </AppLayout>
  );
}