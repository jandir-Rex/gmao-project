import { useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import AppLayout from '../components/AppLayout';
import AsignarChequeoModal from '../components/AsignarChequeoModal';
import ChecklistPreview from '../components/ChecklistPreview';
import { usePaleta } from '../context/paleta';
import {
  FileText,
  Loader2,
  Inbox,
  Search,
  X,
  Building2,
  UserCog,
  Calendar,
  Eye,
} from 'lucide-react';

export default function ChecklistItemsPage() {
  const p = usePaleta();
  const [maquinas, setMaquinas] = useState([]);
  const [buscarMaquina, setBuscarMaquina] = useState('');
  const [maquinaSeleccionada, setMaquinaSeleccionada] = useState(null);

  const [error, setError] = useState(null);
  const [plantillas, setPlantillas] = useState([]);
  const [cargandoPlantillas, setCargandoPlantillas] = useState(false);
  const [chequeosAsignados, setChequeosAsignados] = useState([]);
  const [filtroChequeos, setFiltroChequeos] = useState('Todas');

  const [plantillaParaAsignar, setPlantillaParaAsignar] = useState(null);
  const [previewData, setPreviewData] = useState(null);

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
    setCargandoPlantillas(true);
    setError(null);
    try {
      const [plantillasRes, chequeosRes] = await Promise.all([
        api.get(`/checklist-plantillas/maquina/${maquina.id_maquina}`),
        api.get(`/chequeos/maquina/${maquina.id_maquina}`),
      ]);
      setPlantillas(plantillasRes.data);
      setChequeosAsignados(chequeosRes.data);
    } catch {
      setError('No se pudieron cargar los datos de esta máquina.');
    } finally {
      setCargandoPlantillas(false);
    }
  }

  function recargar() {
    if (maquinaSeleccionada) seleccionarMaquina(maquinaSeleccionada);
  }

  async function verPreview(plantillaResumen) {
    try {
      const { data } = await api.get(`/checklist-plantillas/${plantillaResumen.id_plantilla}`);
      setPreviewData({ items: data.items, titulo: data.nombre });
    } catch {
      setError('No se pudo cargar la hoja de chequeo.');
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

  const chequeosFiltrados = useMemo(() => {
    if (filtroChequeos === 'Todas') return chequeosAsignados;
    return chequeosAsignados.filter((c) => c.estado === filtroChequeos);
  }, [chequeosAsignados, filtroChequeos]);

  return (
    <AppLayout>
      <div className="min-h-screen" style={{ background: p.fondoPagina }}>
        <header className={`relative px-6 py-4 flex items-center gap-3 border-b ${p.borde}`}>
          <div className="absolute bottom-0 left-0 w-full h-[2px]" style={{ background: p.lineaAcento }} />
          <div className={`w-9 h-9 rounded-xl ${p.tarjeta} flex items-center justify-center`}>
            <FileText size={18} className={p.textoPrincipal} />
          </div>
          <div>
            <h1 className={`text-lg font-bold ${p.textoPrincipal} leading-tight`}>Hoja de Chequeo</h1>
            <p className={`text-xs ${p.textoTerciario}`}>Selecciona una máquina y asigna la inspección</p>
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
          <div>
            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl p-3 mb-4">
                {error}
              </div>
            )}

            {!maquinaSeleccionada ? (
              <div className={`flex flex-col items-center justify-center py-20 gap-2 ${p.textoTerciario} ${p.tarjeta} border ${p.borde} rounded-2xl`}>
                <Building2 size={28} className={p.textoTenue} />
                <span className="text-sm">Selecciona una máquina para asignarle una hoja de chequeo</span>
              </div>
            ) : (
              <>
                <div className={`${p.tarjeta} border ${p.borde} rounded-2xl px-4 py-3 flex items-center gap-2 mb-6`}>
                  <Building2 size={14} className={p.textoTerciario} />
                  <p className={`text-xs ${p.textoSecundario}`}>
                    <strong className={p.textoPrincipal}>{maquinaSeleccionada.nombre}</strong>
                    {' · '}
                    {maquinaSeleccionada.nombre_ambiente || 'Sin ambiente asignado'}
                  </p>
                </div>

                {/* Hojas disponibles para asignar */}
                <h2 className={`text-sm font-bold ${p.textoPrincipal} mb-2`}>Hojas disponibles</h2>
                {cargandoPlantillas ? (
                  <div className={`flex items-center justify-center py-12 ${p.textoTerciario}`}>
                    <Loader2 size={20} className="animate-spin" />
                  </div>
                ) : plantillas.length === 0 ? (
                  <div className={`${p.tarjeta} border ${p.borde} rounded-2xl p-6 text-center`}>
                    <FileText size={24} className={`${p.textoTenue} mx-auto mb-2`} />
                    <p className={`text-xs ${p.textoTerciario}`}>No hay hojas de chequeo configuradas todavía.</p>
                  </div>
                ) : (
                  <div className="space-y-3 mb-8">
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
                          <button onClick={() => verPreview(pl)} className="text-[#7C3AED] hover:underline" title="Vista previa">
                            <Eye size={16} />
                          </button>
                          <button
                            onClick={() => setPlantillaParaAsignar(pl)}
                            className="px-4 py-2 rounded-lg text-white text-sm font-semibold transition hover:opacity-90"
                            style={{ background: p.botonPrimario }}
                          >
                            Asignar
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Historial de hojas ya asignadas */}
                <div className="flex items-center justify-between mb-2">
                  <h2 className={`text-sm font-bold ${p.textoPrincipal}`}>Hojas asignadas</h2>
                  <div className="flex gap-1.5">
                    {['Todas', 'Pendiente', 'Completado'].map((f) => {
                      const activo = filtroChequeos === f;
                      return (
                        <button
                          key={f}
                          onClick={() => setFiltroChequeos(f)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                            activo ? 'text-white' : `${p.tarjeta} border ${p.borde} ${p.textoTerciario} ${p.hoverTexto}`
                          }`}
                          style={activo ? { background: p.botonPrimario } : undefined}
                        >
                          {f}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {chequeosFiltrados.length === 0 ? (
                  <p className={`text-xs ${p.textoTerciario} ${p.tarjeta} border ${p.borde} rounded-2xl p-6 text-center`}>
                    No hay hojas en estado "{filtroChequeos}" para esta máquina.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {chequeosFiltrados.map((c) => (
                      <div
                        key={c.id_chequeo}
                        className={`${p.tarjeta} border ${p.borde} rounded-xl px-4 py-3 flex items-center justify-between gap-3`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className={`text-sm font-medium ${p.textoPrincipal}`}>
                            {c.nombre_plantilla || 'Hoja sin nombre'}
                          </p>
                          <p className={`text-xs ${p.textoSecundario} flex items-center gap-1.5 mt-0.5`}>
                            <UserCog size={11} />
                            {c.nombre_responsable}
                            <span className={p.textoTenue}>·</span>
                            <Calendar size={11} />
                            {new Date(c.fecha).toLocaleDateString('es-PE')}
                          </p>
                        </div>
                        <span
                          className={`text-[10px] px-2.5 py-1 rounded-full font-semibold shrink-0 ${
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
              </>
            )}
          </div>
        </main>

        {plantillaParaAsignar && maquinaSeleccionada && (
          <AsignarChequeoModal
            maquina={maquinaSeleccionada}
            plantillaPreseleccionada={plantillaParaAsignar}
            onClose={() => setPlantillaParaAsignar(null)}
            onGuardado={() => {
              setPlantillaParaAsignar(null);
              recargar();
            }}
          />
        )}

        {previewData && (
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