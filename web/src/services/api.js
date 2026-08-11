import axios from 'axios';

const api = axios.create({
  baseURL: 'https://gmao-project-pjkp.onrender.com/api',
});

// Adjunta el token guardado a cada petición (si existe)
api.interceptors.request.use((config) => {
  const sesion = localStorage.getItem('gmao_sesion');
  if (sesion) {
    const { token } = JSON.parse(sesion);
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Si el backend responde 401 (token vencido/inválido), limpia la sesión
// y manda al usuario de vuelta al login.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('gmao_sesion');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export async function login(correo, password) {
  const { data } = await api.post('/auth/login', { correo, password });
  // El backend responde { token, usuario: { id_usuario, nombre, rol } }.
  // Lo aplanamos a un solo objeto para que el resto de la app no tenga
  // que estar navegando sesion.usuario.rol en todos lados.
  const sesion = {
    token: data.token,
    id_usuario: data.usuario.id_usuario,
    nombre: data.usuario.nombre,
    rol: data.usuario.rol,
  };
  localStorage.setItem('gmao_sesion', JSON.stringify(sesion));
  return sesion;
}

export function logout() {
  localStorage.removeItem('gmao_sesion');
}

export function obtenerSesion() {
  const sesion = localStorage.getItem('gmao_sesion');
  return sesion ? JSON.parse(sesion) : null;
}

export default api;