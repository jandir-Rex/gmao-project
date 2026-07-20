import { useEffect, useState } from 'react';
import api, { obtenerSesion } from '../services/api';
import { Wrench, ArrowLeft } from 'lucide-react';

const VACIO = {
  id_maquina: '',
  id_tecnico: '',
  tipo_ot: 'Correctivo',
  tipo_falla: '',
  centro_costos: '',
  descripcion_tarea: '',
  fecha_programada: '',
  fecha_max_entrega: '',
  duracion_estimada_min: '',
};

const campoBase =
  'w-full px-3 py-2.5 rounded-xl border border-white/10 bg-white/5 text-white placeholder:text-white/30 focus:border-[#7C3AED] outline-none text-sm';

// Fecha de hoy en formato yyyy-mm-dd, para usar como "min" en los inputs
// de fecha y para validar al enviar (usa la fecha LOCAL, no UTC).
function hoyLocalISO() {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60 * 1000);
  return local.toISOString().split('T')[0];
}

// Uso: <CrearOtModal tecnicos={[...]} onClose={...} onCreada={...} />
// Se monta DENTRO de <AppLayout>, en reemplazo de la vista de lista (no es un overlay).
export default function CrearOtModal({ tecnicos, onClose, onCreada }) {
  const sesion = obtenerSesion();
  const [maquinas, setMaquinas] = useState([]);
  const [form, setForm] = useState(VACIO);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const hoy = hoyLocalISO();

  useEffect(() => {
    cargarMaquinas();
  }, []);

  async function cargarMaquinas() {
    try {
      const { data } = await api.get('/maquinas');
      setMaquinas(data);
    } catch {
      setError('No se pudieron cargar las máquinas.');
    }
  }

  function actualizarCampo(campo, valor) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
  }

  async function manejarSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!form.id_maquina || !form.id_tecnico || !form.descripcion_tarea || !form.fecha_programada) {
      setError('Máquina, técnico, descripción y fecha programada son obligatorios');
      return;
    }

    if (form.fecha_programada < hoy) {
      setError('La fecha programada no puede ser anterior a hoy');
      return;
    }

    if (form.fecha_max_entrega && form.fecha_max_entrega < form.fecha_programada) {
      setError('La fecha máxima de entrega no puede ser anterior a la fecha programada');
      return;
    }

    if (form.duracion_estimada_min && Number(form.duracion_estimada_min) <= 0) {
      setError('La duración estimada debe ser mayor a 0');
      return;
    }

    setGuardando(true);
    try {
      await api.post('/ot', {
        ...form,
        id_admin: sesion?.id_usuario,
        duracion_estimada_min: form.duracion_estimada_min ? Number(form.duracion_estimada_min) : null,
        fecha_max_entrega: form.fecha_max_entrega || null,
        tipo_falla: form.tipo_falla || null,
        centro_costos: form.centro_costos || null,
      });
      onCreada();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo crear la OT');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div
      className="min-h-screen"
      style={{
        background: 'linear-gradient(160deg, #1A1030 0%, #0B0B14 45%, #000000 100%)',
      }}
    >
      {/* Header, mismo patrón visual que OrdenesTrabajoPage */}
      <header className="relative px-6 py-4 flex items-center gap-3 border-b border-white/10">
        <div
          className="absolute bottom-0 left-0 w-full h-[2px]"
          style={{ background: 'linear-gradient(to right, #7C3AED, #4C1D95, transparent)' }}
        />
        <button
          onClick={onClose}
          className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/60 hover:bg-white/10 hover:text-white transition"
        >
          <ArrowLeft size={16} />
        </button>
        <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
          <Wrench size={18} className="text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-white leading-tight">Nueva orden de trabajo</h1>
          <p className="text-xs text-white/40">Completa los datos para agendar la OT</p>
        </div>
      </header>

      <main className="p-6 max-w-3xl mx-auto">
        <form onSubmit={manejarSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-white/60 mb-1">
              Máquina <span className="text-red-400">*</span>
            </label>
            <select
              value={form.id_maquina}
              onChange={(e) => actualizarCampo('id_maquina', e.target.value)}
              className={campoBase}
            >
              <option value="" className="bg-[#0B0B14]">Selecciona una máquina...</option>
              {maquinas.map((m) => (
                <option key={m.id_maquina} value={m.id_maquina} className="bg-[#0B0B14]">
                  {m.nombre} ({m.id_maquina})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-white/60 mb-1">
              Técnico asignado <span className="text-red-400">*</span>
            </label>
            <select
              value={form.id_tecnico}
              onChange={(e) => actualizarCampo('id_tecnico', e.target.value)}
              className={campoBase}
            >
              <option value="" className="bg-[#0B0B14]">Selecciona un técnico...</option>
              {tecnicos.map((t) => (
                <option key={t.id_usuario} value={t.id_usuario} className="bg-[#0B0B14]">
                  {t.nombre}
                </option>
              ))}
            </select>
            {tecnicos.length === 0 && (
              <p className="text-xs text-orange-400 mt-1">No hay técnicos activos registrados.</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-white/60 mb-1">Tipo de OT</label>
              <select
                value={form.tipo_ot}
                onChange={(e) => actualizarCampo('tipo_ot', e.target.value)}
                className={campoBase}
              >
                <option value="Correctivo" className="bg-[#0B0B14]">Correctivo</option>
                <option value="Preventivo" className="bg-[#0B0B14]">Preventivo</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-white/60 mb-1">Tipo de falla</label>
              <input
                type="text"
                value={form.tipo_falla}
                onChange={(e) => actualizarCampo('tipo_falla', e.target.value)}
                placeholder="Ej: Ruido anormal"
                className={campoBase}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-white/60 mb-1">
              Descripción de la tarea <span className="text-red-400">*</span>
            </label>
            <textarea
              value={form.descripcion_tarea}
              onChange={(e) => actualizarCampo('descripcion_tarea', e.target.value)}
              rows={4}
              placeholder="Detalla el trabajo a realizar..."
              className={`${campoBase} resize-none`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-white/60 mb-1">
                Fecha programada <span className="text-red-400">*</span>
              </label>
              <input
                type="date"
                value={form.fecha_programada}
                min={hoy}
                onChange={(e) => {
                  const valor = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    fecha_programada: valor,
                    // si la fecha máx. de entrega quedó antes que la nueva fecha programada, se limpia
                    fecha_max_entrega:
                      prev.fecha_max_entrega && prev.fecha_max_entrega < valor ? '' : prev.fecha_max_entrega,
                  }));
                }}
                className={`${campoBase} [color-scheme:dark]`}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-white/60 mb-1">Fecha máx. entrega</label>
              <input
                type="date"
                value={form.fecha_max_entrega}
                min={form.fecha_programada || hoy}
                onChange={(e) => actualizarCampo('fecha_max_entrega', e.target.value)}
                className={`${campoBase} [color-scheme:dark]`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-white/60 mb-1">Centro de costos</label>
              <input
                type="text"
                value={form.centro_costos}
                onChange={(e) => actualizarCampo('centro_costos', e.target.value)}
                placeholder="Ej: CC-001"
                className={campoBase}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-white/60 mb-1">Duración estimada (min)</label>
              <input
                type="number"
                min="1"
                step="1"
                value={form.duracion_estimada_min}
                onChange={(e) => actualizarCampo('duracion_estimada_min', e.target.value)}
                placeholder="Ej: 60"
                className={campoBase}
              />
            </div>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-300 text-sm rounded-xl p-3">
              {error}
            </div>
          )}

          <div className="flex gap-3 pt-2 pb-6">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none sm:px-8 px-4 py-2.5 rounded-xl border border-white/10 bg-white/5 text-white/70 text-sm font-medium hover:bg-white/10 hover:text-white transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="flex-1 sm:flex-none sm:px-8 px-4 py-2.5 rounded-xl disabled:opacity-60 text-white text-sm font-semibold transition hover:opacity-90"
              style={{
                background: 'linear-gradient(135deg, #7C3AED, #4C1D95)',
                boxShadow: '0 2px 10px rgba(124,58,237,0.4)',
              }}
            >
              {guardando ? 'Creando...' : 'Crear OT'}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}