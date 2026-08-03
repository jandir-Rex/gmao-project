import { useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import AppLayout from '../components/AppLayout';
import TareaCatalogoModal from '../components/TareaCatalogoModal';
import { usePaleta } from '../context/paleta';
import {
  ClipboardList,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Inbox,
  Search,
  X,
  Building2,
  Clock,
  UserCog,
} from 'lucide-react';

const COLOR_FRECUENCIA = {
  Diaria: 'bg-yellow-500/10 text-yellow-500',
  Semanal: 'bg-blue-500/10 text-blue-400',
  Quincenal: 'bg-blue-500/10 text-blue-400',
  Mensual: 'bg-purple-500/10 text-purple-400',
  Anual: 'bg-red-500/10 text-red-400',
  'Según condición': 'bg-orange-500/10 text-orange-400',
};

export default function ListaTrabajosPage() {
  const p = usePaleta();
  const [maquinas, setMaquinas] = useState([]);
  const [buscarMaquina, setBuscarMaquina] = useState('');
  const [maquinaSeleccionada, setMaquinaSeleccionada] = useState(null);

  const [tareas, setTareas] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);
  const [buscarTarea, setBuscarTarea] = useState('');

  const [modalAbierto, setModalAbierto] = useState(false);
  const [tareaEditando, setTareaEditando] = useState(null);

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
    setBuscarTarea('');
    setCargando(true);
    setError(null);
    try {
      const { data } = await api.get(`/tareas-catalogo/maquina/${maquina.id_maquina}`);
      setTareas(data);
    } catch {
      setError('No se pudo cargar la lista de trabajo de esta máquina.');
    } finally {
      setCargando(false);
    }
  }

  function recargar() {
    if (maquinaSeleccionada) seleccionarMaquina(maquinaSeleccionada);
  }

  function abrirCrear() {
    setTareaEditando(null);
    setModalAbierto(true);
  }

  async function abrirEditar(tarea) {
    try {
      const { data } = await api.get(`/tareas-catalogo/${tarea.id_tarea}/actividades`);
      setTareaEditando({ ...data.tarea, actividades: data.actividades });
      setModalAbierto(true);
    } catch {
      setError('No se pudo cargar la tarea para editar.');
    }
  }

  function cerrarModal() {
    setModalAbierto(false);
    setTareaEditando(null);
  }

  function manejarGuardado() {
    cerrarModal();
    recargar();
  }

  async function eliminarTarea(tarea) {
    if (!window.confirm(`¿Eliminar la tarea "${tarea.codigo || tarea.nombre}"?`)) return;
    try {
      await api.delete(`/tareas-catalogo/${tarea.id_tarea}`);
      recargar();
    } catch {
      setError('No se pudo eliminar la tarea.');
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

  const tareasFiltradas = useMemo(() => {
    const texto = buscarTarea.trim().toLowerCase();
    if (!texto) return tareas;
    return tareas.filter((t) => {
      const campos = [t.codigo, t.nombre, t.tipo_trabajo];
      return campos.some((c) => c && c.toLowerCase().includes(texto));
    });
  }, [tareas, buscarTarea]);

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
              <h1 className={`text-lg font-bold ${p.textoPrincipal} leading-tight`}>Lista de Trabajos</h1>
              <p className={`text-xs ${p.textoTerciario}`}>Catálogo de tareas rutinarias por máquina</p>
            </div>
          </div>
          {maquinaSeleccionada && (
            <button
              onClick={abrirCrear}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-sm font-semibold shadow-sm transition hover:opacity-90"
              style={{ background: p.botonPrimario, boxShadow: p.sombraBotonPrimario }}
            >
              <Plus size={16} />
              Nueva tarea
            </button>
          )}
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
                <span className="text-sm">Selecciona una máquina para ver su lista de trabajo</span>
              </div>
            ) : cargando ? (
              <div className={`flex flex-col items-center justify-center py-20 gap-2 ${p.textoTerciario}`}>
                <Loader2 size={22} className="animate-spin" />
              </div>
            ) : (
              <>
                <div className={`${p.tarjeta} border ${p.borde} rounded-2xl p-4 mb-4`}>
                  <p className={`text-sm font-bold ${p.textoPrincipal}`}>{maquinaSeleccionada.nombre}</p>
                  <p className={`text-xs ${p.textoSecundario} mt-0.5`}>
                    Código: {maquinaSeleccionada.id_maquina}
                    {maquinaSeleccionada.nombre_ambiente ? ` · ${maquinaSeleccionada.nombre_ambiente}` : ''}
                  </p>
                  <p className={`text-xs ${p.textoTerciario} mt-2`}>
                    {tareas.length} tarea{tareas.length === 1 ? '' : 's'} en el catálogo
                  </p>
                </div>

                {tareas.length > 0 && (
                  <div className="relative mb-4">
                    <Search size={15} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${p.textoTerciario}`} />
                    <input
                      type="text"
                      value={buscarTarea}
                      onChange={(e) => setBuscarTarea(e.target.value)}
                      placeholder="Filtrar por código o descripción..."
                      className={`w-full pl-10 pr-9 py-2.5 rounded-xl border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} ${p.inputPlaceholder} focus:border-[#7C3AED] outline-none text-sm transition`}
                    />
                    {buscarTarea && (
                      <button
                        onClick={() => setBuscarTarea('')}
                        className={`absolute right-3 top-1/2 -translate-y-1/2 ${p.textoTerciario} ${p.hoverTexto}`}
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>
                )}

                {tareas.length === 0 ? (
                  <div className={`${p.tarjeta} border ${p.borde} rounded-2xl p-8 text-center`}>
                    <ClipboardList size={28} className={`${p.textoTenue} mx-auto mb-3`} />
                    <p className={`text-sm ${p.textoTerciario} mb-3`}>
                      Esta máquina aún no tiene tareas en su lista de trabajo.
                    </p>
                    <button
                      onClick={abrirCrear}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-semibold transition hover:opacity-90"
                      style={{ background: p.botonPrimario }}
                    >
                      <Plus size={14} />
                      Crear la primera tarea
                    </button>
                  </div>
                ) : tareasFiltradas.length === 0 ? (
                  <p className={`text-xs ${p.textoTerciario} ${p.tarjeta} border ${p.borde} rounded-2xl p-6 text-center`}>
                    Sin resultados para "{buscarTarea}".
                  </p>
                ) : (
                  <div className="space-y-2">
                    {tareasFiltradas.map((t) => (
                      <div
                        key={t.id_tarea}
                        className={`${p.tarjeta} border ${p.borde} rounded-2xl px-4 py-3 flex items-center justify-between gap-3`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            {t.codigo && (
                              <span className={`font-mono text-xs font-bold px-2 py-0.5 rounded-md ${p.tarjeta} border ${p.borde} ${p.textoSecundario}`}>
                                {t.codigo}
                              </span>
                            )}
                            {t.frecuencia && (
                              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${COLOR_FRECUENCIA[t.frecuencia] || 'bg-white/10 text-white/50'}`}>
                                {t.frecuencia}
                              </span>
                            )}
                          </div>
                          <p className={`text-sm font-medium ${p.textoPrincipal} mt-1`}>{t.nombre}</p>
                          <div className={`flex items-center gap-3 mt-1 text-[11px] ${p.textoTerciario}`}>
                            <span className="flex items-center gap-1">
                              <Clock size={10} /> {t.duracion_estimada_min ?? '—'} min
                            </span>
                            <span className="flex items-center gap-1">
                              <UserCog size={10} /> {t.asignacion_default}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            onClick={() => abrirEditar(t)}
                            className="text-[#7C3AED] hover:underline"
                            title="Editar"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => eliminarTarea(t)}
                            className="text-red-500 hover:underline"
                            title="Eliminar"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </main>

        {modalAbierto && maquinaSeleccionada && (
          <TareaCatalogoModal
            tarea={tareaEditando}
            maquina={maquinaSeleccionada}
            onClose={cerrarModal}
            onGuardado={manejarGuardado}
          />
        )}
      </div>
    </AppLayout>
  );
}