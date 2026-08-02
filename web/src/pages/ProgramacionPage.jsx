import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import AppLayout from '../components/AppLayout';
import CrearOtModal from '../components/CrearOtModal';
import { usePaleta } from '../context/paleta';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X,
  FileText,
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

export default function ProgramacionPage() {
  const p = usePaleta();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const idPlanificacion = searchParams.get('id_planificacion');

  const hoy = new Date();
  const [mes, setMes] = useState(hoy.getMonth() + 1);
  const [anio, setAnio] = useState(hoy.getFullYear());

  const [diasConOt, setDiasConOt] = useState({});
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const [planificacion, setPlanificacion] = useState(null);
  const [cargandoPlan, setCargandoPlan] = useState(false);

  const [tecnicos, setTecnicos] = useState([]);
  const [modalOtAbierto, setModalOtAbierto] = useState(false);
  const [fechaElegida, setFechaElegida] = useState(null);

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
      const { data } = await api.get('/ot/calendario', { params: { mes, anio } });
      const mapa = {};
      data.forEach((row) => {
        const fecha = row.fecha_programada.split('T')[0];
        mapa[fecha] = { total: row.total_ot, nros: row.nros_ot };
      });
      setDiasConOt(mapa);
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

  function elegirDia(fecha) {
    if (fecha < hoyISO) return; // no se programan dias pasados
    setFechaElegida(fecha);
    setModalOtAbierto(true);
  }

  function cerrarModalOt() {
    setModalOtAbierto(false);
    setFechaElegida(null);
  }

  function otCreada() {
    cerrarModalOt();
    cargarCalendario();
    if (idPlanificacion) {
      limpiarPlanificacion();
      navigate('/programacion', { replace: true });
    }
  }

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
            <div className={`mb-4 rounded-2xl p-4 border ${p.borde}`} style={{ background: 'rgba(124,58,237,0.08)' }}>
              {cargandoPlan ? (
                <div className="flex items-center gap-2">
                  <Loader2 size={16} className="animate-spin text-[#7C3AED]" />
                  <span className={`text-sm ${p.textoSecundario}`}>Cargando planificación...</span>
                </div>
              ) : planificacion ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#7C3AED]/15 flex items-center justify-center shrink-0">
                      <FileText size={16} className="text-[#7C3AED]" />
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

                  return (
                    <button
                      key={celda.fecha}
                      onClick={() => elegirDia(celda.fecha)}
                      disabled={esPasado}
                      className={`min-h-[100px] p-2.5 border-r border-b ${p.borde} text-left transition relative ${
                        esPasado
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