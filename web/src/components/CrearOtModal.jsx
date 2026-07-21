import { useEffect, useRef, useState } from 'react';
import api, { obtenerSesion } from '../services/api';
import { usePaleta } from '../context/paleta';
import { Wrench, ArrowLeft, ChevronDown, Check } from 'lucide-react';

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

// Fecha de hoy en formato yyyy-mm-dd, para usar como "min" en los inputs
// de fecha y para validar al enviar (usa la fecha LOCAL, no UTC).
function hoyLocalISO() {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60 * 1000);
  return local.toISOString().split('T')[0];
}

// Uso: <CrearOtModal tecnicos={[...]} onClose={...} onCreada={...} />
// Se monta DENTRO de <AppLayout>, en reemplazo de la vista de lista (no es un overlay).
export default function CrearOtModal({ tecnicos, onClose, onCreada }) {
  const sesion = obtenerSesion();
  const p = usePaleta();
  const campoBase = `w-full px-3 py-2.5 rounded-xl border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} ${p.inputPlaceholder} focus:border-[#7C3AED] outline-none text-sm`;

  const [maquinas, setMaquinas] = useState([]);
  const [form, setForm] = useState(VACIO);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const hoy = hoyLocalISO();

  // Combobox de técnico: input con texto libre + lista filtrada en vivo
  const [busquedaTecnico, setBusquedaTecnico] = useState('');
  const [dropdownTecnicoAbierto, setDropdownTecnicoAbierto] = useState(false);
  const cierreDropdownRef = useRef(null);

  const tecnicosFiltrados = tecnicos.filter((t) =>
    t.nombre.toLowerCase().includes(busquedaTecnico.trim().toLowerCase())
  );

  function seleccionarTecnico(t) {
    actualizarCampo('id_tecnico', String(t.id_usuario));
    setBusquedaTecnico(t.nombre);
    setDropdownTecnicoAbierto(false);
  }

  function manejarCambioBusquedaTecnico(valor) {
    setBusquedaTecnico(valor);
    setDropdownTecnicoAbierto(true);
    // si el texto ya no coincide exacto con el técnico seleccionado, se limpia la selección
    if (form.id_tecnico) {
      const actual = tecnicos.find((t) => String(t.id_usuario) === form.id_tecnico);
      if (!actual || actual.nombre !== valor) {
        actualizarCampo('id_tecnico', '');
      }
    }
  }

  function manejarBlurTecnico() {
    // pequeño delay para que el click en una opción alcance a registrarse antes de cerrar
    cierreDropdownRef.current = setTimeout(() => setDropdownTecnicoAbierto(false), 150);
  }

  function cancelarCierreDropdown() {
    if (cierreDropdownRef.current) clearTimeout(cierreDropdownRef.current);
  }

  useEffect(() => {
    cargarMaquinas();
  }, []);

  async function cargarMaquinas() {
    try {
      const { data } = await api.get('/maquinas');
      // Las máquinas "Fuera de Servicio" están dadas de baja: no tiene sentido
      // agendarles una nueva OT. Las "Malogrado" sí se muestran, esas necesitan
      // justamente una OT correctiva para repararse.
      setMaquinas(data.filter((m) => m.estado !== 'Fuera de Servicio'));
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

    if (form.fecha_programada < hoy) {
      setError('La fecha programada no puede ser anterior a hoy');
      return;
    }

    if (form.fecha_max_entrega && form.fecha_max_entrega < form.fecha_programada) {
      setError('La fecha máxima de entrega no puede ser anterior a la fecha programada');
      return;
    }

    if (form.duracion_estimada_min && Number(form.duracion_estimada_min) <= 0) {
      setError('La duración estimada debe ser mayor a 0');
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
    <div className="min-h-screen" style={{ background: p.fondoPagina }}>
      {/* Header, mismo patrón visual que OrdenesTrabajoPage */}
      <header className={`relative px-6 py-4 flex items-center gap-3 border-b ${p.borde}`}>
        <div className="absolute bottom-0 left-0 w-full h-[2px]" style={{ background: p.lineaAcento }} />
        <button
          onClick={onClose}
          className={`w-9 h-9 rounded-xl ${p.tarjeta} border ${p.borde} flex items-center justify-center ${p.textoSecundario} ${p.hoverFondo} ${p.hoverTexto} transition`}
        >
          <ArrowLeft size={16} />
        </button>
        <div className={`w-9 h-9 rounded-xl ${p.tarjeta} flex items-center justify-center`}>
          <Wrench size={18} className={p.textoPrincipal} />
        </div>
        <div>
          <h1 className={`text-lg font-bold ${p.textoPrincipal} leading-tight`}>Nueva orden de trabajo</h1>
          <p className={`text-xs ${p.textoTerciario}`}>Completa los datos para agendar la OT</p>
        </div>
      </header>

      <main className="p-6 max-w-3xl mx-auto">
        <form onSubmit={manejarSubmit} className="space-y-4">
          <div>
            <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
              Máquina <span className="text-red-500">*</span>
            </label>
            <select
              value={form.id_maquina}
              onChange={(e) => actualizarCampo('id_maquina', e.target.value)}
              className={campoBase}
            >
              <option value="" className={p.optionBg}>Selecciona una máquina...</option>
              {maquinas.map((m) => (
                <option key={m.id_maquina} value={m.id_maquina} className={p.optionBg}>
                  {m.nombre} ({m.id_maquina})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
              Técnico asignado <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={busquedaTecnico}
                onChange={(e) => manejarCambioBusquedaTecnico(e.target.value)}
                onFocus={() => setDropdownTecnicoAbierto(true)}
                onBlur={manejarBlurTecnico}
                placeholder="Escribe o selecciona un técnico..."
                className={`${campoBase} pr-9`}
                autoComplete="off"
              />
              <ChevronDown
                size={15}
                className={`absolute right-3 top-1/2 -translate-y-1/2 ${p.textoTerciario} pointer-events-none transition-transform ${
                  dropdownTecnicoAbierto ? 'rotate-180' : ''
                }`}
              />

              {dropdownTecnicoAbierto && (
                <div
                  onMouseDown={cancelarCierreDropdown}
                  className={`absolute z-20 mt-1 w-full max-h-48 overflow-y-auto rounded-xl border ${p.inputBorde} ${p.modalFondo} shadow-lg`}
                >
                  {tecnicosFiltrados.length === 0 ? (
                    <p className={`px-3 py-2.5 text-sm ${p.textoTerciario}`}>
                      Ningún técnico coincide con "{busquedaTecnico}"
                    </p>
                  ) : (
                    tecnicosFiltrados.map((t) => {
                      const seleccionado = form.id_tecnico === String(t.id_usuario);
                      return (
                        <button
                          key={t.id_usuario}
                          type="button"
                          onClick={() => seleccionarTecnico(t)}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left text-sm transition ${p.hoverFondo} ${
                            seleccionado ? 'text-[#7C3AED] font-medium' : p.inputTexto
                          }`}
                        >
                          {t.nombre}
                          {seleccionado && <Check size={14} />}
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
            {tecnicos.length === 0 && (
              <p className="text-xs text-orange-500 mt-1">No hay técnicos activos registrados.</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Tipo de OT</label>
              <select
                value={form.tipo_ot}
                onChange={(e) => actualizarCampo('tipo_ot', e.target.value)}
                className={campoBase}
              >
                <option value="Correctivo" className={p.optionBg}>Correctivo</option>
                <option value="Preventivo" className={p.optionBg}>Preventivo</option>
              </select>
            </div>
            <div>
              <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Tipo de falla</label>
              <input
                type="text"
                value={form.tipo_falla}
                onChange={(e) => actualizarCampo('tipo_falla', e.target.value)}
                placeholder="Ej: Ruido anormal"
                className={campoBase}
              />
            </div>
          </div>

          <div>
            <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
              Descripción de la tarea <span className="text-red-500">*</span>
            </label>
            <textarea
              value={form.descripcion_tarea}
              onChange={(e) => actualizarCampo('descripcion_tarea', e.target.value)}
              rows={4}
              placeholder="Detalla el trabajo a realizar..."
              className={`${campoBase} resize-none`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
                Fecha programada <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={form.fecha_programada}
                min={hoy}
                onChange={(e) => {
                  const valor = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    fecha_programada: valor,
                    fecha_max_entrega:
                      prev.fecha_max_entrega && prev.fecha_max_entrega < valor ? '' : prev.fecha_max_entrega,
                  }));
                }}
                className={`${campoBase} ${p.colorScheme}`}
              />
            </div>
            <div>
              <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Fecha máx. entrega</label>
              <input
                type="date"
                value={form.fecha_max_entrega}
                min={form.fecha_programada || hoy}
                onChange={(e) => actualizarCampo('fecha_max_entrega', e.target.value)}
                className={`${campoBase} ${p.colorScheme}`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Centro de costos</label>
              <input
                type="text"
                value={form.centro_costos}
                onChange={(e) => actualizarCampo('centro_costos', e.target.value)}
                placeholder="Ej: CC-001"
                className={campoBase}
              />
            </div>
            <div>
              <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Duración estimada (min)</label>
              <input
                type="number"
                min="1"
                step="1"
                value={form.duracion_estimada_min}
                onChange={(e) => actualizarCampo('duracion_estimada_min', e.target.value)}
                placeholder="Ej: 60"
                className={campoBase}
              />
            </div>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-xl p-3">
              {error}
            </div>
          )}

          <div className="flex gap-3 pt-2 pb-6">
            <button
              type="button"
              onClick={onClose}
              className={`flex-1 sm:flex-none sm:px-8 px-4 py-2.5 rounded-xl border ${p.borde} ${p.tarjeta} ${p.textoSecundario} text-sm font-medium ${p.hoverFondo} ${p.hoverTexto} transition`}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="flex-1 sm:flex-none sm:px-8 px-4 py-2.5 rounded-xl disabled:opacity-60 text-white text-sm font-semibold transition hover:opacity-90"
              style={{ background: p.botonPrimario, boxShadow: p.sombraBotonPrimario }}
            >
              {guardando ? 'Creando...' : 'Crear OT'}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}