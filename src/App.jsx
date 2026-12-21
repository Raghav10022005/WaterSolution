import { useState } from 'react';
import AdminLogin from './pages/AdminLogin';
import PravaahLoader from './components/PravaahLoader';
import LandingPage from './pages/LandingPage';
import MapView from './pages/MapView';
import WaterBodyDetail from './pages/WaterBodyDetail';
import WaterBodyDetail3D from './pages/WaterBodyDetail3D';
import useLocationImport from './hooks/useLocationImport';

export default function App() {
  const [view, setView] = useState('login'); // 'login' | 'loading' | 'landing' | 'map' | 'detail' | '3d'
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

  // back to the satellite map, zoomed on what we were viewing
  const backToMap = () => {
    if (detailLake?.imported) {
      setSelectedWaterBody(null);
      setFocusPoint(detailLake);
    } else {
      setSelectedWaterBody(detailLake);
      setFocusPoint(null);
    }
    setView('map');
  };
  const resetToIndia = () => {
    setSelectedWaterBody(null);
    setFocusPoint(null);
    setView('map');
  };

  if (view === 'detail' && detailLake) {
    return (
      <WaterBodyDetail
        lake={detailLake}
        onSelectLake={setDetailLake}
        onBack={backToMap}
        onOpen3D={() => setView('3d')}
        locationImport={locationImport}
        onResetToIndia={resetToIndia}
      />
    );
  }

  if (view === '3d' && detailLake) {
    return (
      <WaterBodyDetail3D
        lake={detailLake}
        onSelectLake={setDetailLake}
        onBack={backToMap}
        onShow2D={() => setView('detail')}
        locationImport={locationImport}
        onResetToIndia={resetToIndia}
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