import { useState, useEffect, useMemo } from 'react';
import api from '../services/api';
import { usePaleta } from '../context/paleta';
import { ListChecks, X, Search, Check, CheckCheck } from 'lucide-react';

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
  const [buscar, setBuscar] = useState('');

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

  const componentesConItemsActivos = useMemo(() => {
    const texto = buscar.trim().toLowerCase();
    return Object.entries(itemsAgrupados)
      .map(([comp, lista]) => {
        let filtrada = lista.filter((it) => it.activo);
        if (texto) {
          filtrada = filtrada.filter(
            (it) =>
              it.item.toLowerCase().includes(texto) || comp.toLowerCase().includes(texto)
          );
        }
        return [comp, filtrada];
      })
      .filter(([, lista]) => lista.length > 0);
  }, [itemsAgrupados, buscar]);

  const totalItemsActivos = useMemo(
    () => Object.values(itemsAgrupados).reduce((acc, lista) => acc + lista.filter((it) => it.activo).length, 0),
    [itemsAgrupados]
  );

  function seleccionarTodo() {
    const todos = new Set();
    Object.values(itemsAgrupados).forEach((lista) =>
      lista.forEach((it) => it.activo && todos.add(it.id_item))
    );
    setSeleccionados(todos);
  }

  function quitarTodo() {
    setSeleccionados(new Set());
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
                {esEdicion ? 'Editar hoja de chequeo' : 'Nueva hoja de chequeo'}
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
          <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-4">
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

            {/* Selector de items */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className={`block text-sm font-medium ${p.textoSecundario}`}>
                  Ítems a incluir <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={seleccionarTodo}
                    className="text-[11px] font-semibold text-[#7C3AED] hover:underline"
                  >
                    Marcar todos
                  </button>
                  <span className={p.textoTenue}>·</span>
                  <button
                    type="button"
                    onClick={quitarTodo}
                    className={`text-[11px] font-semibold ${p.textoTerciario} hover:underline`}
                  >
                    Ninguno
                  </button>
                </div>
              </div>

              {/* Barra de progreso de seleccion */}
              <div
                className={`flex items-center justify-between px-3 py-2 rounded-xl mb-2 ${
                  seleccionados.size > 0 ? 'bg-[#7C3AED]/10' : `${p.tarjeta} border ${p.borde}`
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <CheckCheck size={14} className={seleccionados.size > 0 ? 'text-[#7C3AED]' : p.textoTenue} />
                  <span className={`text-xs font-semibold ${seleccionados.size > 0 ? 'text-[#7C3AED]' : p.textoTerciario}`}>
                    {seleccionados.size} de {totalItemsActivos} ítems seleccionados
                  </span>
                </div>
                {totalItemsActivos > 0 && (
                  <div className={`w-20 h-1.5 rounded-full ${p.tarjeta} overflow-hidden`}>
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${(seleccionados.size / totalItemsActivos) * 100}%`,
                        background: p.botonPrimario,
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Buscador */}
              {totalItemsActivos > 6 && (
                <div className="relative mb-2">
                  <Search size={14} className={`absolute left-3 top-1/2 -translate-y-1/2 ${p.textoTerciario}`} />
                  <input
                    type="text"
                    value={buscar}
                    onChange={(e) => setBuscar(e.target.value)}
                    placeholder="Buscar ítem..."
                    className={`w-full pl-9 pr-3 py-2 rounded-xl border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} ${p.inputPlaceholder} text-sm outline-none focus:border-[#7C3AED]`}
                  />
                </div>
              )}

              {/* Lista de componentes con tarjetas clicables */}
              <div className="space-y-3">
                {componentesConItemsActivos.length === 0 && (
                  <p className={`text-xs ${p.textoTerciario} ${p.tarjeta} border ${p.borde} rounded-xl p-4 text-center`}>
                    {buscar ? `Sin resultados para "${buscar}"` : 'No hay ítems activos disponibles para esta máquina.'}
                  </p>
                )}
                {componentesConItemsActivos.map(([componente, lista]) => {
                  const marcadosEnGrupo = lista.filter((it) => seleccionados.has(it.id_item)).length;
                  const todosMarcados = marcadosEnGrupo === lista.length;
                  return (
                    <div key={componente} className={`border ${p.borde} rounded-xl overflow-hidden`}>
                      <div className={`px-3 py-2 ${p.tarjeta} flex items-center justify-between`}>
                        <span className={`text-xs font-bold ${p.textoPrincipal}`}>{componente}</span>
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-medium ${p.textoTerciario}`}>
                            {marcadosEnGrupo}/{lista.length}
                          </span>
                          <button
                            type="button"
                            onClick={() => seleccionarTodoComponente(lista, !todosMarcados)}
                            className="text-[11px] font-semibold text-[#7C3AED] hover:underline"
                          >
                            {todosMarcados ? 'Quitar' : 'Marcar todos'}
                          </button>
                        </div>
                      </div>
                      <div className={`divide-y ${p.borde}`}>
                        {lista.map((it) => {
                          const marcado = seleccionados.has(it.id_item);
                          return (
                            <button
                              type="button"
                              key={it.id_item}
                              onClick={() => alternarItem(it.id_item)}
                              className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition ${
                                marcado ? 'bg-[#7C3AED]/10' : p.hoverFondo
                              }`}
                            >
                              <span
                                className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border-2 transition ${
                                  marcado
                                    ? 'bg-[#7C3AED] border-[#7C3AED]'
                                    : `${p.borde} bg-transparent`
                                }`}
                              >
                                {marcado && <Check size={13} className="text-white" strokeWidth={3} />}
                              </span>
                              <span className={`text-sm ${marcado ? p.textoPrincipal : p.textoSecundario}`}>
                                {it.item}
                              </span>
                            </button>
                          );
                        })}
                      </div>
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
              {guardando
                ? 'Guardando...'
                : esEdicion
                ? `Guardar cambios (${seleccionados.size})`
                : `Crear hoja (${seleccionados.size} ítems)`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}