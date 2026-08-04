import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Spline from '@splinetool/react-spline';
import { login } from '../services/api';

// TODO: reemplaza esta URL por la que copiaste de Spline (Exportar -> Code Export -> React)
// Recuerda: en el editor de Spline, pon el fondo de la escena en "Transparente",
// y sube la calidad de renderizado / desactiva "Optimizar para rendimiento".
const SPLINE_SCENE_URL = 'https://prod.spline.design/eNLvKLneW99MvkbB/scene.splinecode';

// Azul acero del sistema (coincide con AppLayout y paleta.js)
const COLOR_ACENTO = '#2C5282';
const COLOR_ACENTO_CLARO = '#5B84B1';

// A donde mandamos a cada rol despues de iniciar sesion
const RUTA_POR_ROL = {
  Administrador: '/admin',
  Almacenero: '/almacen',
  Tecnico: '/almacen', // ajustar si el Tecnico tiene su propia pantalla web mas adelante
};

export default function LoginPage() {
  const navigate = useNavigate();
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [ocultarPassword, setOcultarPassword] = useState(true);
  const [recordarme, setRecordarme] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);
  const [robotListo, setRobotListo] = useState(false);

  const [glowPos, setGlowPos] = useState({ x: 50, y: 45 });
  const [contenedorRect, setContenedorRect] = useState({ left: 0, top: 0, width: 0, height: 0 });

  const particulas = useMemo(() => {
    return Array.from({ length: 20 }).map((_, i) => ({
      id: i,
      left: Math.random() * 55,
      size: 2 + Math.random() * 3,
      duration: 8 + Math.random() * 10,
      delay: Math.random() * 8,
    }));
  }, []);

  const manejarSubmit = async (e) => {
    e.preventDefault();
    setCargando(true);
    setError(null);

    try {
      const sesion = await login(correo, password);
      const destino = RUTA_POR_ROL[sesion.rol] || '/login';
      navigate(destino, { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Credenciales invalidas');
    } finally {
      setCargando(false);
    }
  };

  const manejarMovimientoRobot = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setGlowPos({ x, y });
    setContenedorRect({ left: rect.left, top: rect.top, width: rect.width, height: rect.height });
  };

  const irARegistro = () => {
    navigate('/registro');
  };

  return (
    <div
      className="min-h-screen w-full flex flex-col md:flex-row relative overflow-hidden"
      style={{
        background: 'linear-gradient(to right, #C4C4C4 0%, #6B6B6B 30%, #1A1A1A 70%, #000000 100%)',
      }}
    >
      <div
        onMouseMove={manejarMovimientoRobot}
        className="hidden md:block w-[60%] relative overflow-hidden"
      >
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div
            className="w-[600px] h-[600px] rounded-full animate-[pulseGlow_5s_ease-in-out_infinite]"
            style={{
              background: `radial-gradient(circle, ${COLOR_ACENTO}26 0%, transparent 70%)`,
            }}
          />
        </div>

        <div
          className="absolute inset-0 transition-[background] duration-200 ease-out"
          style={{
            background: `radial-gradient(circle at ${glowPos.x}% ${glowPos.y}%, ${COLOR_ACENTO_CLARO}20 0%, transparent 60%)`,
          }}
        />

        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {particulas.map((p) => (
            <span
              key={p.id}
              className="absolute rounded-full"
              style={{
                left: `${p.left}%`,
                bottom: '-10px',
                width: `${p.size}px`,
                height: `${p.size}px`,
                background: COLOR_ACENTO_CLARO,
                opacity: 0.6,
                animation: `floatParticle ${p.duration}s ease-in-out ${p.delay}s infinite`,
              }}
            />
          ))}
        </div>

        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 w-[420px] h-16 rounded-full bg-black/30 blur-2xl" />

        {!robotListo && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <svg className="animate-spin" width="32" height="32" viewBox="0 0 24 24" fill="none" style={{ color: COLOR_ACENTO_CLARO }}>
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.25" />
                <path d="M22 12a10 10 0 0 1-10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
              <span className="text-white/60 text-xs">Cargando escena 3D...</span>
            </div>
          </div>
        )}

        <div
          className="absolute inset-0 transition-opacity duration-700"
          style={{ opacity: robotListo ? 1 : 0 }}
        >
          <Spline scene={SPLINE_SCENE_URL} onLoad={() => setRobotListo(true)} />
        </div>

        <div
          className="absolute bottom-3 right-3 w-40 h-11 rounded-md z-10 transition-[background] duration-200 ease-out"
          style={{
            backgroundImage: `radial-gradient(circle at ${glowPos.x}% ${glowPos.y}%, rgba(255,255,255,0.14) 0%, transparent 60%), linear-gradient(to right, #C4C4C4 0%, #6B6B6B 30%, #1A1A1A 70%, #000000 100%)`,
            backgroundAttachment: 'fixed, fixed',
            backgroundSize: `${contenedorRect.width}px ${contenedorRect.height}px, 100vw 100vh`,
            backgroundPosition: `${contenedorRect.left}px ${contenedorRect.top}px, 0 0`,
          }}
        />
      </div>

      <div className="w-full md:w-[40%] flex items-center justify-center pl-14 pr-8 py-12 relative z-10">
        <div className="w-full max-w-sm animate-[fadeSlideUp_0.6s_ease-out]">
          <div className="mb-8 flex flex-col items-center gap-3 text-center">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center"
              style={{ background: `linear-gradient(135deg, ${COLOR_ACENTO}, #1E3A5F)` }}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </div>
            <span className="text-white font-bold tracking-tight text-lg">GMAO</span>
          </div>

          <h2 className="text-2xl font-bold text-white mb-1.5 text-center">Iniciar sesión</h2>
          <p className="text-sm text-white/60 mb-8 text-center">Ingresa tus credenciales para continuar</p>

          <form onSubmit={manejarSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-white/90 mb-2">Correo</label>
              <input
                type="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                required
                placeholder="nombre@empresa.com"
                className="w-full px-3 py-2.5 bg-transparent border border-white/40 rounded-lg text-white placeholder:text-white/35 outline-none transition text-sm focus:shadow-[0_0_0_1px_var(--acento)]"
                style={{ '--acento': COLOR_ACENTO_CLARO }}
                onFocus={(e) => (e.target.style.borderColor = COLOR_ACENTO_CLARO)}
                onBlur={(e) => (e.target.style.borderColor = '')}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-white/90 mb-2">Contraseña</label>
              <div className="relative">
                <input
                  type={ocultarPassword ? 'password' : 'text'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 pr-10 bg-transparent border border-white/40 rounded-lg text-white outline-none transition text-sm"
                  onFocus={(e) => (e.target.style.borderColor = COLOR_ACENTO_CLARO)}
                  onBlur={(e) => (e.target.style.borderColor = '')}
                />
                <button
                  type="button"
                  onClick={() => setOcultarPassword(!ocultarPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white transition"
                  tabIndex={-1}
                >
                  {ocultarPassword ? (
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a18.5 18.5 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm pt-1">
              <label className="flex items-center gap-2 text-white/70 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={recordarme}
                  onChange={(e) => setRecordarme(e.target.checked)}
                  className="w-4 h-4 rounded cursor-pointer"
                  style={{ accentColor: COLOR_ACENTO_CLARO }}
                />
                Recordarme
              </label>
              <button
                type="button"
                className="transition underline underline-offset-2"
                style={{ color: COLOR_ACENTO_CLARO }}
              >
                ¿Olvidaste tu contraseña?
              </button>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-300 text-sm rounded-xl p-3">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={cargando}
              className="w-full py-3.5 rounded-xl active:scale-[0.98] disabled:opacity-50 text-white font-semibold transition-all mt-2"
              style={{ background: `linear-gradient(135deg, ${COLOR_ACENTO}, #1E3A5F)` }}
            >
              {cargando ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.25" />
                    <path d="M22 12a10 10 0 0 1-10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                  Ingresando...
                </span>
              ) : (
                'Ingresar'
              )}
            </button>
          </form>

          <div className="flex items-center gap-3 mt-6">
            <div className="flex-1 h-px bg-white/15" />
            <span className="text-xs text-white/35">o</span>
            <div className="flex-1 h-px bg-white/15" />
          </div>

          <p className="text-center text-sm text-white/60 mt-5">
            ¿No tienes cuenta?{' '}
            <button
              type="button"
              onClick={irARegistro}
              className="underline underline-offset-2 transition hover:opacity-80"
              style={{ color: COLOR_ACENTO_CLARO }}
            >
              Regístrate
            </button>
          </p>

          <p className="text-center text-white/50 text-xs mt-6">
            Sistema de gestión de mantenimiento industrial
          </p>
        </div>
      </div>

      <style>{`
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulseGlow {
          0%, 100% { opacity: 0.5; transform: scale(1); }
          50% { opacity: 0.85; transform: scale(1.15); }
        }
        @keyframes floatParticle {
          0% { transform: translateY(0) translateX(0); opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { transform: translateY(-620px) translateX(20px); opacity: 0; }
        }
      `}</style>
    </div>
  );
}