import { useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import AppLayout from '../components/AppLayout';
import { usePaleta } from '../context/paleta';
import {
  History,
  Loader2,
  Inbox,
  Search,
  X,
  Building2,
  Clock,
  DollarSign,
  Package,
} from 'lucide-react';

export default function HistorialPage() {
  const p = usePaleta();
  const [maquinas, setMaquinas] = useState([]);
  const [buscarMaquina, setBuscarMaquina] = useState('');
  const [maquinaSeleccionada, setMaquinaSeleccionada] = useState(null);

  const [historial, setHistorial] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);
  const [buscarOt, setBuscarOt] = useState('');

  useEffect(() => {
    cargarMaquinas();
  }, []);

  async function cargarMaquinas() {
    try {
      const { data } = await api.get('/maquinas');
      setMaquinas(data);
    } catch {
      setError('No se pudieron cargar las máquinas.');
    }
  }

  async function seleccionarMaquina(maquina) {
    setMaquinaSeleccionada(maquina);
    setBuscarOt('');
    setCargando(true);
    setError(null);
    try {
      const { data } = await api.get(`/historial/${maquina.id_maquina}`);
      setHistorial(data.historial);
    } catch {
      setError('No se pudo cargar el historial de esta máquina.');
    } finally {
      setCargando(false);
    }
  }

  const maquinasVisibles = useMemo(() => {
    const texto = buscarMaquina.trim().toLowerCase();
    if (!texto) return maquinas;
    return maquinas.filter((m) => {
      const campos = [m.id_maquina, m.nombre, m.marca, m.modelo, m.nombre_ambiente];
      return campos.some((c) => c && c.toLowerCase().includes(texto));
    });
  }, [maquinas, buscarMaquina]);

  const maquinasPorAmbiente = useMemo(() => {
    const grupos = {};
    for (const m of maquinasVisibles) {
      const clave = m.nombre_ambiente || 'Sin ambiente asignado';
      if (!grupos[clave]) grupos[clave] = [];
      grupos[clave].push(m);
    }
    return grupos;
  }, [maquinasVisibles]);

  const historialFiltrado = useMemo(() => {
    const texto = buscarOt.trim().toLowerCase();
    if (!texto) return historial;
    return historial.filter((h) => {
      const campos = [h.descripcion_tarea, String(h.nro_ot)];
      return campos.some((c) => c && c.toString().toLowerCase().includes(texto));
    });
  }, [historial, buscarOt]);

  const totalHoras = historial.reduce((s, h) => s + h.horas, 0);
  const totalCosto = historial.length > 0 ? historial[historial.length - 1].costo_acumulado : 0;

  return (
    <AppLayout>
      <div className="min-h-screen" style={{ background: p.fondoPagina }}>
        <header className={`relative px-6 py-4 flex items-center gap-3 border-b ${p.borde}`}>
          <div className="absolute bottom-0 left-0 w-full h-[2px]" style={{ background: p.lineaAcento }} />
          <div className={`w-9 h-9 rounded-xl ${p.tarjeta} flex items-center justify-center`}>
            <History size={18} className={p.textoPrincipal} />
          </div>
          <div>
            <h1 className={`text-lg font-bold ${p.textoPrincipal} leading-tight`}>Historial de Mantenimiento</h1>
            <p className={`text-xs ${p.textoTerciario}`}>OTs completadas por máquina</p>
          </div>
        </header>

        <main className="p-6 max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-[280px_1fr] gap-6">
          {/* Columna izquierda: selector de maquina */}
          <div>
            <div className="relative mb-3">
              <Search size={15} className={`absolute left-3 top-1/2 -translate-y-1/2 ${p.textoTerciario}`} />
              <input
                type="text"
                value={buscarMaquina}
                onChange={(e) => setBuscarMaquina(e.target.value)}
                placeholder="Buscar máquina o ambiente..."
                className={`w-full pl-9 pr-8 py-2 rounded-xl border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} ${p.inputPlaceholder} focus:border-[#7C3AED] outline-none text-sm transition`}
              />
              {buscarMaquina && (
                <button
                  onClick={() => setBuscarMaquina('')}
                  className={`absolute right-2.5 top-1/2 -translate-y-1/2 ${p.textoTerciario}`}
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className={`${p.tarjeta} border ${p.borde} rounded-2xl overflow-hidden max-h-[65vh] overflow-y-auto`}>
              {maquinasVisibles.length === 0 && (
                <p className={`text-xs ${p.textoTerciario} p-4 text-center`}>Sin máquinas para mostrar.</p>
              )}
              {Object.entries(maquinasPorAmbiente).map(([ambiente, lista]) => (
                <div key={ambiente}>
                  <div className={`px-4 py-1.5 ${p.tarjeta} sticky top-0 flex items-center gap-1.5`}>
                    <Building2 size={11} className={p.textoTerciario} />
                    <span className={`text-[10px] font-bold uppercase tracking-wide ${p.textoTerciario}`}>
                      {ambiente}
                    </span>
                  </div>
                  {lista.map((m) => {
                    const activa = maquinaSeleccionada?.id_maquina === m.id_maquina;
                    return (
                      <button
                        key={m.id_maquina}
                        onClick={() => seleccionarMaquina(m)}
                        className={`w-full text-left px-4 py-3 border-b ${p.borde} last:border-b-0 transition ${
                          activa ? 'bg-[#7C3AED]/10' : p.hoverFondo
                        }`}
                      >
                        <p className={`text-sm font-semibold ${activa ? 'text-[#7C3AED]' : p.textoPrincipal}`}>
                          {m.nombre}
                        </p>
                        <p className={`text-xs ${p.textoTerciario}`}>{m.id_maquina}</p>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Columna derecha */}
          <div className="min-w-0">
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl p-3 mb-4">
                {error}
              </div>
            )}

            {!maquinaSeleccionada ? (
              <div className={`flex flex-col items-center justify-center py-20 gap-2 ${p.textoTerciario} ${p.tarjeta} border ${p.borde} rounded-2xl`}>
                <Building2 size={28} className={p.textoTenue} />
                <span className="text-sm">Selecciona una máquina para ver su historial</span>
              </div>
            ) : cargando ? (
              <div className={`flex flex-col items-center justify-center py-20 gap-2 ${p.textoTerciario}`}>
                <Loader2 size={22} className="animate-spin" />
              </div>
            ) : (
              <>
                {/* Encabezado tipo Excel */}
                <div className={`${p.tarjeta} border ${p.borde} rounded-2xl p-4 mb-4`}>
                  <p className={`text-sm font-bold ${p.textoPrincipal}`}>
                    N° equipo: {maquinaSeleccionada.id_maquina}
                  </p>
                  <p className={`text-xs ${p.textoSecundario} mt-1`}>
                    Descripción: {maquinaSeleccionada.nombre}
                    {maquinaSeleccionada.marca ? ` · ${maquinaSeleccionada.marca}` : ''}
                    {maquinaSeleccionada.modelo ? ` ${maquinaSeleccionada.modelo}` : ''}
                  </p>
                  <div className="flex flex-wrap gap-4 mt-3 text-xs">
                    <span className={`flex items-center gap-1 ${p.textoTerciario}`}>
                      <Clock size={12} /> {totalHoras.toFixed(1)} h totales
                    </span>
                    <span className={`flex items-center gap-1 ${p.textoTerciario}`}>
                      <DollarSign size={12} /> ${totalCosto.toFixed(2)} acumulado
                    </span>
                    <span className={`flex items-center gap-1 ${p.textoTerciario}`}>
                      <Package size={12} /> {historial.length} OT completada{historial.length === 1 ? '' : 's'}
                    </span>
                  </div>
                </div>

                {/* Buscador en su propio bloque, ancho completo */}
                {historial.length > 0 && (
                  <div className="relative mb-4">
                    <Search size={15} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${p.textoTerciario}`} />
                    <input
                      type="text"
                      value={buscarOt}
                      onChange={(e) => setBuscarOt(e.target.value)}
                      placeholder="Filtrar por número de OT o descripción..."
                      className={`w-full pl-10 pr-9 py-2.5 rounded-xl border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} ${p.inputPlaceholder} focus:border-[#7C3AED] outline-none text-sm transition`}
                    />
                    {buscarOt && (
                      <button
                        onClick={() => setBuscarOt('')}
                        className={`absolute right-3 top-1/2 -translate-y-1/2 ${p.textoTerciario} ${p.hoverTexto}`}
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>
                )}

                {historial.length === 0 ? (
                  <div className={`flex flex-col items-center justify-center py-16 gap-2 ${p.textoTerciario} ${p.tarjeta} border ${p.borde} rounded-2xl`}>
                    <Inbox size={26} className={p.textoTenue} />
                    <span className="text-xs">Esta máquina aún no tiene órdenes de trabajo completadas.</span>
                  </div>
                ) : historialFiltrado.length === 0 ? (
                  <p className={`text-xs ${p.textoTerciario} ${p.tarjeta} border ${p.borde} rounded-2xl p-6 text-center`}>
                    Sin resultados para "{buscarOt}".
                  </p>
                ) : (
                  <div className={`${p.tarjeta} border ${p.borde} rounded-2xl overflow-hidden`}>
                    <table className="w-full text-sm table-fixed">
                      <colgroup>
                        <col className="w-[10%]" />
                        <col className="w-[8%]" />
                        <col className="w-[30%]" />
                        <col className="w-[9%]" />
                        <col className="w-[11%]" />
                        <col className="w-[16%]" />
                        <col className="w-[16%]" />
                      </colgroup>
                      <thead className={`${p.tarjeta} ${p.textoTerciario} text-[10px] uppercase tracking-wide`}>
                        <tr>
                          <th className="px-2.5 py-2.5 text-left">Fecha</th>
                          <th className="px-2.5 py-2.5 text-left">OT</th>
                          <th className="px-2.5 py-2.5 text-left">Descripción</th>
                          <th className="px-2.5 py-2.5 text-right">Horas</th>
                          <th className="px-2.5 py-2.5 text-right">Rep.</th>
                          <th className="px-2.5 py-2.5 text-right">Costo</th>
                          <th className="px-2.5 py-2.5 text-right">Acumulado</th>
                        </tr>
                      </thead>
                      <tbody>
                        {historialFiltrado.map((h) => (
                          <tr key={h.nro_ot} className={`border-t ${p.borde}`}>
                            <td className={`px-2.5 py-2.5 ${p.textoSecundario} whitespace-nowrap`}>
                              {h.fecha_termino ? new Date(h.fecha_termino).toLocaleDateString('es-PE') : '—'}
                            </td>
                            <td className={`px-2.5 py-2.5 ${p.textoTerciario}`}>#{h.nro_ot}</td>
                            <td className={`px-2.5 py-2.5 ${p.textoPrincipal} truncate`} title={h.descripcion_tarea}>
                              {h.descripcion_tarea}
                            </td>
                            <td className={`px-2.5 py-2.5 text-right ${p.textoSecundario}`}>{h.horas.toFixed(1)}</td>
                            <td className={`px-2.5 py-2.5 text-right ${p.textoSecundario}`}>{h.repuestos_usados}</td>
                            <td className="px-2.5 py-2.5 text-right">
                              <p className={`font-semibold ${p.textoPrincipal}`}>${h.costo_total.toFixed(2)}</p>
                              <p className={`text-[10px] ${p.textoTenue}`}>
                                Rep. ${h.costo_repuestos.toFixed(0)} · M.O. ${h.costo_mano_obra.toFixed(0)}
                              </p>
                            </td>
                            <td className={`px-2.5 py-2.5 text-right font-bold ${p.textoPrincipal}`}>
                              ${h.costo_acumulado.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </AppLayout>
  );
}