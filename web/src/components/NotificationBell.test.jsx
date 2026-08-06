import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import NotificationBell from './NotificationBell';
import api from '../services/api';

vi.mock('../services/api', () => ({
  default: { get: vi.fn(), put: vi.fn() },
}));

// usePaleta depende de useTheme(), que exige un <ThemeProvider> real.
// Lo mockeamos con un stub plano para poder renderizar el componente aislado.
vi.mock('../context/paleta', () => ({
  usePaleta: () => ({
    fondoPagina: 'fondo', fondoSidebar: 'sidebar', tarjeta: 'tarjeta', tarjetaHover: 'tarjetaHover',
    borde: 'borde', textoPrincipal: 'texto-principal', textoSecundario: 'texto-secundario',
    textoTerciario: 'texto-terciario', textoTenue: 'texto-tenue', inputFondo: 'input-fondo',
    inputBorde: 'input-borde', inputTexto: 'input-texto', inputPlaceholder: 'input-placeholder',
    colorScheme: '', hoverFondo: 'hover-fondo', hoverTexto: 'hover-texto', modalFondo: 'modal-fondo',
    lineaAcento: 'linea', botonPrimario: '#7C3AED', sombraBotonPrimario: '', optionBg: 'option-bg',
  }),
}));

function renderConRouter() {
  return render(
    <MemoryRouter>
      <NotificationBell />
    </MemoryRouter>
  );
}

describe('NotificationBell', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('muestra el numero de no leidas que devuelve el backend', async () => {
    api.get.mockResolvedValueOnce({ data: { total: 5 } });
    renderConRouter();

    await waitFor(() => {
      expect(screen.getByText('5')).toBeInTheDocument();
    });
  });

  test('no muestra el badge cuando el contador es 0', async () => {
    api.get.mockResolvedValueOnce({ data: { total: 0 } });
    renderConRouter();

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith('/notificaciones/contador');
    });
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });

  test('muestra "99+" cuando hay mas de 99 no leidas', async () => {
    api.get.mockResolvedValueOnce({ data: { total: 150 } });
    renderConRouter();

    await waitFor(() => {
      expect(screen.getByText('99+')).toBeInTheDocument();
    });
  });

  test('al hacer click abre el panel y carga la lista', async () => {
    const usuario = userEvent.setup();
    api.get.mockResolvedValueOnce({ data: { total: 1 } });
    api.get.mockResolvedValueOnce({
      data: [
        {
          id_notificacion: 1,
          tipo: 'stock_bajo',
          titulo: 'Stock bajo',
          mensaje: 'Llave: quedan 1 (mínimo 5)',
          leido: 0,
          created_at: new Date().toISOString(),
          ruta_destino: '/almacen',
        },
      ],
    });

    renderConRouter();

    const boton = screen.getByTitle('Notificaciones');
    await usuario.click(boton);

    await waitFor(() => {
      expect(screen.getByText('Stock bajo')).toBeInTheDocument();
    });
  });

  test('marcar todas como leidas limpia el contador', async () => {
    const usuario = userEvent.setup();
    api.get.mockResolvedValueOnce({ data: { total: 2 } });
    api.get.mockResolvedValueOnce({
      data: [
        { id_notificacion: 1, tipo: 'stock_bajo', titulo: 'A', mensaje: 'msg A', leido: 0, created_at: new Date().toISOString() },
        { id_notificacion: 2, tipo: 'stock_bajo', titulo: 'B', mensaje: 'msg B', leido: 0, created_at: new Date().toISOString() },
      ],
    });
    api.put.mockResolvedValueOnce({ data: {} });

    renderConRouter();
    await usuario.click(screen.getByTitle('Notificaciones'));

    await waitFor(() => expect(screen.getByText('Marcar todas')).toBeInTheDocument());
    await usuario.click(screen.getByText('Marcar todas'));

    expect(api.put).toHaveBeenCalledWith('/notificaciones/leer-todas');
  });
});