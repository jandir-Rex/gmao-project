import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock global de usePaleta: casi todos los componentes del proyecto lo usan,
// y depende de useTheme() -> ThemeContext real, que no existe en los tests
// a menos que se envuelva cada render en <ThemeProvider> a mano.
// Al vivir aqui (setupFiles), aplica automaticamente a TODOS los archivos
// de test sin que cada uno tenga que declarar su propio vi.mock.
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