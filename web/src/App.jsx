import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import AlmacenPage from './pages/AlmacenPage';
import MovimientosPage from './pages/MovimientosPage';
import HerramientasPendientesPage from './pages/HerramientasPendientesPage';
import OrdenesTrabajoPage from './pages/OrdenesTrabajoPage';
import MaquinasPage from './pages/MaquinasPage';
import UsuariosPage from './pages/UsuariosPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AmbientesPage from './pages/AmbientesPage';
import ChecklistItemsPage from './pages/ChecklistItemsPage';
import ProtectedRoute from './components/ProtectedRoute';
import PlanificacionesPage from './pages/PlanificacionesPage';
import ProgramacionPage from './pages/ProgramacionPage';
import HistorialPage from './pages/HistorialPage';
import ListaTrabajosPage from './pages/ListaTrabajosPage';




function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/admin"
          element={
            <ProtectedRoute rolesPermitidos={['Administrador']}>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/ambientes"
          element={
            <ProtectedRoute rolesPermitidos={['Administrador']}>
              <AmbientesPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/maquinas"
          element={
            <ProtectedRoute rolesPermitidos={['Administrador']}>
              <MaquinasPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/checklist"
          element={
            <ProtectedRoute rolesPermitidos={['Administrador']}>
              <ChecklistItemsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/ot"
          element={
            <ProtectedRoute rolesPermitidos={['Administrador']}>
              <OrdenesTrabajoPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/usuarios"
          element={
            <ProtectedRoute rolesPermitidos={['Administrador']}>
              <UsuariosPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/almacen"
          element={
            <ProtectedRoute rolesPermitidos={['Almacenero', 'Administrador']}>
              <AlmacenPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/almacen/movimientos"
          element={
            <ProtectedRoute rolesPermitidos={['Almacenero', 'Administrador']}>
              <MovimientosPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/almacen/herramientas"
          element={
            <ProtectedRoute rolesPermitidos={['Almacenero', 'Administrador']}>
              <HerramientasPendientesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/planificaciones"
          element={
            <ProtectedRoute rolesPermitidos={['Administrador']}>
              <PlanificacionesPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/programacion"
          element={
            <ProtectedRoute rolesPermitidos={['Administrador']}>
              <ProgramacionPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/historial"
          element={
            <ProtectedRoute rolesPermitidos={['Administrador']}>
              <HistorialPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/lista-trabajos"
          element={
            <ProtectedRoute rolesPermitidos={['Administrador']}>
              <ListaTrabajosPage />
            </ProtectedRoute>
          }
        />

        {/* Cualquier otra ruta manda al login */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;