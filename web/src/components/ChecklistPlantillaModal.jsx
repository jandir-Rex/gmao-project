import { useState, useEffect } from 'react';
import api from '../services/api';
import { usePaleta } from '../context/paleta';
import { ListChecks, X } from 'lucide-react';

// Uso:
// Crear: <ChecklistPlantillaModal plantilla={null} maquina={m} itemsAgrupados={itemsAgrupados} onClose={...} onGuardado={...} />
// Editar: <ChecklistPlantillaModal plantilla={plantillaConItems} maquina={m} itemsAgrupados={itemsAgrupados} onClose={...} onGuardado={...} />
export default function ChecklistPlantillaModal({ plantilla, maquina, itemsAgrupados, onClose, onGuardado }) {
  const esEdicion = Boolean(plantilla?.id_plantilla);
  const p = usePaleta();
  const campoBase = `w-full px-3 py-2.5 rounded-xl border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} focus:border-[#7C3AED] outline-none text-sm`;

  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [seleccionados, setSeleccionados] = useState(new Set());

  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (esEdicion) {
      setNombre(plantilla.nombre ?? '');
      setDescripcion(plantilla.descripcion ?? '');
      setSeleccionados(new Set((plantilla.items || []).map((it) => it.id_item)));
    } else {
      setNombre('');
      setDescripcion('');
      setSeleccionados(new Set());
    }
  }, [plantilla, esEdicion]);

  function alternarItem(id_item) {
    setSeleccionados((prev) => {
      const nuevo = new Set(prev);
      if (nuevo.has(id_item)) nuevo.delete(id_item);
      else nuevo.add(id_item);
      return nuevo;
    });
  }

  function seleccionarTodoComponente(lista, marcar) {
    setSeleccionados((prev) => {
      const nuevo = new Set(prev);
      lista.forEach((it) => (marcar ? nuevo.add(it.id_item) : nuevo.delete(it.id_item)));
      return nuevo;
    });
  }

  async function manejarSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!nombre.trim()) {
      setError('El nombre es obligatorio');
      return;
    }
    if (seleccionados.size === 0) {
      setError('Selecciona al menos un ítem para la hoja');
      return;
    }

    setGuardando(true);
    try {
      const payload = {
        nombre,
        descripcion,
        id_items: Array.from(seleccionados),
      };
      if (esEdicion) {
        await api.put(`/checklist-plantillas/${plantilla.id_plantilla}`, payload);
      } else {
        await api.post('/checklist-plantillas', { ...payload, id_maquina: maquina.id_maquina });
      }
      onGuardado();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar la hoja de chequeo');
    } finally {
      setGuardando(false);
    }
  }

  const componentesConItemsActivos = Object.entries(itemsAgrupados)
    .map(([comp, lista]) => [comp, lista.filter((it) => it.activo)])
    .filter(([, lista]) => lista.length > 0);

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
              {esEdicion ? 'Editar hoja de chequeo' : 'Nueva hoja de chequeo'}
            </h2>
          </div>
          <button onClick={onClose} className={`${p.textoTerciario} ${p.hoverTexto}`}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={manejarSubmit} className="px-6 py-5 space-y-4">
          <div>
            <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
              Nombre de la hoja <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej: Chequeo Semanal Completo"
              className={campoBase}
            />
          </div>

          <div>
            <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
              Descripción <span className={p.textoTerciario}>(opcional)</span>
            </label>
            <input
              type="text"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Ej: Revisión rápida antes de arrancar turno"
              className={campoBase}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className={`block text-sm font-medium ${p.textoSecundario}`}>
                Ítems a incluir <span className="text-red-500">*</span>
              </label>
              <span className={`text-xs ${p.textoTerciario}`}>{seleccionados.size} seleccionados</span>
            </div>

            <div className={`border ${p.borde} rounded-xl max-h-72 overflow-y-auto`}>
              {componentesConItemsActivos.length === 0 && (
                <p className={`text-xs ${p.textoTerciario} p-4 text-center`}>
                  No hay ítems activos disponibles para esta máquina.
                </p>
              )}
              {componentesConItemsActivos.map(([componente, lista]) => {
                const todosMarcados = lista.every((it) => seleccionados.has(it.id_item));
                return (
                  <div key={componente} className={`border-b ${p.borde} last:border-b-0`}>
                    <div className={`px-3 py-2 ${p.tarjeta} flex items-center justify-between`}>
                      <span className={`text-xs font-bold ${p.textoPrincipal}`}>{componente}</span>
                      <button
                        type="button"
                        onClick={() => seleccionarTodoComponente(lista, !todosMarcados)}
                        className="text-[11px] font-medium text-[#7C3AED] hover:underline"
                      >
                        {todosMarcados ? 'Quitar todos' : 'Marcar todos'}
                      </button>
                    </div>
                    {lista.map((it) => (
                      <label
                        key={it.id_item}
                        className={`flex items-center gap-2.5 px-3 py-2 cursor-pointer ${p.hoverFondo} transition`}
                      >
                        <input
                          type="checkbox"
                          checked={seleccionados.has(it.id_item)}
                          onChange={() => alternarItem(it.id_item)}
                          className="w-4 h-4 rounded accent-[#7C3AED] cursor-pointer"
                        />
                        <span className={`text-sm ${p.textoSecundario}`}>{it.item}</span>
                      </label>
                    ))}
                  </div>
                );
              })}
            </div>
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
              {guardando ? 'Guardando...' : esEdicion ? 'Guardar cambios' : 'Crear hoja'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}