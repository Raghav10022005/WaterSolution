import { useState } from 'react';
import AdminLogin from './pages/AdminLogin';
import LandingPage from './pages/LandingPage';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  if (!isAuthenticated) {
    return <AdminLogin onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  return <LandingPage onLogout={() => setIsAuthenticated(false)} />;
}
