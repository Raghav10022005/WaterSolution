import { useState } from 'react';
import AdminLogin from './pages/AdminLogin';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  if (!isAuthenticated) {
    return <AdminLogin onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white p-8">
      <h1 className="text-2xl font-bold text-cyan-400">
        Welcome to Pravaah.ai Admin Dashboard
      </h1>
      <button
        onClick={() => setIsAuthenticated(false)}
        className="mt-4 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm cursor-pointer"
      >
        Logout
      </button>
    </div>
  );
}
