import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import UsuarioModal from './UsuarioModal';
import api from '../services/api';

vi.mock('../services/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
}));

describe('UsuarioModal', () => {
  let onClose, onGuardado;

  beforeEach(() => {
    vi.clearAllMocks();
    onClose = vi.fn();
    onGuardado = vi.fn();
  });

  test('modo crear: rechaza enviar sin nombre', async () => {
    const usuario = userEvent.setup();
    render(<UsuarioModal usuario={null} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.click(screen.getByRole('button', { name: /crear usuario/i }));

    expect(screen.getByText('El nombre es obligatorio')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  test('modo crear: rechaza correo invalido', async () => {
    const usuario = userEvent.setup();
    const { container } = render(<UsuarioModal usuario={null} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.type(screen.getByPlaceholderText('Ej: Juan Pérez'), 'Juan Perez');
    // El input es type="email": el navegador bloquea el submit via clic si el
    // valor no tiene formato minimo de correo, antes de que corra nuestro JS.
    // Disparamos el evento submit directo sobre el <form> para probar la
    // validacion propia del componente, no la validacion nativa del navegador.
    await usuario.type(screen.getByPlaceholderText('nombre@empresa.com'), 'correo-sin-arroba');
    fireEvent.submit(container.querySelector('form'));

    expect(screen.getByText('Ingresa un correo válido')).toBeInTheDocument();
  });

  test('modo crear: rechaza password corto', async () => {
    const usuario = userEvent.setup();
    render(<UsuarioModal usuario={null} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.type(screen.getByPlaceholderText('Ej: Juan Pérez'), 'Juan Perez');
    await usuario.type(screen.getByPlaceholderText('nombre@empresa.com'), 'juan@test.com');
    await usuario.type(screen.getByPlaceholderText('Mínimo 6 caracteres'), '123');
    await usuario.click(screen.getByRole('button', { name: /crear usuario/i }));

    expect(screen.getByText('La contraseña debe tener al menos 6 caracteres')).toBeInTheDocument();
  });

  test('modo crear: envia el payload correcto y llama onGuardado', async () => {
    const usuario = userEvent.setup();
    api.post.mockResolvedValueOnce({ data: { id_usuario: 99 } });

    render(<UsuarioModal usuario={null} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.type(screen.getByPlaceholderText('Ej: Juan Pérez'), 'Juan Perez');
    await usuario.type(screen.getByPlaceholderText('nombre@empresa.com'), 'juan@test.com');
    await usuario.type(screen.getByPlaceholderText('Mínimo 6 caracteres'), 'clave123');
    await usuario.click(screen.getByRole('button', { name: /crear usuario/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/usuarios', {
        nombre: 'Juan Perez',
        correo: 'juan@test.com',
        password: 'clave123',
        rol: 'Tecnico',
      });
    });
    expect(onGuardado).toHaveBeenCalled();
  });

  test('modo editar: precarga los datos del usuario existente', () => {
    const usuarioExistente = {
      id_usuario: 5,
      nombre: 'Ana Existente',
      correo: 'ana@test.com',
      rol: 'Almacenero',
      activo: 1,
    };
    render(<UsuarioModal usuario={usuarioExistente} onClose={onClose} onGuardado={onGuardado} />);

    expect(screen.getByDisplayValue('Ana Existente')).toBeInTheDocument();
    expect(screen.getByDisplayValue('ana@test.com')).toBeInTheDocument();
    expect(screen.getByText('Guardar cambios')).toBeInTheDocument();
  });

  test('modo editar: permite guardar sin cambiar la contraseña', async () => {
    const usuario = userEvent.setup();
    api.put.mockResolvedValueOnce({ data: {} });

    const usuarioExistente = {
      id_usuario: 5,
      nombre: 'Ana Existente',
      correo: 'ana@test.com',
      rol: 'Almacenero',
      activo: 1,
    };
    render(<UsuarioModal usuario={usuarioExistente} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.click(screen.getByRole('button', { name: /guardar cambios/i }));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith('/usuarios/5', {
        nombre: 'Ana Existente',
        correo: 'ana@test.com',
        rol: 'Almacenero',
        activo: true,
      });
    });
  });

  test('boton cancelar llama a onClose sin guardar', async () => {
    const usuario = userEvent.setup();
    render(<UsuarioModal usuario={null} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.click(screen.getByRole('button', { name: /cancelar/i }));

    expect(onClose).toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
  });

  test('muestra el error del backend si falla el guardado', async () => {
    const usuario = userEvent.setup();
    api.post.mockRejectedValueOnce({ response: { data: { error: 'Ya existe una cuenta con ese correo' } } });

    render(<UsuarioModal usuario={null} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.type(screen.getByPlaceholderText('Ej: Juan Pérez'), 'Juan Perez');
    await usuario.type(screen.getByPlaceholderText('nombre@empresa.com'), 'repetido@test.com');
    await usuario.type(screen.getByPlaceholderText('Mínimo 6 caracteres'), 'clave123');
    await usuario.click(screen.getByRole('button', { name: /crear usuario/i }));

    await waitFor(() => {
      expect(screen.getByText('Ya existe una cuenta con ese correo')).toBeInTheDocument();
    });
    expect(onGuardado).not.toHaveBeenCalled();
  });
});