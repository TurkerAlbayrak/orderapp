import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Tables from './pages/Tables';
import Menu from './pages/Menu';
import Kitchen from './pages/Kitchen';
import QRMenu from './pages/QRMenu';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex items-center justify-center h-screen">Yükleniyor...</div>;
  if (!user) return <Navigate to="/login" />;
  return children;
}

function RoleRoute({ children, roles }) {
  const { user } = useAuth();
  if (!roles.includes(user.role)) return <Navigate to={user.role === 'kitchen' ? '/kitchen' : '/'} />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/qr/:branchId" element={<QRMenu />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<RoleRoute roles={['admin', 'manager']}><Dashboard /></RoleRoute>} />
        <Route path="tables" element={<RoleRoute roles={['admin', 'manager']}><Tables /></RoleRoute>} />
        <Route path="menu" element={<RoleRoute roles={['admin', 'manager']}><Menu /></RoleRoute>} />
        <Route path="kitchen" element={<RoleRoute roles={['admin', 'manager', 'kitchen']}><Kitchen /></RoleRoute>} />
      </Route>
    </Routes>
  );
}
