import { useRef, useState } from 'react';
import Navbar from './LandingPage/Navbar';
import HeroSection from './LandingPage/HeroSection';
import FeatureCards from './LandingPage/FeatureCards';
import DetailDrawer from './LandingPage/DetailDrawer';
import Footer from './LandingPage/Footer';

export default function LandingPage({ onLogout, onOpenMap }) {
  const scrollTrackRef = useRef(null);
  const [activeNav, setActiveNav] = useState(null);
  const [drawerData, setDrawerData] = useState(null);
  const [progress, setProgress] = useState(0);

  return (
    <div className="min-h-screen flex flex-col bg-[#010409] text-slate-100">
      <Navbar
        onLogout={onLogout}
        onOpenMap={onOpenMap}
        activeNav={activeNav}
        setActiveNav={setActiveNav}
        setDrawerData={setDrawerData}
        progress={progress}
      />

      <HeroSection
        progress={progress}
        setProgress={setProgress}
        scrollTrackRef={scrollTrackRef}
      />

      <FeatureCards onOpenMap={onOpenMap} setDrawerData={setDrawerData} />

      <Footer />

      <DetailDrawer drawerData={drawerData} onClose={() => setDrawerData(null)} />
    </div>
  );
}