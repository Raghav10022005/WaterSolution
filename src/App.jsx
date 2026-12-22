import { useCallback, useEffect, useState } from 'react';
import AdminLogin from './pages/AdminLogin';
import PravaahLoader from './components/PravaahLoader';
import LandingPage from './pages/LandingPage';
import MapView from './pages/MapView';
import WaterBodyDetail from './pages/WaterBodyDetail';
import WaterBodyDetail3D from './pages/WaterBodyDetail3D';
import CompareView from './pages/CompareView';
import useLocationImport from './hooks/useLocationImport';
import { ALL_WATER_BODIES } from './data/waterBodies';

/*
 * URLs
 *   /login              admin login
 *   /home               landing page
 *   /map                satellite map
 *   /lake/:id           2D page
 *   /lake/:id/3d        3D view
 *   /lake/:id/compare   compare page
 */
const LAKE_PATH = /^\/lake\/([^/]+)(\/3d|\/compare)?\/?$/;

// remembers the login for this browser tab, so a refresh keeps you on the same page
const AUTH_KEY = 'pravaah-auth';

const readRoute = () => ({ path: window.location.pathname, state: window.history.state || {} });

export default function App() {
  const [route, setRoute] = useState(readRoute);
  const [authed, setAuthed] = useState(() => sessionStorage.getItem(AUTH_KEY) === 'yes');
  const [loading, setLoading] = useState(false);
  const locationImport = useLocationImport(); // shared by the map and 2D pages

  const navigate = useCallback((path, state = {}, { replace = false } = {}) => {
    window.history[replace ? 'replaceState' : 'pushState'](state, '', path);
    setRoute({ path, state });
  }, []);

  // browser Back / Forward buttons
  useEffect(() => {
    const onPop = () => setRoute(readRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const { path, state } = route;
  const match = path.match(LAKE_PATH);
  const lakeId = match ? match[1] : null;
  const page = match?.[2] || '';
  // imported points are not in the data file, so they travel in the history state
  const lake = lakeId
    ? ALL_WATER_BODIES.find((l) => l.id === lakeId) || (state.lake?.id === lakeId ? state.lake : null)
    : null;

  // send the visitor to a valid URL
  useEffect(() => {
    if (loading) return;
    if (!authed) {
      if (path !== '/login') navigate('/login', { from: path }, { replace: true });
      return;
    }
    if (path === '/home' || path === '/map' || lake) return;
    navigate(lakeId ? '/map' : '/home', {}, { replace: true });
  }, [authed, loading, path, lake, lakeId, navigate]);

  if (loading) {
    return (
      <PravaahLoader
        duration={3200}
        onFinish={() => {
          setLoading(false);
          const from = state.from && state.from !== '/' ? state.from : '/home';
          navigate(from, {}, { replace: true });
        }}
      />
    );
  }

  if (!authed) {
    return (
      <AdminLogin
        onLoginSuccess={() => {
          sessionStorage.setItem(AUTH_KEY, 'yes');
          setAuthed(true);
          setLoading(true);
        }}
      />
    );
  }

  const openLake = (target, suffix = '') =>
    navigate(`/lake/${target.id}${suffix}`, target.imported ? { lake: target } : {});

  // back to the satellite map, zoomed on what we were viewing
  const backToMap = () =>
    navigate('/map', lake?.imported ? { focusPoint: lake } : { selected: lake });
  const resetToIndia = () => navigate('/map');

  if (lake) {
    const shared = {
      lake,
      onSelectLake: (next) => openLake(next, page),
      onBack: backToMap,
      onResetToIndia: resetToIndia,
      locationImport,
    };

    if (page === '/3d') {
      return <WaterBodyDetail3D {...shared} onShow2D={() => openLake(lake)} />;
    }
    if (page === '/compare') {
      return <CompareView {...shared} onBackToLake={() => openLake(lake)} />;
    }
    return (
      <WaterBodyDetail
        {...shared}
        onOpen3D={() => openLake(lake, '/3d')}
        onCompare={() => openLake(lake, '/compare')}
      />
    );
  }

  if (path === '/map') {
    return (
      <MapView
        initialSelected={state.selected || null}
        initialPoint={state.focusPoint || null}
        locationImport={locationImport}
        onBack={() => navigate('/home')}
        onOpenDetail={(target) => openLake(target)}
      />
    );
  }

  return (
    <LandingPage
      onLogout={() => {
        sessionStorage.removeItem(AUTH_KEY);
        setAuthed(false);
        navigate('/login');
      }}
      onOpenMap={(waterBody) =>
        navigate('/map', waterBody?.id ? { selected: waterBody } : {})
      }
    />
  );
}