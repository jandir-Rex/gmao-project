import { useEffect, useMemo, useState } from 'react';
import api, { obtenerSesion } from '../services/api';
import AppLayout from '../components/AppLayout';
import UsuarioModal from '../components/UsuarioModal';
import {
  Users,
  Search,
  Plus,
  Pencil,
  Loader2,
  Inbox,
  X,
  ShieldCheck,
  Package,
  Wrench,
} from 'lucide-react';

const COLOR_ROL = {
  Administrador: { bg: 'bg-purple-50', text: 'text-purple-700', icono: ShieldCheck },
  Almacenero: { bg: 'bg-blue-50', text: 'text-blue-700', icono: Package },
  Tecnico: { bg: 'bg-orange-50', text: 'text-orange-700', icono: Wrench },
};

const FILTROS_ROL = ['Todos', 'Administrador', 'Almacenero', 'Tecnico'];

export default function UsuariosPage() {
  const sesion = obtenerSesion();
  const [usuarios, setUsuarios] = useState([]);
  const [buscar, setBuscar] = useState('');
  const [filtroRol, setFiltroRol] = useState('Todos');
  const [verInactivos, setVerInactivos] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [usuarioEditando, setUsuarioEditando] = useState(null);

  useEffect(() => {
    cargarUsuarios();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtroRol, verInactivos]);

  async function cargarUsuarios() {
    setCargando(true);
    setError(null);
    try {
      const params = {};
      if (filtroRol !== 'Todos') params.rol = filtroRol;
      if (verInactivos) params.incluirInactivos = true;
      const { data } = await api.get('/usuarios', { params });
      setUsuarios(data);
    } catch {
      setError('No se pudieron cargar los usuarios.');
    } finally {
      setCargando(false);
    }
  }

  function abrirCrear() {
    setUsuarioEditando(null);
    setModalAbierto(true);
  }

  function abrirEditar(usuario) {
    setUsuarioEditando(usuario);
    setModalAbierto(true);
  }

  function cerrarModal() {
    setModalAbierto(false);
    setUsuarioEditando(null);
  }

  function manejarGuardado() {
    cerrarModal();
    cargarUsuarios();
  }

  const usuariosVisibles = useMemo(() => {
    const texto = buscar.trim().toLowerCase();
    if (!texto) return usuarios;
    return usuarios.filter((u) => {
      const campos = [u.nombre, u.correo];
      return campos.some((c) => c && c.toLowerCase().includes(texto));
    });
  }, [usuarios, buscar]);

  return (
    <AppLayout>
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#1E3A5F]/10 flex items-center justify-center">
              <Users size={18} className="text-[#1E3A5F]" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#1E3A5F] leading-tight">Usuarios</h1>
              <p className="text-xs text-gray-400">Gestión de cuentas y roles</p>
            </div>
          </div>
          <button
            onClick={abrirCrear}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#C9A24B] hover:bg-[#B8923D] text-white text-sm font-semibold shadow-sm shadow-[#C9A24B]/30 transition"
          >
            <Plus size={16} />
            Nuevo usuario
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
                placeholder="Buscar por nombre o correo..."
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

            <button
              onClick={() => setVerInactivos((v) => !v)}
              className={`px-4 py-2.5 rounded-xl text-sm font-medium transition ${
                verInactivos
                  ? 'bg-gray-700 text-white'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-100'
              }`}
            >
              {verInactivos ? 'Mostrando inactivos' : 'Incluir inactivos'}
            </button>
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            {FILTROS_ROL.map((r) => {
              const activo = filtroRol === r;
              return (
                <button
                  key={r}
                  onClick={() => setFiltroRol(r)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                    activo
                      ? 'bg-[#1E3A5F] text-white'
                      : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {r === 'Tecnico' ? 'Técnico' : r}
                </button>
              );
            })}
          </div>

          {!cargando && (
            <p className="text-xs text-gray-400 mb-3">
              {usuariosVisibles.length} usuario{usuariosVisibles.length === 1 ? '' : 's'}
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
                  <th className="px-4 py-3">Nombre</th>
                  <th className="px-4 py-3">Correo</th>
                  <th className="px-4 py-3">Rol</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {cargando && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-gray-400">
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 size={22} className="animate-spin text-[#1E3A5F]" />
                        <span className="text-xs">Cargando usuarios...</span>
                      </div>
                    </td>
                  </tr>
                )}

                {!cargando && usuariosVisibles.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-gray-400">
                      <div className="flex flex-col items-center gap-2">
                        <Inbox size={26} className="text-gray-300" />
                        <span className="text-xs">
                          {buscar ? `Sin resultados para "${buscar}"` : 'No hay usuarios para mostrar.'}
                        </span>
                      </div>
                    </td>
                  </tr>
                )}

                {!cargando &&
                  usuariosVisibles.map((u) => {
                    const colores = COLOR_ROL[u.rol] || COLOR_ROL.Tecnico;
                    const IconoRol = colores.icono;
                    const esUsuarioActual = u.id_usuario === sesion?.id_usuario;
                    return (
                      <tr key={u.id_usuario} className="border-t border-gray-100 hover:bg-gray-50/80 transition">
                        <td className="px-4 py-3 font-medium text-gray-800">
                          {u.nombre}
                          {esUsuarioActual && (
                            <span className="ml-2 text-[10px] text-gray-400 font-normal">(tú)</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-gray-500">{u.correo}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${colores.bg} ${colores.text}`}
                          >
                            <IconoRol size={11} />
                            {u.rol === 'Tecnico' ? 'Técnico' : u.rol}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                              u.activo ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${u.activo ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                            {u.activo ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => abrirEditar(u)}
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
          <UsuarioModal usuario={usuarioEditando} onClose={cerrarModal} onGuardado={manejarGuardado} />
        )}
      </div>
    </AppLayout>
  );
}