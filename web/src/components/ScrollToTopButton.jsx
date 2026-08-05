import { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { usePaleta } from '../context/paleta';

const UMBRAL_PX = 400;

// Sube por el arbol del DOM hasta encontrar el contenedor que realmente
// hace scroll (overflow-y auto/scroll). En este layout NO es window,
// es el <div> interno de AppLayout que envuelve el contenido.
function encontrarContenedorScroll(el) {
  let actual = el?.parentElement;
  while (actual && actual !== document.body) {
    const estilo = window.getComputedStyle(actual);
    if (estilo.overflowY === 'auto' || estilo.overflowY === 'scroll') {
      return actual;
    }
    actual = actual.parentElement;
  }
  return null;
}

// Boton flotante "volver arriba". Se monta siempre (oculto via opacidad,
// no via render condicional) para poder ubicar su contenedor de scroll
// desde el primer momento.
export default function ScrollToTopButton() {
  const p = usePaleta();
  const [visible, setVisible] = useState(false);
  const botonRef = useRef(null);
  const contenedorRef = useRef(null);

  useEffect(() => {
    const contenedor = encontrarContenedorScroll(botonRef.current);
    contenedorRef.current = contenedor;
    if (!contenedor) return;

    function alScrollear() {
      setVisible(contenedor.scrollTop > UMBRAL_PX);
    }
    contenedor.addEventListener('scroll', alScrollear);
    alScrollear();
    return () => contenedor.removeEventListener('scroll', alScrollear);
  }, []);

  function irArriba() {
    contenedorRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <button
      ref={botonRef}
      onClick={irArriba}
      title="Volver al inicio"
      className={`fixed bottom-6 right-6 z-40 w-11 h-11 rounded-full flex items-center justify-center shadow-lg transition-all duration-200 ${
        visible ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-2 pointer-events-none'
      }`}
      style={{ background: p.botonPrimario, boxShadow: p.sombraBotonPrimario }}
    >
      <ArrowUp size={18} className="text-white" />
    </button>
  );
}