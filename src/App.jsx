import { useState } from 'react';
import AdminLogin from './pages/AdminLogin';
import PravaahLoader from './components/PravaahLoader';
import LandingPage from './pages/LandingPage';
import MapView from './pages/MapView';
import WaterBodyDetail from './pages/WaterBodyDetail';
import useLocationImport from './hooks/useLocationImport';

export default function App() {
  const [view, setView] = useState('login'); // 'login' | 'loading' | 'landing' | 'map' | 'detail'
  const [selectedWaterBody, setSelectedWaterBody] = useState(null);
  const [detailLake, setDetailLake] = useState(null);
  const [focusPoint, setFocusPoint] = useState(null); // imported point to fly to on the map
  const locationImport = useLocationImport(); // shared by the map and 2D pages

  const handleOpenMapWithTarget = (waterBody = null) => {
    setSelectedWaterBody(waterBody);
    setFocusPoint(null);
    setView('map');
  };

  if (view === 'login') {
    return <AdminLogin onLoginSuccess={() => setView('loading')} />;
  }

  if (view === 'loading') {
    return <PravaahLoader duration={3200} onFinish={() => setView('landing')} />;
  }

  if (view === 'detail' && detailLake) {
    return (
      <WaterBodyDetail
        lake={detailLake}
        onSelectLake={setDetailLake}
        onBack={() => {
          // return to the satellite map, zoomed on what we were viewing
          if (detailLake.imported) {
            setSelectedWaterBody(null);
            setFocusPoint(detailLake);
          } else {
            setSelectedWaterBody(detailLake);
            setFocusPoint(null);
          }
          setView('map');
        }}
        locationImport={locationImport}
        onResetToIndia={() => {
          setSelectedWaterBody(null);
          setFocusPoint(null);
          setView('map');
        }}
      />
    );
  }

  if (view === 'map') {
    return (
      <MapView
        initialSelected={selectedWaterBody}
        initialPoint={focusPoint}
        locationImport={locationImport}
        onBack={() => setView('landing')}
        onOpenDetail={(lake) => {
          setDetailLake(lake);
          setView('detail');
        }}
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
