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
} from 'lucide-react';

const COLOR_ESTADO_MAQUINA = {
  Operativo: { bg: 'bg-emerald-500/10', text: 'text-emerald-500', dot: 'bg-emerald-500' },
  Malogrado: { bg: 'bg-red-500/10', text: 'text-red-500', dot: 'bg-red-500' },
  'En Reparacion': { bg: 'bg-orange-500/10', text: 'text-orange-500', dot: 'bg-orange-500' },
  'Fuera de Servicio': { bg: 'bg-gray-500/10', text: 'text-gray-400', dot: 'bg-gray-400' },
};

export default function AdminDashboardPage() {
  const sesion = obtenerSesion();
  const navigate = useNavigate();
  const p = usePaleta();

  const [ordenes, setOrdenes] = useState([]);
  const [stockBajo, setStockBajo] = useState([]);
  const [maquinas, setMaquinas] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    cargarDatos();
  }, []);

  async function cargarDatos() {
    setCargando(true);
    try {
      const [otRes, stockRes, maquinasRes] = await Promise.all([
        api.get('/ot'),
        api.get('/almacen/bajo-stock'),
        api.get('/maquinas'),
      ]);
      setOrdenes(otRes.data);
      setStockBajo(stockRes.data);
      setMaquinas(maquinasRes.data);
    } catch {
      // los widgets manejan el caso de datos vacios individualmente
    } finally {
      setCargando(false);
    }
  }

  const pendientes = ordenes.filter((o) => o.estado === 'Pendiente');
  const enProceso = ordenes.filter((o) => o.estado === 'En Proceso');
  const completadas = ordenes.filter((o) => o.estado === 'Completada');

  const conteoPorEstadoMaquina = maquinas.reduce((acc, m) => {
    acc[m.estado] = (acc[m.estado] || 0) + 1;
    return acc;
  }, {});

  const ultimasOt = [...ordenes].sort((a, b) => b.nro_ot - a.nro_ot).slice(0, 5);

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

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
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