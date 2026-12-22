import { useState } from 'react';
import { FileText, Info, LogOut, MapPin } from 'lucide-react';
import { CITIES_DATA } from '../../data/waterBodies';
import { NAV_SECTIONS } from './constants';

export default function Navbar({
  onLogout,
  onOpenMap,
  activeNav,
  setActiveNav,
  setDrawerData,
}) {
  const [showLocationMenu, setShowLocationMenu] = useState(false);
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedLakeId, setSelectedLakeId] = useState('');

  const availableWaterBodies = selectedCity ? CITIES_DATA[selectedCity] : [];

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

  const pill =
    'inline-flex items-center gap-2 rounded-full px-4 sm:px-5 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] transition cursor-pointer';
  const pillOn = 'bg-gradient-to-r from-cyan-400/20 to-emerald-400/20 text-cyan-200 ring-1 ring-cyan-300/40';
  const pillOff = 'text-slate-400 hover:text-white hover:bg-white/[0.06]';

  return (
    <header className="fixed top-0 inset-x-0 z-40 bg-[#01050a]/70 backdrop-blur-xl">
      {/* one row: logo on the far left, menu in the centre, logout on the far right */}
      <div className="grid grid-cols-2 md:grid-cols-[1fr_auto_1fr] items-center gap-y-3 px-4 sm:px-8 py-3.5">
        <div className="flex items-center gap-3.5 justify-self-start">
          <img
            src="/pravaah-logo.png"
            alt="Pravaah.ai Logo"
            className="w-11 h-11 rounded-full object-cover ring-1 ring-cyan-300/50 shadow-[0_0_24px_rgba(34,211,238,0.35)]"
          />
          <div className="flex flex-col">
            <span className="font-display text-xl font-semibold tracking-tight text-white leading-none">
              Pravaah<span className="text-cyan-400">.ai</span>
            </span>
            <span className="hidden sm:block text-[9px] uppercase tracking-[0.26em] text-slate-400 mt-1.5">
              Water-Body Intelligence
            </span>
          </div>
        </div>

        {/* on small screens the menu moves to its own row */}
        <nav className="relative order-last col-span-2 md:order-none md:col-span-1 justify-self-center flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_8px_30px_-12px_rgba(34,211,238,0.35)]">
          {[
            { id: 'about', label: 'About', Icon: Info },
            { id: 'reports', label: 'Reports', Icon: FileText },
            { id: 'location', label: 'Location', Icon: MapPin },
          ].map((item) => {
            if (item.id === 'location') {
              return (
                <div key={item.id}>
                  <button
                    onClick={() => setShowLocationMenu((prev) => !prev)}
                    className={`${pill} ${showLocationMenu ? pillOn : pillOff}`}
                  >
                    <item.Icon className="hidden sm:block w-3.5 h-3.5" />
                    {item.label}
                  </button>

                      {/* Floating City -> Water Body Dropdown */}
                      {showLocationMenu && (
                        <div className="absolute left-1/2 -translate-x-1/2 top-full mt-3 w-72 text-left rounded-2xl bg-[#041222]/95 backdrop-blur-xl border border-cyan-400/30 p-4 shadow-2xl z-50">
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
                className={`${pill} ${activeNav === item.id ? pillOn : pillOff}`}
              >
                <item.Icon className="hidden sm:block w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <button
          onClick={onLogout}
          className="justify-self-end inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold tracking-wider uppercase text-slate-200 bg-white/[0.05] hover:bg-rose-500/20 hover:text-rose-200 border border-white/10 hover:border-rose-400/40 transition cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Logout
        </button>
      </div>

      {/* thin glowing divider */}
      <div className="h-px bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent" />
    </header>
  );
}