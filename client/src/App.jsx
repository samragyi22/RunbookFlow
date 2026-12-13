import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import useAuth from './hooks/useAuth.js';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import RunbooksPage from './pages/RunbooksPage.jsx';
import RunbookFormPage from './pages/RunbookFormPage.jsx';
import RunPage from './pages/RunPage.jsx';
import RunHistoryPage from './pages/RunHistoryPage.jsx';
import RunDetailPage from './pages/RunDetailPage.jsx';

function App() {
  const { user } = useAuth();

  return (
    <div className="app">
      {user ? <Navbar /> : null}
      <main className={user ? 'app-main' : 'app-main app-main--centered'}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/runbooks"
            element={
              <ProtectedRoute>
                <RunbooksPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/runbooks/new"
            element={
              <ProtectedRoute>
                <RunbookFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/runbooks/:id/edit"
            element={
              <ProtectedRoute>
                <RunbookFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/runs"
            element={
              <ProtectedRoute>
                <RunHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/runs/:id"
            element={
              <ProtectedRoute>
                <RunPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/runs/:id/summary"
            element={
              <ProtectedRoute>
                <RunDetailPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to={user ? '/runbooks' : '/login'} replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
