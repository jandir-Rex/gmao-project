import { useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import AppLayout from '../components/AppLayout';
import MaquinaModal from '../components/MaquinaModal';
import {
  Settings,
  Search,
  Plus,
  Pencil,
  Loader2,
  Inbox,
  X,
} from 'lucide-react';

const COLOR_ESTADO = {
  Operativo: { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500' },
  Malogrado: { bg: 'bg-red-50', text: 'text-red-700', dot: 'bg-red-500' },
  'En Reparacion': { bg: 'bg-orange-50', text: 'text-orange-700', dot: 'bg-orange-500' },
  'Fuera de Servicio': { bg: 'bg-gray-100', text: 'text-gray-600', dot: 'bg-gray-400' },
};

const FILTROS_ESTADO = ['Todas', 'Operativo', 'Malogrado', 'En Reparacion', 'Fuera de Servicio'];

export default function MaquinasPage() {
  const [maquinas, setMaquinas] = useState([]);
  const [ambientes, setAmbientes] = useState([]);
  const [buscar, setBuscar] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('Todas');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [maquinaEditando, setMaquinaEditando] = useState(null);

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
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#1E3A5F]/10 flex items-center justify-center">
              <Settings size={18} className="text-[#1E3A5F]" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#1E3A5F] leading-tight">Máquinas</h1>
              <p className="text-xs text-gray-400">Inventario de activos productivos</p>
            </div>
          </div>
          <button
            onClick={abrirCrear}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#C9A24B] hover:bg-[#B8923D] text-white text-sm font-semibold shadow-sm shadow-[#C9A24B]/30 transition"
          >
            <Plus size={16} />
            Nueva máquina
          </button>
        </header>

        <main className="p-6 max-w-6xl mx-auto">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <div className="relative flex-1 min-w-[260px]">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={buscar}
                onChange={(e) => setBuscar(e.target.value)}
                placeholder="Buscar por código, nombre, marca o serie..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-gray-200 bg-white focus:border-[#1E3A5F] outline-none text-sm transition"
              />
              {buscar && (
                <button
                  onClick={() => setBuscar('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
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
                      ? 'bg-[#1E3A5F] text-white'
                      : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {f === 'En Reparacion' ? 'En Reparación' : f}
                </button>
              );
            })}
          </div>

          {!cargando && (
            <p className="text-xs text-gray-400 mb-3">
              {maquinasVisibles.length} máquina{maquinasVisibles.length === 1 ? '' : 's'}
              {buscar && ` · filtrado por "${buscar}"`}
            </p>
          )}

          {error && (
            <div className="bg-red-50 border border-red-100 text-red-700 text-sm rounded-xl p-3 mb-4">
              {error}
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide text-left">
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
                    <td colSpan={7} className="px-4 py-10 text-center text-gray-400">
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 size={22} className="animate-spin text-[#1E3A5F]" />
                        <span className="text-xs">Cargando máquinas...</span>
                      </div>
                    </td>
                  </tr>
                )}

                {!cargando && maquinasVisibles.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-gray-400">
                      <div className="flex flex-col items-center gap-2">
                        <Inbox size={26} className="text-gray-300" />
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
                    return (
                      <tr key={m.id_maquina} className="border-t border-gray-100 hover:bg-gray-50/80 transition">
                        <td className="px-4 py-3">
                          <span className="text-xs font-bold text-gray-500 bg-gray-100 px-2 py-1 rounded-lg">
                            {m.id_maquina}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-gray-800">{m.nombre}</td>
                        <td className="px-4 py-3 text-gray-500">
                          {[m.marca, m.modelo].filter(Boolean).join(' / ') || '—'}
                        </td>
                        <td className="px-4 py-3 text-gray-500">{mapaAmbientes[m.id_ambiente] || '—'}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${colores.bg} ${colores.text}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${colores.dot}`} />
                            {m.estado}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-500">{m.criticidad || '—'}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => abrirEditar(m)}
                            className="inline-flex items-center gap-1 text-[#1E3A5F] hover:underline text-sm font-medium"
                          >
                            <Pencil size={13} />
                            Editar
                          </button>
                        </td>
                      </tr>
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