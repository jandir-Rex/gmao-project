import { useEffect, useState } from 'react';
import api from '../services/api';
import { usePaleta } from '../context/paleta';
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
  const p = usePaleta();
  const campoBase = `w-full px-3 py-2.5 rounded-xl border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} focus:border-[#7C3AED] outline-none text-sm`;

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

      <div className={`relative ${p.modalFondo} rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto`}>
        <div className={`sticky top-0 ${p.modalFondo} border-b ${p.borde} px-6 py-4 flex items-center justify-between rounded-t-2xl z-10`}>
          <div className="flex items-center gap-2.5">
            <div className={`w-8 h-8 rounded-lg ${p.tarjeta} flex items-center justify-center`}>
              <Settings size={15} className={p.textoPrincipal} />
            </div>
            <h2 className={`text-lg font-bold ${p.textoPrincipal}`}>
              {esEdicion ? 'Editar máquina' : 'Nueva máquina'}
            </h2>
          </div>
          <button onClick={onClose} className={`${p.textoTerciario} ${p.hoverTexto}`}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={manejarSubmit} className="px-6 py-5 space-y-4">
          <div>
            <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
              Código de activo <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.id_maquina}
              disabled={esEdicion}
              onChange={(e) => actualizarCampo('id_maquina', e.target.value.toUpperCase())}
              placeholder="Ej: ME005"
              className={`w-full px-3 py-2.5 rounded-xl border ${p.inputBorde} outline-none text-sm ${
                esEdicion ? `${p.tarjeta} ${p.textoTenue} cursor-not-allowed` : `${p.inputFondo} ${p.inputTexto} focus:border-[#7C3AED]`
              }`}
            />
            {esEdicion && (
              <p className={`text-xs ${p.textoTenue} mt-1`}>El código de activo no se puede modificar</p>
            )}
          </div>

          <div>
            <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
              Nombre <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.nombre}
              onChange={(e) => actualizarCampo('nombre', e.target.value)}
              placeholder="Ej: Torno Paralelo"
              className={campoBase}
            />
          </div>

          <div>
            <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
              Planta / Ambiente <span className="text-red-500">*</span>
            </label>
            <select
              value={form.id_ambiente}
              onChange={(e) => actualizarCampo('id_ambiente', e.target.value)}
              className={campoBase}
            >
              <option value="" className={p.optionBg}>Selecciona una planta...</option>
              {ambientes.map((a) => (
                <option key={a.id_ambiente} value={a.id_ambiente} className={p.optionBg}>
                  {a.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Marca</label>
              <input
                type="text"
                value={form.marca}
                onChange={(e) => actualizarCampo('marca', e.target.value)}
                className={campoBase}
              />
            </div>
            <div>
              <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Modelo</label>
              <input
                type="text"
                value={form.modelo}
                onChange={(e) => actualizarCampo('modelo', e.target.value)}
                className={campoBase}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Nro. de serie</label>
              <input
                type="text"
                value={form.nro_serie}
                onChange={(e) => actualizarCampo('nro_serie', e.target.value)}
                className={campoBase}
              />
            </div>
            <div>
              <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Código anterior</label>
              <input
                type="text"
                value={form.codigo_anterior}
                onChange={(e) => actualizarCampo('codigo_anterior', e.target.value)}
                className={campoBase}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Estado</label>
              <select
                value={form.estado}
                onChange={(e) => actualizarCampo('estado', e.target.value)}
                className={campoBase}
              >
                <option value="Operativo" className={p.optionBg}>Operativo</option>
                <option value="Malogrado" className={p.optionBg}>Malogrado</option>
                <option value="En Reparacion" className={p.optionBg}>En Reparación</option>
                <option value="Fuera de Servicio" className={p.optionBg}>Fuera de Servicio</option>
              </select>
            </div>
            <div>
              <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Criticidad</label>
              <select
                value={form.criticidad}
                onChange={(e) => actualizarCampo('criticidad', e.target.value)}
                className={campoBase}
              >
                <option value="" className={p.optionBg}>Sin definir</option>
                <option value="Critico" className={p.optionBg}>Crítico</option>
                <option value="Importante" className={p.optionBg}>Importante</option>
                <option value="Regular" className={p.optionBg}>Regular</option>
                <option value="Opcional" className={p.optionBg}>Opcional</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={form.en_pmp}
              onChange={(e) => actualizarCampo('en_pmp', e.target.checked)}
              className="w-4 h-4 rounded accent-[#7C3AED] cursor-pointer"
            />
            <span className={`text-sm ${p.textoSecundario}`}>Incluida en plan de mantenimiento preventivo</span>
          </label>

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
              {guardando ? 'Guardando...' : esEdicion ? 'Guardar cambios' : 'Crear máquina'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}