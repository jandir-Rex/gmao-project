import { useEffect, useMemo, useState } from 'react';
import api, { obtenerSesion } from '../services/api';
import AppLayout from '../components/AppLayout';
import UsuarioModal from '../components/UsuarioModal';
import { usePaleta } from '../context/paleta';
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

// Los colores de las etiquetas de rol se mantienen fijos en los dos temas
// (funcionan bien tanto en fondo oscuro como claro, son solo acentos).
const COLOR_ROL = {
  Administrador: { bg: 'bg-purple-500/10', text: 'text-purple-500', icono: ShieldCheck },
  Almacenero: { bg: 'bg-blue-500/10', text: 'text-blue-500', icono: Package },
  Tecnico: { bg: 'bg-orange-500/10', text: 'text-orange-500', icono: Wrench },
};

const FILTROS_ROL = ['Todos', 'Administrador', 'Almacenero', 'Tecnico'];

export default function UsuariosPage() {
  const sesion = obtenerSesion();
  const p = usePaleta();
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
      <div className="min-h-screen" style={{ background: p.fondoPagina }}>
        <header className={`relative px-6 py-4 flex items-center justify-between border-b ${p.borde}`}>
          <div className="absolute bottom-0 left-0 w-full h-[2px]" style={{ background: p.lineaAcento }} />
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl ${p.tarjeta} flex items-center justify-center`}>
              <Users size={18} className={p.textoPrincipal} />
            </div>
            <div>
              <h1 className={`text-lg font-bold ${p.textoPrincipal} leading-tight`}>Usuarios</h1>
              <p className={`text-xs ${p.textoTerciario}`}>Gestión de cuentas y roles</p>
            </div>
          </div>
          <button
            onClick={abrirCrear}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-sm font-semibold shadow-sm transition hover:opacity-90"
            style={{ background: p.botonPrimario, boxShadow: p.sombraBotonPrimario }}
          >
            <Plus size={16} />
            Nuevo usuario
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
                placeholder="Buscar por nombre o correo..."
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

            <button
              onClick={() => setVerInactivos((v) => !v)}
              className={`px-4 py-2.5 rounded-xl text-sm font-medium transition border ${
                verInactivos
                  ? `${p.textoPrincipal} border-[#7C3AED] bg-[#7C3AED]/10`
                  : `${p.tarjeta} ${p.borde} ${p.textoSecundario} ${p.hoverFondo} ${p.hoverTexto}`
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
                      : `${p.tarjeta} border ${p.borde} ${p.textoSecundario} ${p.hoverFondo} ${p.hoverTexto}`
                  }`}
                  style={activo ? { background: p.botonPrimario } : undefined}
                >
                  {r === 'Tecnico' ? 'Técnico' : r}
                </button>
              );
            })}
          </div>

          {!cargando && (
            <p className={`text-xs ${p.textoTerciario} mb-3`}>
              {usuariosVisibles.length} usuario{usuariosVisibles.length === 1 ? '' : 's'}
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
                    <td colSpan={5} className={`px-4 py-10 text-center ${p.textoTerciario}`}>
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 size={22} className={`animate-spin ${p.textoPrincipal}`} />
                        <span className="text-xs">Cargando usuarios...</span>
                      </div>
                    </td>
                  </tr>
                )}

                {!cargando && usuariosVisibles.length === 0 && (
                  <tr>
                    <td colSpan={5} className={`px-4 py-10 text-center ${p.textoTerciario}`}>
                      <div className="flex flex-col items-center gap-2">
                        <Inbox size={26} className={p.textoTenue} />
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
                      <tr key={u.id_usuario} className={`border-t ${p.borde} ${p.tarjetaHover} transition`}>
                        <td className={`px-4 py-3 font-medium ${p.textoPrincipal}`}>
                          {u.nombre}
                          {esUsuarioActual && (
                            <span className={`ml-2 text-[10px] ${p.textoTerciario} font-normal`}>(tú)</span>
                          )}
                        </td>
                        <td className={`px-4 py-3 ${p.textoSecundario}`}>{u.correo}</td>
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
                              u.activo ? 'bg-emerald-500/10 text-emerald-500' : `${p.tarjeta} ${p.textoTerciario}`
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${u.activo ? 'bg-emerald-500' : p.textoTenue}`} />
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