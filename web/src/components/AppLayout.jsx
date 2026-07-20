import { NavLink, useNavigate } from 'react-router-dom';
import { logout, obtenerSesion } from '../services/api';
import {
  LayoutDashboard,
  Package,
  ClipboardList,
  History,
  LogOut,
  Settings,
  Users,
} from 'lucide-react';

const ITEMS_MENU = [
  { to: '/admin', icono: LayoutDashboard, texto: 'Dashboard', roles: ['Administrador'] },
  { to: '/maquinas', icono: Settings, texto: 'Máquinas', roles: ['Administrador'] },
  { to: '/ot', icono: ClipboardList, texto: 'Órdenes de trabajo', roles: ['Administrador'] },
  { to: '/almacen', icono: Package, texto: 'Almacén', roles: ['Administrador', 'Almacenero'] },
  { to: '/usuarios', icono: Users, texto: 'Usuarios', roles: ['Administrador'] },
  { to: '/historial', icono: History, texto: 'Historial', roles: ['Administrador'] },
];

// Envuelve cualquier pagina del panel con el sidebar fijo.
// Uso: <AppLayout><MiPagina /></AppLayout>
export default function AppLayout({ children }) {
  const sesion = obtenerSesion();
  const navigate = useNavigate();

  const itemsVisibles = ITEMS_MENU.filter((item) => item.roles.includes(sesion?.rol));

  function cerrarSesion() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside
        className="w-64 text-white flex flex-col shrink-0 relative overflow-hidden"
        style={{ background: 'linear-gradient(160deg, #1A2B45 0%, #0B1420 60%, #000000 100%)' }}
      >
        {/* Glow violeta decorativo en la esquina superior */}
        <div
          className="absolute -top-10 -left-10 w-40 h-40 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.25) 0%, transparent 70%)' }}
        />

        <div className="px-5 py-5 flex items-center gap-3 border-b border-white/10 relative">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #7C3AED, #4C1D95)' }}
          >
            <Settings size={17} className="text-white" />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight">GMAO</p>
            <p className="text-[11px] text-white/50">Panel de gestión</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 relative">
          {itemsVisibles.map(({ to, icono: Icono, texto }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'text-white border-l-2 border-[#7C3AED]'
                    : 'text-white/60 hover:bg-white/5 hover:text-white'
                }`
              }
              style={({ isActive }) =>
                isActive ? { background: 'rgba(124,58,237,0.25)' } : undefined
              }
            >
              <Icono size={17} />
              {texto}
            </NavLink>
          ))}
        </nav>

        <div className="px-3 py-4 border-t border-white/10 relative">
          <div className="px-3 py-2 mb-2">
            <p className="text-xs font-semibold text-white truncate">{sesion?.nombre}</p>
            <p className="text-[11px] text-white/50">{sesion?.rol}</p>
          </div>
          <button
            onClick={cerrarSesion}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/60 hover:bg-white/5 hover:text-white transition"
          >
            <LogOut size={17} />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Contenido */}
      <div className="flex-1 min-w-0 min-h-screen">{children}</div>
    </div>
  );
}