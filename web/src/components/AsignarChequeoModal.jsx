import { useState, useEffect } from 'react';
import api from '../services/api';
import { usePaleta } from '../context/paleta';
import { UserCog, X } from 'lucide-react';

const FRECUENCIAS = ['Diaria', 'Semanal', 'Quincenal', 'Mensual', 'Anual'];

// Uso:
// <AsignarChequeoModal maquina={maquinaSeleccionada} onClose={...} onGuardado={...} />
export default function AsignarChequeoModal({ maquina, onClose, onGuardado }) {
  const p = usePaleta();
  const campoBase = `w-full px-3 py-2.5 rounded-xl border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} focus:border-[#7C3AED] outline-none text-sm`;

  const [plantillas, setPlantillas] = useState([]);
  const [idPlantilla, setIdPlantilla] = useState('');
  const [tecnicos, setTecnicos] = useState([]);
  const [idTecnico, setIdTecnico] = useState('');
  const [frecuencia, setFrecuencia] = useState('Semanal');
  const [fecha, setFecha] = useState(new Date().toISOString().slice(0, 10));

  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.get(`/checklist-plantillas/maquina/${maquina.id_maquina}`)
      .then(({ data }) => setPlantillas(data))
      .catch(() => setError('No se pudieron cargar las hojas de chequeo de esta máquina'));

    api.get('/usuarios', { params: { rol: 'Tecnico' } })
      .then(({ data }) => setTecnicos(data))
      .catch(() => setError('No se pudieron cargar los técnicos'));
  }, [maquina.id_maquina]);

  async function manejarSubmit(e) {
    e.preventDefault();
    setError(null);

    if (!idPlantilla) {
      setError('Selecciona qué hoja de chequeo vas a asignar');
      return;
    }
    if (!idTecnico) {
      setError('Selecciona un técnico responsable');
      return;
    }
    if (!fecha) {
      setError('Selecciona una fecha');
      return;
    }

    setGuardando(true);
    try {
      await api.post('/chequeos', {
        id_maquina: maquina.id_maquina,
        id_plantilla: Number(idPlantilla),
        id_responsable: Number(idTecnico),
        frecuencia,
        fecha,
      });
      onGuardado();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo asignar la hoja de chequeo');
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
              <UserCog size={15} className={p.textoPrincipal} />
            </div>
            <div>
              <h2 className={`text-lg font-bold ${p.textoPrincipal}`}>Asignar hoja de chequeo</h2>
              <p className={`text-xs ${p.textoTerciario}`}>{maquina.nombre} · {maquina.id_maquina}</p>
            </div>
          </div>
          <button onClick={onClose} className={`${p.textoTerciario} ${p.hoverTexto}`}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={manejarSubmit} className="px-6 py-5 space-y-4">
          <div>
            <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
              Hoja de chequeo a asignar <span className="text-red-500">*</span>
            </label>
            {plantillas.length === 0 ? (
              <p className={`text-xs ${p.textoTerciario} ${p.tarjeta} border ${p.borde} rounded-xl p-3`}>
                Esta máquina aún no tiene hojas de chequeo creadas. Crea una primero con el botón
                "Nueva hoja de chequeo".
              </p>
            ) : (
              <select value={idPlantilla} onChange={(e) => setIdPlantilla(e.target.value)} className={campoBase}>
                <option value="" className={p.optionBg}>Selecciona una hoja</option>
                {plantillas.map((pl) => (
                  <option key={pl.id_plantilla} value={pl.id_plantilla} className={p.optionBg}>
                    {pl.nombre} ({pl.total_items} ítems)
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
              Técnico responsable <span className="text-red-500">*</span>
            </label>
            <select value={idTecnico} onChange={(e) => setIdTecnico(e.target.value)} className={campoBase}>
              <option value="" className={p.optionBg}>Selecciona un técnico</option>
              {tecnicos.map((t) => (
                <option key={t.id_usuario} value={t.id_usuario} className={p.optionBg}>
                  {t.nombre}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Frecuencia</label>
            <select value={frecuencia} onChange={(e) => setFrecuencia(e.target.value)} className={campoBase}>
              {FRECUENCIAS.map((f) => (
                <option key={f} value={f} className={p.optionBg}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
              Fecha <span className="text-red-500">*</span>
            </label>
            <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className={campoBase} />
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
              disabled={guardando || plantillas.length === 0}
              className="flex-1 px-4 py-2.5 rounded-xl disabled:opacity-60 text-white text-sm font-medium transition hover:opacity-90"
              style={{ background: p.botonPrimario }}
            >
              {guardando ? 'Asignando...' : 'Asignar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}