import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MaquinaModal from './MaquinaModal';
import api from '../services/api';

vi.mock('../services/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
}));

const AMBIENTES = [{ id_ambiente: 1, nombre: 'Planta 1' }, { id_ambiente: 2, nombre: 'Planta 2' }];

describe('MaquinaModal', () => {
  let onClose, onGuardado;

  beforeEach(() => {
    vi.clearAllMocks();
    onClose = vi.fn();
    onGuardado = vi.fn();
  });

  test('modo crear: rechaza sin nombre', async () => {
    const usuario = userEvent.setup();
    render(<MaquinaModal maquina={null} ambientes={AMBIENTES} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.click(screen.getByRole('button', { name: /crear máquina/i }));

    expect(screen.getByText('El nombre es obligatorio')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  test('modo crear: rechaza sin ambiente seleccionado', async () => {
    const usuario = userEvent.setup();
    render(<MaquinaModal maquina={null} ambientes={AMBIENTES} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.type(screen.getByPlaceholderText('Ej: Torno Paralelo'), 'Torno Nuevo');
    await usuario.click(screen.getByRole('button', { name: /crear máquina/i }));

    expect(screen.getByText('Selecciona a qué planta pertenece')).toBeInTheDocument();
  });

  test('modo crear: rechaza sin codigo de activo', async () => {
    const usuario = userEvent.setup();
    render(<MaquinaModal maquina={null} ambientes={AMBIENTES} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.type(screen.getByPlaceholderText('Ej: Torno Paralelo'), 'Torno Nuevo');
    await usuario.selectOptions(screen.getByDisplayValue('Selecciona una planta...'), '1');
    await usuario.click(screen.getByRole('button', { name: /crear máquina/i }));

    expect(screen.getByText('El código de activo es obligatorio')).toBeInTheDocument();
  });

  test('modo crear: envia el payload correcto', async () => {
    const usuario = userEvent.setup();
    api.post.mockResolvedValueOnce({ data: {} });

    render(<MaquinaModal maquina={null} ambientes={AMBIENTES} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.type(screen.getByPlaceholderText('Ej: ME005'), 'me099');
    await usuario.type(screen.getByPlaceholderText('Ej: Torno Paralelo'), 'Torno Nuevo');
    await usuario.selectOptions(screen.getByDisplayValue('Selecciona una planta...'), '1');
    await usuario.click(screen.getByRole('button', { name: /crear máquina/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        '/maquinas',
        expect.objectContaining({
          id_maquina: 'ME099', // el input fuerza mayusculas via toUpperCase()
          nombre: 'Torno Nuevo',
          id_ambiente: 1,
        })
      );
    });
    expect(onGuardado).toHaveBeenCalled();
  });

  test('modo editar: el codigo de activo queda deshabilitado', () => {
    const maquinaExistente = {
      id_maquina: 'ME001',
      nombre: 'Torno Existente',
      id_ambiente: 1,
      estado: 'Operativo',
      en_pmp: 0,
    };
    render(<MaquinaModal maquina={maquinaExistente} ambientes={AMBIENTES} onClose={onClose} onGuardado={onGuardado} />);

    const inputCodigo = screen.getByDisplayValue('ME001');
    expect(inputCodigo).toBeDisabled();
    expect(screen.getByText('El código de activo no se puede modificar')).toBeInTheDocument();
  });

  test('modo editar: envia PUT con el codigo original', async () => {
    const usuario = userEvent.setup();
    api.put.mockResolvedValueOnce({ data: {} });

    const maquinaExistente = {
      id_maquina: 'ME001',
      nombre: 'Torno Existente',
      id_ambiente: 1,
      estado: 'Operativo',
      en_pmp: 0,
    };
    render(<MaquinaModal maquina={maquinaExistente} ambientes={AMBIENTES} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.click(screen.getByRole('button', { name: /guardar cambios/i }));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalledWith('/maquinas/ME001', expect.objectContaining({ id_maquina: 'ME001' }));
    });
  });

  test('muestra el error del backend si falla el guardado', async () => {
    const usuario = userEvent.setup();
    api.post.mockRejectedValueOnce({ response: { data: { error: "Ya existe una maquina con el codigo 'ME099'" } } });

    render(<MaquinaModal maquina={null} ambientes={AMBIENTES} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.type(screen.getByPlaceholderText('Ej: ME005'), 'me099');
    await usuario.type(screen.getByPlaceholderText('Ej: Torno Paralelo'), 'Torno Nuevo');
    await usuario.selectOptions(screen.getByDisplayValue('Selecciona una planta...'), '1');
    await usuario.click(screen.getByRole('button', { name: /crear máquina/i }));

    await waitFor(() => {
      expect(screen.getByText("Ya existe una maquina con el codigo 'ME099'")).toBeInTheDocument();
    });
  });

  test('boton cancelar llama a onClose', async () => {
    const usuario = userEvent.setup();
    render(<MaquinaModal maquina={null} ambientes={AMBIENTES} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.click(screen.getByRole('button', { name: /cancelar/i }));
    expect(onClose).toHaveBeenCalled();
  });
});