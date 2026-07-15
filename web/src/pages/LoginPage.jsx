import { useState } from 'react';
import Spline from '@splinetool/react-spline';

// TODO: reemplaza esta URL por la que copiaste de Spline (Exportar -> Code Export -> React)
const SPLINE_SCENE_URL = 'https://prod.spline.design/vqgK-k6NFntKs727/scene.splinecode';

export default function LoginPage() {
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  const manejarSubmit = async (e) => {
    e.preventDefault();
    setCargando(true);
    setError(null);

    try {
      // Aca despues conectamos con tu backend real (services/api.js)
      // const data = await login(correo, password);
      console.log('Login con', correo, password);
    } catch (err) {
      setError(err.message || 'Error al iniciar sesion');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#1E3A5F] overflow-hidden flex items-center justify-center">
      {/* Robot 3D de fondo */}
      <div className="absolute inset-0 z-0">
        <Spline scene={SPLINE_SCENE_URL} />
      </div>

      {/* Capa oscura sutil para que el formulario resalte sobre el robot */}
      <div className="absolute inset-0 z-[1] bg-black/20 pointer-events-none" />

      {/* Tarjeta de login */}
      <div className="relative z-10 w-full max-w-sm mx-4 bg-white rounded-3xl shadow-2xl p-8">
        <h1 className="text-xl font-bold text-[#1E3A5F] mb-1">Iniciar sesión</h1>
        <p className="text-sm text-gray-500 mb-6">GMAO · Panel administrativo</p>

        <form onSubmit={manejarSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Correo</label>
            <input
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              required
              placeholder="nombre@empresa.com"
              className="w-full px-4 py-3 rounded-xl bg-gray-100 border border-transparent focus:border-[#1E3A5F] focus:bg-white outline-none transition text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Contraseña</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl bg-gray-100 border border-transparent focus:border-[#1E3A5F] focus:bg-white outline-none transition text-sm"
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-100 text-red-700 text-sm rounded-xl p-3">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={cargando}
            className="w-full py-3 rounded-xl bg-[#1E3A5F] hover:bg-[#2E5C8A] disabled:opacity-60 text-white font-semibold transition"
          >
            {cargando ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>
      </div>
    </div>
  );
}
