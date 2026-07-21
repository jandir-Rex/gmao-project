import { useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import AppLayout from '../components/AppLayout';
import ChecklistItemModal from '../components/ChecklistItemModal';
import AsignarChequeoModal from '../components/AsignarChequeoModal';
import { usePaleta } from '../context/paleta';
import {
  ListChecks,
  Plus,
  Pencil,
  Loader2,
  Inbox,
  Search,
  X,
  Building2,
  Wrench,
  UserCog,
  Calendar,
} from 'lucide-react';

export default function ChecklistItemsPage() {
  const p = usePaleta();
  const [maquinas, setMaquinas] = useState([]);
  const [buscarMaquina, setBuscarMaquina] = useState('');
  const [maquinaSeleccionada, setMaquinaSeleccionada] = useState(null);

  const [items, setItems] = useState([]);
  const [cargandoItems, setCargandoItems] = useState(false);
  const [error, setError] = useState(null);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [grupoEditando, setGrupoEditando] = useState([]);
  const [modalAsignarAbierto, setModalAsignarAbierto] = useState(false);
  const [chequeosAsignados, setChequeosAsignados] = useState([]);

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
    setCargandoItems(true);
    setError(null);
    try {
      const [itemsRes, chequeosRes] = await Promise.all([
        api.get(`/checklist-items/maquina/${maquina.id_maquina}`),
        api.get(`/chequeos/maquina/${maquina.id_maquina}`),
      ]);
      setItems(itemsRes.data);
      setChequeosAsignados(chequeosRes.data);
    } catch {
      setError('No se pudieron cargar los ítems del checklist.');
    } finally {
      setCargandoItems(false);
    }
  }

  function recargarItems() {
    if (maquinaSeleccionada) seleccionarMaquina(maquinaSeleccionada);
  }

  function abrirCrear() {
    setGrupoEditando([]);
    setModalAbierto(true);
  }

  function abrirEditarGrupo(componente) {
    setGrupoEditando(itemsAgrupados[componente] || []);
    setModalAbierto(true);
  }

  function cerrarModal() {
    setModalAbierto(false);
    setGrupoEditando([]);
  }

  function manejarGuardado() {
    cerrarModal();
    recargarItems();
  }

  async function alternarActivo(item) {
    try {
      await api.put(`/checklist-items/${item.id_item}/activo`, { activo: !item.activo });
      recargarItems();
    } catch {
      setError('No se pudo cambiar el estado del ítem.');
    }
  }

  const maquinasVisibles = useMemo(() => {
    const texto = buscarMaquina.trim().toLowerCase();
    if (!texto) return maquinas;
    return maquinas.filter((m) => {
      const campos = [m.id_maquina, m.nombre, m.marca, m.modelo];
      return campos.some((c) => c && c.toLowerCase().includes(texto));
    });
  }, [maquinas, buscarMaquina]);

  // Agrupamos por componente para que se vea igual que en el Excel original
  const itemsAgrupados = useMemo(() => {
    const grupos = {};
    for (const it of items) {
      if (!grupos[it.componente]) grupos[it.componente] = [];
      grupos[it.componente].push(it);
    }
    return grupos;
  }, [items]);

  return (
    <AppLayout>
      <div className="min-h-screen" style={{ background: p.fondoPagina }}>
        <header className={`relative px-6 py-4 flex items-center justify-between border-b ${p.borde}`}>
          <div className="absolute bottom-0 left-0 w-full h-[2px]" style={{ background: p.lineaAcento }} />
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl ${p.tarjeta} flex items-center justify-center`}>
              <ListChecks size={18} className={p.textoPrincipal} />
            </div>
            <div>
              <h1 className={`text-lg font-bold ${p.textoPrincipal} leading-tight`}>Hoja de Chequeo</h1>
              <p className={`text-xs ${p.textoTerciario}`}>Ítems de inspección por máquina</p>
            </div>
          </div>
          {maquinaSeleccionada && (
            <div className="flex gap-2">
              <button
                onClick={() => setModalAsignarAbierto(true)}
                className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl ${p.tarjeta} border ${p.borde} ${p.textoSecundario} text-sm font-medium ${p.hoverFondo} ${p.hoverTexto} transition`}
              >
                <UserCog size={15} />
                Asignar a técnico
              </button>
              <button
                onClick={abrirCrear}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-sm font-semibold shadow-sm transition hover:opacity-90"
                style={{ background: p.botonPrimario, boxShadow: p.sombraBotonPrimario }}
              >
                <Plus size={16} />
                Nuevo ítem
              </button>
            </div>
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
                placeholder="Buscar máquina..."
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
              {maquinasVisibles.map((m) => {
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
                    <p className={`text-xs ${p.textoTerciario}`}>
                      {m.id_maquina}
                      {m.nombre_tipo ? ` · ${m.nombre_tipo}` : ''}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Columna derecha: items de la maquina seleccionada */}
          <div>
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl p-3 mb-4">
                {error}
              </div>
            )}

            {!maquinaSeleccionada ? (
              <div className={`flex flex-col items-center justify-center py-20 gap-2 ${p.textoTerciario} ${p.tarjeta} border ${p.borde} rounded-2xl`}>
                <Building2 size={28} className={p.textoTenue} />
                <span className="text-sm">Selecciona una máquina para ver su checklist</span>
              </div>
            ) : cargandoItems ? (
              <div className={`flex flex-col items-center justify-center py-20 gap-2 ${p.textoTerciario}`}>
                <Loader2 size={22} className={`animate-spin ${p.textoPrincipal}`} />
                <span className="text-xs">Cargando ítems...</span>
              </div>
            ) : items.length === 0 ? (
              <div className={`flex flex-col items-center justify-center py-20 gap-2 ${p.textoTerciario} ${p.tarjeta} border ${p.borde} rounded-2xl`}>
                <Inbox size={26} className={p.textoTenue} />
                <span className="text-xs">Esta máquina aún no tiene ítems de checklist.</span>
              </div>
            ) : (
              <div className="space-y-4">
                {Object.entries(itemsAgrupados).map(([componente, lista]) => (
                  <div key={componente} className={`${p.tarjeta} border ${p.borde} rounded-2xl overflow-hidden`}>
                    <div className={`px-4 py-2.5 border-b ${p.borde} flex items-center justify-between`}>
                      <h3 className={`text-sm font-bold ${p.textoPrincipal}`}>{componente}</h3>
                      <button
                        onClick={() => abrirEditarGrupo(componente)}
                        className="inline-flex items-center gap-1 text-[#7C3AED] hover:underline text-xs font-medium"
                      >
                        <Pencil size={12} />
                        Editar grupo
                      </button>
                    </div>
                    {lista.map((it) => (
                      <div
                        key={it.id_item}
                        className={`px-4 py-3 border-b ${p.borde} last:border-b-0 flex items-center justify-between gap-3 ${
                          !it.activo ? 'opacity-50' : ''
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className={`text-sm ${p.textoSecundario}`}>{it.item}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                it.id_tipo_maquina
                                  ? 'bg-blue-500/10 text-blue-400'
                                  : 'bg-emerald-500/10 text-emerald-500'
                              }`}
                            >
                              <Wrench size={9} />
                              {it.id_tipo_maquina ? `Tipo: ${it.nombre_tipo}` : 'Esta máquina'}
                            </span>
                            {!it.activo && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-white/40">
                                Deshabilitado
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            onClick={() => alternarActivo(it)}
                            className={`text-xs font-medium hover:underline ${
                              it.activo ? 'text-red-500' : 'text-emerald-500'
                            }`}
                          >
                            {it.activo ? 'Deshabilitar' : 'Habilitar'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}

            {maquinaSeleccionada && chequeosAsignados.length > 0 && (
              <div className={`mt-6 ${p.tarjeta} border ${p.borde} rounded-2xl overflow-hidden`}>
                <div className={`px-4 py-2.5 border-b ${p.borde}`}>
                  <h3 className={`text-sm font-bold ${p.textoPrincipal}`}>Hojas asignadas</h3>
                </div>
                {chequeosAsignados.map((c) => (
                  <div
                    key={c.id_chequeo}
                    className={`px-4 py-3 border-b ${p.borde} last:border-b-0 flex items-center justify-between`}
                  >
                    <div>
                      <p className={`text-sm font-medium ${p.textoPrincipal}`}>{c.nombre_responsable}</p>
                      <p className={`text-xs ${p.textoTerciario} flex items-center gap-1 mt-0.5`}>
                        <Calendar size={11} />
                        {new Date(c.fecha).toLocaleDateString('es-PE')} · {c.frecuencia || 'Sin frecuencia'}
                      </p>
                    </div>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                        c.estado === 'Completado'
                          ? 'bg-emerald-500/10 text-emerald-500'
                          : 'bg-orange-500/10 text-orange-500'
                      }`}
                    >
                      {c.estado}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>

        {modalAbierto && maquinaSeleccionada && (
          <ChecklistItemModal
            grupoItems={grupoEditando}
            componenteInicial={grupoEditando?.[0]?.componente}
            maquina={maquinaSeleccionada}
            onClose={cerrarModal}
            onGuardado={manejarGuardado}
          />
        )}

        {modalAsignarAbierto && maquinaSeleccionada && (
          <AsignarChequeoModal
            maquina={maquinaSeleccionada}
            onClose={() => setModalAsignarAbierto(false)}
            onGuardado={() => {
              setModalAsignarAbierto(false);
              seleccionarMaquina(maquinaSeleccionada);
            }}
          />
        )}
      </div>
    </AppLayout>
  );
}