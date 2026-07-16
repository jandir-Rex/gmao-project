import { useEffect, useState } from 'react';
import api from '../services/api';
import { Settings, X } from 'lucide-react';

const VACIO = {
  id_maquina: '',
  codigo_anterior: '',
  id_ambiente: '',
  nombre: '',
  marca: '',
  modelo: '',
  nro_serie: '',
  estado: 'Operativo',
  criticidad: '',
  en_pmp: false,
};

// Uso:
// <MaquinaModal maquina={null} ambientes={[...]} onClose={...} onGuardado={...} />          -> crear
// <MaquinaModal maquina={maquinaSeleccionada} ambientes={[...]} onClose={...} onGuardado={...} /> -> editar
export default function MaquinaModal({ maquina, ambientes, onClose, onGuardado }) {
  const esEdicion = Boolean(maquina?.id_maquina);
  const [form, setForm] = useState(VACIO);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (maquina) {
      setForm({
        id_maquina: maquina.id_maquina ?? '',
        codigo_anterior: maquina.codigo_anterior ?? '',
        id_ambiente: maquina.id_ambiente ?? '',
        nombre: maquina.nombre ?? '',
        marca: maquina.marca ?? '',
        modelo: maquina.modelo ?? '',
        nro_serie: maquina.nro_serie ?? '',
        estado: maquina.estado ?? 'Operativo',
        criticidad: maquina.criticidad ?? '',
        en_pmp: Boolean(maquina.en_pmp),
      });
    } else {
      setForm(VACIO);
    }
  }, [maquina]);

  function actualizarCampo(campo, valor) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
  }

  async function manejarSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!form.nombre.trim()) {
      setError('El nombre es obligatorio');
      return;
    }
    if (!form.id_ambiente) {
      setError('Selecciona a qué planta pertenece');
      return;
    }
    if (!esEdicion && !form.id_maquina.trim()) {
      setError('El código de activo es obligatorio');
      return;
    }

    setGuardando(true);
    try {
      const payload = {
        ...form,
        id_ambiente: Number(form.id_ambiente),
        criticidad: form.criticidad || null,
      };

      if (esEdicion) {
        await api.put(`/maquinas/${maquina.id_maquina}`, payload);
      } else {
        await api.post('/maquinas', payload);
      }

      onGuardado();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar la máquina');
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
              <Settings size={15} className="text-[#1E3A5F]" />
            </div>
            <h2 className="text-lg font-bold text-[#1E3A5F]">
              {esEdicion ? 'Editar máquina' : 'Nueva máquina'}
            </h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={manejarSubmit} className="px-6 py-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Código de activo <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.id_maquina}
              disabled={esEdicion}
              onChange={(e) => actualizarCampo('id_maquina', e.target.value.toUpperCase())}
              placeholder="Ej: ME005"
              className={`w-full px-3 py-2.5 rounded-xl border border-gray-200 outline-none text-sm ${
                esEdicion ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'focus:border-[#1E3A5F]'
              }`}
            />
            {esEdicion && (
              <p className="text-xs text-gray-400 mt-1">El código de activo no se puede modificar</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nombre <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.nombre}
              onChange={(e) => actualizarCampo('nombre', e.target.value)}
              placeholder="Ej: Torno Paralelo"
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Planta / Ambiente <span className="text-red-500">*</span>
            </label>
            <select
              value={form.id_ambiente}
              onChange={(e) => actualizarCampo('id_ambiente', e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm bg-white"
            >
              <option value="">Selecciona una planta...</option>
              {ambientes.map((a) => (
                <option key={a.id_ambiente} value={a.id_ambiente}>
                  {a.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Marca</label>
              <input
                type="text"
                value={form.marca}
                onChange={(e) => actualizarCampo('marca', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Modelo</label>
              <input
                type="text"
                value={form.modelo}
                onChange={(e) => actualizarCampo('modelo', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nro. de serie</label>
              <input
                type="text"
                value={form.nro_serie}
                onChange={(e) => actualizarCampo('nro_serie', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Código anterior</label>
              <input
                type="text"
                value={form.codigo_anterior}
                onChange={(e) => actualizarCampo('codigo_anterior', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Estado</label>
              <select
                value={form.estado}
                onChange={(e) => actualizarCampo('estado', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm bg-white"
              >
                <option value="Operativo">Operativo</option>
                <option value="Malogrado">Malogrado</option>
                <option value="En Reparacion">En Reparación</option>
                <option value="Fuera de Servicio">Fuera de Servicio</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Criticidad</label>
              <select
                value={form.criticidad}
                onChange={(e) => actualizarCampo('criticidad', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm bg-white"
              >
                <option value="">Sin definir</option>
                <option value="Critico">Crítico</option>
                <option value="Importante">Importante</option>
                <option value="Regular">Regular</option>
                <option value="Opcional">Opcional</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={form.en_pmp}
              onChange={(e) => actualizarCampo('en_pmp', e.target.checked)}
              className="w-4 h-4 rounded accent-[#1E3A5F] cursor-pointer"
            />
            <span className="text-sm text-gray-700">Incluida en plan de mantenimiento preventivo</span>
          </label>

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
              {guardando ? 'Guardando...' : esEdicion ? 'Guardar cambios' : 'Crear máquina'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}