import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import AppLayout from '../components/AppLayout';
import PlanificacionDetalleModal from '../components/PlanificacionDetalleModal';
import { usePaleta } from '../context/paleta';
import { FileText, Loader2, Inbox, UserCog, Building2 } from 'lucide-react';

export default function PlanificacionesPage() {
  const p = usePaleta();
  const navigate = useNavigate();
  const [planificaciones, setPlanificaciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [filtro, setFiltro] = useState('Pendiente');
  const [seleccionada, setSeleccionada] = useState(null);

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtro]);

  async function cargar() {
    setCargando(true);
    setError(null);
    try {
      const params = filtro !== 'Todas' ? { estado: filtro } : {};
      const { data } = await api.get('/planificaciones', { params });
      setPlanificaciones(data);
    } catch {
      setError('No se pudieron cargar las planificaciones.');
    } finally {
      setCargando(false);
    }
  }

  const filtros = ['Pendiente', 'Completada', 'Todas'];

  return (
    <AppLayout>
      <div className="min-h-screen" style={{ background: p.fondoPagina }}>
        <header className={`relative px-6 py-4 flex items-center justify-between border-b ${p.borde}`}>
          <div className="absolute bottom-0 left-0 w-full h-[2px]" style={{ background: p.lineaAcento }} />
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl ${p.tarjeta} flex items-center justify-center`}>
              <FileText size={18} className={p.textoPrincipal} />
            </div>
            <div>
              <h1 className={`text-lg font-bold ${p.textoPrincipal} leading-tight`}>Planificaciones</h1>
              <p className={`text-xs ${p.textoTerciario}`}>Trabajos planificados por los técnicos</p>
            </div>
          </div>
        </header>

        <main className="p-6 max-w-4xl mx-auto">
          <div className="flex gap-2 mb-4">
            {filtros.map((f) => {
              const activo = filtro === f;
              return (
                <button
                  key={f}
                  onClick={() => setFiltro(f)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                    activo ? 'text-white' : `${p.tarjeta} border ${p.borde} ${p.textoSecundario} ${p.hoverTexto}`
                  }`}
                  style={activo ? { background: p.botonPrimario } : undefined}
                >
                  {f}
                </button>
              );
            })}
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl p-3 mb-4">{error}</div>
          )}

          {cargando ? (
            <div className={`flex flex-col items-center justify-center py-16 gap-2 ${p.textoTerciario}`}>
              <Loader2 size={22} className="animate-spin" />
            </div>
          ) : planificaciones.length === 0 ? (
            <div className={`flex flex-col items-center justify-center py-16 gap-2 ${p.textoTerciario} ${p.tarjeta} border ${p.borde} rounded-2xl`}>
              <Inbox size={26} className={p.textoTenue} />
              <span className="text-xs">No hay planificaciones en estado "{filtro}".</span>
            </div>
          ) : (
            <div className="space-y-3">
              {planificaciones.map((pl) => (
                <button
                  key={pl.id_planificacion}
                  onClick={() => setSeleccionada(pl)}
                  className={`w-full text-left ${p.tarjeta} border ${p.borde} rounded-2xl px-4 py-4 flex items-center justify-between gap-3 ${p.hoverFondo} transition`}
                >
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-semibold ${p.textoPrincipal}`}>{pl.nombre_trabajo}</p>
                    <p className={`text-xs ${p.textoSecundario} flex items-center gap-1.5 mt-1`}>
                      <Building2 size={12} />
                      {pl.nombre_maquina}
                    </p>
                    <p className={`text-xs ${p.textoTerciario} flex items-center gap-1.5 mt-0.5`}>
                      <UserCog size={12} />
                      {pl.nombre_tecnico} · ${Number(pl.costo_total).toFixed(2)}
                    </p>
                  </div>
                  <span
                    className={`text-xs px-3 py-1 rounded-full font-semibold shrink-0 ${
                      pl.estado === 'Completada'
                        ? 'bg-emerald-500/10 text-emerald-500'
                        : 'bg-orange-500/10 text-orange-500'
                    }`}
                  >
                    {pl.estado}
                  </span>
                </button>
              ))}
            </div>
          )}
        </main>

        {seleccionada && (
          <PlanificacionDetalleModal
            planificacionResumen={seleccionada}
            onClose={() => setSeleccionada(null)}
            onAprobada={(idPlanificacion) => {
              setSeleccionada(null);
              navigate(`/programacion?id_planificacion=${idPlanificacion}`);
            }}
          />
        )}
      </div>
    </AppLayout>
  );
}