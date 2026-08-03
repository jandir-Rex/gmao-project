import { useState, useEffect } from 'react';
import api from '../services/api';
import { usePaleta } from '../context/paleta';
import { ClipboardList, X, Plus, Trash2 } from 'lucide-react';

const FRECUENCIAS = ['Diaria', 'Semanal', 'Quincenal', 'Mensual', 'Anual', 'Según condición'];
const TIPOS_TRABAJO = [
  'Rutina', 'Inspeccion', 'Lubricacion', 'Ajuste', 'Limpieza', 'Mantenimiento Global',
  'Lubricacion Especial', 'Recambio', 'Reparacion/Overhaul',
  'Predictivo-Vibraciones', 'Predictivo-Temperatura', 'Predictivo-Ruido',
  'Predictivo-Calor', 'Predictivo-Aislamiento', 'Predictivo-Aceite',
];

const VACIO = {
  codigo: '',
  nombre: '',
  tipo_trabajo: 'Limpieza',
  frecuencia: 'Diaria',
  duracion_estimada_min: '',
  asignacion_default: 'Mantenimiento',
};

// Uso:
// Crear: <TareaCatalogoModal tarea={null} maquina={m} onClose={...} onGuardado={...} />
// Editar: <TareaCatalogoModal tarea={tareaConActividades} maquina={m} onClose={...} onGuardado={...} />
export default function TareaCatalogoModal({ tarea, maquina, onClose, onGuardado }) {
  const esEdicion = Boolean(tarea?.id_tarea);
  const p = usePaleta();
  const campoBase = `w-full px-3 py-2.5 rounded-xl border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} focus:border-[#7C3AED] outline-none text-sm transition`;

  const [form, setForm] = useState(VACIO);
  const [actividades, setActividades] = useState([]);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (esEdicion) {
      setForm({
        codigo: tarea.codigo ?? '',
        nombre: tarea.nombre ?? '',
        tipo_trabajo: tarea.tipo_trabajo ?? 'Limpieza',
        frecuencia: tarea.frecuencia ?? 'Diaria',
        duracion_estimada_min: tarea.duracion_estimada_min ?? '',
        asignacion_default: tarea.asignacion_default ?? 'Mantenimiento',
      });
      setActividades(
        (tarea.actividades || []).map((a) => ({
          actividad: a.actividad ?? '',
          hh: a.hh ?? 0,
          tiempo_min: a.tiempo_min ?? 0,
        }))
      );
    } else {
      setForm(VACIO);
      setActividades([]);
    }
  }, [tarea, esEdicion]);

  function actualizarCampo(campo, valor) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
  }

  function agregarActividad() {
    setActividades((prev) => [...prev, { actividad: '', hh: 0, tiempo_min: 0 }]);
  }
  function quitarActividad(i) {
    setActividades((prev) => prev.filter((_, idx) => idx !== i));
  }
  function actualizarActividad(i, campo, valor) {
    setActividades((prev) => prev.map((a, idx) => (idx === i ? { ...a, [campo]: valor } : a)));
  }

  async function manejarSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!form.nombre.trim()) {
      setError('El nombre / tipo de trabajo es obligatorio');
      return;
    }

    setGuardando(true);
    try {
      const payload = {
        ...form,
        duracion_estimada_min: form.duracion_estimada_min ? Number(form.duracion_estimada_min) : null,
        actividades: actividades.filter((a) => a.actividad.trim()),
      };
      if (esEdicion) {
        await api.put(`/tareas-catalogo/${tarea.id_tarea}`, payload);
      } else {
        await api.post('/tareas-catalogo', { ...payload, id_maquina: maquina.id_maquina });
      }
      onGuardado();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar la tarea');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      <div className={`relative ${p.modalFondo} rounded-2xl shadow-2xl w-full max-w-xl max-h-[92vh] flex flex-col`}>
        <div className={`shrink-0 border-b ${p.borde} px-6 py-4 flex items-center justify-between rounded-t-2xl`}>
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-lg ${p.tarjeta} flex items-center justify-center`}>
              <ClipboardList size={15} className={p.textoPrincipal} />
            </div>
            <div>
              <h2 className={`text-lg font-bold ${p.textoPrincipal} leading-tight`}>
                {esEdicion ? 'Editar tarea' : 'Nueva tarea'}
              </h2>
              <p className={`text-xs ${p.textoTerciario}`}>{maquina.nombre}</p>
            </div>
          </div>
          <button onClick={onClose} className={`${p.textoTerciario} ${p.hoverTexto}`}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={manejarSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Código</label>
                <input
                  type="text"
                  value={form.codigo}
                  onChange={(e) => actualizarCampo('codigo', e.target.value)}
                  placeholder="Ej: RC-001"
                  className={`${campoBase} font-mono`}
                />
              </div>
              <div>
                <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
                  Duración estimada (min)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.duracion_estimada_min}
                  onChange={(e) => actualizarCampo('duracion_estimada_min', e.target.value)}
                  className={campoBase}
                />
              </div>
            </div>

            <div>
              <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
                Tipo de trabajo (descripción) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.nombre}
                onChange={(e) => actualizarCampo('nombre', e.target.value)}
                placeholder="Ej: Limpieza: Mesas de trabajo y área de operación."
                className={campoBase}
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Categoría</label>
                <select
                  value={form.tipo_trabajo}
                  onChange={(e) => actualizarCampo('tipo_trabajo', e.target.value)}
                  className={campoBase}
                >
                  {TIPOS_TRABAJO.map((t) => (
                    <option key={t} value={t} className={p.optionBg}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Frecuencia</label>
                <select
                  value={form.frecuencia}
                  onChange={(e) => actualizarCampo('frecuencia', e.target.value)}
                  className={campoBase}
                >
                  {FRECUENCIAS.map((f) => (
                    <option key={f} value={f} className={p.optionBg}>{f}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Asignación</label>
                <select
                  value={form.asignacion_default}
                  onChange={(e) => actualizarCampo('asignacion_default', e.target.value)}
                  className={campoBase}
                >
                  <option value="Operario" className={p.optionBg}>Operario</option>
                  <option value="Mantenimiento" className={p.optionBg}>Mantenimiento</option>
                </select>
              </div>
            </div>

            {/* Sub-actividades (Hoja de Planificacion pre-cargada) */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className={`block text-sm font-medium ${p.textoSecundario}`}>
                  Actividades pre-cargadas <span className={p.textoTerciario}>(opcional)</span>
                </label>
                <span className={`text-xs font-semibold ${p.textoTerciario}`}>
                  {actividades.filter((a) => a.actividad.trim()).length} actividad
                  {actividades.filter((a) => a.actividad.trim()).length === 1 ? '' : 'es'}
                </span>
              </div>
              <p className={`text-[11px] ${p.textoTenue} mb-2`}>
                Al elegir este código en Planificación, estas líneas se autocompletan con sus H-H y tiempo.
              </p>

              <div className="space-y-2">
                {actividades.map((a, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className={`w-6 h-6 rounded-md ${p.tarjeta} flex items-center justify-center shrink-0 text-[11px] font-bold ${p.textoTerciario}`}>
                      {i + 1}
                    </span>
                    <input
                      type="text"
                      value={a.actividad}
                      onChange={(e) => actualizarActividad(i, 'actividad', e.target.value)}
                      placeholder="Ej: Retirar herramientas y materiales."
                      className={`flex-1 min-w-0 px-3 py-2 rounded-lg border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} text-sm outline-none focus:border-[#7C3AED]`}
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={a.hh}
                      onChange={(e) => actualizarActividad(i, 'hh', e.target.value)}
                      title="H-H"
                      className={`w-16 shrink-0 px-2 py-2 rounded-lg border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} text-sm text-center outline-none focus:border-[#7C3AED]`}
                    />
                    <input
                      type="number"
                      min="0"
                      value={a.tiempo_min}
                      onChange={(e) => actualizarActividad(i, 'tiempo_min', e.target.value)}
                      title="Minutos"
                      className={`w-16 shrink-0 px-2 py-2 rounded-lg border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} text-sm text-center outline-none focus:border-[#7C3AED]`}
                    />
                    <button
                      type="button"
                      onClick={() => quitarActividad(i)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-red-500 hover:bg-red-500/10 transition"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={agregarActividad}
                className={`mt-2.5 w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl border-2 border-dashed transition ${p.borde} ${p.textoTerciario} hover:border-[#7C3AED]/50 hover:text-[#7C3AED]`}
              >
                <Plus size={15} />
                <span className="text-xs font-semibold">Agregar actividad</span>
              </button>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl p-3">
                {error}
              </div>
            )}
          </div>

          <div className={`shrink-0 border-t ${p.borde} px-6 py-4 flex gap-3 rounded-b-2xl`}>
            <button
              type="button"
              onClick={onClose}
              className={`flex-1 px-4 py-2.5 rounded-xl border ${p.borde} ${p.textoSecundario} text-sm font-medium ${p.hoverFondo} transition`}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="flex-1 px-4 py-2.5 rounded-xl disabled:opacity-60 text-white text-sm font-medium transition hover:opacity-90"
              style={{ background: p.botonPrimario }}
            >
              {guardando ? 'Guardando...' : esEdicion ? 'Guardar cambios' : 'Crear tarea'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}