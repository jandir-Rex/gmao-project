import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import AlmacenPage from './pages/AlmacenPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import ProtectedRoute from './components/ProtectedRoute';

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
          path="/almacen"
          element={
            <ProtectedRoute rolesPermitidos={['Almacenero', 'Administrador']}>
              <AlmacenPage />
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