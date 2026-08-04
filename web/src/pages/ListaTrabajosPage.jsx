import { useEffect, useMemo, useState, useRef } from 'react';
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
  Clock,
  UserCog,
  ArrowUp,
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
  const [tareas, setTareas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [buscarTarea, setBuscarTarea] = useState('');

  const [modalAbierto, setModalAbierto] = useState(false);
  const [tareaEditando, setTareaEditando] = useState(null);

  const [mostrarBotonArriba, setMostrarBotonArriba] = useState(false);
  const raizRef = useRef(null);

  useEffect(() => {
    cargarTareas();
  }, []);

  useEffect(() => {
    // El scroll real no ocurre en `window`: AppLayout envuelve el contenido
    // en un div con su propio overflow-y-auto (para que el sidebar quede fijo).
    // Por eso escuchamos el scroll de ese contenedor padre, no el de window.
    const contenedor = raizRef.current?.parentElement;
    if (!contenedor) return;

    function manejarScroll() {
      setMostrarBotonArriba(contenedor.scrollTop > 300);
    }
    contenedor.addEventListener('scroll', manejarScroll);
    return () => contenedor.removeEventListener('scroll', manejarScroll);
  }, []);

  function irArriba() {
    const contenedor = raizRef.current?.parentElement;
    if (contenedor) {
      contenedor.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  async function cargarTareas() {
    setCargando(true);
    setError(null);
    try {
      const { data } = await api.get('/tareas-catalogo');
      setTareas(data);
    } catch {
      setError('No se pudo cargar la lista de trabajo.');
    } finally {
      setCargando(false);
    }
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
    cargarTareas();
  }

  async function eliminarTarea(tarea) {
    if (!window.confirm(`¿Eliminar la tarea "${tarea.codigo || tarea.nombre}"?`)) return;
    try {
      await api.delete(`/tareas-catalogo/${tarea.id_tarea}`);
      cargarTareas();
    } catch {
      setError('No se pudo eliminar la tarea.');
    }
  }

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
      <div ref={raizRef} className="min-h-screen" style={{ background: p.fondoPagina }}>
        <header className={`relative px-6 py-4 flex items-center justify-between border-b ${p.borde}`}>
          <div className="absolute bottom-0 left-0 w-full h-[2px]" style={{ background: p.lineaAcento }} />
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl ${p.tarjeta} flex items-center justify-center`}>
              <ClipboardList size={18} className={p.textoPrincipal} />
            </div>
            <div>
              <h1 className={`text-lg font-bold ${p.textoPrincipal} leading-tight`}>Lista de Trabajos</h1>
              <p className={`text-xs ${p.textoTerciario}`}>Catálogo general de tareas con código</p>
            </div>
          </div>
          <button
            onClick={abrirCrear}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-sm font-semibold shadow-sm transition hover:opacity-90"
            style={{ background: p.botonPrimario, boxShadow: p.sombraBotonPrimario }}
          >
            <Plus size={16} />
            Nueva tarea
          </button>
        </header>

        <main className="p-6 max-w-4xl mx-auto">
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl p-3 mb-4">
              {error}
            </div>
          )}

          {tareas.length > 0 && (
            <div className="relative mb-4">
              <Search size={15} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${p.textoTerciario}`} />
              <input
                type="text"
                value={buscarTarea}
                onChange={(e) => setBuscarTarea(e.target.value)}
                placeholder="Buscar por código o descripción..."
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

          {!cargando && (
            <p className={`text-xs ${p.textoTerciario} mb-3`}>
              {tareasFiltradas.length} tarea{tareasFiltradas.length === 1 ? '' : 's'}
              {buscarTarea && ` · filtrado por "${buscarTarea}"`}
            </p>
          )}

          {cargando ? (
            <div className={`flex flex-col items-center justify-center py-20 gap-2 ${p.textoTerciario}`}>
              <Loader2 size={22} className="animate-spin" />
            </div>
          ) : tareas.length === 0 ? (
            <div className={`${p.tarjeta} border ${p.borde} rounded-2xl p-8 text-center`}>
              <ClipboardList size={28} className={`${p.textoTenue} mx-auto mb-3`} />
              <p className={`text-sm ${p.textoTerciario} mb-3`}>
                Aún no has creado ninguna tarea en la lista de trabajo.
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
        </main>

        {modalAbierto && (
          <TareaCatalogoModal
            tarea={tareaEditando}
            onClose={cerrarModal}
            onGuardado={manejarGuardado}
          />
        )}

        {mostrarBotonArriba && (
          <button
            onClick={irArriba}
            className="fixed bottom-6 right-6 w-11 h-11 rounded-full text-white shadow-lg flex items-center justify-center transition hover:opacity-90 z-40"
            style={{ background: p.botonPrimario, boxShadow: p.sombraBotonPrimario }}
            title="Volver arriba"
          >
            <ArrowUp size={18} />
          </button>
        )}
      </div>
    </AppLayout>
  );
}