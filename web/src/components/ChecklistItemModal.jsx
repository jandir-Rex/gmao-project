import { useState, useEffect } from 'react';
import api from '../services/api';
import { usePaleta } from '../context/paleta';
import { ListChecks, X, Plus, Trash2, Wrench, Building2, GripVertical } from 'lucide-react';

const FILA_VACIA = () => ({ id_item: null, item: '', orden: 1 });

// Uso:
// Crear:  <ChecklistItemModal grupoItems={[]} componenteInicial="" maquina={m} onClose={...} onGuardado={...} />
// Editar: <ChecklistItemModal grupoItems={[...itemsDelComponente]} componenteInicial="1.-Motor eléctrico" maquina={m} onClose={...} onGuardado={...} />
export default function ChecklistItemModal({ grupoItems, componenteInicial, maquina, onClose, onGuardado }) {
  const esEdicion = Boolean(grupoItems && grupoItems.length > 0);
  const p = usePaleta();
  const campoBase = `w-full px-3 py-2.5 rounded-xl border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} focus:border-[#7C3AED] outline-none text-sm transition`;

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
      setError('Ponle un nombre al componente');
      return;
    }
    const filasValidas = filas.filter((f) => f.item.trim());
    if (filasValidas.length === 0) {
      setError('Agrega al menos un ítem a revisar');
      return;
    }

    setGuardando(true);
    try {
      for (let i = 0; i < filasValidas.length; i++) {
        const fila = filasValidas[i];
        setProgreso(`Guardando ${i + 1} de ${filasValidas.length}...`);

        if (fila.id_item) {
          await api.put(`/checklist-items/${fila.id_item}`, {
            componente,
            item: fila.item,
            orden: Number(fila.orden) || i + 1,
          });
        } else {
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

  const filasValidasCount = filas.filter((f) => f.item.trim()).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      <div className={`relative ${p.modalFondo} rounded-2xl shadow-2xl w-full max-w-xl max-h-[92vh] flex flex-col`}>
        {/* Header */}
        <div className={`shrink-0 border-b ${p.borde} px-6 py-4 flex items-center justify-between rounded-t-2xl`}>
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-lg ${p.tarjeta} flex items-center justify-center`}>
              <ListChecks size={15} className={p.textoPrincipal} />
            </div>
            <div>
              <h2 className={`text-lg font-bold ${p.textoPrincipal} leading-tight`}>
                {esEdicion ? 'Editar componente' : 'Nuevo componente'}
              </h2>
              <p className={`text-xs ${p.textoTerciario}`}>{maquina.nombre}</p>
            </div>
          </div>
          <button onClick={onClose} className={`${p.textoTerciario} ${p.hoverTexto}`}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={manejarSubmit} className="flex flex-col flex-1 min-h-0">
          {/* Cuerpo con scroll */}
          <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-5">
            {/* Alcance */}
            <div>
              <label className={`block text-sm font-medium ${p.textoSecundario} mb-2`}>
                ¿Dónde aplica este componente?
              </label>
              {esEdicion ? (
                <div className={`flex items-center gap-2.5 px-3.5 py-3 rounded-xl border ${p.borde} ${p.tarjeta}`}>
                  {alcance === 'tipo' ? (
                    <Wrench size={15} className="text-blue-400 shrink-0" />
                  ) : (
                    <Building2 size={15} className="text-emerald-500 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className={`text-xs font-semibold ${p.textoPrincipal}`}>
                      {alcance === 'tipo' ? `Todo el tipo: ${grupoItems[0]?.nombre_tipo || ''}` : 'Solo esta máquina'}
                    </p>
                    <p className={`text-[11px] ${p.textoTenue}`}>
                      Los ítems nuevos que agregues aquí heredan este mismo alcance
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAlcance('maquina')}
                    className={`flex flex-col items-start gap-1.5 p-3.5 rounded-xl border-2 text-left transition ${
                      alcance === 'maquina'
                        ? 'bg-emerald-500/10 border-emerald-500/40'
                        : `${p.tarjeta} ${p.borde}`
                    }`}
                  >
                    <Building2 size={17} className={alcance === 'maquina' ? 'text-emerald-500' : p.textoTenue} />
                    <span className={`text-xs font-bold ${alcance === 'maquina' ? 'text-emerald-500' : p.textoSecundario}`}>
                      Solo esta máquina
                    </span>
                    <span className={`text-[10px] ${p.textoTenue}`}>{maquina.nombre}</span>
                  </button>
                  <button
                    type="button"
                    disabled={!maquina.id_tipo_maquina}
                    onClick={() => setAlcance('tipo')}
                    className={`flex flex-col items-start gap-1.5 p-3.5 rounded-xl border-2 text-left transition disabled:opacity-40 disabled:cursor-not-allowed ${
                      alcance === 'tipo'
                        ? 'bg-blue-500/10 border-blue-500/40'
                        : `${p.tarjeta} ${p.borde}`
                    }`}
                  >
                    <Wrench size={17} className={alcance === 'tipo' ? 'text-blue-400' : p.textoTenue} />
                    <span className={`text-xs font-bold ${alcance === 'tipo' ? 'text-blue-400' : p.textoSecundario}`}>
                      Todo el tipo
                    </span>
                    <span className={`text-[10px] ${p.textoTenue}`}>
                      {maquina.nombre_tipo || 'Sin tipo asignado'}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* Componente */}
            <div>
              <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
                Nombre del componente <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={componente}
                onChange={(e) => setComponente(e.target.value)}
                placeholder="Ej: 1.-Motor eléctrico"
                className={campoBase}
              />
              <p className={`text-[11px] ${p.textoTenue} mt-1`}>
                Es el grupo que agrupa los ítems de abajo, como en tu hoja de chequeo en papel.
              </p>
            </div>

            {/* Items */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className={`block text-sm font-medium ${p.textoSecundario}`}>
                  Ítems a revisar <span className="text-red-500">*</span>
                </label>
                <span className={`text-xs font-semibold ${p.textoTerciario}`}>
                  {filasValidasCount} ítem{filasValidasCount === 1 ? '' : 's'}
                </span>
              </div>

              <div className="space-y-2">
                {filas.map((fila, index) => (
                  <div
                    key={fila.id_item ?? `nuevo-${index}`}
                    className={`flex items-center gap-2 p-2 rounded-xl border ${p.borde} ${p.tarjeta}`}
                  >
                    <div className="w-7 h-7 rounded-lg bg-[#7C3AED]/10 flex items-center justify-center shrink-0">
                      <span className="text-xs font-bold text-[#7C3AED]">
                        {String.fromCharCode(65 + index)}
                      </span>
                    </div>
                    <input
                      type="text"
                      value={fila.item}
                      onChange={(e) => actualizarFila(index, 'item', e.target.value)}
                      placeholder="Ej: Rodamientos"
                      className={`flex-1 min-w-0 px-3 py-2 rounded-lg border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} text-sm outline-none focus:border-[#7C3AED] transition`}
                    />
                    <input
                      type="number"
                      min="1"
                      value={fila.orden}
                      onChange={(e) => actualizarFila(index, 'orden', e.target.value)}
                      title="Orden"
                      className={`w-14 shrink-0 px-2 py-2 rounded-lg border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} text-sm outline-none focus:border-[#7C3AED] text-center transition`}
                    />
                    {filas.length > 1 && (
                      <button
                        type="button"
                        onClick={() => quitarFila(index)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-red-500 hover:bg-red-500/10 transition"
                        title={fila.id_item ? 'Deshabilitar este ítem' : 'Quitar esta fila'}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={agregarFila}
                className={`mt-2.5 w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl border-2 border-dashed transition ${p.borde} ${p.textoTerciario} hover:border-[#7C3AED]/50 hover:text-[#7C3AED]`}
              >
                <Plus size={15} />
                <span className="text-xs font-semibold">Agregar ítem</span>
              </button>
            </div>

            {progreso && (
              <p className={`text-xs ${p.textoTerciario} flex items-center gap-1.5`}>
                <span className="w-3 h-3 border-2 border-[#7C3AED] border-t-transparent rounded-full animate-spin" />
                {progreso}
              </p>
            )}

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl p-3">
                {error}
              </div>
            )}
          </div>

          {/* Footer fijo */}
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
              {guardando ? 'Guardando...' : esEdicion ? 'Guardar cambios' : `Crear (${filasValidasCount} ítems)`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}