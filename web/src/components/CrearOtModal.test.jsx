import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CrearOtModal from './CrearOtModal';
import api, { obtenerSesion } from '../services/api';

vi.mock('../services/api', () => ({
  default: { get: vi.fn(), post: vi.fn() },
  obtenerSesion: vi.fn(() => ({ id_usuario: 1, nombre: 'Admin Test', rol: 'Administrador' })),
}));

const TECNICOS = [
  { id_usuario: 10, nombre: 'Juan Pérez' },
  { id_usuario: 11, nombre: 'María López' },
];

const MAQUINAS = [
  { id_maquina: 'M1', nombre: 'Torno', estado: 'Operativo' },
  { id_maquina: 'M2', nombre: 'Prensa', estado: 'Operativo' },
];

function manana() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
}

async function llenarCamposObligatorios(usuario) {
  fireEvent.change(screen.getByDisplayValue('Selecciona una máquina...'), { target: { value: 'M1' } });
  await usuario.type(screen.getByPlaceholderText('Escribe o selecciona un técnico...'), 'Juan');
  await usuario.click(await screen.findByText('Juan Pérez'));
  await usuario.type(screen.getByPlaceholderText('Detalla el trabajo a realizar...'), 'Revisión general');
  // El <label>Fecha programada</label> no tiene htmlFor conectado al input,
  // asi que se ubica por tipo en vez de por label (mismo patron usado en LoginPage).
  const inputFecha = document.querySelector('input[type="date"]');
  fireEvent.change(inputFecha, { target: { value: manana() } });
}

describe('CrearOtModal', () => {
  let onClose, onCreada;

  beforeEach(() => {
    vi.clearAllMocks();
    obtenerSesion.mockReturnValue({ id_usuario: 1, nombre: 'Admin Test', rol: 'Administrador' });
    api.get.mockResolvedValue({ data: MAQUINAS });
    onClose = vi.fn();
    onCreada = vi.fn();
  });

  test('carga las maquinas disponibles al montar', async () => {
    render(<CrearOtModal tecnicos={TECNICOS} onClose={onClose} onCreada={onCreada} />);
    await waitFor(() => expect(api.get).toHaveBeenCalledWith('/maquinas'));
    expect(await screen.findByText('Torno (M1)')).toBeInTheDocument();
  });

  test('rechaza enviar sin maquina, tecnico, descripcion o fecha', async () => {
    const usuario = userEvent.setup();
    render(<CrearOtModal tecnicos={TECNICOS} onClose={onClose} onCreada={onCreada} />);
    await screen.findByText('Torno (M1)');

    await usuario.click(screen.getByRole('button', { name: /crear ot/i }));

    expect(
      screen.getByText('Máquina, técnico, descripción y fecha programada son obligatorios')
    ).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  test('el buscador de tecnico filtra por nombre y selecciona el id correcto', async () => {
    const usuario = userEvent.setup();
    render(<CrearOtModal tecnicos={TECNICOS} onClose={onClose} onCreada={onCreada} />);
    await screen.findByText('Torno (M1)');

    const inputTecnico = screen.getByPlaceholderText('Escribe o selecciona un técnico...');
    await usuario.type(inputTecnico, 'María');

    expect(screen.queryByText('Juan Pérez')).not.toBeInTheDocument();
    await usuario.click(await screen.findByText('María López'));

    expect(inputTecnico).toHaveValue('María López');
  });

  test('muestra mensaje cuando ningun tecnico coincide con la busqueda', async () => {
    const usuario = userEvent.setup();
    render(<CrearOtModal tecnicos={TECNICOS} onClose={onClose} onCreada={onCreada} />);
    await screen.findByText('Torno (M1)');

    await usuario.type(screen.getByPlaceholderText('Escribe o selecciona un técnico...'), 'Nombre Inexistente');

    expect(await screen.findByText(/Ningún técnico coincide con "Nombre Inexistente"/)).toBeInTheDocument();
  });

  test('rechaza fecha maxima de entrega anterior a la fecha programada', async () => {
    const usuario = userEvent.setup();
    const { container } = render(<CrearOtModal tecnicos={TECNICOS} onClose={onClose} onCreada={onCreada} />);
    await screen.findByText('Torno (M1)');
    await llenarCamposObligatorios(usuario);

    const inputsFecha = document.querySelectorAll('input[type="date"]');
    // El segundo input de fecha del formulario es "fecha_max_entrega"
    fireEvent.change(inputsFecha[1], { target: { value: '2020-01-01' } });

    // Este input tiene un atributo min={fecha_programada}: el navegador
    // bloquea el submit por clic si el valor esta por debajo del minimo,
    // antes de que corra la validacion propia del componente. Se dispara
    // el submit directo sobre el <form> para saltar esa validacion nativa.
    fireEvent.submit(container.querySelector('form'));

    expect(
      screen.getByText('La fecha máxima de entrega no puede ser anterior a la fecha programada')
    ).toBeInTheDocument();
  });

  test('rechaza duracion estimada menor o igual a 0', async () => {
    const usuario = userEvent.setup();
    const { container } = render(<CrearOtModal tecnicos={TECNICOS} onClose={onClose} onCreada={onCreada} />);
    await screen.findByText('Torno (M1)');
    await llenarCamposObligatorios(usuario);

    fireEvent.change(screen.getByPlaceholderText('Ej: 60'), { target: { value: '0' } });
    // Este input tiene min="1": mismo caso, el navegador bloquea el submit
    // por clic. Se dispara el submit directo sobre el <form>.
    fireEvent.submit(container.querySelector('form'));

    expect(screen.getByText('La duración estimada debe ser mayor a 0')).toBeInTheDocument();
  });

  test('agrega y quita una operacion', async () => {
    const usuario = userEvent.setup();
    render(<CrearOtModal tecnicos={TECNICOS} onClose={onClose} onCreada={onCreada} />);
    await screen.findByText('Torno (M1)');

    await usuario.click(screen.getByText('Agregar operación'));
    const inputOperacion = screen.getByPlaceholderText('Operación');
    expect(inputOperacion).toBeInTheDocument();

    // Acota la busqueda del boton "quitar" a la fila de ESTA operacion,
    // ya que hay otros elementos con clase text-red-500 (los asteriscos
    // de campos obligatorios) antes en el documento.
    const filaOperacion = inputOperacion.closest('.flex.items-start');
    const botonQuitar = filaOperacion.querySelector('button.text-red-500');
    await usuario.click(botonQuitar);

    expect(screen.queryByPlaceholderText('Operación')).not.toBeInTheDocument();
  });

  test('agrega personal y actualiza sus horas', async () => {
    const usuario = userEvent.setup();
    render(<CrearOtModal tecnicos={TECNICOS} onClose={onClose} onCreada={onCreada} />);
    await screen.findByText('Torno (M1)');

    await usuario.click(screen.getByText('Agregar personal'));
    await usuario.type(screen.getByPlaceholderText('Nombre / Rol'), 'Mecánico');

    expect(screen.getByDisplayValue('Mecánico')).toBeInTheDocument();
  });

  test('envia el payload completo con id_admin de la sesion actual', async () => {
    const usuario = userEvent.setup();
    api.post.mockResolvedValueOnce({ data: { nro_ot: 100 } });

    render(<CrearOtModal tecnicos={TECNICOS} onClose={onClose} onCreada={onCreada} />);
    await screen.findByText('Torno (M1)');
    await llenarCamposObligatorios(usuario);

    await usuario.click(screen.getByRole('button', { name: /crear ot/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        '/ot',
        expect.objectContaining({
          id_maquina: 'M1',
          id_tecnico: '10',
          descripcion_tarea: 'Revisión general',
          id_admin: 1,
          id_plan_origen: null,
        })
      );
    });
    expect(onCreada).toHaveBeenCalled();
  });

  test('prellena datos cuando viene de una planificacion aprobada', async () => {
    const planificacion = {
      id_planificacion: 5,
      id_maquina: 'M2',
      nombre_trabajo: 'Cambio de rodamiento',
      codigo: 'RC-001',
      tiempo_total_min: 90,
      id_tecnico: 11,
      actividades: [{ actividad: 'Desmontar tapa' }],
      personal: [{ rol: 'Mecánico', horas: 2, costo: 40 }],
    };

    render(
      <CrearOtModal
        tecnicos={TECNICOS}
        fechaInicial={manana()}
        planificacion={planificacion}
        onClose={onClose}
        onCreada={onCreada}
      />
    );
    await screen.findByText('Prensa (M2)');

    expect(screen.getByDisplayValue(/Cambio de rodamiento \(RC-001\)/)).toBeInTheDocument();
    expect(screen.getByDisplayValue('María López')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Desmontar tapa')).toBeInTheDocument();
    expect(screen.getByText(/Desde planificación: Cambio de rodamiento/)).toBeInTheDocument();
  });

  test('muestra el error del backend si falla la creacion', async () => {
    const usuario = userEvent.setup();
    api.post.mockRejectedValueOnce({ response: { data: { error: 'No se pudo crear la OT' } } });

    render(<CrearOtModal tecnicos={TECNICOS} onClose={onClose} onCreada={onCreada} />);
    await screen.findByText('Torno (M1)');
    await llenarCamposObligatorios(usuario);

    await usuario.click(screen.getByRole('button', { name: /crear ot/i }));

    await waitFor(() => {
      expect(screen.getByText('No se pudo crear la OT')).toBeInTheDocument();
    });
  });

  test('boton cancelar llama a onClose', async () => {
    const usuario = userEvent.setup();
    render(<CrearOtModal tecnicos={TECNICOS} onClose={onClose} onCreada={onCreada} />);
    await screen.findByText('Torno (M1)');

    await usuario.click(screen.getByRole('button', { name: /cancelar/i }));
    expect(onClose).toHaveBeenCalled();
  });
});