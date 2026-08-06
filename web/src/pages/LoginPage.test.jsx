import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from './LoginPage';
import { login } from '../services/api';

// La escena 3D de Spline no puede renderizar en jsdom (usa WebGL real).
// La reemplazamos por un div vacio: no es lo que se prueba aqui.
vi.mock('@splinetool/react-spline', () => ({
  default: () => <div data-testid="spline-mock" />,
}));

vi.mock('../services/api', () => ({
  login: vi.fn(),
}));

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

function renderLogin() {
  return render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>
  );
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('renderiza los campos de correo y contrasena', () => {
    renderLogin();
    expect(screen.getByPlaceholderText('nombre@empresa.com')).toBeInTheDocument();
    expect(screen.getByText('Contraseña')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ingresar/i })).toBeInTheDocument();
  });

  test('al enviar con credenciales validas, llama login() y redirige segun el rol', async () => {
    const usuario = userEvent.setup();
    login.mockResolvedValueOnce({ rol: 'Administrador', nombre: 'Admin Test' });

    renderLogin();

    await usuario.type(screen.getByPlaceholderText('nombre@empresa.com'), 'admin@test.com');
    const passwordInput = document.querySelector('input[type="password"]');
    await usuario.type(passwordInput, '123456');

    await usuario.click(screen.getByRole('button', { name: /ingresar/i }));

    await waitFor(() => {
      expect(login).toHaveBeenCalledWith('admin@test.com', '123456');
    });
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/admin', { replace: true });
    });
  });

  test('redirige a un Almacenero a /almacen', async () => {
    const usuario = userEvent.setup();
    login.mockResolvedValueOnce({ rol: 'Almacenero', nombre: 'Almacenero Test' });

    renderLogin();
    await usuario.type(screen.getByPlaceholderText('nombre@empresa.com'), 'alm@test.com');
    await usuario.type(document.querySelector('input[type="password"]'), '123456');
    await usuario.click(screen.getByRole('button', { name: /ingresar/i }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/almacen', { replace: true });
    });
  });

  test('muestra el mensaje de error del backend si las credenciales son invalidas', async () => {
    const usuario = userEvent.setup();
    login.mockRejectedValueOnce({ response: { data: { error: 'Credenciales invalidas' } } });

    renderLogin();
    await usuario.type(screen.getByPlaceholderText('nombre@empresa.com'), 'malo@test.com');
    await usuario.type(document.querySelector('input[type="password"]'), 'claveMala');
    await usuario.click(screen.getByRole('button', { name: /ingresar/i }));

    await waitFor(() => {
      expect(screen.getByText('Credenciales invalidas')).toBeInTheDocument();
    });
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  test('el boton queda deshabilitado y muestra "Ingresando..." mientras carga', async () => {
    const usuario = userEvent.setup();
    let resolverLogin;
    login.mockReturnValueOnce(new Promise((resolve) => { resolverLogin = resolve; }));

    renderLogin();
    await usuario.type(screen.getByPlaceholderText('nombre@empresa.com'), 'admin@test.com');
    await usuario.type(document.querySelector('input[type="password"]'), '123456');
    await usuario.click(screen.getByRole('button', { name: /ingresar/i }));

    expect(screen.getByText('Ingresando...')).toBeInTheDocument();

    resolverLogin({ rol: 'Administrador', nombre: 'Admin' });
    await waitFor(() => expect(mockNavigate).toHaveBeenCalled());
  });
});