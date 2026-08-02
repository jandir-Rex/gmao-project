import { useEffect, useRef, useState } from 'react';
import api, { obtenerSesion } from '../services/api';
import { usePaleta } from '../context/paleta';
import { Wrench, ArrowLeft, ChevronDown, Check, Plus, Trash2 } from 'lucide-react';

const VACIO = {
  id_maquina: '',
  id_tecnico: '',
  tipo_ot: 'Correctivo',
  tipo_falla: '',
  tipo_mantenimiento: '',
  criticidad: '',
  ponderacion: '',
  centro_costos: '',
  descripcion_tarea: '',
  fecha_programada: '',
  fecha_max_entrega: '',
  fecha_emision: '',
  hora_emision: '',
  solicitado_por: '',
  autorizado_por: '',
  duracion_estimada_min: '',
  observaciones: '',
};

function hoyLocalISO() {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60 * 1000);
  return local.toISOString().split('T')[0];
}

// Uso:
// <CrearOtModal tecnicos={[...]} onClose={...} onCreada={...} />
// <CrearOtModal tecnicos={[...]} fechaInicial="2026-08-02" planificacion={plObj} onClose={...} onCreada={...} />
export default function CrearOtModal({ tecnicos, fechaInicial, planificacion, onClose, onCreada }) {
  const sesion = obtenerSesion();
  const p = usePaleta();
  const campoBase = `w-full px-3 py-2.5 rounded-xl border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} ${p.inputPlaceholder} focus:border-[#7C3AED] outline-none text-sm`;

  const [maquinas, setMaquinas] = useState([]);
  const [form, setForm] = useState(VACIO);
  const [operaciones, setOperaciones] = useState([]);
  const [personal, setPersonal] = useState([]);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const hoy = hoyLocalISO();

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
    if (form.id_tecnico) {
      const actual = tecnicos.find((t) => String(t.id_usuario) === form.id_tecnico);
      if (!actual || actual.nombre !== valor) {
        actualizarCampo('id_tecnico', '');
      }
    }
  }

  function manejarBlurTecnico() {
    cierreDropdownRef.current = setTimeout(() => setDropdownTecnicoAbierto(false), 150);
  }

  function cancelarCierreDropdown() {
    if (cierreDropdownRef.current) clearTimeout(cierreDropdownRef.current);
  }

  useEffect(() => {
    cargarMaquinas();
    // Prellenado si venimos del calendario / de una planificacion aprobada
    if (fechaInicial || planificacion) {
      setForm((prev) => ({
        ...prev,
        fecha_programada: fechaInicial || prev.fecha_programada,
        id_maquina: planificacion?.id_maquina || prev.id_maquina,
        descripcion_tarea: planificacion
          ? `${planificacion.nombre_trabajo}${planificacion.codigo ? ` (${planificacion.codigo})` : ''}`
          : prev.descripcion_tarea,
        duracion_estimada_min: planificacion?.tiempo_total_min || prev.duracion_estimada_min,
      }));

      if (planificacion) {
        const tec = tecnicos.find((t) => t.id_usuario === planificacion.id_tecnico);
        if (tec) {
          setBusquedaTecnico(tec.nombre);
          setForm((prev) => ({ ...prev, id_tecnico: String(tec.id_usuario) }));
        }

        if (planificacion.actividades?.length) {
          setOperaciones(
            planificacion.actividades.map((a, i) => ({
              orden: i + 1,
              operacion: a.actividad,
              herramientas: '',
              repuestos: '',
              observaciones: '',
            }))
          );
        }

        if (planificacion.personal?.length) {
          setPersonal(
            planificacion.personal.map((per) => ({
              nombre: per.rol,
              codigo: '',
              hrs_normales: per.horas || 0,
              hrs_extra: 0,
              hrs_especiales: 0,
              costos_terceros: per.costo || 0,
            }))
          );
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function cargarMaquinas() {
    try {
      const { data } = await api.get('/maquinas');
      setMaquinas(data.filter((m) => m.estado !== 'Fuera de Servicio'));
    } catch {
      setError('No se pudieron cargar las máquinas.');
    }
  }

  function actualizarCampo(campo, valor) {
    setForm((prev) => ({ ...prev, [campo]: valor }));
  }

  // ---- Operaciones ----
  function agregarOperacion() {
    setOperaciones((prev) => [
      ...prev,
      { orden: prev.length + 1, operacion: '', herramientas: '', repuestos: '', observaciones: '' },
    ]);
  }
  function actualizarOperacion(i, campo, valor) {
    setOperaciones((prev) => prev.map((o, idx) => (idx === i ? { ...o, [campo]: valor } : o)));
  }
  function quitarOperacion(i) {
    setOperaciones((prev) => prev.filter((_, idx) => idx !== i));
  }

  // ---- Personal ----
  function agregarPersonal() {
    setPersonal((prev) => [
      ...prev,
      { nombre: '', codigo: '', hrs_normales: 0, hrs_extra: 0, hrs_especiales: 0, costos_terceros: 0 },
    ]);
  }
  function actualizarPersonal(i, campo, valor) {
    setPersonal((prev) => prev.map((per, idx) => (idx === i ? { ...per, [campo]: valor } : per)));
  }
  function quitarPersonal(i) {
    setPersonal((prev) => prev.filter((_, idx) => idx !== i));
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
        id_plan_origen: planificacion?.id_planificacion || null,
        duracion_estimada_min: form.duracion_estimada_min ? Number(form.duracion_estimada_min) : null,
        ponderacion: form.ponderacion ? Number(form.ponderacion) : null,
        fecha_max_entrega: form.fecha_max_entrega || null,
        fecha_emision: form.fecha_emision || null,
        hora_emision: form.hora_emision || null,
        tipo_falla: form.tipo_falla || null,
        tipo_mantenimiento: form.tipo_mantenimiento || null,
        criticidad: form.criticidad || null,
        centro_costos: form.centro_costos || null,
        solicitado_por: form.solicitado_por || null,
        autorizado_por: form.autorizado_por || null,
        observaciones: form.observaciones || null,
        operaciones: operaciones.filter((o) => o.operacion.trim()),
        personal: personal.filter((per) => per.nombre.trim()),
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
          <p className={`text-xs ${p.textoTerciario}`}>
            {planificacion ? `Desde planificación: ${planificacion.nombre_trabajo}` : 'Completa los datos para agendar la OT'}
          </p>
        </div>
      </header>

      <main className="p-6 max-w-4xl mx-auto">
        <form onSubmit={manejarSubmit} className="space-y-5">
          {/* I. Datos del equipo y la actividad */}
          <section>
            <h2 className={`text-xs font-bold uppercase tracking-wide ${p.textoTerciario} mb-2`}>
              I. Datos del equipo y de la actividad
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
                  Máquina <span className="text-red-500">*</span>
                </label>
                <select value={form.id_maquina} onChange={(e) => actualizarCampo('id_maquina', e.target.value)} className={campoBase}>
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

              <div>
                <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Tipo de OT</label>
                <select value={form.tipo_ot} onChange={(e) => actualizarCampo('tipo_ot', e.target.value)} className={campoBase}>
                  <option value="Correctivo" className={p.optionBg}>Correctivo</option>
                  <option value="Preventivo" className={p.optionBg}>Preventivo</option>
                </select>
              </div>
              <div>
                <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Tipo de mantenimiento</label>
                <input
                  type="text"
                  value={form.tipo_mantenimiento}
                  onChange={(e) => actualizarCampo('tipo_mantenimiento', e.target.value)}
                  placeholder="Ej: Mecánico, Eléctrico"
                  className={campoBase}
                />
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
              <div>
                <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Criticidad</label>
                <select value={form.criticidad} onChange={(e) => actualizarCampo('criticidad', e.target.value)} className={campoBase}>
                  <option value="" className={p.optionBg}>Sin especificar</option>
                  <option value="Critico" className={p.optionBg}>Crítico</option>
                  <option value="Importante" className={p.optionBg}>Importante</option>
                  <option value="Regular" className={p.optionBg}>Regular</option>
                  <option value="Opcional" className={p.optionBg}>Opcional</option>
                </select>
              </div>
              <div>
                <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Ponderación</label>
                <input
                  type="number"
                  min="0"
                  value={form.ponderacion}
                  onChange={(e) => actualizarCampo('ponderacion', e.target.value)}
                  className={campoBase}
                />
              </div>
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
            </div>

            <div className="mt-4">
              <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
                Descripción de la tarea <span className="text-red-500">*</span>
              </label>
              <textarea
                value={form.descripcion_tarea}
                onChange={(e) => actualizarCampo('descripcion_tarea', e.target.value)}
                rows={3}
                placeholder="Detalla el trabajo a realizar..."
                className={`${campoBase} resize-none`}
              />
            </div>
          </section>

          {/* II. Fechas y tiempos */}
          <section>
            <h2 className={`text-xs font-bold uppercase tracking-wide ${p.textoTerciario} mb-2`}>
              II. Fechas y tiempos
            </h2>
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
              <div>
                <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Fecha de emisión</label>
                <input
                  type="date"
                  value={form.fecha_emision}
                  onChange={(e) => actualizarCampo('fecha_emision', e.target.value)}
                  className={`${campoBase} ${p.colorScheme}`}
                />
              </div>
              <div>
                <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Hora de emisión</label>
                <input
                  type="time"
                  value={form.hora_emision}
                  onChange={(e) => actualizarCampo('hora_emision', e.target.value)}
                  className={`${campoBase} ${p.colorScheme}`}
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
          </section>

          {/* III. Responsables */}
          <section>
            <h2 className={`text-xs font-bold uppercase tracking-wide ${p.textoTerciario} mb-2`}>
              III. Responsables
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Solicitado por</label>
                <input
                  type="text"
                  value={form.solicitado_por}
                  onChange={(e) => actualizarCampo('solicitado_por', e.target.value)}
                  className={campoBase}
                />
              </div>
              <div>
                <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>Autorizado por</label>
                <input
                  type="text"
                  value={form.autorizado_por}
                  onChange={(e) => actualizarCampo('autorizado_por', e.target.value)}
                  className={campoBase}
                />
              </div>
            </div>
          </section>

          {/* IV. Descripcion del trabajo (operaciones) */}
          <section>
            <div className="flex items-center justify-between mb-2">
              <h2 className={`text-xs font-bold uppercase tracking-wide ${p.textoTerciario}`}>
                IV. Descripción del trabajo
              </h2>
              <button
                type="button"
                onClick={agregarOperacion}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C3AED] hover:underline"
              >
                <Plus size={13} />
                Agregar operación
              </button>
            </div>

            {operaciones.length === 0 ? (
              <p className={`text-xs ${p.textoTerciario} ${p.tarjeta} border ${p.borde} rounded-xl p-4 text-center`}>
                Sin operaciones agregadas. Opcional, pero recomendado para detallar el paso a paso.
              </p>
            ) : (
              <div className="space-y-2">
                {operaciones.map((o, i) => (
                  <div key={i} className={`${p.tarjeta} border ${p.borde} rounded-xl p-3`}>
                    <div className="flex items-start gap-2">
                      <span className={`text-xs font-bold ${p.textoTerciario} pt-2.5 w-5`}>{i + 1}.</span>
                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={o.operacion}
                          onChange={(e) => actualizarOperacion(i, 'operacion', e.target.value)}
                          placeholder="Operación"
                          className={`sm:col-span-3 px-3 py-2 rounded-lg border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} text-sm outline-none focus:border-[#7C3AED]`}
                        />
                        <input
                          type="text"
                          value={o.herramientas}
                          onChange={(e) => actualizarOperacion(i, 'herramientas', e.target.value)}
                          placeholder="Herramientas"
                          className={`px-3 py-2 rounded-lg border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} text-sm outline-none focus:border-[#7C3AED]`}
                        />
                        <input
                          type="text"
                          value={o.repuestos}
                          onChange={(e) => actualizarOperacion(i, 'repuestos', e.target.value)}
                          placeholder="Repuestos"
                          className={`px-3 py-2 rounded-lg border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} text-sm outline-none focus:border-[#7C3AED]`}
                        />
                        <input
                          type="text"
                          value={o.observaciones}
                          onChange={(e) => actualizarOperacion(i, 'observaciones', e.target.value)}
                          placeholder="Observ."
                          className={`px-3 py-2 rounded-lg border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} text-sm outline-none focus:border-[#7C3AED]`}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => quitarOperacion(i)}
                        className="text-red-500 hover:text-red-400 shrink-0 pt-2"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* VI. Personal requerido */}
          <section>
            <div className="flex items-center justify-between mb-2">
              <h2 className={`text-xs font-bold uppercase tracking-wide ${p.textoTerciario}`}>
                VI. Personal requerido
              </h2>
              <button
                type="button"
                onClick={agregarPersonal}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#7C3AED] hover:underline"
              >
                <Plus size={13} />
                Agregar personal
              </button>
            </div>

            {personal.length === 0 ? (
              <p className={`text-xs ${p.textoTerciario} ${p.tarjeta} border ${p.borde} rounded-xl p-4 text-center`}>
                Sin personal agregado. Opcional.
              </p>
            ) : (
              <div className="space-y-2">
                {personal.map((per, i) => (
                  <div key={i} className={`${p.tarjeta} border ${p.borde} rounded-xl p-3`}>
                    <div className="grid grid-cols-1 sm:grid-cols-6 gap-2 items-center">
                      <input
                        type="text"
                        value={per.nombre}
                        onChange={(e) => actualizarPersonal(i, 'nombre', e.target.value)}
                        placeholder="Nombre / Rol"
                        className={`sm:col-span-2 px-3 py-2 rounded-lg border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} text-sm outline-none focus:border-[#7C3AED]`}
                      />
                      <input
                        type="text"
                        value={per.codigo}
                        onChange={(e) => actualizarPersonal(i, 'codigo', e.target.value)}
                        placeholder="Código"
                        className={`px-3 py-2 rounded-lg border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} text-sm outline-none focus:border-[#7C3AED]`}
                      />
                      <input
                        type="number"
                        step="0.5"
                        value={per.hrs_normales}
                        onChange={(e) => actualizarPersonal(i, 'hrs_normales', e.target.value)}
                        placeholder="Hrs. norm."
                        className={`px-3 py-2 rounded-lg border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} text-sm outline-none focus:border-[#7C3AED]`}
                      />
                      <input
                        type="number"
                        step="0.5"
                        value={per.hrs_extra}
                        onChange={(e) => actualizarPersonal(i, 'hrs_extra', e.target.value)}
                        placeholder="Hrs. extra"
                        className={`px-3 py-2 rounded-lg border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} text-sm outline-none focus:border-[#7C3AED]`}
                      />
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          step="0.01"
                          value={per.costos_terceros}
                          onChange={(e) => actualizarPersonal(i, 'costos_terceros', e.target.value)}
                          placeholder="Costo $"
                          className={`flex-1 px-3 py-2 rounded-lg border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} text-sm outline-none focus:border-[#7C3AED]`}
                        />
                        <button
                          type="button"
                          onClick={() => quitarPersonal(i)}
                          className="text-red-500 hover:text-red-400 shrink-0"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* VII. Observaciones */}
          <section>
            <h2 className={`text-xs font-bold uppercase tracking-wide ${p.textoTerciario} mb-2`}>
              VII. Observaciones
            </h2>
            <textarea
              value={form.observaciones}
              onChange={(e) => actualizarCampo('observaciones', e.target.value)}
              rows={3}
              placeholder="Notas adicionales..."
              className={`${campoBase} resize-none`}
            />
          </section>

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