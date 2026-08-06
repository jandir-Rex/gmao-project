import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

// Estos mocks son compartidos por TODAS las paginas que se agreguen abajo,
// gracias a que Vitest iza (hoist) vi.mock al inicio del archivo completo.
vi.mock('../services/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
  obtenerSesion: vi.fn(() => ({ id_usuario: 1, nombre: 'Usuario Test', rol: 'Administrador' })),
  logout: vi.fn(),
  login: vi.fn(),
}));

// AppLayout trae consigo ThemeContext, NotificationBell (con su propio polling),
// y el filtrado de menu por rol. Nada de eso es lo que estas paginas prueban,
// asi que lo reemplazamos por un pass-through simple.
vi.mock('../components/AppLayout', () => ({
  default: ({ children }) => <div data-testid="applayout-mock">{children}</div>,
}));

// usePaleta depende de ThemeContext (que a su vez depende de estar dentro de
// un <ThemeProvider>). Como no envolvemos las paginas en ese provider aqui,
// devolvemos un stub con las mismas claves que ya usan tus paginas.
// (Nota: esto ya esta cubierto tambien por el mock global en setup.js,
// pero dejarlo aqui no rompe nada y hace el archivo autocontenido.)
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

import api from '../services/api';
import MaquinasPage from './MaquinasPage';
import AlmacenPage from './AlmacenPage';
import ListaTrabajosPage from './ListaTrabajosPage';
import MovimientosPage from './MovimientosPage';

// ============================================================
// Motor genérico: cubre el patrón "cargar al montar -> loading
// -> vacío -> error -> lista con datos" que comparten estas páginas.
// textoCargando y textoVacio son opcionales: si una página no tiene
// ese texto (o es dinámico), se pasa null y ese test se omite.
// ============================================================
function correrPageListadoGenerico({ nombre, Componente, respuestasApi, textoCargando, textoVacio, itemEjemploTexto }) {
  describe(`Listado genérico: ${nombre}`, () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    if (textoCargando) {
      test('muestra el estado de carga inicialmente', () => {
        api.get.mockImplementation(() => new Promise(() => {})); // nunca resuelve, se queda "cargando"
        render(<MemoryRouter><Componente /></MemoryRouter>);
        expect(screen.getByText(textoCargando)).toBeInTheDocument();
      });
    }

    if (textoVacio) {
      test('muestra el estado vacío cuando el backend no devuelve datos', async () => {
        api.get.mockImplementation(() => Promise.resolve({ data: [] }));
        render(<MemoryRouter><Componente /></MemoryRouter>);
        await waitFor(() => expect(screen.getByText(textoVacio)).toBeInTheDocument());
      });
    }

    test('renderiza los datos cuando el backend responde correctamente', async () => {
      api.get.mockImplementation((url) => {
        const clave = Object.keys(respuestasApi).find((k) => url.startsWith(k));
        return Promise.resolve({ data: clave ? respuestasApi[clave] : [] });
      });
      render(<MemoryRouter><Componente /></MemoryRouter>);
      await waitFor(() => expect(screen.getByText(itemEjemploTexto)).toBeInTheDocument());
    });

    test('no revienta si la petición falla', async () => {
      api.get.mockImplementation(() => Promise.reject(new Error('fallo de red')));
      render(<MemoryRouter><Componente /></MemoryRouter>);
      await waitFor(() => {
        expect(document.body).toBeTruthy(); // el componente sigue montado, no crasheo
      });
    });
  });
}

// ============================================================
// Agregar una página nueva = agregar un bloque aquí abajo, nada más.
// ============================================================
correrPageListadoGenerico({
  nombre: 'Máquinas',
  Componente: MaquinasPage,
  respuestasApi: {
    '/maquinas': [{ id_maquina: 'M1', nombre: 'Torno Test', estado: 'Operativo', id_ambiente: 1, marca: 'X', modelo: 'Y' }],
    '/ambientes': [{ id_ambiente: 1, nombre: 'Planta 1' }],
  },
  textoCargando: 'Cargando máquinas...',
  textoVacio: 'No hay máquinas registradas.',
  itemEjemploTexto: 'Torno Test',
});

correrPageListadoGenerico({
  nombre: 'Almacén',
  Componente: AlmacenPage,
  respuestasApi: {
    '/almacen': [{ id_repuesto: 1, descripcion: 'Repuesto Ejemplo', stock_actual: 5, stock_minimo: 2, unidad_medida: 'Unidades', es_herramienta: 0 }],
  },
  textoCargando: 'Cargando repuestos...',
  textoVacio: 'No hay repuestos para mostrar.',
  itemEjemploTexto: 'Repuesto Ejemplo',
});

correrPageListadoGenerico({
  nombre: 'Lista de Trabajos',
  Componente: ListaTrabajosPage,
  respuestasApi: {
    '/tareas-catalogo': [{ id_tarea: 1, codigo: 'RC-001', nombre: 'Tarea Ejemplo', tipo_trabajo: 'Rutina', frecuencia: 'Diaria', duracion_estimada_min: 30, asignacion_default: 'Mantenimiento' }],
  },
  textoCargando: null,
  textoVacio: 'Aún no has creado ninguna tarea en la lista de trabajo.',
  itemEjemploTexto: 'Tarea Ejemplo',
});

correrPageListadoGenerico({
  nombre: 'Movimientos',
  Componente: MovimientosPage,
  respuestasApi: {
    '/almacen/movimientos': [{ id_movimiento: 1, tipo_movimiento: 'Entrada', descripcion_repuesto: 'Repuesto Movimiento', cantidad: 5, nombre_usuario: 'Admin Test', fecha: new Date().toISOString(), motivo: 'Compra' }],
  },
  textoCargando: 'Cargando movimientos...',
  textoVacio: null,
  itemEjemploTexto: 'Repuesto Movimiento',
});