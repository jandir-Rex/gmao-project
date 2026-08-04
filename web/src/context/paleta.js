import { useTheme } from './ThemeContext';

// Paletas para los dos temas. Los nombres de las claves son los mismos
// para que cada página simplemente cambie de dónde saca sus estilos,
// sin tener que reescribir el JSX.
const PALETAS = {
  oscuro: {
    fondoPagina: 'linear-gradient(160deg, #101B2D 0%, #0B0B14 45%, #000000 100%)',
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
    modalFondo: 'bg-[#11151F]',
    lineaAcento: 'linear-gradient(to right, #2C5282, #1E3A5F, transparent)',
    botonPrimario: 'linear-gradient(135deg, #2C5282, #1E3A5F)',
    sombraBotonPrimario: '0 2px 10px rgba(30,58,95,0.4)',
    optionBg: 'bg-[#0B0B14]',
  },
  claro: {
    fondoPagina: 'linear-gradient(160deg, #EFF4FA 0%, #FFFFFF 45%, #F8FAFC 100%)',
    fondoSidebar: 'linear-gradient(160deg, #E6EDF7 0%, #FFFFFF 60%, #F1F5F9 100%)',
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
    lineaAcento: 'linear-gradient(to right, #2C5282, #90A9C7, transparent)',
    botonPrimario: 'linear-gradient(135deg, #2C5282, #1E3A5F)',
    sombraBotonPrimario: '0 2px 10px rgba(30,58,95,0.25)',
    optionBg: 'bg-white',
  },
};

// Uso: const p = usePaleta(); ... style={{ background: p.fondoPagina }} className={p.tarjeta}
export function usePaleta() {
  const { tema } = useTheme();
  return PALETAS[tema];
}