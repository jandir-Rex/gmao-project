import { useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import AppLayout from '../components/AppLayout';
import ChecklistItemModal from '../components/ChecklistItemModal';
import AsignarChequeoModal from '../components/AsignarChequeoModal';
import ChecklistPreview from '../components/ChecklistPreview';
import ChecklistPlantillaModal from '../components/ChecklistPlantillaModal';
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
  Eye,
  Trash2,
  FileText,
  ClipboardCheck,
} from 'lucide-react';

const TABS = [
  { id: 'hojas', texto: 'Hojas de chequeo', icono: FileText },
  { id: 'asignadas', texto: 'Hojas asignadas', icono: ClipboardCheck },
  { id: 'pool', texto: 'Pool de ítems', icono: ListChecks },
];

export default function ChecklistItemsPage() {
  const p = usePaleta();
  const [maquinas, setMaquinas] = useState([]);
  const [buscarMaquina, setBuscarMaquina] = useState('');
  const [maquinaSeleccionada, setMaquinaSeleccionada] = useState(null);
  const [tabActiva, setTabActiva] = useState('hojas');

  const [items, setItems] = useState([]);
  const [cargandoItems, setCargandoItems] = useState(false);
  const [error, setError] = useState(null);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [grupoEditando, setGrupoEditando] = useState([]);
  const [modalAsignarAbierto, setModalAsignarAbierto] = useState(false);
  const [chequeosAsignados, setChequeosAsignados] = useState([]);
  const [filtroChequeos, setFiltroChequeos] = useState('Todas');

  const [previewData, setPreviewData] = useState(null);

  const [plantillas, setPlantillas] = useState([]);
  const [cargandoPlantillas, setCargandoPlantillas] = useState(false);
  const [modalPlantillaAbierto, setModalPlantillaAbierto] = useState(false);
  const [plantillaEditando, setPlantillaEditando] = useState(null);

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
    setTabActiva('hojas');
    setCargandoItems(true);
    setCargandoPlantillas(true);
    setError(null);
    try {
      const [itemsRes, chequeosRes, plantillasRes] = await Promise.all([
        api.get(`/checklist-items/maquina/${maquina.id_maquina}`),
        api.get(`/chequeos/maquina/${maquina.id_maquina}`),
        api.get(`/checklist-plantillas/maquina/${maquina.id_maquina}`),
      ]);
      setItems(itemsRes.data);
      setChequeosAsignados(chequeosRes.data);
      setPlantillas(plantillasRes.data);
    } catch {
      setError('No se pudieron cargar los datos del checklist.');
    } finally {
      setCargandoItems(false);
      setCargandoPlantillas(false);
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

  function abrirCrearPlantilla() {
    setPlantillaEditando(null);
    setModalPlantillaAbierto(true);
  }

  async function abrirEditarPlantilla(plantillaResumen) {
    try {
      const { data } = await api.get(`/checklist-plantillas/${plantillaResumen.id_plantilla}`);
      setPlantillaEditando(data);
      setModalPlantillaAbierto(true);
    } catch {
      setError('No se pudo cargar la hoja de chequeo para editar.');
    }
  }

  function cerrarModalPlantilla() {
    setModalPlantillaAbierto(false);
    setPlantillaEditando(null);
  }

  function manejarGuardadoPlantilla() {
    cerrarModalPlantilla();
    recargarItems();
  }

  async function eliminarPlantilla(plantillaResumen) {
    if (!window.confirm(`¿Eliminar la hoja "${plantillaResumen.nombre}"?`)) return;
    try {
      await api.delete(`/checklist-plantillas/${plantillaResumen.id_plantilla}`);
      recargarItems();
    } catch {
      setError('No se pudo eliminar la hoja de chequeo.');
    }
  }

  async function verPreviewPlantilla(plantillaResumen) {
    try {
      const { data } = await api.get(`/checklist-plantillas/${plantillaResumen.id_plantilla}`);
      setPreviewData({ items: data.items, titulo: data.nombre });
    } catch {
      setError('No se pudo cargar la hoja de chequeo.');
    }
  }

  function verPreviewPoolCompleto() {
    setPreviewData({ items, titulo: `Pool completo · ${maquinaSeleccionada.nombre}` });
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

  const itemsAgrupados = useMemo(() => {
    const grupos = {};
    for (const it of items) {
      if (!grupos[it.componente]) grupos[it.componente] = [];
      grupos[it.componente].push(it);
    }
    return grupos;
  }, [items]);

  const chequeosFiltrados = useMemo(() => {
    if (filtroChequeos === 'Todas') return chequeosAsignados;
    return chequeosAsignados.filter((c) => c.estado === filtroChequeos);
  }, [chequeosAsignados, filtroChequeos]);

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
                onClick={abrirCrear}
                className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl ${p.tarjeta} border ${p.borde} ${p.textoSecundario} text-sm font-medium ${p.hoverFondo} ${p.hoverTexto} transition`}
              >
                <Plus size={16} />
                Nuevo ítem
              </button>
              <button
                onClick={abrirCrearPlantilla}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-sm font-semibold shadow-sm transition hover:opacity-90"
                style={{ background: p.botonPrimario, boxShadow: p.sombraBotonPrimario }}
              >
                <FileText size={16} />
                Nueva hoja de chequeo
              </button>
            </div>
          )}
        </header>

        <main className="p-6 max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-[280px_1fr] gap-6">
          {/* Columna izquierda: selector de maquina, agrupado por ambiente */}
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
                        <p className={`text-xs ${p.textoTerciario}`}>
                          {m.id_maquina}
                          {m.nombre_tipo ? ` · ${m.nombre_tipo}` : ''}
                        </p>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Columna derecha */}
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
            ) : (
              <>
                {/* Resumen de la maquina */}
                <div className={`${p.tarjeta} border ${p.borde} rounded-2xl px-4 py-3 flex items-center gap-2 mb-4`}>
                  <Building2 size={14} className={p.textoTerciario} />
                  <p className={`text-xs ${p.textoSecundario}`}>
                    <strong className={p.textoPrincipal}>{maquinaSeleccionada.nombre}</strong>
                    {' · '}
                    {maquinaSeleccionada.nombre_ambiente || 'Sin ambiente asignado'}
                    {maquinaSeleccionada.nombre_tipo ? ` · ${maquinaSeleccionada.nombre_tipo}` : ''}
                  </p>
                </div>

                {/* Pestañas */}
                <div className={`flex gap-1 mb-4 border-b ${p.borde}`}>
                  {TABS.map((t) => {
                    const activa = tabActiva === t.id;
                    const Icono = t.icono;
                    let contador = null;
                    if (t.id === 'hojas') contador = plantillas.length;
                    if (t.id === 'asignadas') contador = chequeosAsignados.length;
                    if (t.id === 'pool') contador = items.length;
                    return (
                      <button
                        key={t.id}
                        onClick={() => setTabActiva(t.id)}
                        className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition ${
                          activa
                            ? 'border-[#7C3AED] text-[#7C3AED]'
                            : `border-transparent ${p.textoTerciario} ${p.hoverTexto}`
                        }`}
                      >
                        <Icono size={15} />
                        {t.texto}
                        {contador !== null && (
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${
                              activa ? 'bg-[#7C3AED]/15 text-[#7C3AED]' : `${p.tarjeta} ${p.textoTerciario}`
                            }`}
                          >
                            {contador}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Contenido de pestaña: Hojas de chequeo (plantillas) */}
                {tabActiva === 'hojas' && (
                  <div>
                    <div className="flex items-center justify-end mb-2">
                      <button
                        onClick={verPreviewPoolCompleto}
                        className={`text-xs font-medium ${p.textoTerciario} hover:underline`}
                      >
                        Ver pool completo de ítems
                      </button>
                    </div>

                    {cargandoPlantillas ? (
                      <div className={`flex items-center justify-center py-16 ${p.textoTerciario}`}>
                        <Loader2 size={20} className="animate-spin" />
                      </div>
                    ) : plantillas.length === 0 ? (
                      <div className={`${p.tarjeta} border ${p.borde} rounded-2xl p-8 text-center`}>
                        <FileText size={28} className={`${p.textoTenue} mx-auto mb-3`} />
                        <p className={`text-sm ${p.textoTerciario} mb-3`}>
                          Aún no has creado ninguna hoja de chequeo para esta máquina.
                        </p>
                        <button
                          onClick={abrirCrearPlantilla}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-semibold transition hover:opacity-90"
                          style={{ background: p.botonPrimario }}
                        >
                          <Plus size={14} />
                          Crear mi primera hoja
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {plantillas.map((pl) => (
                          <div
                            key={pl.id_plantilla}
                            className={`${p.tarjeta} border ${p.borde} rounded-2xl px-4 py-4 flex items-center justify-between gap-3`}
                          >
                            <div className="min-w-0 flex-1">
                              <p className={`text-sm font-semibold ${p.textoPrincipal}`}>{pl.nombre}</p>
                              <p className={`text-xs ${p.textoTerciario}`}>
                                {pl.total_items} ítem{pl.total_items === 1 ? '' : 's'}
                                {pl.descripcion ? ` · ${pl.descripcion}` : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <button
                                onClick={() => verPreviewPlantilla(pl)}
                                className="text-[#7C3AED] hover:underline"
                                title="Vista previa"
                              >
                                <Eye size={15} />
                              </button>
                              <button
                                onClick={() => abrirEditarPlantilla(pl)}
                                className="text-[#7C3AED] hover:underline"
                                title="Editar"
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                onClick={() => eliminarPlantilla(pl)}
                                className="text-red-500 hover:underline"
                                title="Eliminar"
                              >
                                <Trash2 size={15} />
                              </button>
                              <button
                                onClick={() => setModalAsignarAbierto(true)}
                                className="px-3 py-1.5 rounded-lg text-white text-xs font-semibold transition hover:opacity-90"
                                style={{ background: p.botonPrimario }}
                              >
                                Asignar
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Contenido de pestaña: Hojas asignadas */}
                {tabActiva === 'asignadas' && (
                  <div>
                    <div className="flex items-center justify-end gap-1.5 mb-3">
                      {['Todas', 'Pendiente', 'Completado'].map((f) => {
                        const activo = filtroChequeos === f;
                        return (
                          <button
                            key={f}
                            onClick={() => setFiltroChequeos(f)}
                            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                              activo
                                ? 'text-white'
                                : `${p.tarjeta} border ${p.borde} ${p.textoTerciario} ${p.hoverTexto}`
                            }`}
                            style={activo ? { background: p.botonPrimario } : undefined}
                          >
                            {f}
                          </button>
                        );
                      })}
                    </div>

                    {chequeosFiltrados.length === 0 ? (
                      <div className={`${p.tarjeta} border ${p.borde} rounded-2xl p-8 text-center`}>
                        <ClipboardCheck size={28} className={`${p.textoTenue} mx-auto mb-3`} />
                        <p className={`text-sm ${p.textoTerciario}`}>
                          No hay hojas en estado "{filtroChequeos}".
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {chequeosFiltrados.map((c) => (
                          <div
                            key={c.id_chequeo}
                            className={`${p.tarjeta} border ${p.borde} rounded-2xl px-4 py-4 flex items-center justify-between gap-3`}
                          >
                            <div className="min-w-0 flex-1">
                              <p className={`text-sm font-semibold ${p.textoPrincipal}`}>
                                {c.nombre_plantilla || 'Hoja sin nombre'}
                              </p>
                              <p className={`text-xs ${p.textoSecundario} flex items-center gap-1.5 mt-1`}>
                                <UserCog size={12} />
                                {c.nombre_responsable}
                              </p>
                              <p className={`text-xs ${p.textoTerciario} flex items-center gap-1 mt-0.5`}>
                                <Calendar size={11} />
                                {new Date(c.fecha).toLocaleDateString('es-PE')} · {c.frecuencia || 'Sin frecuencia'}
                              </p>
                            </div>
                            <span
                              className={`text-xs px-3 py-1 rounded-full font-semibold shrink-0 ${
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
                )}

                {/* Contenido de pestaña: Pool de items */}
                {tabActiva === 'pool' && (
                  <div>
                    {cargandoItems ? (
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
                                <button
                                  onClick={() => alternarActivo(it)}
                                  className={`text-xs font-medium hover:underline shrink-0 ${
                                    it.activo ? 'text-red-500' : 'text-emerald-500'
                                  }`}
                                >
                                  {it.activo ? 'Deshabilitar' : 'Habilitar'}
                                </button>
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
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

        {modalPlantillaAbierto && maquinaSeleccionada && (
          <ChecklistPlantillaModal
            plantilla={plantillaEditando}
            maquina={maquinaSeleccionada}
            itemsAgrupados={itemsAgrupados}
            onClose={cerrarModalPlantilla}
            onGuardado={manejarGuardadoPlantilla}
          />
        )}

        {previewData && maquinaSeleccionada && (
          <ChecklistPreview
            maquina={maquinaSeleccionada}
            items={previewData.items}
            titulo={previewData.titulo}
            onClose={() => setPreviewData(null)}
          />
        )}
      </div>
    </AppLayout>
  );
}