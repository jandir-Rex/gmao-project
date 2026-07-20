import { useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import AppLayout from '../components/AppLayout';
import AmbienteModal from '../components/AmbienteModal';
import { usePaleta } from '../context/paleta';
import {
  Building2,
  Search,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  Inbox,
  X,
} from 'lucide-react';

export default function AmbientesPage() {
  const p = usePaleta();
  const [ambientes, setAmbientes] = useState([]);
  const [buscar, setBuscar] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [ambienteEditando, setAmbienteEditando] = useState(null);

  const [eliminandoId, setEliminandoId] = useState(null);
  const [confirmarEliminar, setConfirmarEliminar] = useState(null);
  const [errorEliminar, setErrorEliminar] = useState(null);

  useEffect(() => {
    cargarAmbientes();
  }, []);

  async function cargarAmbientes() {
    setCargando(true);
    setError(null);
    try {
      const { data } = await api.get('/ambientes');
      setAmbientes(data);
    } catch {
      setError('No se pudieron cargar los ambientes. Revisa que el backend esté corriendo.');
    } finally {
      setCargando(false);
    }
  }

  function abrirCrear() {
    setAmbienteEditando(null);
    setModalAbierto(true);
  }

  function abrirEditar(ambiente) {
    setAmbienteEditando(ambiente);
    setModalAbierto(true);
  }

  function cerrarModal() {
    setModalAbierto(false);
    setAmbienteEditando(null);
  }

  function manejarGuardado() {
    cerrarModal();
    cargarAmbientes();
  }

  function pedirConfirmacion(ambiente) {
    setConfirmarEliminar(ambiente);
    setErrorEliminar(null);
  }

  async function confirmarEliminacion() {
    if (!confirmarEliminar) return;
    setEliminandoId(confirmarEliminar.id_ambiente);
    setErrorEliminar(null);
    try {
      await api.delete(`/ambientes/${confirmarEliminar.id_ambiente}`);
      setConfirmarEliminar(null);
      cargarAmbientes();
    } catch (err) {
      setErrorEliminar(err.response?.data?.error || 'No se pudo eliminar el ambiente');
    } finally {
      setEliminandoId(null);
    }
  }

  const ambientesVisibles = useMemo(() => {
    const texto = buscar.trim().toLowerCase();
    if (!texto) return ambientes;
    return ambientes.filter((a) => {
      const campos = [a.nombre, a.descripcion];
      return campos.some((c) => c && c.toLowerCase().includes(texto));
    });
  }, [ambientes, buscar]);

  return (
    <AppLayout>
      <div className="min-h-screen" style={{ background: p.fondoPagina }}>
        <header className={`relative px-6 py-4 flex items-center justify-between border-b ${p.borde}`}>
          <div className="absolute bottom-0 left-0 w-full h-[2px]" style={{ background: p.lineaAcento }} />
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl ${p.tarjeta} flex items-center justify-center`}>
              <Building2 size={18} className={p.textoPrincipal} />
            </div>
            <div>
              <h1 className={`text-lg font-bold ${p.textoPrincipal} leading-tight`}>Ambientes</h1>
              <p className={`text-xs ${p.textoTerciario}`}>Plantas físicas de la empresa</p>
            </div>
          </div>
          <button
            onClick={abrirCrear}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-sm font-semibold shadow-sm transition hover:opacity-90"
            style={{ background: p.botonPrimario, boxShadow: p.sombraBotonPrimario }}
          >
            <Plus size={16} />
            Nuevo ambiente
          </button>
        </header>

        <main className="p-6 max-w-4xl mx-auto">
          <div className="relative mb-4">
            <Search size={16} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${p.textoTerciario}`} />
            <input
              type="text"
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
              placeholder="Buscar por nombre o descripción..."
              className={`w-full pl-10 pr-9 py-2.5 rounded-xl border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} ${p.inputPlaceholder} focus:border-[#7C3AED] outline-none text-sm transition`}
            />
            {buscar && (
              <button
                onClick={() => setBuscar('')}
                className={`absolute right-3 top-1/2 -translate-y-1/2 ${p.textoTerciario} ${p.hoverTexto}`}
              >
                <X size={15} />
              </button>
            )}
          </div>

          {!cargando && (
            <p className={`text-xs ${p.textoTerciario} mb-3`}>
              {ambientesVisibles.length} ambiente{ambientesVisibles.length === 1 ? '' : 's'}
              {buscar && ` · filtrado por "${buscar}"`}
            </p>
          )}

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl p-3 mb-4">
              {error}
            </div>
          )}

          {cargando ? (
            <div className={`flex flex-col items-center justify-center py-16 gap-2 ${p.textoTerciario}`}>
              <Loader2 size={24} className={`animate-spin ${p.textoPrincipal}`} />
              <span className="text-xs">Cargando ambientes...</span>
            </div>
          ) : ambientesVisibles.length === 0 ? (
            <div className={`flex flex-col items-center justify-center py-16 gap-2 ${p.textoTerciario} ${p.tarjeta} border ${p.borde} rounded-2xl`}>
              <Inbox size={26} className={p.textoTenue} />
              <span className="text-xs">
                {buscar ? `Sin resultados para "${buscar}"` : 'No hay ambientes registrados.'}
              </span>
            </div>
          ) : (
            <div className="space-y-3">
              {ambientesVisibles.map((a) => {
                const enConfirmacion = confirmarEliminar?.id_ambiente === a.id_ambiente;
                return (
                  <div
                    key={a.id_ambiente}
                    className={`${p.tarjeta} border ${p.borde} rounded-2xl p-4 transition`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div className={`w-10 h-10 rounded-xl ${p.tarjeta} flex items-center justify-center shrink-0`}>
                          <Building2 size={16} className={p.textoPrincipal} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className={`font-semibold ${p.textoPrincipal}`}>{a.nombre}</span>
                          <p className={`text-sm ${p.textoSecundario} mt-0.5`}>
                            {a.descripcion || 'Sin descripción'}
                          </p>
                        </div>
                      </div>

                      {!enConfirmacion && (
                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            onClick={() => abrirEditar(a)}
                            className="inline-flex items-center gap-1 text-[#7C3AED] hover:underline text-sm font-medium"
                          >
                            <Pencil size={13} />
                            Editar
                          </button>
                          <button
                            onClick={() => pedirConfirmacion(a)}
                            className="inline-flex items-center gap-1 text-red-500 hover:underline text-sm font-medium"
                          >
                            <Trash2 size={13} />
                            Eliminar
                          </button>
                        </div>
                      )}
                    </div>

                    {enConfirmacion && (
                      <div className={`mt-3 pt-3 border-t ${p.borde} space-y-2`}>
                        <p className={`text-sm ${p.textoSecundario}`}>
                          ¿Seguro que quieres eliminar <strong className={p.textoPrincipal}>{a.nombre}</strong>?
                          Esta acción no se puede deshacer.
                        </p>
                        {errorEliminar && <p className="text-xs text-red-400">{errorEliminar}</p>}
                        <div className="flex gap-2">
                          <button
                            onClick={() => setConfirmarEliminar(null)}
                            className={`flex-1 py-2 rounded-lg border ${p.borde} ${p.textoSecundario} text-xs font-medium ${p.hoverFondo} transition`}
                          >
                            Cancelar
                          </button>
                          <button
                            onClick={confirmarEliminacion}
                            disabled={eliminandoId === a.id_ambiente}
                            className="flex-1 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-semibold transition"
                          >
                            {eliminandoId === a.id_ambiente ? 'Eliminando...' : 'Sí, eliminar'}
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

        {modalAbierto && (
          <AmbienteModal
            ambiente={ambienteEditando}
            onClose={cerrarModal}
            onGuardado={manejarGuardado}
          />
        )}
      </div>
    </AppLayout>
  );
}