import { useEffect, useState } from 'react';
import api, { obtenerSesion } from '../services/api';
import { Wrench, X } from 'lucide-react';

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

// Uso: <CrearOtModal tecnicos={[...]} onClose={...} onCreada={...} />
export default function CrearOtModal({ tecnicos, onClose, onCreada }) {
  const sesion = obtenerSesion();
  const [maquinas, setMaquinas] = useState([]);
  const [form, setForm] = useState(VACIO);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#1E3A5F]/10 flex items-center justify-center">
              <Wrench size={15} className="text-[#1E3A5F]" />
            </div>
            <h2 className="text-lg font-bold text-[#1E3A5F]">Nueva orden de trabajo</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={manejarSubmit} className="px-6 py-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Máquina <span className="text-red-500">*</span>
            </label>
            <select
              value={form.id_maquina}
              onChange={(e) => actualizarCampo('id_maquina', e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm bg-white"
            >
              <option value="">Selecciona una máquina...</option>
              {maquinas.map((m) => (
                <option key={m.id_maquina} value={m.id_maquina}>
                  {m.nombre} ({m.id_maquina})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Técnico asignado <span className="text-red-500">*</span>
            </label>
            <select
              value={form.id_tecnico}
              onChange={(e) => actualizarCampo('id_tecnico', e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm bg-white"
            >
              <option value="">Selecciona un técnico...</option>
              {tecnicos.map((t) => (
                <option key={t.id_usuario} value={t.id_usuario}>
                  {t.nombre}
                </option>
              ))}
            </select>
            {tecnicos.length === 0 && (
              <p className="text-xs text-orange-600 mt-1">No hay técnicos activos registrados.</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de OT</label>
              <select
                value={form.tipo_ot}
                onChange={(e) => actualizarCampo('tipo_ot', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm bg-white"
              >
                <option value="Correctivo">Correctivo</option>
                <option value="Preventivo">Preventivo</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de falla</label>
              <input
                type="text"
                value={form.tipo_falla}
                onChange={(e) => actualizarCampo('tipo_falla', e.target.value)}
                placeholder="Ej: Ruido anormal"
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Descripción de la tarea <span className="text-red-500">*</span>
            </label>
            <textarea
              value={form.descripcion_tarea}
              onChange={(e) => actualizarCampo('descripcion_tarea', e.target.value)}
              rows={3}
              placeholder="Detalla el trabajo a realizar..."
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Fecha programada <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={form.fecha_programada}
                onChange={(e) => actualizarCampo('fecha_programada', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Fecha máx. entrega</label>
              <input
                type="date"
                value={form.fecha_max_entrega}
                onChange={(e) => actualizarCampo('fecha_max_entrega', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Centro de costos</label>
              <input
                type="text"
                value={form.centro_costos}
                onChange={(e) => actualizarCampo('centro_costos', e.target.value)}
                placeholder="Ej: CC-001"
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Duración estimada (min)</label>
              <input
                type="number"
                min="0"
                value={form.duracion_estimada_min}
                onChange={(e) => actualizarCampo('duracion_estimada_min', e.target.value)}
                placeholder="Ej: 60"
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm"
              />
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-100 text-red-700 text-sm rounded-xl p-3">
              {error}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-700 text-sm font-medium hover:bg-gray-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#1E3A5F] hover:bg-[#2E5C8A] disabled:opacity-60 text-white text-sm font-medium transition"
            >
              {guardando ? 'Creando...' : 'Crear OT'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}