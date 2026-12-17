import { useState } from 'react';
import AdminLogin from './pages/AdminLogin';
import PravaahLoader from './components/PravaahLoader';
import LandingPage from './pages/LandingPage';
import MapView from './pages/MapView';

export default function App() {
  const [view, setView] = useState('login'); // 'login' | 'loading' | 'landing' | 'map'
  const [selectedWaterBody, setSelectedWaterBody] = useState(null);

  const handleOpenMapWithTarget = (waterBody = null) => {
    setSelectedWaterBody(waterBody);
    setView('map');
  };

  if (view === 'login') {
    return <AdminLogin onLoginSuccess={() => setView('loading')} />;
  }

  if (view === 'loading') {
    return <PravaahLoader duration={3200} onFinish={() => setView('landing')} />;
  }

  if (view === 'map') {
    return (
      <MapView
        initialSelected={selectedWaterBody}
        onBack={() => setView('landing')}
      />
    );
  }

  return (
    <LandingPage
      onLogout={() => setView('login')}
      onOpenMap={handleOpenMapWithTarget}
    />
  );
}
