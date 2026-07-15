import { logout, obtenerSesion } from '../services/api';
import { useNavigate } from 'react-router-dom';

export default function AdminDashboardPage() {
  const sesion = obtenerSesion();
  const navigate = useNavigate();

  function cerrarSesion() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-[#1E3A5F] text-white px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold">Panel Administrador</h1>
          <p className="text-sm text-white/70">GMAO · {sesion?.nombre}</p>
        </div>
        <button
          onClick={cerrarSesion}
          className="text-sm bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg transition"
        >
          Cerrar sesión
        </button>
      </header>

      <main className="p-6 max-w-6xl mx-auto">
        <p className="text-gray-500">
          Dashboard general pendiente de construir (vista de máquinas, creación de OT, etc.).
          El login y las rutas protegidas ya están listas para conectar estas vistas.
        </p>
      </main>
    </div>
  );
}