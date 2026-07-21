import { useState, useEffect } from 'react';
import api from '../services/api';
import { usePaleta } from '../context/paleta';
import { ListChecks, X, Plus, Trash2 } from 'lucide-react';

const FILA_VACIA = () => ({ id_item: null, item: '', orden: 1 });

// Uso:
// Crear:  <ChecklistItemModal grupoItems={[]} componenteInicial="" maquina={m} onClose={...} onGuardado={...} />
// Editar: <ChecklistItemModal grupoItems={[...itemsDelComponente]} componenteInicial="1.-Motor eléctrico" maquina={m} onClose={...} onGuardado={...} />
export default function ChecklistItemModal({ grupoItems, componenteInicial, maquina, onClose, onGuardado }) {
  const esEdicion = Boolean(grupoItems && grupoItems.length > 0);
  const p = usePaleta();
  const campoBase = `w-full px-3 py-2.5 rounded-xl border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} focus:border-[#7C3AED] outline-none text-sm`;

  const [componente, setComponente] = useState('');
  const [alcance, setAlcance] = useState('maquina');
  const [filas, setFilas] = useState([FILA_VACIA()]);

  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const [progreso, setProgreso] = useState(null);

  useEffect(() => {
    if (esEdicion) {
      setComponente(componenteInicial ?? grupoItems[0].componente ?? '');
      setAlcance(grupoItems[0].id_tipo_maquina ? 'tipo' : 'maquina');
      setFilas(
        grupoItems.map((it) => ({
          id_item: it.id_item,
          item: it.item ?? '',
          orden: it.orden ?? 1,
        }))
      );
    } else {
      setComponente('');
      setAlcance('maquina');
      setFilas([FILA_VACIA()]);
    }
  }, [esEdicion, componenteInicial, grupoItems]);

  function actualizarFila(index, campo, valor) {
    setFilas((prev) => prev.map((f, i) => (i === index ? { ...f, [campo]: valor } : f)));
  }

  function agregarFila() {
    setFilas((prev) => [...prev, { id_item: null, item: '', orden: prev.length + 1 }]);
  }

  async function quitarFila(index) {
    const fila = filas[index];

    // Si ya existe en la BD, lo deshabilitamos (soft delete) antes de quitarlo de la vista
    if (fila.id_item) {
      try {
        await api.put(`/checklist-items/${fila.id_item}/activo`, { activo: false });
      } catch (err) {
        setError(err.response?.data?.error || 'No se pudo quitar el ítem');
        return;
      }
    }

    setFilas((prev) => prev.filter((_, i) => i !== index));
  }

  async function manejarSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!componente.trim()) {
      setError('El componente es obligatorio');
      return;
    }
    const filasValidas = filas.filter((f) => f.item.trim());
    if (filasValidas.length === 0) {
      setError('Agrega al menos un ítem');
      return;
    }

    setGuardando(true);
    try {
      for (let i = 0; i < filasValidas.length; i++) {
        const fila = filasValidas[i];
        setProgreso(`Guardando ${i + 1} de ${filasValidas.length}...`);

        if (fila.id_item) {
          // Ítem existente: actualizar
          await api.put(`/checklist-items/${fila.id_item}`, {
            componente,
            item: fila.item,
            orden: Number(fila.orden) || i + 1,
          });
        } else {
          // Ítem nuevo: crear con el mismo alcance del grupo
          const payload = {
            componente,
            item: fila.item,
            orden: Number(fila.orden) || i + 1,
          };
          if (alcance === 'tipo') {
            payload.id_tipo_maquina = maquina.id_tipo_maquina;
          } else {
            payload.id_maquina = maquina.id_maquina;
          }
          await api.post('/checklist-items', payload);
        }
      }
      onGuardado();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar el ítem');
    } finally {
      setGuardando(false);
      setProgreso(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      <div className={`relative ${p.modalFondo} rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto`}>
        <div className={`sticky top-0 ${p.modalFondo} border-b ${p.borde} px-6 py-4 flex items-center justify-between rounded-t-2xl z-10`}>
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-lg ${p.tarjeta} flex items-center justify-center`}>
              <ListChecks size={15} className={p.textoPrincipal} />
            </div>
            <h2 className={`text-lg font-bold ${p.textoPrincipal}`}>
              {esEdicion ? 'Editar componente y sus ítems' : 'Nuevo componente y sus ítems'}
            </h2>
          </div>
          <button onClick={onClose} className={`${p.textoTerciario} ${p.hoverTexto}`}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={manejarSubmit} className="px-6 py-5 space-y-4">
          <div>
            <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Alcance</label>
            {esEdicion ? (
              <div className={`px-3 py-2.5 rounded-xl border ${p.borde} ${p.tarjeta} text-xs font-semibold ${p.textoSecundario}`}>
                {alcance === 'tipo'
                  ? `Todo el tipo: ${grupoItems[0]?.nombre_tipo || ''}`
                  : 'Solo esta máquina'}
                <span className={`block font-normal ${p.textoTenue} mt-0.5`}>
                  Los ítems nuevos que agregues aquí heredarán este mismo alcance.
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAlcance('maquina')}
                  className={`py-2.5 rounded-xl text-xs font-semibold border transition ${
                    alcance === 'maquina'
                      ? 'bg-[#7C3AED]/10 border-[#7C3AED] text-[#7C3AED]'
                      : `${p.tarjeta} ${p.borde} ${p.textoSecundario}`
                  }`}
                >
                  Solo esta máquina
                </button>
                <button
                  type="button"
                  disabled={!maquina.id_tipo_maquina}
                  onClick={() => setAlcance('tipo')}
                  className={`py-2.5 rounded-xl text-xs font-semibold border transition disabled:opacity-40 disabled:cursor-not-allowed ${
                    alcance === 'tipo'
                      ? 'bg-[#7C3AED]/10 border-[#7C3AED] text-[#7C3AED]'
                      : `${p.tarjeta} ${p.borde} ${p.textoSecundario}`
                  }`}
                >
                  Todo el tipo ({maquina.nombre_tipo || 'sin tipo asignado'})
                </button>
              </div>
            )}
          </div>

          <div>
            <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
              Componente <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={componente}
              onChange={(e) => setComponente(e.target.value)}
              placeholder="Ej: 1.-Motor eléctrico"
              className={campoBase}
            />
          </div>

          <div>
            <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
              Ítems <span className={p.textoTerciario}>(A, B, C...)</span>
            </label>
            <div className="space-y-2">
              {filas.map((fila, index) => (
                <div key={fila.id_item ?? `nuevo-${index}`} className="flex gap-2 items-center">
                  <span className={`w-6 shrink-0 text-xs font-semibold ${p.textoTerciario}`}>
                    {String.fromCharCode(65 + index)}.
                  </span>
                  <input
                    type="text"
                    value={fila.item}
                    onChange={(e) => actualizarFila(index, 'item', e.target.value)}
                    placeholder="Ej: Rodamientos"
                    className={`flex-1 min-w-0 px-3 py-2.5 rounded-xl border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} focus:border-[#7C3AED] outline-none text-sm`}
                  />
                  <input
                    type="number"
                    min="1"
                    value={fila.orden}
                    onChange={(e) => actualizarFila(index, 'orden', e.target.value)}
                    className={`w-16 shrink-0 px-2 py-2.5 rounded-xl border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} focus:border-[#7C3AED] outline-none text-sm text-center`}
                    title="Orden"
                  />
                  {filas.length > 1 && (
                    <button
                      type="button"
                      onClick={() => quitarFila(index)}
                      className="text-red-500 hover:text-red-400 shrink-0 px-1"
                      title={fila.id_item ? 'Deshabilitar este ítem' : 'Quitar esta fila'}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={agregarFila}
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#7C3AED] hover:underline"
            >
              <Plus size={13} />
              Agregar otro ítem
            </button>
          </div>

          {progreso && <p className={`text-xs ${p.textoTerciario}`}>{progreso}</p>}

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
              {guardando ? 'Guardando...' : esEdicion ? 'Guardar cambios' : 'Crear ítems'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}