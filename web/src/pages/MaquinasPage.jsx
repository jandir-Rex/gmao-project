import { useEffect, useMemo, useState, Fragment } from 'react';
import api from '../services/api';
import AppLayout from '../components/AppLayout';
import MaquinaModal from '../components/MaquinaModal';
import { usePaleta } from '../context/paleta';
import {
  Settings,
  Search,
  Plus,
  Pencil,
  Loader2,
  Inbox,
  X,
  PowerOff,
} from 'lucide-react';

const COLOR_ESTADO = {
  Operativo: { bg: 'bg-emerald-500/10', text: 'text-emerald-500', dot: 'bg-emerald-500' },
  Malogrado: { bg: 'bg-red-500/10', text: 'text-red-500', dot: 'bg-red-500' },
  'En Reparacion': { bg: 'bg-orange-500/10', text: 'text-orange-500', dot: 'bg-orange-500' },
  'Fuera de Servicio': { bg: 'bg-gray-500/10', text: 'text-gray-400', dot: 'bg-gray-400' },
};

const FILTROS_ESTADO = ['Todas', 'Operativo', 'Malogrado', 'En Reparacion', 'Fuera de Servicio'];

export default function MaquinasPage() {
  const p = usePaleta();
  const [maquinas, setMaquinas] = useState([]);
  const [ambientes, setAmbientes] = useState([]);
  const [buscar, setBuscar] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('Todas');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [maquinaEditando, setMaquinaEditando] = useState(null);

  const [dandoBajaId, setDandoBajaId] = useState(null);
  const [procesandoBaja, setProcesandoBaja] = useState(false);
  const [errorBaja, setErrorBaja] = useState(null);

  useEffect(() => {
    cargarMaquinas();
    cargarAmbientes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtroEstado]);

  async function cargarMaquinas() {
    setCargando(true);
    setError(null);
    try {
      const params = filtroEstado !== 'Todas' ? { estado: filtroEstado } : {};
      const { data } = await api.get('/maquinas', { params });
      setMaquinas(data);
    } catch {
      setError('No se pudieron cargar las máquinas.');
    } finally {
      setCargando(false);
    }
  }

  async function cargarAmbientes() {
    try {
      const { data } = await api.get('/ambientes');
      setAmbientes(data);
    } catch {
      // el modal de crear/editar avisa si no hay ambientes disponibles
    }
  }

  function abrirCrear() {
    setMaquinaEditando(null);
    setModalAbierto(true);
  }

  function abrirEditar(maquina) {
    setMaquinaEditando(maquina);
    setModalAbierto(true);
  }

  function cerrarModal() {
    setModalAbierto(false);
    setMaquinaEditando(null);
  }

  function manejarGuardado() {
    cerrarModal();
    cargarMaquinas();
  }

  function abrirConfirmarBaja(maquina) {
    setDandoBajaId(maquina.id_maquina);
    setErrorBaja(null);
  }

  function cancelarBaja() {
    setDandoBajaId(null);
    setErrorBaja(null);
  }

  async function confirmarBaja(maquina) {
    setProcesandoBaja(true);
    setErrorBaja(null);
    try {
      // Reutilizamos el mismo endpoint que usa MaquinaModal para editar,
      // enviando el registro completo con estado = 'Fuera de Servicio'.
      // No se borra la fila: se conserva todo el historial de OT asociado.
      await api.put(`/maquinas/${maquina.id_maquina}`, {
        id_maquina: maquina.id_maquina,
        codigo_anterior: maquina.codigo_anterior,
        id_ambiente: Number(maquina.id_ambiente),
        nombre: maquina.nombre,
        marca: maquina.marca,
        modelo: maquina.modelo,
        nro_serie: maquina.nro_serie,
        estado: 'Fuera de Servicio',
        criticidad: maquina.criticidad || null,
        en_pmp: Boolean(maquina.en_pmp),
      });
      setDandoBajaId(null);
      cargarMaquinas();
    } catch (err) {
      setErrorBaja(err.response?.data?.error || 'No se pudo dar de baja la máquina');
    } finally {
      setProcesandoBaja(false);
    }
  }

  const mapaAmbientes = useMemo(() => {
    const mapa = {};
    ambientes.forEach((a) => {
      mapa[a.id_ambiente] = a.nombre;
    });
    return mapa;
  }, [ambientes]);

  const maquinasVisibles = useMemo(() => {
    const texto = buscar.trim().toLowerCase();
    if (!texto) return maquinas;
    return maquinas.filter((m) => {
      const campos = [m.id_maquina, m.nombre, m.marca, m.modelo, m.nro_serie];
      return campos.some((c) => c && c.toString().toLowerCase().includes(texto));
    });
  }, [maquinas, buscar]);

  return (
    <AppLayout>
      <div className="min-h-screen" style={{ background: p.fondoPagina }}>
        <header className={`relative px-6 py-4 flex items-center justify-between border-b ${p.borde}`}>
          <div className="absolute bottom-0 left-0 w-full h-[2px]" style={{ background: p.lineaAcento }} />
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl ${p.tarjeta} flex items-center justify-center`}>
              <Settings size={18} className={p.textoPrincipal} />
            </div>
            <div>
              <h1 className={`text-lg font-bold ${p.textoPrincipal} leading-tight`}>Máquinas</h1>
              <p className={`text-xs ${p.textoTerciario}`}>Inventario de activos productivos</p>
            </div>
          </div>
          <button
            onClick={abrirCrear}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-sm font-semibold shadow-sm transition hover:opacity-90"
            style={{ background: p.botonPrimario, boxShadow: p.sombraBotonPrimario }}
          >
            <Plus size={16} />
            Nueva máquina
          </button>
        </header>

        <main className="p-6 max-w-6xl mx-auto">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <div className="relative flex-1 min-w-[260px]">
              <Search size={16} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${p.textoTerciario}`} />
              <input
                type="text"
                value={buscar}
                onChange={(e) => setBuscar(e.target.value)}
                placeholder="Buscar por código, nombre, marca o serie..."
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
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            {FILTROS_ESTADO.map((f) => {
              const activo = filtroEstado === f;
              return (
                <button
                  key={f}
                  onClick={() => setFiltroEstado(f)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                    activo
                      ? 'text-white'
                      : `${p.tarjeta} border ${p.borde} ${p.textoSecundario} ${p.hoverFondo} ${p.hoverTexto}`
                  }`}
                  style={activo ? { background: p.botonPrimario } : undefined}
                >
                  {f === 'En Reparacion' ? 'En Reparación' : f}
                </button>
              );
            })}
          </div>

          {!cargando && (
            <p className={`text-xs ${p.textoTerciario} mb-3`}>
              {maquinasVisibles.length} máquina{maquinasVisibles.length === 1 ? '' : 's'}
              {buscar && ` · filtrado por "${buscar}"`}
            </p>
          )}

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl p-3 mb-4">
              {error}
            </div>
          )}

          <div className={`${p.tarjeta} border ${p.borde} rounded-2xl overflow-hidden`}>
            <table className="w-full text-sm">
              <thead className={`${p.tarjeta} ${p.textoTerciario} text-xs uppercase tracking-wide text-left`}>
                <tr>
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Nombre</th>
                  <th className="px-4 py-3">Marca / Modelo</th>
                  <th className="px-4 py-3">Planta</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3">Criticidad</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {cargando && (
                  <tr>
                    <td colSpan={7} className={`px-4 py-10 text-center ${p.textoTerciario}`}>
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 size={22} className={`animate-spin ${p.textoPrincipal}`} />
                        <span className="text-xs">Cargando máquinas...</span>
                      </div>
                    </td>
                  </tr>
                )}

                {!cargando && maquinasVisibles.length === 0 && (
                  <tr>
                    <td colSpan={7} className={`px-4 py-10 text-center ${p.textoTerciario}`}>
                      <div className="flex flex-col items-center gap-2">
                        <Inbox size={26} className={p.textoTenue} />
                        <span className="text-xs">
                          {buscar ? `Sin resultados para "${buscar}"` : 'No hay máquinas registradas.'}
                        </span>
                      </div>
                    </td>
                  </tr>
                )}

                {!cargando &&
                  maquinasVisibles.map((m) => {
                    const colores = COLOR_ESTADO[m.estado] || COLOR_ESTADO.Operativo;
                    const yaDeBaja = m.estado === 'Fuera de Servicio';
                    const enConfirmacion = dandoBajaId === m.id_maquina;
                    return (
                      <Fragment key={m.id_maquina}>
                        <tr className={`border-t ${p.borde} ${p.tarjetaHover} transition`}>
                          <td className="px-4 py-3">
                            <span className={`text-xs font-bold ${p.textoSecundario} ${p.tarjeta} px-2 py-1 rounded-lg`}>
                              {m.id_maquina}
                            </span>
                          </td>
                          <td className={`px-4 py-3 font-medium ${p.textoPrincipal}`}>{m.nombre}</td>
                          <td className={`px-4 py-3 ${p.textoSecundario}`}>
                            {[m.marca, m.modelo].filter(Boolean).join(' / ') || '—'}
                          </td>
                          <td className={`px-4 py-3 ${p.textoSecundario}`}>{mapaAmbientes[m.id_ambiente] || '—'}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${colores.bg} ${colores.text}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${colores.dot}`} />
                              {m.estado}
                            </span>
                          </td>
                          <td className={`px-4 py-3 ${p.textoSecundario}`}>{m.criticidad || '—'}</td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-3">
                              <button
                                onClick={() => abrirEditar(m)}
                                className="inline-flex items-center gap-1 text-[#7C3AED] hover:underline text-sm font-medium"
                              >
                                <Pencil size={13} />
                                Editar
                              </button>
                              {!yaDeBaja && (
                                <button
                                  onClick={() => abrirConfirmarBaja(m)}
                                  className="inline-flex items-center gap-1 text-red-500 hover:underline text-sm font-medium"
                                >
                                  <PowerOff size={13} />
                                  Dar de baja
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>

                        {enConfirmacion && (
                          <tr className={`border-t ${p.borde} bg-red-500/5`}>
                            <td colSpan={7} className="px-4 py-3">
                              <div className="flex flex-wrap items-center gap-3">
                                <p className={`text-sm ${p.textoSecundario}`}>
                                  ¿Dar de baja <strong className={p.textoPrincipal}>{m.nombre}</strong>? Pasará a estado
                                  "Fuera de Servicio" y su historial de OT se conserva intacto.
                                </p>
                                <div className="flex items-center gap-2 ml-auto">
                                  <button
                                    onClick={cancelarBaja}
                                    className={`px-3 py-1.5 rounded-lg border ${p.borde} ${p.textoSecundario} text-xs font-medium ${p.hoverFondo} transition`}
                                  >
                                    Cancelar
                                  </button>
                                  <button
                                    onClick={() => confirmarBaja(m)}
                                    disabled={procesandoBaja}
                                    className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-semibold transition"
                                  >
                                    {procesandoBaja ? 'Procesando...' : 'Confirmar baja'}
                                  </button>
                                </div>
                              </div>
                              {errorBaja && <p className="text-xs text-red-400 mt-2">{errorBaja}</p>}
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </main>

        {modalAbierto && (
          <MaquinaModal
            maquina={maquinaEditando}
            ambientes={ambientes}
            onClose={cerrarModal}
            onGuardado={manejarGuardado}
          />
        )}
      </div>
    </AppLayout>
  );
}