import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { obtenerSesion } from '../services/api';
import AppLayout from '../components/AppLayout';
import ScrollToTopButton from '../components/ScrollToTopButton';
import { usePaleta } from '../context/paleta';
import {
  Wrench,
  Loader2,
  Inbox,
  Clock,
  UserCog,
  X,
  Package,
  ArrowUpRight,
  ArrowLeft,
} from 'lucide-react';

function diasDesde(fechaIso) {
  if (!fechaIso) return null;
  const inicio = new Date(fechaIso);
  const hoy = new Date();
  const dias = Math.floor((hoy - inicio) / (1000 * 60 * 60 * 24));
  return dias;
}

const CONDICIONES = [
  { valor: 'Buena', color: 'bg-emerald-600 hover:bg-emerald-700', label: 'Buena' },
  { valor: 'Dañada', color: 'bg-orange-600 hover:bg-orange-700', label: 'Dañada' },
  { valor: 'Perdida', color: 'bg-red-600 hover:bg-red-700', label: 'Perdida' },
];

export default function HerramientasPendientesPage() {
  const sesion = obtenerSesion();
  const navigate = useNavigate();
  const p = usePaleta();
  const [pendientes, setPendientes] = useState([]);
  const [resumen, setResumen] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const [itemDevolviendo, setItemDevolviendo] = useState(null);
  const [cantidadDevolver, setCantidadDevolver] = useState('');
  const [condicionSeleccionada, setCondicionSeleccionada] = useState('Buena');
  const [guardando, setGuardando] = useState(false);
  const [errorDevolucion, setErrorDevolucion] = useState(null);

  useEffect(() => {
    cargarTodo();
  }, []);

  async function cargarTodo() {
    setCargando(true);
    setError(null);
    try {
      const [pendientesRes, resumenRes] = await Promise.all([
        api.get('/ot/herramientas-pendientes'),
        api.get('/almacen/herramientas-resumen'),
      ]);
      setPendientes(pendientesRes.data);
      setResumen(resumenRes.data);
    } catch {
      setError('No se pudieron cargar las herramientas.');
    } finally {
      setCargando(false);
    }
  }

  function abrirDevolucion(item) {
    setItemDevolviendo(item);
    setCantidadDevolver(String(item.cantidad_pendiente));
    setCondicionSeleccionada('Buena');
    setErrorDevolucion(null);
  }

  function cerrarDevolucion() {
    setItemDevolviendo(null);
    setErrorDevolucion(null);
  }

  async function confirmarDevolucion() {
    const cantidad = Number(cantidadDevolver);
    if (!cantidad || cantidad <= 0) {
      setErrorDevolucion('Ingresa una cantidad válida');
      return;
    }
    if (cantidad > itemDevolviendo.cantidad_pendiente) {
      setErrorDevolucion(`Máximo ${itemDevolviendo.cantidad_pendiente} unidad(es) pendiente(s)`);
      return;
    }

    setGuardando(true);
    setErrorDevolucion(null);
    try {
      await api.post(
        `/ot/${itemDevolviendo.nro_ot}/repuestos/${itemDevolviendo.id_repuesto}/devolver`,
        {
          cantidad,
          id_usuario: sesion?.id_usuario,
          condicion: condicionSeleccionada,
        }
      );
      cerrarDevolucion();
      cargarTodo();
    } catch (err) {
      setErrorDevolucion(err.response?.data?.error || 'No se pudo registrar la devolución');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <AppLayout>
      <div className="min-h-screen" style={{ background: p.fondoPagina }}>
        <header className={`relative px-6 py-4 border-b ${p.borde}`}>
          <div className="absolute bottom-0 left-0 w-full h-[2px]" style={{ background: p.lineaAcento }} />
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/almacen')}
              className={`w-9 h-9 rounded-xl ${p.tarjeta} border ${p.borde} flex items-center justify-center ${p.textoSecundario} ${p.hoverFondo} ${p.hoverTexto} transition shrink-0`}
            >
              <ArrowLeft size={16} />
            </button>
            <div className="w-9 h-9 rounded-xl bg-orange-500/10 flex items-center justify-center">
              <Wrench size={18} className="text-orange-500" />
            </div>
            <div>
              <h1 className={`text-lg font-bold ${p.textoPrincipal} leading-tight`}>Herramientas</h1>
              <p className={`text-xs ${p.textoTerciario}`}>Disponibilidad y devoluciones pendientes</p>
            </div>
          </div>
        </header>

        <main className="p-6 max-w-5xl mx-auto">
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl p-3 mb-4">
              {error}
            </div>
          )}

          {/* Resumen por herramienta: total / disponibles / prestadas */}
          {!cargando && resumen.length > 0 && (
            <div className={`${p.tarjeta} border ${p.borde} rounded-2xl overflow-hidden mb-6`}>
              <div className={`px-4 py-3 border-b ${p.borde} flex items-center gap-2`}>
                <Package size={15} className={p.textoSecundario} />
                <h2 className={`text-sm font-bold ${p.textoPrincipal}`}>Disponibilidad de herramientas</h2>
              </div>
              <table className="w-full text-sm">
                <thead className={`${p.tarjeta} ${p.textoTerciario} text-xs uppercase tracking-wide text-left`}>
                  <tr>
                    <th className="px-4 py-2.5">Herramienta</th>
                    <th className="px-4 py-2.5 text-right">Disponibles</th>
                    <th className="px-4 py-2.5 text-right">Prestadas</th>
                    <th className="px-4 py-2.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {resumen.map((r) => (
                    <tr key={r.id_repuesto} className={`border-t ${p.borde}`}>
                      <td className={`px-4 py-2.5 font-medium ${p.textoPrincipal}`}>{r.descripcion}</td>
                      <td className="px-4 py-2.5 text-right">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500">
                          {r.disponibles} {r.unidad_medida}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                            r.prestadas > 0 ? 'bg-orange-500/10 text-orange-500' : `${p.tarjeta} ${p.textoTerciario}`
                          }`}
                        >
                          {r.prestadas > 0 && <ArrowUpRight size={11} />}
                          {r.prestadas} {r.unidad_medida}
                        </span>
                      </td>
                      <td className={`px-4 py-2.5 text-right ${p.textoSecundario} font-semibold`}>
                        {r.total} {r.unidad_medida}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-between mb-3">
            <h2 className={`text-sm font-bold ${p.textoPrincipal}`}>Pendientes de devolución</h2>
            {!cargando && (
              <p className={`text-xs ${p.textoTerciario}`}>
                {pendientes.length} pendiente{pendientes.length === 1 ? '' : 's'}
              </p>
            )}
          </div>

          {cargando ? (
            <div className={`flex flex-col items-center justify-center py-16 gap-2 ${p.textoTerciario}`}>
              <Loader2 size={24} className={`animate-spin ${p.textoPrincipal}`} />
              <span className="text-xs">Cargando...</span>
            </div>
          ) : pendientes.length === 0 ? (
            <div className={`flex flex-col items-center justify-center py-16 gap-2 ${p.textoTerciario} ${p.tarjeta} border ${p.borde} rounded-2xl`}>
              <Inbox size={28} className={p.textoTenue} />
              <span className="text-xs">Todas las herramientas están devueltas.</span>
            </div>
          ) : (
            <div className="space-y-3">
              {pendientes.map((item) => {
                const dias = diasDesde(item.fecha_inicio);
                const enEdicion = itemDevolviendo?.nro_ot === item.nro_ot && itemDevolviendo?.id_repuesto === item.id_repuesto;
                const atrasado = dias !== null && dias >= 3;

                return (
                  <div
                    key={`${item.nro_ot}-${item.id_repuesto}`}
                    className={`${p.tarjeta} border ${p.borde} rounded-2xl p-4`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            atrasado ? 'bg-red-500/10' : 'bg-orange-500/10'
                          }`}
                        >
                          <Wrench size={16} className={atrasado ? 'text-red-500' : 'text-orange-500'} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`font-semibold ${p.textoPrincipal}`}>{item.descripcion_herramienta}</span>
                            <span className={`text-[11px] px-2 py-0.5 rounded-full ${p.tarjeta} ${p.textoTerciario}`}>
                              OT #{item.nro_ot}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                atrasado ? 'bg-red-500/10 text-red-500' : 'bg-blue-500/10 text-blue-500'
                              }`}
                            >
                              <Clock size={10} />
                              {dias === 0 ? 'Hoy' : `${dias} día${dias === 1 ? '' : 's'}`}
                            </span>
                          </div>
                          <p className={`text-sm ${p.textoSecundario} mt-1`}>{item.nombre_maquina}</p>
                          <div className={`flex items-center gap-4 mt-2 text-xs ${p.textoTerciario}`}>
                            <span className="flex items-center gap-1">
                              <UserCog size={12} />
                              {item.nombre_tecnico}
                            </span>
                            <span>
                              Pendiente: <strong className={p.textoSecundario}>{item.cantidad_pendiente} {item.unidad_medida}</strong>
                            </span>
                          </div>
                        </div>
                      </div>

                      {!enEdicion && (
                        <button
                          onClick={() => abrirDevolucion(item)}
                          className="shrink-0 px-3 py-2 rounded-lg text-white text-xs font-semibold transition hover:opacity-90"
                          style={{ background: p.botonPrimario }}
                        >
                          Registrar devolución
                        </button>
                      )}
                    </div>

                    {enEdicion && (
                      <div className={`mt-3 pt-3 border-t ${p.borde} space-y-3`}>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className={`block text-xs font-medium ${p.textoSecundario} mb-1`}>Cantidad</label>
                            <input
                              type="number"
                              min="1"
                              max={item.cantidad_pendiente}
                              value={cantidadDevolver}
                              onChange={(e) => setCantidadDevolver(e.target.value)}
                              className={`w-full px-3 py-2 rounded-lg border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} focus:border-[#7C3AED] outline-none text-sm`}
                            />
                          </div>
                          <div>
                            <label className={`block text-xs font-medium ${p.textoSecundario} mb-1`}>Condición</label>
                            <div className="flex gap-1.5">
                              {CONDICIONES.map((c) => (
                                <button
                                  key={c.valor}
                                  type="button"
                                  onClick={() => setCondicionSeleccionada(c.valor)}
                                  className={`flex-1 py-2 rounded-lg text-xs font-semibold transition ${
                                    condicionSeleccionada === c.valor
                                      ? `${c.color} text-white`
                                      : `${p.tarjeta} ${p.textoTerciario} ${p.hoverFondo}`
                                  }`}
                                >
                                  {c.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        {errorDevolucion && <p className="text-xs text-red-400">{errorDevolucion}</p>}

                        <div className="flex gap-2">
                          <button
                            onClick={cerrarDevolucion}
                            className={`p-2 rounded-lg ${p.textoTerciario} ${p.hoverFondo} ${p.hoverTexto} transition`}
                          >
                            <X size={16} />
                          </button>
                          <button
                            onClick={confirmarDevolucion}
                            disabled={guardando}
                            className="flex-1 py-2 rounded-lg text-white text-sm font-semibold transition disabled:opacity-60 hover:opacity-90"
                            style={{ background: p.botonPrimario }}
                          >
                            {guardando ? 'Guardando...' : 'Confirmar devolución'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>

      <ScrollToTopButton />
    </AppLayout>
  );
}