import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AppLayout from './AppLayout';
import { obtenerSesion } from '../services/api';

vi.mock('../services/api', () => ({
  obtenerSesion: vi.fn(),
  logout: vi.fn(),
}));

// AppLayout usa useTheme() directamente (para el boton de sol/luna),
// ademas de usePaleta (ya cubierto por el mock global en setup.js).
vi.mock('../context/ThemeContext', () => ({
  useTheme: () => ({ esClaro: false, alternarTema: vi.fn() }),
}));

// NotificationBell hace polling real a la API; lo mockeamos para
// que este test se enfoque solo en el filtrado de menu por rol.
vi.mock('./NotificationBell', () => ({
  default: () => <div data-testid="notification-bell-mock" />,
}));

function renderConSesion(rol, nombre = 'Usuario Test') {
  obtenerSesion.mockReturnValue({ rol, nombre });
  return render(
    <MemoryRouter>
      <AppLayout>
        <div>Contenido de prueba</div>
      </AppLayout>
    </MemoryRouter>
  );
}

describe('AppLayout - filtrado de menu por rol', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('Administrador ve todos los grupos del menu', () => {
    renderConSesion('Administrador');

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Ambientes')).toBeInTheDocument();
    expect(screen.getByText('Máquinas')).toBeInTheDocument();
    expect(screen.getByText('Usuarios')).toBeInTheDocument();
    expect(screen.getByText('Historial')).toBeInTheDocument();
    expect(screen.getByText('Almacén')).toBeInTheDocument();
  });

  test('Almacenero solo ve Almacen, nada de infraestructura ni usuarios', () => {
    renderConSesion('Almacenero');

    expect(screen.getByText('Almacén')).toBeInTheDocument();
    expect(screen.queryByText('Dashboard')).not.toBeInTheDocument();
    expect(screen.queryByText('Usuarios')).not.toBeInTheDocument();
    expect(screen.queryByText('Máquinas')).not.toBeInTheDocument();
    expect(screen.queryByText('Historial')).not.toBeInTheDocument();
  });

  test('Tecnico no ve ningun item (la web es exclusiva de Admin/Almacenero)', () => {
    renderConSesion('Tecnico');

    expect(screen.queryByText('Dashboard')).not.toBeInTheDocument();
    expect(screen.queryByText('Almacén')).not.toBeInTheDocument();
    expect(screen.queryByText('Usuarios')).not.toBeInTheDocument();
  });

  test('muestra el nombre y rol de la sesion activa', () => {
    renderConSesion('Administrador', 'Angel Prueba');
    expect(screen.getByText('Angel Prueba')).toBeInTheDocument();
    expect(screen.getByText('Administrador')).toBeInTheDocument();
  });

  test('renderiza el contenido hijo (children)', () => {
    renderConSesion('Administrador');
    expect(screen.getByText('Contenido de prueba')).toBeInTheDocument();
  });
});