import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RepuestoModal from './RepuestoModal';
import api, { obtenerSesion } from '../services/api';

vi.mock('../services/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
  obtenerSesion: vi.fn(() => ({ id_usuario: 1, nombre: 'Admin Test', rol: 'Administrador' })),
}));

describe('RepuestoModal', () => {
  let onClose, onGuardado;

  beforeEach(() => {
    vi.clearAllMocks();
    obtenerSesion.mockReturnValue({ id_usuario: 1, nombre: 'Admin Test', rol: 'Administrador' });
    onClose = vi.fn();
    onGuardado = vi.fn();
  });

  test('modo crear: rechaza sin descripcion', async () => {
    const usuario = userEvent.setup();
    render(<RepuestoModal repuesto={null} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.click(screen.getByRole('button', { name: /crear repuesto/i }));

    expect(screen.getByText('La descripción es obligatoria')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  test('modo crear: envia el payload con stock inicial y minimo como numeros', async () => {
    const usuario = userEvent.setup();
    api.post.mockResolvedValueOnce({ data: { id_repuesto: 50 } });

    render(<RepuestoModal repuesto={null} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.type(screen.getByPlaceholderText('Ej: Faja de transmisión v-4'), 'Repuesto Nuevo');
    await usuario.click(screen.getByRole('button', { name: /crear repuesto/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        '/almacen',
        expect.objectContaining({
          descripcion: 'Repuesto Nuevo',
          stock_actual: 0,
          stock_minimo: 5,
          es_herramienta: false,
        })
      );
    });
    expect(onGuardado).toHaveBeenCalled();
  });

  test('marcar "es herramienta" se refleja en el payload enviado', async () => {
    const usuario = userEvent.setup();
    api.post.mockResolvedValueOnce({ data: {} });

    render(<RepuestoModal repuesto={null} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.type(screen.getByPlaceholderText('Ej: Faja de transmisión v-4'), 'Llave Nueva');
    await usuario.click(screen.getByText('Es herramienta (se presta y devuelve)'));
    await usuario.click(screen.getByRole('button', { name: /crear repuesto/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith('/almacen', expect.objectContaining({ es_herramienta: true }));
    });
  });

  test('modo editar: precarga los datos y bloquea el campo de stock actual', () => {
    const repuestoExistente = {
      id_repuesto: 10,
      descripcion: 'Repuesto Existente',
      unidad_medida: 'Unidades',
      stock_actual: 12,
      stock_minimo: 3,
      es_herramienta: 0,
    };
    render(<RepuestoModal repuesto={repuestoExistente} onClose={onClose} onGuardado={onGuardado} />);

    expect(screen.getByDisplayValue('Repuesto Existente')).toBeInTheDocument();
    expect(screen.getByText('Guardar cambios')).toBeInTheDocument();
    // El input de stock en modo edicion esta deshabilitado (se ajusta con
    // los paneles de Entrada/Salida, no editando el numero directo)
    const inputStock = screen.getByDisplayValue('12');
    expect(inputStock).toBeDisabled();
  });

  test('modo editar: el PUT no incluye stock_actual (se ajusta aparte)', async () => {
    const usuario = userEvent.setup();
    api.put.mockResolvedValueOnce({ data: {} });

    const repuestoExistente = {
      id_repuesto: 10,
      descripcion: 'Repuesto Existente',
      unidad_medida: 'Unidades',
      stock_actual: 12,
      stock_minimo: 3,
      es_herramienta: 0,
    };
    render(<RepuestoModal repuesto={repuestoExistente} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.click(screen.getByRole('button', { name: /guardar cambios/i }));

    await waitFor(() => {
      expect(api.put).toHaveBeenCalled();
      const payloadEnviado = api.put.mock.calls[0][1];
      expect(payloadEnviado.stock_actual).toBeUndefined();
    });
  });

  test('modo editar: registrar entrada de stock llama al endpoint correcto', async () => {
    const usuario = userEvent.setup();
    api.post.mockResolvedValueOnce({ data: {} });

    const repuestoExistente = {
      id_repuesto: 10,
      descripcion: 'Repuesto Existente',
      unidad_medida: 'Unidades',
      stock_actual: 12,
      stock_minimo: 3,
      es_herramienta: 0,
    };
    render(<RepuestoModal repuesto={repuestoExistente} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.click(screen.getByText('Registrar entrada'));
    await usuario.type(screen.getByPlaceholderText('Cantidad'), '5');
    await usuario.click(screen.getByText('Confirmar'));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        '/almacen/10/entrada',
        expect.objectContaining({ cantidad: 5, id_usuario: 1 })
      );
    });
  });

  test('registrar entrada rechaza cantidad vacia o 0', async () => {
    const usuario = userEvent.setup();
    const repuestoExistente = {
      id_repuesto: 10,
      descripcion: 'Repuesto Existente',
      unidad_medida: 'Unidades',
      stock_actual: 12,
      stock_minimo: 3,
      es_herramienta: 0,
    };
    render(<RepuestoModal repuesto={repuestoExistente} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.click(screen.getByText('Registrar entrada'));
    await usuario.click(screen.getByText('Confirmar'));

    expect(screen.getByText('Ingresa una cantidad mayor a 0')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  test('boton cancelar llama a onClose', async () => {
    const usuario = userEvent.setup();
    render(<RepuestoModal repuesto={null} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.click(screen.getByRole('button', { name: /cancelar/i }));
    expect(onClose).toHaveBeenCalled();
  });

  test('muestra el error del backend si falla el guardado', async () => {
    const usuario = userEvent.setup();
    api.post.mockRejectedValueOnce({ response: { data: { error: 'Error al guardar' } } });

    render(<RepuestoModal repuesto={null} onClose={onClose} onGuardado={onGuardado} />);

    await usuario.type(screen.getByPlaceholderText('Ej: Faja de transmisión v-4'), 'Repuesto X');
    await usuario.click(screen.getByRole('button', { name: /crear repuesto/i }));

    await waitFor(() => {
      expect(screen.getByText('Error al guardar')).toBeInTheDocument();
    });
  });
});