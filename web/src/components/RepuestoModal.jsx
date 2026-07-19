import { useState, useEffect } from 'react';
import api, { obtenerSesion } from '../services/api';
import { Package, ArrowDownCircle, ArrowUpCircle, Lock, Wrench } from 'lucide-react';

const UNIDADES = ['Unidades', 'Galones', 'Kg', 'Litros', 'Metros', 'Cajas', 'Pares'];

const VACIO = {
  descripcion: '',
  marca: '',
  modelo: '',
  aplicacion: '',
  ubicacion_fisica: '',
  condicion: '',
  unidad_medida: 'Unidades',
  es_herramienta: false,
  stock_actual: 0,
  stock_minimo: 5,
};

// Uso:
// <RepuestoModal repuesto={null} onClose={...} onGuardado={...} />          -> modo crear
// <RepuestoModal repuesto={repuestoSeleccionado} onClose={...} onGuardado={...} /> -> modo editar
export default function RepuestoModal({ repuesto, onClose, onGuardado }) {
  const esEdicion = Boolean(repuesto?.id_repuesto);
  const sesion = obtenerSesion();

  const [form, setForm] = useState(VACIO);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  const [panelStock, setPanelStock] = useState(null);
  const [cantidadAjuste, setCantidadAjuste] = useState('');
  const [motivoAjuste, setMotivoAjuste] = useState('');
  const [ajustando, setAjustando] = useState(false);
  const [errorAjuste, setErrorAjuste] = useState(null);
  const [stockActualLocal, setStockActualLocal] = useState(repuesto?.stock_actual ?? 0);

  useEffect(() => {
    if (repuesto) {
      setForm({
        descripcion: repuesto.descripcion ?? '',
        marca: repuesto.marca ?? '',
        modelo: repuesto.modelo ?? '',
        aplicacion: repuesto.aplicacion ?? '',
        ubicacion_fisica: repuesto.ubicacion_fisica ?? '',
        condicion: repuesto.condicion ?? '',
        unidad_medida: repuesto.unidad_medida ?? 'Unidades',
        es_herramienta: Boolean(repuesto.es_herramienta),
        stock_actual: repuesto.stock_actual ?? 0,
        stock_minimo: repuesto.stock_minimo ?? 5,
      });
      setStockActualLocal(repuesto.stock_actual ?? 0);
    } else {
      setForm(VACIO);
      setStockActualLocal(0);
    }
  }, [repuesto]);

  function actualizarCampo(campo, valor) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
  }

  async function manejarSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!form.descripcion.trim()) {
      setError('La descripción es obligatoria');
      return;
    }
    if (!form.unidad_medida) {
      setError('Selecciona una unidad de medida');
      return;
    }

    setGuardando(true);
    try {
      if (esEdicion) {
        const { stock_actual, ...payload } = form;
        await api.put(`/almacen/${repuesto.id_repuesto}`, {
          ...payload,
          stock_minimo: Number(payload.stock_minimo),
        });
      } else {
        await api.post('/almacen', {
          ...form,
          stock_actual: Number(form.stock_actual),
          stock_minimo: Number(form.stock_minimo),
        });
      }

      onGuardado();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar el repuesto');
    } finally {
      setGuardando(false);
    }
  }

  function abrirPanelStock(tipo) {
    setPanelStock(tipo);
    setCantidadAjuste('');
    setMotivoAjuste('');
    setErrorAjuste(null);
  }

  async function confirmarAjusteStock() {
    const cantidad = Number(cantidadAjuste);
    if (!cantidad || cantidad <= 0) {
      setErrorAjuste('Ingresa una cantidad mayor a 0');
      return;
    }
    if (!sesion?.id_usuario) {
      setErrorAjuste('No se encontró tu sesión, vuelve a iniciar sesión');
      return;
    }

    setAjustando(true);
    setErrorAjuste(null);
    try {
      const endpoint = panelStock === 'entrada' ? 'entrada' : 'salida';
      await api.post(`/almacen/${repuesto.id_repuesto}/${endpoint}`, {
        cantidad,
        id_usuario: sesion.id_usuario,
        motivo: motivoAjuste || undefined,
      });

      setStockActualLocal((prev) =>
        panelStock === 'entrada' ? prev + cantidad : prev - cantidad
      );
      setPanelStock(null);
      onGuardado();
    } catch (err) {
      setErrorAjuste(err.response?.data?.error || 'No se pudo registrar el movimiento');
    } finally {
      setAjustando(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl z-10">
          <h2 className="text-lg font-bold text-[#1E3A5F]">
            {esEdicion ? 'Editar repuesto' : 'Nuevo repuesto'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">
            ×
          </button>
        </div>

        {esEdicion && (
          <div className="px-6 pt-5">
            <div className="bg-[#1E3A5F]/[0.04] border border-[#1E3A5F]/10 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Package size={16} className="text-[#1E3A5F]" />
                  <span className="text-sm font-semibold text-[#1E3A5F]">
                    Stock actual: {stockActualLocal} {form.unidad_medida}
                  </span>
                </div>
                <span className="flex items-center gap-1 text-[10px] text-gray-400">
                  <Lock size={10} />
                  Solo por movimientos
                </span>
              </div>

              {panelStock === null ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => abrirPanelStock('entrada')}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 transition"
                  >
                    <ArrowDownCircle size={14} />
                    Registrar entrada
                  </button>
                  <button
                    type="button"
                    onClick={() => abrirPanelStock('salida')}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-orange-50 text-orange-700 text-xs font-semibold hover:bg-orange-100 transition"
                  >
                    <ArrowUpCircle size={14} />
                    Registrar salida
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-gray-600">
                    {panelStock === 'entrada' ? (
                      <ArrowDownCircle size={14} className="text-emerald-600" />
                    ) : (
                      <ArrowUpCircle size={14} className="text-orange-600" />
                    )}
                    {panelStock === 'entrada' ? 'Nueva entrada de stock' : 'Nueva salida de stock'}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min="1"
                      placeholder="Cantidad"
                      value={cantidadAjuste}
                      onChange={(e) => setCantidadAjuste(e.target.value)}
                      className="px-3 py-2 rounded-lg border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Motivo (opcional)"
                      value={motivoAjuste}
                      onChange={(e) => setMotivoAjuste(e.target.value)}
                      className="px-3 py-2 rounded-lg border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm"
                    />
                  </div>
                  {errorAjuste && <p className="text-xs text-red-600">{errorAjuste}</p>}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPanelStock(null)}
                      className="flex-1 py-2 rounded-lg border border-gray-200 text-gray-600 text-xs font-medium hover:bg-gray-50 transition"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={confirmarAjusteStock}
                      disabled={ajustando}
                      className={`flex-1 py-2 rounded-lg text-white text-xs font-semibold transition disabled:opacity-60 ${
                        panelStock === 'entrada'
                          ? 'bg-emerald-600 hover:bg-emerald-700'
                          : 'bg-orange-600 hover:bg-orange-700'
                      }`}
                    >
                      {ajustando ? 'Guardando...' : 'Confirmar'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <form onSubmit={manejarSubmit} className="px-6 py-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Descripción <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.descripcion}
              onChange={(e) => actualizarCampo('descripcion', e.target.value)}
              placeholder="Ej: Faja de transmisión v-4"
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm"
            />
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

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Aplicación</label>
            <input
              type="text"
              value={form.aplicacion}
              onChange={(e) => actualizarCampo('aplicacion', e.target.value)}
              placeholder="Ej: Torno Paralelo, Prensa Hidráulica"
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ubicación física</label>
              <input
                type="text"
                value={form.ubicacion_fisica}
                onChange={(e) => actualizarCampo('ubicacion_fisica', e.target.value)}
                placeholder="Ej: Estante A-3"
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Condición</label>
              <input
                type="text"
                value={form.condicion}
                onChange={(e) => actualizarCampo('condicion', e.target.value)}
                placeholder="Ej: Nuevo, Usado"
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Unidad</label>
              <select
                value={form.unidad_medida}
                onChange={(e) => actualizarCampo('unidad_medida', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm bg-white"
              >
                {UNIDADES.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {esEdicion ? 'Stock (ajustar arriba)' : 'Stock inicial'}
              </label>
              <input
                type="number"
                min="0"
                disabled={esEdicion}
                value={esEdicion ? stockActualLocal : form.stock_actual}
                onChange={(e) => actualizarCampo('stock_actual', e.target.value)}
                className={`w-full px-3 py-2.5 rounded-xl border border-gray-200 outline-none text-sm ${
                  esEdicion ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'focus:border-[#1E3A5F]'
                }`}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Stock mínimo</label>
              <input
                type="number"
                min="0"
                value={form.stock_minimo}
                onChange={(e) => actualizarCampo('stock_minimo', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#1E3A5F] outline-none text-sm"
              />
            </div>
          </div>

          <label
            className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition ${
              form.es_herramienta
                ? 'bg-orange-50 border-orange-200'
                : 'bg-gray-50 border-gray-200 hover:border-gray-300'
            }`}
          >
            <input
              type="checkbox"
              checked={form.es_herramienta}
              onChange={(e) => actualizarCampo('es_herramienta', e.target.checked)}
              className="w-4 h-4 rounded accent-orange-600 cursor-pointer"
            />
            <Wrench size={16} className={form.es_herramienta ? 'text-orange-600' : 'text-gray-400'} />
            <div>
              <p className="text-sm font-medium text-gray-800">Es herramienta (se presta y devuelve)</p>
              <p className="text-xs text-gray-500">
                No se consume como un repuesto: se controla su devolución por cada OT
              </p>
            </div>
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
              {guardando ? 'Guardando...' : esEdicion ? 'Guardar cambios' : 'Crear repuesto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}