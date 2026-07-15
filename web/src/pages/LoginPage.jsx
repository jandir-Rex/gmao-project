import { useState, useRef } from 'react';
import Spline from '@splinetool/react-spline';

// TODO: reemplaza esta URL por la que copiaste de Spline (Exportar -> Code Export -> React)
// Recuerda: en el editor de Spline, pon el fondo de la escena en "Transparente",
// y sube la calidad de renderizado / desactiva "Optimizar para rendimiento".
const SPLINE_SCENE_URL = 'https://prod.spline.design/vqgK-k6NFntKs727/scene.splinecode';

export default function LoginPage() {
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [ocultarPassword, setOcultarPassword] = useState(true);
  const [recordarme, setRecordarme] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);
  const [robotListo, setRobotListo] = useState(false);

  const tarjetaRef = useRef(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [glowPos, setGlowPos] = useState({ x: 50, y: 45 });

  const manejarSubmit = async (e) => {
    e.preventDefault();
    setCargando(true);
    setError(null);

    try {
      // Aca despues conectamos con tu backend real (services/api.js)
      // const data = await login(correo, password);
      await new Promise((r) => setTimeout(r, 600));
      console.log('Login con', correo, password, recordarme);
    } catch (err) {
      setError(err.message || 'Error al iniciar sesion');
    } finally {
      setCargando(false);
    }
  };

  const manejarMovimientoTarjeta = (e) => {
    const rect = tarjetaRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: y * -6, y: x * 8 });
  };

  const resetTarjeta = () => setTilt({ x: 0, y: 0 });

  const manejarMovimientoRobot = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setGlowPos({ x, y });
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-[#0B1622]">
      {/* Columna izquierda: formulario */}
      <div className="w-full md:w-[44%] flex items-center justify-center px-6 py-12 relative z-10 bg-[#0B1622]">
        <div className="w-full max-w-sm animate-[fadeSlideUp_0.6s_ease-out]">
          <div className="mb-9">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#3D7EBF] to-[#1E3A5F] shadow-lg shadow-[#3D7EBF]/30 flex items-center justify-center mb-5 ring-1 ring-white/10">
              <span className="text-2xl">🛠️</span>
            </div>
            <h1 className="text-3xl font-bold text-white tracking-tight">GMAO Técnico</h1>
            <p className="text-[#8FA3BF] text-sm mt-1.5">Panel administrativo · Mantenimiento industrial</p>
          </div>

          {/* Tarjeta con efecto tilt 3D siguiendo el mouse */}
          <div
            ref={tarjetaRef}
            onMouseMove={manejarMovimientoTarjeta}
            onMouseLeave={resetTarjeta}
            style={{
              transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
              transition: 'transform 0.15s ease-out',
            }}
            className="bg-[#111F30]/80 backdrop-blur-xl border border-white/10 rounded-3xl shadow-2xl p-8"
          >
            <h2 className="text-lg font-bold text-white mb-1">Iniciar sesión</h2>
            <p className="text-sm text-[#8FA3BF] mb-6">Ingresa tus credenciales para continuar</p>

            <form onSubmit={manejarSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#C4D3E8] mb-1.5">Correo</label>
                <input
                  type="email"
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  required
                  placeholder="nombre@empresa.com"
                  className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder:text-[#5A7093] focus:border-[#3D7EBF] focus:bg-white/10 focus:ring-2 focus:ring-[#3D7EBF]/30 outline-none transition text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#C4D3E8] mb-1.5">Contraseña</label>
                <div className="relative">
                  <input
                    type={ocultarPassword ? 'password' : 'text'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full px-4 py-3 pr-11 rounded-xl bg-white/5 border border-white/10 text-white focus:border-[#3D7EBF] focus:bg-white/10 focus:ring-2 focus:ring-[#3D7EBF]/30 outline-none transition text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setOcultarPassword(!ocultarPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8FA3BF] hover:text-white transition"
                    tabIndex={-1}
                  >
                    {ocultarPassword ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a18.5 18.5 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-sm">
                <label className="flex items-center gap-2 text-[#8FA3BF] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={recordarme}
                    onChange={(e) => setRecordarme(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#3D7EBF] cursor-pointer"
                  />
                  Recordarme
                </label>
                <button type="button" className="text-[#6FA6DE] hover:text-white transition">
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
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#1E3A5F] to-[#3D7EBF] hover:from-[#2E5C8A] hover:to-[#4E8FD4] active:scale-[0.98] disabled:opacity-60 text-white font-semibold transition-all shadow-lg shadow-[#3D7EBF]/25 hover:shadow-[#3D7EBF]/40"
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
          </div>

          <p className="text-center text-[#5A7093] text-xs mt-6">
            Sistema de gestión de mantenimiento industrial
          </p>
        </div>
      </div>

      {/* Columna derecha: robot 3D con glow que sigue el cursor */}
      <div
        onMouseMove={manejarMovimientoRobot}
        className="hidden md:block w-[56%] relative overflow-hidden bg-[#0B1622]"
      >
        {/* Glow que sigue al cursor */}
        <div
          className="absolute inset-0 transition-[background] duration-200 ease-out"
          style={{
            background: `radial-gradient(circle at ${glowPos.x}% ${glowPos.y}%, rgba(61,126,191,0.4) 0%, rgba(30,58,95,0.2) 32%, rgba(11,22,34,1) 72%)`,
          }}
        />

        {/* Patron de grid sutil */}
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(#3D7EBF 1px, transparent 1px), linear-gradient(90deg, #3D7EBF 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        {/* Piso / sombra elipsoidal bajo el robot */}
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 w-[420px] h-16 rounded-full bg-black/40 blur-2xl" />

        {/* Loading state mientras carga la escena 3D */}
        {!robotListo && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <svg className="animate-spin text-[#3D7EBF]" width="32" height="32" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.25" />
                <path d="M22 12a10 10 0 0 1-10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
              <span className="text-[#5A7093] text-xs">Cargando escena 3D...</span>
            </div>
          </div>
        )}

        {/* Robot con fondo transparente (configurado en el editor de Spline) */}
        <div
          className="absolute inset-0 transition-opacity duration-700"
          style={{ opacity: robotListo ? 1 : 0 }}
        >
          <Spline scene={SPLINE_SCENE_URL} onLoad={() => setRobotListo(true)} />
        </div>

        {/* Etiqueta flotante decorativa */}
        <div className="absolute top-8 left-8 flex items-center gap-2 bg-white/5 backdrop-blur-md border border-white/10 rounded-full px-4 py-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-white/80 text-xs font-medium">Sistema en línea</span>
        </div>
      </div>

      <style>{`
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}