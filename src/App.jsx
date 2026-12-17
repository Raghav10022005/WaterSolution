import { useState } from 'react';
import AdminLogin from './pages/AdminLogin';
import PravaahLoader from './components/PravaahLoader';
import LandingPage from './pages/LandingPage';

export default function App() {
  const [view, setView] = useState('login'); // 'login' | 'loading' | 'landing'

  if (view === 'login') {
    return <AdminLogin onLoginSuccess={() => setView('loading')} />;
  }

  if (view === 'loading') {
    return (
      <PravaahLoader
        duration={3200}
        onFinish={() => setView('landing')}
      />
    );
  }

  return <LandingPage onLogout={() => setView('login')} />;
}
