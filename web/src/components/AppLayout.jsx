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
import NotificationBell from './NotificationBell';

const COLOR_ACENTO = '#1E3A5F'; // azul acero industrial
const COLOR_ACENTO_CLARO = '#5B84B1'; // version clara para iconos activos

const GRUPOS_MENU = [
  {
    titulo: 'General',
    items: [
      { to: '/admin', icono: LayoutDashboard, texto: 'Dashboard', roles: ['Administrador'] },
    ],
  },
  {
    titulo: 'Infraestructura',
    items: [
      { to: '/ambientes', icono: Building2, texto: 'Ambientes', roles: ['Administrador'] },
      { to: '/maquinas', icono: Settings, texto: 'Máquinas', roles: ['Administrador'] },
    ],
  },
  {
    titulo: 'Mantenimiento',
    items: [
      { to: '/checklist', icono: ListChecks, texto: 'Hoja de Chequeo', roles: ['Administrador'] },
      { to: '/lista-trabajos', icono: ClipboardList, texto: 'Lista de Trabajos', roles: ['Administrador'] },
      { to: '/planificaciones', icono: FileText, texto: 'Planificaciones', roles: ['Administrador'] },
      { to: '/programacion', icono: Calendar, texto: 'Programación', roles: ['Administrador'] },
      { to: '/ot', icono: ClipboardList, texto: 'Órdenes de trabajo', roles: ['Administrador'] },
    ],
  },
  {
    titulo: 'Recursos',
    items: [
      { to: '/almacen', icono: Package, texto: 'Almacén', roles: ['Administrador', 'Almacenero'] },
      { to: '/usuarios', icono: Users, texto: 'Usuarios', roles: ['Administrador'] },
    ],
  },
  {
    titulo: 'Reportes',
    items: [
      { to: '/historial', icono: History, texto: 'Historial', roles: ['Administrador'] },
    ],
  },
];

// Envuelve cualquier pagina del panel con el sidebar fijo.
// Uso: <AppLayout><MiPagina /></AppLayout>
export default function AppLayout({ children }) {
  const sesion = obtenerSesion();
  const navigate = useNavigate();
  const { esClaro, alternarTema } = useTheme();
  const p = usePaleta();

  const gruposVisibles = GRUPOS_MENU.map((grupo) => ({
    ...grupo,
    items: grupo.items.filter((item) => item.roles.includes(sesion?.rol)),
  })).filter((grupo) => grupo.items.length > 0);

  function cerrarSesion() {
    logout();
    navigate('/login');
  }

  return (
    <div className="h-screen flex overflow-hidden">
      {/* Sidebar - altura fija a la pantalla, no se mueve con el scroll del contenido */}
      <aside
        className={`w-64 h-screen flex flex-col shrink-0 relative overflow-hidden ${p.textoPrincipal}`}
        style={{ background: p.fondoSidebar }}
      >
        {/* Glow azul acero decorativo en la esquina superior */}
        <div
          className="absolute -top-10 -left-10 w-40 h-40 rounded-full pointer-events-none"
          style={{ background: `radial-gradient(circle, ${COLOR_ACENTO}40 0%, transparent 70%)` }}
        />

        <div className={`px-5 py-5 flex items-center gap-2 border-b ${p.borde} relative shrink-0`}>
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: COLOR_ACENTO }}
          >
            <Settings size={17} className="text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold leading-tight">GMAO</p>
            <p className={`text-[11px] ${p.textoTerciario}`}>Panel de gestión</p>
          </div>

          {/* Campanita: en el flujo normal, entre el logo y el tema, sin pisar nada */}
          <NotificationBell />

          {/* Botón de alternar tema */}
          <button
            onClick={alternarTema}
            title={esClaro ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${p.borde} ${p.hoverFondo} transition`}
          >
            {esClaro ? <Moon size={14} /> : <Sun size={14} />}
          </button>
        </div>

        <nav className="flex-1 min-h-0 overflow-y-auto scrollbar-hidden px-3 py-4 space-y-4 relative">
          {gruposVisibles.map((grupo) => (
            <div key={grupo.titulo}>
              <p
                className="px-3 mb-1.5 text-[10.5px] font-bold uppercase tracking-wider"
                style={{ color: esClaro ? '#6B7280' : 'rgba(255,255,255,0.45)' }}
              >
                {grupo.titulo}
              </p>
              <div className="space-y-0.5">
                {grupo.items.map(({ to, icono: Icono, texto }) => (
                  <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition group ${
                        isActive
                          ? `${p.textoPrincipal} font-semibold`
                          : `${p.textoSecundario} ${p.hoverFondo} ${p.hoverTexto}`
                      }`
                    }
                    style={({ isActive }) =>
                      isActive
                        ? {
                            background: `${COLOR_ACENTO}29`,
                            boxShadow: `inset 3px 0 0 0 ${COLOR_ACENTO}`,
                          }
                        : undefined
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icono size={17} color={isActive ? COLOR_ACENTO_CLARO : undefined} />
                        {texto}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className={`px-3 py-4 border-t ${p.borde} relative shrink-0`}>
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

      {/* Contenido - unico que hace scroll, el sidebar se queda fijo */}
      <div className="flex-1 min-w-0 h-screen overflow-y-auto">{children}</div>
    </div>
  );
}