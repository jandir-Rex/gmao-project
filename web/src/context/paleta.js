import { useTheme } from './ThemeContext';

// Paletas para los dos temas. Los nombres de las claves son los mismos
// para que cada página simplemente cambie de dónde saca sus estilos,
// sin tener que reescribir el JSX.
const PALETAS = {
  oscuro: {
    fondoPagina: 'linear-gradient(160deg, #1A1030 0%, #0B0B14 45%, #000000 100%)',
    fondoSidebar: 'linear-gradient(160deg, #1A2B45 0%, #0B1420 60%, #000000 100%)',
    tarjeta: 'bg-white/5',
    tarjetaHover: 'hover:bg-white/[0.07]',
    borde: 'border-white/10',
    textoPrincipal: 'text-white',
    textoSecundario: 'text-white/60',
    textoTerciario: 'text-white/40',
    textoTenue: 'text-white/30',
    inputFondo: 'bg-white/5',
    inputBorde: 'border-white/10',
    inputTexto: 'text-white',
    inputPlaceholder: 'placeholder:text-white/30',
    colorScheme: '[color-scheme:dark]',
    hoverFondo: 'hover:bg-white/10',
    hoverTexto: 'hover:text-white', // clase COMPLETA y literal (Tailwind no genera hover:${var})
    modalFondo: 'bg-[#15111F]',
    lineaAcento: 'linear-gradient(to right, #7C3AED, #4C1D95, transparent)',
    botonPrimario: 'linear-gradient(135deg, #7C3AED, #4C1D95)',
    sombraBotonPrimario: '0 2px 10px rgba(124,58,237,0.4)',
    optionBg: 'bg-[#0B0B14]',
  },
  claro: {
    fondoPagina: 'linear-gradient(160deg, #F5F3FF 0%, #FFFFFF 45%, #F8FAFC 100%)',
    fondoSidebar: 'linear-gradient(160deg, #EEF2FF 0%, #FFFFFF 60%, #F1F5F9 100%)',
    tarjeta: 'bg-white',
    tarjetaHover: 'hover:bg-gray-50',
    borde: 'border-gray-200',
    textoPrincipal: 'text-gray-900',
    textoSecundario: 'text-gray-600',
    textoTerciario: 'text-gray-400',
    textoTenue: 'text-gray-300',
    inputFondo: 'bg-white',
    inputBorde: 'border-gray-200',
    inputTexto: 'text-gray-900',
    inputPlaceholder: 'placeholder:text-gray-400',
    colorScheme: '[color-scheme:light]',
    hoverFondo: 'hover:bg-gray-100',
    hoverTexto: 'hover:text-gray-900', // clase COMPLETA y literal
    modalFondo: 'bg-white',
    lineaAcento: 'linear-gradient(to right, #7C3AED, #C4B5FD, transparent)',
    botonPrimario: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
    sombraBotonPrimario: '0 2px 10px rgba(124,58,237,0.25)',
    optionBg: 'bg-white',
  },
};

// Uso: const p = usePaleta(); ... style={{ background: p.fondoPagina }} className={p.tarjeta}
export function usePaleta() {
  const { tema } = useTheme();
  return PALETAS[tema];
}