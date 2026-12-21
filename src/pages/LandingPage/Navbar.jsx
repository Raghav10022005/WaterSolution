import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { CITIES_DATA } from '../../data/waterBodies';
import { NAV_SECTIONS } from './constants';

export default function Navbar({
  onLogout,
  onOpenMap,
  activeNav,
  setActiveNav,
  setDrawerData,
  progress,
}) {
  const [showLocationMenu, setShowLocationMenu] = useState(false);
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedLakeId, setSelectedLakeId] = useState('');

  const availableWaterBodies = selectedCity ? CITIES_DATA[selectedCity] : [];
  const chapterIndex = progress < 0.33 ? '01' : progress < 0.67 ? '02' : '03';

  const handleCityChange = (e) => {
    setSelectedCity(e.target.value);
    setSelectedLakeId('');
  };

  const handleWaterBodyChange = (e) => {
    const lakeId = e.target.value;
    setSelectedLakeId(lakeId);

    const targetLake = availableWaterBodies.find((wb) => wb.id === lakeId);
    if (targetLake && onOpenMap) {
      onOpenMap(targetLake);
    }
  };

  return (
    <>
      {/* 1. FIXED TOP HEADER */}
      <header className="fixed top-0 inset-x-0 z-40 bg-[#01050a]/65 backdrop-blur-xl border-b border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <img
              src="/pravaah-logo.png"
              alt="Pravaah.ai Logo"
              className="w-9 h-9 rounded-full object-cover ring-1 ring-cyan-300/40 shadow-[0_0_20px_rgba(34,211,238,0.25)]"
            />
            <div className="flex flex-col">
              <span className="font-display text-lg font-semibold tracking-tight text-white leading-none">
                Pravaah<span className="text-cyan-400">.ai</span>
              </span>
              <span className="text-[9px] uppercase tracking-[0.26em] text-slate-400 mt-1">
                Water-Body Intelligence
              </span>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium tracking-wider uppercase text-slate-200 bg-white/[0.05] hover:bg-rose-500/20 hover:text-rose-200 border border-white/10 hover:border-rose-400/30 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>

        {/* 2. NAVBAR: About, Reports, Location + live chapter readout */}
        <nav className="border-t border-white/[0.05] bg-[#01060e]/70">
          <div className="max-w-7xl mx-auto px-6 sm:px-10 h-11 flex items-center justify-between">
            <div className="flex items-center gap-6 sm:gap-9">
              {[
                { id: 'about', label: 'About' },
                { id: 'reports', label: 'Reports' },
                { id: 'location', label: 'Location' },
              ].map((item) => {
                if (item.id === 'location') {
                  return (
                    <div key={item.id} className="relative">
                      <button
                        onClick={() => setShowLocationMenu((prev) => !prev)}
                        className={`relative text-[11px] uppercase tracking-[0.22em] font-medium transition cursor-pointer py-2 ${
                          showLocationMenu ? 'text-cyan-300' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {item.label}
                        {showLocationMenu && (
                          <span className="absolute left-0 right-0 -bottom-[1px] h-[1.5px] bg-gradient-to-r from-cyan-400 to-emerald-400" />
                        )}
                      </button>

                      {/* Floating City -> Water Body Dropdown */}
                      {showLocationMenu && (
                        <div className="absolute left-0 top-full mt-2 w-72 rounded-2xl bg-[#041222]/95 backdrop-blur-xl border border-cyan-400/30 p-4 shadow-2xl z-50">
                          <label className="block text-[10px] uppercase tracking-[0.2em] text-cyan-300 font-semibold mb-1.5">
                            1. Select City
                          </label>
                          <select
                            value={selectedCity}
                            onChange={handleCityChange}
                            className="w-full px-3 py-2 rounded-lg bg-[#020817] border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-cyan-400 cursor-pointer"
                          >
                            <option value="">-- Choose a city --</option>
                            {Object.keys(CITIES_DATA).map((city) => (
                              <option key={city} value={city}>
                                {city}
                              </option>
                            ))}
                          </select>

                          <label className="block text-[10px] uppercase tracking-[0.2em] text-emerald-300 font-semibold mt-3 mb-1.5">
                            2. Select Water Body
                          </label>
                          <select
                            value={selectedLakeId}
                            onChange={(e) => {
                              setShowLocationMenu(false);
                              handleWaterBodyChange(e);
                            }}
                            disabled={!selectedCity}
                            className="w-full px-3 py-2 rounded-lg bg-[#020817] border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-emerald-400 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <option value="">
                              {selectedCity ? `-- Choose in ${selectedCity} --` : 'Select a city first'}
                            </option>
                            {availableWaterBodies.map((wb) => (
                              <option key={wb.id} value={wb.id}>
                                {wb.name} ({wb.status})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setShowLocationMenu(false);
                      setActiveNav(item.id);
                      setDrawerData(NAV_SECTIONS[item.id]);
                    }}
                    className={`relative text-[11px] uppercase tracking-[0.22em] font-medium transition cursor-pointer py-2 ${
                      activeNav === item.id ? 'text-cyan-300' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {item.label}
                    {activeNav === item.id && (
                      <span className="absolute left-0 right-0 -bottom-[1px] h-[1.5px] bg-gradient-to-r from-cyan-400 to-emerald-400" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="hidden sm:flex items-center gap-3 text-[10px] font-mono tracking-[0.2em] text-slate-300">
              <span className="text-cyan-300">{chapterIndex} / 03</span>
              <div className="w-20 h-[2px] bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
            </div>
          </div>
        </nav>
      </header>
    </>
  );
}