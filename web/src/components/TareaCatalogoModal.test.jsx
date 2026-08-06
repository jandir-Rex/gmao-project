import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TareaCatalogoModal from './TareaCatalogoModal';
import api from '../services/api';

vi.mock('../services/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
}));

describe('TareaCatalogoModal', () => {
  let onClose, onGuardado;

  beforeEach(() => {
    vi.clearAllMocks();
    onClose = vi.fn();
    onGuardado = vi.fn();
  });

  test('modo crear: rechaza sin nombre', async () => {
    const usuario = userEvent.setup();
    render(<TareaCatalogoModal tarea={null} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.click(screen.getByRole('button', { name: /crear tarea/i }));

    expect(screen.getByText('El nombre / tipo de trabajo es obligatorio')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  test('modo crear: envia el payload con actividades filtradas (descarta vacias)', async () => {
    const usuario = userEvent.setup();
    api.post.mockResolvedValueOnce({ data: {} });

    render(<TareaCatalogoModal tarea={null} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.type(screen.getByPlaceholderText('Ej: RC-001'), 'RC-099');
    await usuario.type(
      screen.getByPlaceholderText('Ej: Limpieza: Mesas de trabajo y área de operación.'),
      'Tarea de prueba'
    );

    // Agrega una actividad y la deja con texto; el modal parte sin actividades
    await usuario.click(screen.getByText('Agregar actividad'));
    await usuario.type(
      screen.getByPlaceholderText('Ej: Retirar herramientas y materiales.'),
      'Verificar nivel de aceite'
    );

    await usuario.click(screen.getByRole('button', { name: /crear tarea/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        '/tareas-catalogo',
        expect.objectContaining({
          codigo: 'RC-099',
          nombre: 'Tarea de prueba',
          actividades: [expect.objectContaining({ actividad: 'Verificar nivel de aceite' })],
        })
      );
    });
    expect(onGuardado).toHaveBeenCalled();
  });

  test('modo editar: precarga nombre, codigo y actividades existentes', () => {
    const tareaExistente = {
      id_tarea: 7,
      codigo: 'RC-007',
      nombre: 'Tarea Existente',
      tipo_trabajo: 'Limpieza',
      frecuencia: 'Diaria',
      duracion_estimada_min: 15,
      asignacion_default: 'Mantenimiento',
      actividades: [{ actividad: 'Actividad precargada', hh: 0.5, tiempo_min: 15 }],
    };
    render(<TareaCatalogoModal tarea={tareaExistente} onClose={onClose} onGuardado={onGuardado} />);

    expect(screen.getByDisplayValue('RC-007')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Tarea Existente')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Actividad precargada')).toBeInTheDocument();
    expect(screen.getByText('Guardar cambios')).toBeInTheDocument();
  });

  test('permite quitar una actividad agregada antes de guardar', async () => {
    const usuario = userEvent.setup();
    render(<TareaCatalogoModal tarea={null} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.click(screen.getByText('Agregar actividad'));
    expect(screen.getByPlaceholderText('Ej: Retirar herramientas y materiales.')).toBeInTheDocument();

    // El boton de quitar (icono Trash2) no tiene texto accesible propio en el JSX;
    // se ubica por ser el unico boton "extra" dentro de la fila de la actividad
    const botonesEnFila = screen.getAllByRole('button');
    const botonQuitar = botonesEnFila.find((b) => b.className.includes('text-red-500') && !b.textContent.includes('Cancelar'));
    await usuario.click(botonQuitar);

    expect(screen.queryByPlaceholderText('Ej: Retirar herramientas y materiales.')).not.toBeInTheDocument();
  });

  test('muestra el error del backend si falla el guardado', async () => {
    const usuario = userEvent.setup();
    api.post.mockRejectedValueOnce({ response: { data: { error: 'Ya existe una tarea con ese código' } } });

    render(<TareaCatalogoModal tarea={null} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.type(
      screen.getByPlaceholderText('Ej: Limpieza: Mesas de trabajo y área de operación.'),
      'Tarea duplicada'
    );
    await usuario.click(screen.getByRole('button', { name: /crear tarea/i }));

    await waitFor(() => {
      expect(screen.getByText('Ya existe una tarea con ese código')).toBeInTheDocument();
    });
  });

  test('boton cancelar llama a onClose', async () => {
    const usuario = userEvent.setup();
    render(<TareaCatalogoModal tarea={null} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.click(screen.getByRole('button', { name: /cancelar/i }));
    expect(onClose).toHaveBeenCalled();
  });
});