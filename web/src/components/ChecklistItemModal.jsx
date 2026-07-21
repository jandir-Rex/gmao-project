import { useState, useEffect } from 'react';
import api from '../services/api';
import { usePaleta } from '../context/paleta';
import { ListChecks, X } from 'lucide-react';

const VACIO = { componente: '', item: '', orden: 1, alcance: 'maquina' };

// Uso:
// <ChecklistItemModal itemEditar={null} maquina={maquinaSeleccionada} onClose={...} onGuardado={...} />
export default function ChecklistItemModal({ itemEditar, maquina, onClose, onGuardado }) {
  const esEdicion = Boolean(itemEditar?.id_item);
  const p = usePaleta();
  const campoBase = `w-full px-3 py-2.5 rounded-xl border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} focus:border-[#7C3AED] outline-none text-sm`;

  const [form, setForm] = useState(VACIO);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (itemEditar) {
      setForm({
        componente: itemEditar.componente ?? '',
        item: itemEditar.item ?? '',
        orden: itemEditar.orden ?? 1,
        alcance: itemEditar.id_tipo_maquina ? 'tipo' : 'maquina',
      });
    } else {
      setForm(VACIO);
    }
  }, [itemEditar]);

  function actualizarCampo(campo, valor) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
  }

  async function manejarSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!form.componente.trim()) {
      setError('El componente es obligatorio');
      return;
    }
    if (!form.item.trim()) {
      setError('El ítem es obligatorio');
      return;
    }

    setGuardando(true);
    try {
      if (esEdicion) {
        await api.put(`/checklist-items/${itemEditar.id_item}`, {
          componente: form.componente,
          item: form.item,
          orden: Number(form.orden),
        });
      } else {
        const payload = {
          componente: form.componente,
          item: form.item,
          orden: Number(form.orden),
        };
        if (form.alcance === 'tipo') {
          payload.id_tipo_maquina = maquina.id_tipo_maquina;
        } else {
          payload.id_maquina = maquina.id_maquina;
        }
        await api.post('/checklist-items', payload);
      }
      onGuardado();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar el ítem');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      <div className={`relative ${p.modalFondo} rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto`}>
        <div className={`sticky top-0 ${p.modalFondo} border-b ${p.borde} px-6 py-4 flex items-center justify-between rounded-t-2xl z-10`}>
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-lg ${p.tarjeta} flex items-center justify-center`}>
              <ListChecks size={15} className={p.textoPrincipal} />
            </div>
            <h2 className={`text-lg font-bold ${p.textoPrincipal}`}>
              {esEdicion ? 'Editar ítem' : 'Nuevo ítem de checklist'}
            </h2>
          </div>
          <button onClick={onClose} className={`${p.textoTerciario} ${p.hoverTexto}`}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={manejarSubmit} className="px-6 py-5 space-y-4">
          {!esEdicion && (
            <div>
              <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Alcance</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => actualizarCampo('alcance', 'maquina')}
                  className={`py-2.5 rounded-xl text-xs font-semibold border transition ${
                    form.alcance === 'maquina'
                      ? 'bg-[#7C3AED]/10 border-[#7C3AED] text-[#7C3AED]'
                      : `${p.tarjeta} ${p.borde} ${p.textoSecundario}`
                  }`}
                >
                  Solo esta máquina
                </button>
                <button
                  type="button"
                  disabled={!maquina.id_tipo_maquina}
                  onClick={() => actualizarCampo('alcance', 'tipo')}
                  className={`py-2.5 rounded-xl text-xs font-semibold border transition disabled:opacity-40 disabled:cursor-not-allowed ${
                    form.alcance === 'tipo'
                      ? 'bg-[#7C3AED]/10 border-[#7C3AED] text-[#7C3AED]'
                      : `${p.tarjeta} ${p.borde} ${p.textoSecundario}`
                  }`}
                >
                  Todo el tipo ({maquina.nombre_tipo || 'sin tipo asignado'})
                </button>
              </div>
            </div>
          )}

          <div>
            <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
              Componente <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.componente}
              onChange={(e) => actualizarCampo('componente', e.target.value)}
              placeholder="Ej: 1.-Motor eléctrico"
              className={campoBase}
            />
          </div>

          <div>
            <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
              Ítem <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.item}
              onChange={(e) => actualizarCampo('item', e.target.value)}
              placeholder="Ej: A. Rodamientos"
              className={campoBase}
            />
          </div>

          <div>
            <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Orden</label>
            <input
              type="number"
              min="1"
              value={form.orden}
              onChange={(e) => actualizarCampo('orden', e.target.value)}
              className={campoBase}
            />
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl p-3">
              {error}
            </div>
          )}

          <div className="flex gap-3 pt-2">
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
              {guardando ? 'Guardando...' : esEdicion ? 'Guardar cambios' : 'Crear ítem'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}