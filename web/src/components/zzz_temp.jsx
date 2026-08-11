import { useEffect, useState } from 'react';
import api from '../services/api';
import { usePaleta } from '../context/paleta';
import { UserCog, X, Eye, EyeOff } from 'lucide-react';

const VACIO = {
  nombre: '',
  correo: '',
  password: '',
  rol: 'Tecnico',
  activo: true,
};

// Uso:
// <UsuarioModal usuario={null} onClose={...} onGuardado={...} />               -> crear
// <UsuarioModal usuario={usuarioSeleccionado} onClose={...} onGuardado={...} /> -> editar
export default function UsuarioModal({ usuario, onClose, onGuardado }) {
  const esEdicion = Boolean(usuario?.id_usuario);
  const p = usePaleta();
  const campoBase = `w-full px-3 py-2.5 rounded-xl border ${p.inputBorde} ${p.inputFondo} ${p.inputTexto} focus:border-[#7C3AED] outline-none text-sm`;

  const [form, setForm] = useState(VACIO);
  const [ocultarPassword, setOcultarPassword] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (usuario) {
      setForm({
        nombre: usuario.nombre ?? '',
        correo: usuario.correo ?? '',
        password: '',
        rol: usuario.rol ?? 'Tecnico',
        activo: Boolean(usuario.activo),
      });
    } else {
      setForm(VACIO);
    }
  }, [usuario]);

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
    if (!form.correo.trim() || !form.correo.includes('@')) {
      setError('Ingresa un correo válido');
      return;
    }
    if (!esEdicion && form.password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }
    if (esEdicion && form.password && form.password.length < 6) {
      setError('La nueva contraseña debe tener al menos 6 caracteres');
      return;
    }

    setGuardando(true);
    try {
      if (esEdicion) {
        const payload = {
          nombre: form.nombre,
          correo: form.correo,
          rol: form.rol,
          activo: form.activo,
        };
        if (form.password) payload.password = form.password;
        await api.put(`/usuarios/${usuario.id_usuario}`, payload);
      } else {
        await api.post('/usuarios', {
          nombre: form.nombre,
          correo: form.correo,
          password: form.password,
          rol: form.rol,
        });
      }
      onGuardado();
    } catch (err) {
      setError(err.response?.data?.error || 'No se pudo guardar el usuario');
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
            <h2 className={`text-lg font-bold ${p.textoPrincipal}`}>
              {esEdicion ? 'Editar usuario' : 'Nuevo usuario'}
            </h2>
          </div>
          <button onClick={onClose} className={`${p.textoTerciario} ${p.hoverTexto}`}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={manejarSubmit} className="px-6 py-5 space-y-4">
          <div>
            <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
              Nombre completo <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.nombre}
              onChange={(e) => actualizarCampo('nombre', e.target.value)}
              placeholder="Ej: Juan Pérez"
              className={campoBase}
            />
          </div>

          <div>
            <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
              Correo <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              value={form.correo}
              onChange={(e) => actualizarCampo('correo', e.target.value)}
              placeholder="nombre@empresa.com"
              className={campoBase}
            />
          </div>

          <div>
            <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
              {esEdicion ? 'Nueva contraseña (opcional)' : 'Contraseña'}
              {!esEdicion && <span className="text-red-500"> *</span>}
            </label>
            <div className="relative">
              <input
                type={ocultarPassword ? 'password' : 'text'}
                value={form.password}
                onChange={(e) => actualizarCampo('password', e.target.value)}
                placeholder={esEdicion ? 'Dejar en blanco para no cambiarla' : 'Mínimo 6 caracteres'}
                className={`${campoBase} pr-10`}
              />
              <button
                type="button"
                onClick={() => setOcultarPassword(!ocultarPassword)}
                className={`absolute right-3 top-1/2 -translate-y-1/2 ${p.textoTerciario} ${p.hoverTexto}`}
                tabIndex={-1}
              >
                {ocultarPassword ? <Eye size={16} /> : <EyeOff size={16} />}
              </button>
            </div>
          </div>

          <div>
            <label className={`block text-sm font-medium ${p.textoSecundario} mb-1`}>
              Rol <span className="text-red-500">*</span>
            </label>
            <select
              value={form.rol}
              onChange={(e) => actualizarCampo('rol', e.target.value)}
              className={campoBase}
            >
              <option value="Tecnico" className={p.optionBg}>Técnico</option>
              <option value="Almacenero" className={p.optionBg}>Almacenero</option>
              <option value="Administrador" className={p.optionBg}>Administrador</option>
            </select>
          </div>

          {esEdicion && (
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.activo}
                onChange={(e) => actualizarCampo('activo', e.target.checked)}
                className="w-4 h-4 rounded accent-[#7C3AED] cursor-pointer"
              />
              <span className={`text-sm ${p.textoSecundario}`}>
                Cuenta activa {!form.activo && <span className="text-red-500">(no podrá iniciar sesión)</span>}
              </span>
            </label>
          )}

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
              {guardando ? 'Guardando...' : esEdicion ? 'Guardar cambios' : 'Crear usuario'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}