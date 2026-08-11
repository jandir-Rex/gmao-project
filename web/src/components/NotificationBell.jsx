import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Loader2 } from 'lucide-react';
import api from '../services/api';
import { usePaleta } from '../context/paleta';

const ICONO_POR_TIPO = {
  stock_bajo: '📦',
  planificacion_pendiente: '📋',
  chequeo_pendiente: '⏰',
  ot_completada: '✅',
  herramienta_agotada: '🔧',
  planificacion_stock_insuficiente: '⚠️',
  discrepancia_stock: '🔍',
};

const INTERVALO_POLLING_MS = 15000;

function tiempoRelativo(fechaIso) {
  const diffMs = Date.now() - new Date(fechaIso).getTime();
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return 'ahora';
  if (min < 60) return `hace ${min} min`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `hace ${hrs} h`;
  const dias = Math.floor(hrs / 24);
  return `hace ${dias} d`;
}

export default function NotificationBell() {
  const p = usePaleta();
  const navigate = useNavigate();
  const [abierto, setAbierto] = useState(false);
  const [notificaciones, setNotificaciones] = useState([]);
  const [totalNoLeidas, setTotalNoLeidas] = useState(0);
  const [cargando, setCargando] = useState(false);
  const [posicion, setPosicion] = useState({ top: 0, left: 0 });
  const botonRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    cargarContador();
    const intervalo = setInterval(cargarContador, INTERVALO_POLLING_MS);
    return () => clearInterval(intervalo);
  }, []);

  useEffect(() => {
    function alClickearFuera(e) {
      const dentroDelBoton = botonRef.current && botonRef.current.contains(e.target);
      const dentroDelPanel = panelRef.current && panelRef.current.contains(e.target);
      if (!dentroDelBoton && !dentroDelPanel) {
        setAbierto(false);
      }
    }
    document.addEventListener('mousedown', alClickearFuera);
    return () => document.removeEventListener('mousedown', alClickearFuera);
  }, []);

  async function cargarContador() {
    try {
      const { data } = await api.get('/notificaciones/contador');
      setTotalNoLeidas(data.total);
    } catch {
      // silencioso: el polling no debe interrumpir al usuario si falla una vez
    }
  }

  async function cargarLista() {
    setCargando(true);
    try {
      const { data } = await api.get('/notificaciones');
      setNotificaciones(data);
    } catch {
      // idem
    } finally {
      setCargando(false);
    }
  }

  function alAbrir() {
    if (!abierto && botonRef.current) {
      // Calcula la posicion real del boton en pantalla, en vez de
      // coordenadas fijas a ojo. Asi el panel siempre queda justo
      // debajo del boton sin importar resolucion o zoom.
      const rect = botonRef.current.getBoundingClientRect();
      setPosicion({ top: rect.bottom + 8, left: rect.left });
      cargarLista();
    }
    setAbierto(!abierto);
  }

  async function marcarTodasLeidas() {
    try {
      await api.put('/notificaciones/leer-todas');
      setNotificaciones((prev) => prev.map((n) => ({ ...n, leido: 1 })));
      setTotalNoLeidas(0);
    } catch {
      // el usuario puede reintentar, no es critico
    }
  }

  async function alClickearNotificacion(n) {
    if (!n.leido) {
      try {
        await api.put(`/notificaciones/${n.id_notificacion}/leer`);
        setNotificaciones((prev) =>
          prev.map((x) => (x.id_notificacion === n.id_notificacion ? { ...x, leido: 1 } : x))
        );
        setTotalNoLeidas((prev) => Math.max(0, prev - 1));
      } catch {
        // continua a la navegacion aunque falle el marcado
      }
    }
    setAbierto(false);
    if (n.ruta_destino) navigate(n.ruta_destino);
  }

  return (
    <>
      <button
        ref={botonRef}
        onClick={alAbrir}
        title="Notificaciones"
        className="relative w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition hover:opacity-80"
        style={{ background: 'rgba(255,255,255,0.12)' }}
      >
        <Bell size={15} color="#FFFFFF" strokeWidth={2} />
        {totalNoLeidas > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center z-10">
            {totalNoLeidas > 99 ? '99+' : totalNoLeidas}
          </span>
        )}
      </button>

      {abierto &&
        createPortal(
          <div
            ref={panelRef}
            className={`fixed z-[9999] w-96 max-h-[28rem] overflow-y-auto rounded-2xl border ${p.borde} shadow-xl ${p.modalFondo}`}
            style={{ top: posicion.top, left: posicion.left }}
          >
            <div className={`flex items-center justify-between px-4 py-3 border-b ${p.borde} sticky top-0 ${p.modalFondo}`}>
              <h3 className={`text-sm font-bold ${p.textoPrincipal}`}>Notificaciones</h3>
              {totalNoLeidas > 0 && (
                <button
                  onClick={marcarTodasLeidas}
                  className="flex items-center gap-1 text-xs text-[#5B84B1] hover:underline font-medium"
                >
                  <CheckCheck size={13} />
                  Marcar todas
                </button>
              )}
            </div>

            {cargando ? (
              <div className={`flex items-center justify-center py-10 ${p.textoTerciario}`}>
                <Loader2 size={20} className="animate-spin" />
              </div>
            ) : notificaciones.length === 0 ? (
              <p className={`text-xs ${p.textoTerciario} text-center py-10`}>No tienes notificaciones.</p>
            ) : (
              <div>
                {notificaciones.map((n) => (
                  <button
                    key={n.id_notificacion}
                    onClick={() => alClickearNotificacion(n)}
                    className={`w-full text-left flex gap-3 px-4 py-3 border-b ${p.borde} ${p.hoverFondo} transition ${
                      n.leido ? 'opacity-60' : ''
                    }`}
                  >
                    <span className="text-lg shrink-0">{ICONO_POR_TIPO[n.tipo] || '🔔'}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        {!n.leido && <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />}
                        <p className={`text-sm font-semibold ${p.textoPrincipal} truncate`}>{n.titulo}</p>
                      </div>
                      <p className={`text-xs ${p.textoSecundario} truncate`}>{n.mensaje}</p>
                      <p className={`text-[11px] ${p.textoTerciario} mt-0.5`}>{tiempoRelativo(n.created_at)}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>,
          document.body
        )}
    </>
  );
}