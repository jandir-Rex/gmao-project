import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { obtenerSesion } from '../services/api';
import AppLayout from '../components/AppLayout';
import { usePaleta } from '../context/paleta';
import {
  LayoutDashboard,
  ClipboardList,
  Package,
  AlertTriangle,
  Wrench,
  Plus,
  CheckCircle2,
  Clock,
  Loader2,
  ArrowRight,
  FileText,
  ListChecks,
  CalendarDays,
  BarChart3,
} from 'lucide-react';

const COLOR_ESTADO_MAQUINA = {
  Operativo: { bg: 'bg-emerald-500/10', text: 'text-emerald-500', dot: 'bg-emerald-500' },
  Malogrado: { bg: 'bg-red-500/10', text: 'text-red-500', dot: 'bg-red-500' },
  'En Reparacion': { bg: 'bg-orange-500/10', text: 'text-orange-500', dot: 'bg-orange-500' },
  'Fuera de Servicio': { bg: 'bg-gray-500/10', text: 'text-gray-400', dot: 'bg-gray-400' },
};

const COLOR_ESTADO_OT = {
  Pendiente: '#3B82F6',
  'En Proceso': '#F97316',
  Completada: '#10B981',
  Cancelada: '#6B7280',
};

// Formatea una fecha 'YYYY-MM-DD' (o Date) a algo corto tipo "Lun 5"
function formatoDiaCorto(fechaStr) {
  const fecha = new Date(fechaStr + 'T00:00:00');
  const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  return `${dias[fecha.getDay()]} ${fecha.getDate()}`;
}

export default function AdminDashboardPage() {
  const sesion = obtenerSesion();
  const navigate = useNavigate();
  const p = usePaleta();

  const [ordenes, setOrdenes] = useState([]);
  const [stockBajo, setStockBajo] = useState([]);
  const [maquinas, setMaquinas] = useState([]);
  const [notificaciones, setNotificaciones] = useState([]);
  const [proximosDias, setProximosDias] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    cargarDatos();
  }, []);

  async function cargarDatos() {
    setCargando(true);
    try {
      const hoy = new Date();
      const mes = hoy.getMonth() + 1;
      const anio = hoy.getFullYear();

      const [otRes, stockRes, maquinasRes, notifRes, calendarioRes] = await Promise.all([
        api.get('/ot'),
        api.get('/almacen/bajo-stock'),
        api.get('/maquinas'),
        api.get('/notificaciones'),
        api.get(`/ot/calendario?mes=${mes}&anio=${anio}`),
      ]);
      setOrdenes(otRes.data);
      setStockBajo(stockRes.data);
      setMaquinas(maquinasRes.data);
      setNotificaciones(notifRes.data);

      // Filtra los próximos 7 días (incluyendo hoy) a partir del calendario del mes actual
      const hoyStr = hoy.toISOString().slice(0, 10);
      const limite = new Date(hoy);
      limite.setDate(limite.getDate() + 7);
      const limiteStr = limite.toISOString().slice(0, 10);

      const diasFiltrados = calendarioRes.data
        .filter((d) => {
          const fechaStr = new Date(d.fecha_programada).toISOString().slice(0, 10);
          return fechaStr >= hoyStr && fechaStr <= limiteStr;
        })
        .sort((a, b) => new Date(a.fecha_programada) - new Date(b.fecha_programada));

      setProximosDias(diasFiltrados);
    } catch {
      // los widgets manejan el caso de datos vacios individualmente
    } finally {
      setCargando(false);
    }
  }

  const pendientes = ordenes.filter((o) => o.estado === 'Pendiente');
  const enProceso = ordenes.filter((o) => o.estado === 'En Proceso');
  const completadas = ordenes.filter((o) => o.estado === 'Completada');
  const canceladas = ordenes.filter((o) => o.estado === 'Cancelada');

  const conteoPorEstadoMaquina = maquinas.reduce((acc, m) => {
    acc[m.estado] = (acc[m.estado] || 0) + 1;
    return acc;
  }, {});

  const ultimasOt = [...ordenes].sort((a, b) => b.nro_ot - a.nro_ot).slice(0, 5);

  // Notificaciones activas (no resueltas) por tipo, para los widgets nuevos
  const planificacionesPendientes = notificaciones.filter(
    (n) => n.tipo === 'planificacion_pendiente' && n.resuelto === 0
  );
  const chequeosAtrasados = notificaciones.filter(
    (n) => n.tipo === 'chequeo_pendiente' && n.resuelto === 0
  );

  // Distribucion de OT por estado, para el mini grafico de barras
  const totalOt = ordenes.length;
  const distribucionOt = [
    { estado: 'Pendiente', cantidad: pendientes.length },
    { estado: 'En Proceso', cantidad: enProceso.length },
    { estado: 'Completada', cantidad: completadas.length },
    { estado: 'Cancelada', cantidad: canceladas.length },
  ].filter((d) => d.cantidad > 0);

  return (
    <AppLayout>
      <div className="min-h-screen" style={{ background: p.fondoPagina }}>
        <header className={`relative px-6 py-4 flex items-center justify-between border-b ${p.borde}`}>
          <div className="absolute bottom-0 left-0 w-full h-[2px]" style={{ background: p.lineaAcento }} />
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl ${p.tarjeta} flex items-center justify-center`}>
              <LayoutDashboard size={18} className={p.textoPrincipal} />
            </div>
            <div>
              <h1 className={`text-lg font-bold ${p.textoPrincipal} leading-tight`}>Dashboard</h1>
              <p className={`text-xs ${p.textoTerciario}`}>Hola, {sesion?.nombre}</p>
            </div>
          </div>
          <button
            onClick={() => navigate('/ot')}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-sm font-semibold shadow-sm transition hover:opacity-90"
            style={{ background: p.botonPrimario, boxShadow: p.sombraBotonPrimario }}
          >
            <Plus size={16} />
            Nueva OT
          </button>
        </header>

        <main className="p-6 max-w-6xl mx-auto">
          {cargando ? (
            <div className={`flex flex-col items-center justify-center py-20 gap-2 ${p.textoTerciario}`}>
              <Loader2 size={26} className={`animate-spin ${p.textoPrincipal}`} />
              <span className="text-xs">Cargando panel...</span>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                <TarjetaResumen
                  icono={Clock}
                  color="blue"
                  valor={pendientes.length}
                  etiqueta="OT pendientes"
                  onClick={() => navigate('/ot')}
                />
                <TarjetaResumen
                  icono={Wrench}
                  color="orange"
                  valor={enProceso.length}
                  etiqueta="OT en proceso"
                  onClick={() => navigate('/ot')}
                />
                <TarjetaResumen
                  icono={CheckCircle2}
                  color="emerald"
                  valor={completadas.length}
                  etiqueta="OT completadas"
                  onClick={() => navigate('/ot')}
                />
                <TarjetaResumen
                  icono={AlertTriangle}
                  color="red"
                  valor={stockBajo.length}
                  etiqueta="Repuestos con stock bajo"
                  onClick={() => navigate('/almacen')}
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                <div className={`lg:col-span-2 ${p.tarjeta} border ${p.borde} rounded-2xl p-5`}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <ClipboardList size={17} className={p.textoPrincipal} />
                      <h2 className={`text-sm font-bold ${p.textoPrincipal}`}>Últimas órdenes de trabajo</h2>
                    </div>
                    <button
                      onClick={() => navigate('/ot')}
                      className="flex items-center gap-1 text-xs text-[#7C3AED] hover:underline font-medium"
                    >
                      Ver todas <ArrowRight size={12} />
                    </button>
                  </div>

                  {ultimasOt.length === 0 ? (
                    <p className={`text-xs ${p.textoTerciario} text-center py-8`}>No hay OT registradas todavía.</p>
                  ) : (
                    <div className="space-y-2">
                      {ultimasOt.map((ot) => {
                        const coloresEstado =
                          ot.estado === 'Pendiente'
                            ? { bg: 'bg-blue-500/10', text: 'text-blue-500', dot: 'bg-blue-500' }
                            : ot.estado === 'En Proceso'
                            ? { bg: 'bg-orange-500/10', text: 'text-orange-500', dot: 'bg-orange-500' }
                            : ot.estado === 'Completada'
                            ? { bg: 'bg-emerald-500/10', text: 'text-emerald-500', dot: 'bg-emerald-500' }
                            : { bg: 'bg-gray-500/10', text: 'text-gray-400', dot: 'bg-gray-400' };

                        return (
                          <div
                            key={ot.nro_ot}
                            className={`flex items-center justify-between gap-3 p-3 rounded-xl ${p.hoverFondo} transition`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className={`text-xs font-bold ${p.textoTerciario} shrink-0`}>#{ot.nro_ot}</span>
                              <div className="min-w-0">
                                <p className={`text-sm font-medium ${p.textoPrincipal} truncate`}>{ot.nombre_maquina}</p>
                                <p className={`text-xs ${p.textoTerciario} truncate`}>{ot.nombre_tecnico}</p>
                              </div>
                            </div>
                            <span
                              className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${coloresEstado.bg} ${coloresEstado.text}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${coloresEstado.dot}`} />
                              {ot.estado}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="space-y-6">
                  <div className={`${p.tarjeta} border ${p.borde} rounded-2xl p-5`}>
                    <div className="flex items-center gap-2 mb-4">
                      <Package size={17} className={p.textoPrincipal} />
                      <h2 className={`text-sm font-bold ${p.textoPrincipal}`}>Estado de máquinas</h2>
                    </div>

                    {maquinas.length === 0 ? (
                      <p className={`text-xs ${p.textoTerciario} text-center py-4`}>Sin máquinas registradas.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {Object.entries(conteoPorEstadoMaquina).map(([estado, cantidad]) => {
                          const colores = COLOR_ESTADO_MAQUINA[estado] || {
                            bg: 'bg-gray-500/10',
                            text: 'text-gray-400',
                            dot: 'bg-gray-400',
                          };
                          return (
                            <div key={estado} className="flex items-center justify-between">
                              <span className={`flex items-center gap-2 text-sm ${p.textoSecundario}`}>
                                <span className={`w-2 h-2 rounded-full ${colores.dot}`} />
                                {estado}
                              </span>
                              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${colores.bg} ${colores.text}`}>
                                {cantidad}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div
                    className={`rounded-2xl p-5 ${p.textoPrincipal} border ${p.borde}`}
                    style={{ background: p.fondoSidebar }}
                  >
                    <h2 className="text-sm font-bold mb-3">Accesos rápidos</h2>
                    <div className="space-y-2">
                      <button
                        onClick={() => navigate('/ot')}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-white text-sm font-medium transition hover:opacity-90"
                        style={{ background: p.botonPrimario }}
                      >
                        Gestionar OT <ArrowRight size={14} />
                      </button>
                      <button
                        onClick={() => navigate('/almacen')}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl ${p.tarjeta} ${p.hoverFondo} text-sm font-medium transition`}
                      >
                        Ver almacén <ArrowRight size={14} />
                      </button>
                      <button
                        onClick={() => navigate('/almacen/movimientos')}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl ${p.tarjeta} ${p.hoverFondo} text-sm font-medium transition`}
                      >
                        Reporte de movimientos <ArrowRight size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* --- Segunda fila: planificaciones, chequeos, programacion, grafico OT --- */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className={`${p.tarjeta} border ${p.borde} rounded-2xl p-5`}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <FileText size={16} className={p.textoPrincipal} />
                      <h2 className={`text-sm font-bold ${p.textoPrincipal}`}>Planificaciones</h2>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-purple-500/10 text-purple-500">
                      {planificacionesPendientes.length}
                    </span>
                  </div>
                  {planificacionesPendientes.length === 0 ? (
                    <p className={`text-xs ${p.textoTerciario} text-center py-6`}>Sin pendientes de aprobar.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {planificacionesPendientes.slice(0, 4).map((n) => (
                        <button
                          key={n.id_notificacion}
                          onClick={() => navigate('/planificaciones')}
                          className={`w-full text-left px-2.5 py-2 rounded-lg text-xs ${p.textoSecundario} ${p.hoverFondo} transition truncate`}
                        >
                          {n.mensaje}
                        </button>
                      ))}
                      <button
                        onClick={() => navigate('/planificaciones')}
                        className="w-full text-left px-2.5 py-1.5 text-xs text-[#7C3AED] hover:underline font-medium"
                      >
                        Ver todas →
                      </button>
                    </div>
                  )}
                </div>

                <div className={`${p.tarjeta} border ${p.borde} rounded-2xl p-5`}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <ListChecks size={16} className={p.textoPrincipal} />
                      <h2 className={`text-sm font-bold ${p.textoPrincipal}`}>Chequeos atrasados</h2>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-red-500/10 text-red-500">
                      {chequeosAtrasados.length}
                    </span>
                  </div>
                  {chequeosAtrasados.length === 0 ? (
                    <p className={`text-xs ${p.textoTerciario} text-center py-6`}>Nada atrasado, todo al día.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {chequeosAtrasados.slice(0, 4).map((n) => (
                        <button
                          key={n.id_notificacion}
                          onClick={() => navigate('/checklist')}
                          className={`w-full text-left px-2.5 py-2 rounded-lg text-xs ${p.textoSecundario} ${p.hoverFondo} transition truncate`}
                        >
                          {n.mensaje}
                        </button>
                      ))}
                      <button
                        onClick={() => navigate('/checklist')}
                        className="w-full text-left px-2.5 py-1.5 text-xs text-[#7C3AED] hover:underline font-medium"
                      >
                        Ver todos →
                      </button>
                    </div>
                  )}
                </div>

                <div className={`${p.tarjeta} border ${p.borde} rounded-2xl p-5`}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <CalendarDays size={16} className={p.textoPrincipal} />
                      <h2 className={`text-sm font-bold ${p.textoPrincipal}`}>Próximos 7 días</h2>
                    </div>
                  </div>
                  {proximosDias.length === 0 ? (
                    <p className={`text-xs ${p.textoTerciario} text-center py-6`}>Nada programado esta semana.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {proximosDias.slice(0, 5).map((d) => (
                        <button
                          key={d.fecha_programada}
                          onClick={() => navigate('/programacion')}
                          className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs ${p.hoverFondo} transition`}
                        >
                          <span className={p.textoSecundario}>{formatoDiaCorto(d.fecha_programada)}</span>
                          <span className="px-1.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-500/10 text-blue-500">
                            {d.total_ot} OT
                          </span>
                        </button>
                      ))}
                      <button
                        onClick={() => navigate('/programacion')}
                        className="w-full text-left px-2.5 py-1.5 text-xs text-[#7C3AED] hover:underline font-medium"
                      >
                        Ver calendario →
                      </button>
                    </div>
                  )}
                </div>

                <div className={`${p.tarjeta} border ${p.borde} rounded-2xl p-5`}>
                  <div className="flex items-center gap-2 mb-3">
                    <BarChart3 size={16} className={p.textoPrincipal} />
                    <h2 className={`text-sm font-bold ${p.textoPrincipal}`}>OT por estado</h2>
                  </div>
                  {totalOt === 0 ? (
                    <p className={`text-xs ${p.textoTerciario} text-center py-6`}>Sin datos todavía.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {distribucionOt.map((d) => {
                        const porcentaje = Math.round((d.cantidad / totalOt) * 100);
                        return (
                          <div key={d.estado}>
                            <div className="flex items-center justify-between mb-1">
                              <span className={`text-xs ${p.textoSecundario}`}>{d.estado}</span>
                              <span className={`text-xs font-semibold ${p.textoPrincipal}`}>{d.cantidad}</span>
                            </div>
                            <div className={`h-1.5 rounded-full ${p.tarjeta} overflow-hidden`}>
                              <div
                                className="h-full rounded-full transition-all"
                                style={{
                                  width: `${porcentaje}%`,
                                  background: COLOR_ESTADO_OT[d.estado] || '#6B7280',
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </main>
      </div>
    </AppLayout>
  );
}

function TarjetaResumen({ icono: Icono, color, valor, etiqueta, onClick }) {
  const p = usePaleta();
  const colores = {
    blue: 'bg-blue-500/10 text-blue-500',
    orange: 'bg-orange-500/10 text-orange-500',
    emerald: 'bg-emerald-500/10 text-emerald-500',
    red: 'bg-red-500/10 text-red-500',
  }[color];

  return (
    <button
      onClick={onClick}
      className={`${p.tarjeta} border ${p.borde} rounded-2xl p-4 text-left ${p.hoverFondo} transition`}
    >
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${colores}`}>
        <Icono size={17} />
      </div>
      <p className={`text-2xl font-bold ${p.textoPrincipal}`}>{valor}</p>
      <p className={`text-xs ${p.textoTerciario} mt-0.5`}>{etiqueta}</p>
    </button>
  );
}