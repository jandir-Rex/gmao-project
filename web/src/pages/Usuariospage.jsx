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
  Administrador: { bg: 'bg-purple-500/10', text: 'text-purple-400', icono: ShieldCheck },
  Almacenero: { bg: 'bg-blue-500/10', text: 'text-blue-400', icono: Package },
  Tecnico: { bg: 'bg-orange-500/10', text: 'text-orange-400', icono: Wrench },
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
      <div
        className="min-h-screen"
        style={{
          background: 'linear-gradient(160deg, #1A1030 0%, #0B0B14 45%, #000000 100%)',
        }}
      >
        <header className="relative px-6 py-4 flex items-center justify-between border-b border-white/10">
          <div
            className="absolute bottom-0 left-0 w-full h-[2px]"
            style={{ background: 'linear-gradient(to right, #7C3AED, #4C1D95, transparent)' }}
          />
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
              <Users size={18} className="text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white leading-tight">Usuarios</h1>
              <p className="text-xs text-white/40">Gestión de cuentas y roles</p>
            </div>
          </div>
          <button
            onClick={abrirCrear}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-sm font-semibold shadow-sm transition hover:opacity-90"
            style={{
              background: 'linear-gradient(135deg, #7C3AED, #4C1D95)',
              boxShadow: '0 2px 10px rgba(124,58,237,0.4)',
            }}
          >
            <Plus size={16} />
            Nuevo usuario
          </button>
        </header>

        <main className="p-6 max-w-6xl mx-auto">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <div className="relative flex-1 min-w-[260px]">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
              <input
                type="text"
                value={buscar}
                onChange={(e) => setBuscar(e.target.value)}
                placeholder="Buscar por nombre o correo..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-white/10 bg-white/5 text-white placeholder:text-white/30 focus:border-[#7C3AED] outline-none text-sm transition"
              />
              {buscar && (
                <button
                  onClick={() => setBuscar('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <button
              onClick={() => setVerInactivos((v) => !v)}
              className={`px-4 py-2.5 rounded-xl text-sm font-medium transition ${
                verInactivos
                  ? 'bg-white text-[#0B0B14]'
                  : 'bg-white/5 border border-white/10 text-white/70 hover:bg-white/10 hover:text-white'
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
                      ? 'text-white'
                      : 'bg-white/5 border border-white/10 text-white/60 hover:bg-white/10 hover:text-white'
                  }`}
                  style={activo ? { background: 'linear-gradient(135deg, #7C3AED, #4C1D95)' } : undefined}
                >
                  {r === 'Tecnico' ? 'Técnico' : r}
                </button>
              );
            })}
          </div>

          {!cargando && (
            <p className="text-xs text-white/40 mb-3">
              {usuariosVisibles.length} usuario{usuariosVisibles.length === 1 ? '' : 's'}
              {buscar && ` · filtrado por "${buscar}"`}
            </p>
          )}

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-300 text-sm rounded-xl p-3 mb-4">
              {error}
            </div>
          )}

          <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-white/5 text-white/40 text-xs uppercase tracking-wide text-left">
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
                    <td colSpan={5} className="px-4 py-10 text-center text-white/40">
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 size={22} className="animate-spin text-white" />
                        <span className="text-xs">Cargando usuarios...</span>
                      </div>
                    </td>
                  </tr>
                )}

                {!cargando && usuariosVisibles.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-white/40">
                      <div className="flex flex-col items-center gap-2">
                        <Inbox size={26} className="text-white/20" />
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
                      <tr key={u.id_usuario} className="border-t border-white/10 hover:bg-white/5 transition">
                        <td className="px-4 py-3 font-medium text-white">
                          {u.nombre}
                          {esUsuarioActual && (
                            <span className="ml-2 text-[10px] text-white/40 font-normal">(tú)</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-white/50">{u.correo}</td>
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
                              u.activo ? 'bg-emerald-500/10 text-emerald-400' : 'bg-white/5 text-white/40'
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${u.activo ? 'bg-emerald-400' : 'bg-white/30'}`} />
                            {u.activo ? 'Activo' : 'Inactivo'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => abrirEditar(u)}
                            className="inline-flex items-center gap-1 text-[#A78BFA] hover:underline text-sm font-medium"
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