import { NavLink, useNavigate } from 'react-router-dom';
import { logout, obtenerSesion } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { usePaleta } from '../context/paleta';
import {
  LayoutDashboard,
  Package,
  ClipboardList,
  History,
  LogOut,
  Settings,
  Users,
  Sun,
  Moon,
  Building2,
  ListChecks,
  FileText,
  Calendar,
} from 'lucide-react';

const ITEMS_MENU = [
  { to: '/admin', icono: LayoutDashboard, texto: 'Dashboard', roles: ['Administrador'] },
  { to: '/ambientes', icono: Building2, texto: 'Ambientes', roles: ['Administrador'] },
  { to: '/maquinas', icono: Settings, texto: 'Máquinas', roles: ['Administrador'] },
  { to: '/checklist', icono: ListChecks, texto: 'Hoja de Chequeo', roles: ['Administrador'] },
  { to: '/ot', icono: ClipboardList, texto: 'Órdenes de trabajo', roles: ['Administrador'] },
  { to: '/almacen', icono: Package, texto: 'Almacén', roles: ['Administrador', 'Almacenero'] },
  { to: '/usuarios', icono: Users, texto: 'Usuarios', roles: ['Administrador'] },
  { to: '/historial', icono: History, texto: 'Historial', roles: ['Administrador'] },
  { to: '/planificaciones', icono: FileText, texto: 'Planificaciones', roles: ['Administrador'] },
  { to: '/programacion', icono: Calendar, texto: 'Programación', roles: ['Administrador'] },
  { to: '/lista-trabajos', icono: ClipboardList, texto: 'Lista de Trabajos', roles: ['Administrador'] },
  
];

// Envuelve cualquier pagina del panel con el sidebar fijo.
// Uso: <AppLayout><MiPagina /></AppLayout>
export default function AppLayout({ children }) {
  const sesion = obtenerSesion();
  const navigate = useNavigate();
  const { esClaro, alternarTema } = useTheme();
  const p = usePaleta();

  const itemsVisibles = ITEMS_MENU.filter((item) => item.roles.includes(sesion?.rol));

  function cerrarSesion() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside
        className={`w-64 flex flex-col shrink-0 relative overflow-hidden ${p.textoPrincipal}`}
        style={{ background: p.fondoSidebar }}
      >
        {/* Glow violeta decorativo en la esquina superior */}
        <div
          className="absolute -top-10 -left-10 w-40 h-40 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(124,58,237,0.25) 0%, transparent 70%)' }}
        />

        <div className={`px-5 py-5 flex items-center gap-3 border-b ${p.borde} relative`}>
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: p.botonPrimario }}
          >
            <Settings size={17} className="text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold leading-tight">GMAO</p>
            <p className={`text-[11px] ${p.textoTerciario}`}>Panel de gestión</p>
          </div>

          {/* Botón de alternar tema */}
          <button
            onClick={alternarTema}
            title={esClaro ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${p.borde} ${p.hoverFondo} transition`}
          >
            {esClaro ? <Moon size={14} /> : <Sun size={14} />}
          </button>
        </div>

        <nav className="px-3 py-4 space-y-1 relative">
          {itemsVisibles.map(({ to, icono: Icono, texto }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? `${p.textoPrincipal} border-l-2 border-[#7C3AED]`
                    : `${p.textoSecundario} ${p.hoverFondo} ${p.hoverTexto}`
                }`
              }
              style={({ isActive }) =>
                isActive ? { background: 'rgba(124,58,237,0.2)' } : undefined
              }
            >
              <Icono size={17} />
              {texto}
            </NavLink>
          ))}
        </nav>

        <div className={`px-3 py-4 border-t ${p.borde} relative`}>
          <div className="px-3 py-2 mb-2">
            <p className={`text-xs font-semibold ${p.textoPrincipal} truncate`}>{sesion?.nombre}</p>
            <p className={`text-[11px] ${p.textoTerciario}`}>{sesion?.rol}</p>
          </div>
          <button
            onClick={cerrarSesion}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium ${p.textoSecundario} ${p.hoverFondo} ${p.hoverTexto} transition`}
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