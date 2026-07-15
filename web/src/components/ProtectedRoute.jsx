import { Navigate } from 'react-router-dom';
import { obtenerSesion } from '../services/api';

// Uso:
// <ProtectedRoute rolesPermitidos={['Administrador']}><AdminDashboard /></ProtectedRoute>
export default function ProtectedRoute({ children, rolesPermitidos }) {
  const sesion = obtenerSesion();

  if (!sesion) {
    return <Navigate to="/login" replace />;
  }

  if (rolesPermitidos && !rolesPermitidos.includes(sesion.rol)) {
    // Logueado pero sin permiso para esta pantalla
    return <Navigate to="/login" replace />;
  }

  return children;
}