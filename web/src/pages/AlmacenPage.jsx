import { useEffect, useState } from 'react';
import api, { logout, obtenerSesion } from '../services/api';
import { useNavigate } from 'react-router-dom';

export default function AlmacenPage() {
  const [repuestos, setRepuestos] = useState([]);
  const [buscar, setBuscar] = useState('');
  const [soloStockBajo, setSoloStockBajo] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const sesion = obtenerSesion();
  const navigate = useNavigate();

  useEffect(() => {
    cargarRepuestos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [soloStockBajo]);

  async function cargarRepuestos() {
    setCargando(true);
    setError(null);
    try {
      const endpoint = soloStockBajo ? '/almacen/bajo-stock' : '/almacen';
      const { data } = await api.get(endpoint);
      setRepuestos(data);
    } catch {
      setError('No se pudo cargar el almacén. Revisa que el backend esté corriendo.');
    } finally {
      setCargando(false);
    }
  }

  async function buscarRepuestos(e) {
    e.preventDefault();
    setCargando(true);
    try {
      const { data } = await api.get('/almacen', { params: { buscar } });
      setRepuestos(data);
    } catch {
      setError('Error al buscar repuestos.');
    } finally {
      setCargando(false);
    }
  }

  function cerrarSesion() {
    logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-[#1E3A5F] text-white px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold">Almacén</h1>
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
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <form onSubmit={buscarRepuestos} className="flex gap-2 flex-1 min-w-[240px]">
            <input
              type="text"
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
              placeholder="Buscar por descripción, marca, modelo o ubicación..."
              className="flex-1 px-4 py-2 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#1E3A5F] text-white text-sm font-medium hover:bg-[#2E5C8A] transition"
            >
              Buscar
            </button>
          </form>

          <button
            onClick={() => setSoloStockBajo((v) => !v)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
              soloStockBajo
                ? 'bg-red-600 text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-100'
            }`}
          >
            {soloStockBajo ? '⚠ Mostrando solo stock bajo' : 'Ver solo stock bajo'}
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-100 text-red-700 text-sm rounded-xl p-3 mb-4">
            {error}
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-100 text-gray-600 text-left">
              <tr>
                <th className="px-4 py-3">Descripción</th>
                <th className="px-4 py-3">Marca / Modelo</th>
                <th className="px-4 py-3">Ubicación</th>
                <th className="px-4 py-3 text-right">Stock</th>
                <th className="px-4 py-3 text-right">Mínimo</th>
              </tr>
            </thead>
            <tbody>
              {cargando && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-gray-400">
                    Cargando...
                  </td>
                </tr>
              )}

              {!cargando && repuestos.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-gray-400">
                    No hay repuestos para mostrar.
                  </td>
                </tr>
              )}

              {!cargando &&
                repuestos.map((r) => {
                  const stockBajo = r.stock_actual <= r.stock_minimo;
                  return (
                    <tr key={r.id_repuesto} className="border-t border-gray-100">
                      <td className="px-4 py-3 font-medium text-gray-800">{r.descripcion}</td>
                      <td className="px-4 py-3 text-gray-500">
                        {[r.marca, r.modelo].filter(Boolean).join(' / ') || '—'}
                      </td>
                      <td className="px-4 py-3 text-gray-500">{r.ubicacion_fisica || '—'}</td>
                      <td
                        className={`px-4 py-3 text-right font-semibold ${
                          stockBajo ? 'text-red-600' : 'text-gray-800'
                        }`}
                      >
                        {r.stock_actual} {r.unidad_medida}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-400">{r.stock_minimo}</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}