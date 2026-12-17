import { useState } from 'react';
import { Lock, User, ShieldCheck, ArrowRight, Eye, EyeOff } from 'lucide-react';

export default function AdminLogin({ onLoginSuccess }) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = (e) => {
        e.preventDefault();
        setError('');

        if (!username.trim() || !password.trim()) {
            setError('Please enter both admin username and password.');
            return;
        }

        setIsLoading(true);

        // Demo check for competition prototype (replace with your backend API call)
        setTimeout(() => {
            if (username === 'admin' && password === 'pravaah123') {
                if (onLoginSuccess) onLoginSuccess();
            } else {
                setError('Invalid admin credentials. (Demo: admin / pravaah123)');
            }
            setIsLoading(false);
        }, 600);
    };

    return (
        <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-white">

            {/* LEFT SIDE: Animated Satellite Water-Body Graphic */}
            <div className="relative lg:col-span-7 bg-[#061325] text-white overflow-hidden flex flex-col justify-between p-8 md:p-12 min-h-[420px]">

                {/* Subtle Satellite Tile Grid Background */}
                <div
                    className="absolute inset-0 opacity-20"
                    style={{
                        backgroundImage:
                            'linear-gradient(to right, #0ea5e9 1px, transparent 1px), linear-gradient(to bottom, #0ea5e9 1px, transparent 1px)',
                        backgroundSize: '48px 48px',
                    }}
                />

                {/* Animated Scanning Light Beam */}
                <div className="pointer-events-none absolute inset-0 overflow-hidden">
                    <div className="animate-scan-sweep w-1/2 h-full bg-gradient-to-r from-transparent via-cyan-400/10 to-transparent skew-x-[-18deg]" />
                </div>

                {/* Centerpiece Animated SVG */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <svg
                        viewBox="0 0 800 560"
                        className="w-full h-full object-cover opacity-90"
                        xmlns="http://www.w3.org/2000/svg"
                    >
                        <defs>
                            <linearGradient id="waterGrad" x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0%" stopColor="#0891b2" stopOpacity="0.65" />
                                <stop offset="50%" stopColor="#0284c7" stopOpacity="0.45" />
                                <stop offset="100%" stopColor="#10b981" stopOpacity="0.3" />
                            </linearGradient>
                            <linearGradient id="beamGrad" x1="0.5" y1="0" x2="0.5" y2="1">
                                <stop offset="0%" stopColor="#34d399" stopOpacity="0.6" />
                                <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
                            </linearGradient>
                        </defs>

                        {/* Water-body contour shape */}
                        <path
                            d="M 80 340 C 140 240, 260 220, 350 265 C 440 310, 560 220, 670 280 C 730 315, 720 390, 610 420 C 500 450, 380 410, 290 435 C 170 465, 40 410, 80 340 Z"
                            fill="url(#waterGrad)"
                            stroke="#22d3ee"
                            strokeWidth="2"
                        />

                        {/* Flowing inner shoreline outline */}
                        <path
                            d="M 135 345 C 185 275, 280 265, 355 298 C 430 330, 535 268, 625 310 C 670 332, 650 375, 575 395 C 485 418, 395 385, 310 405 C 215 428, 100 390, 135 345 Z"
                            fill="none"
                            stroke="#67e8f9"
                            strokeWidth="1.5"
                            strokeDasharray="8 6"
                            className="animate-water-dash opacity-80"
                        />

                        {/* Pulsing Radar / Anomaly Rings over the lake */}
                        <circle
                            cx="410"
                            cy="335"
                            r="32"
                            fill="none"
                            stroke="#22d3ee"
                            strokeWidth="2"
                            className="animate-radar-ping"
                        />
                        <circle
                            cx="410"
                            cy="335"
                            r="32"
                            fill="none"
                            stroke="#34d399"
                            strokeWidth="1.5"
                            className="animate-radar-ping-delayed"
                        />
                        <circle cx="410" cy="335" r="5" fill="#22d3ee" />

                        {/* Secondary hotspot indicator */}
                        <circle cx="565" cy="325" r="4" fill="#fbbf24" />
                        <circle
                            cx="565"
                            cy="325"
                            r="14"
                            fill="none"
                            stroke="#fbbf24"
                            strokeWidth="1.2"
                            className="animate-radar-ping"
                        />

                        {/* Floating Satellite & Scan Beam */}
                        <g className="animate-float-slow">
                            {/* Scan cone beam */}
                            <polygon
                                points="410,122 290,350 530,350"
                                fill="url(#beamGrad)"
                            />
                            {/* Satellite Body */}
                            <g transform="translate(380, 90) rotate(-18)">
                                {/* Solar Panels */}
                                <rect
                                    x="-42" y="4" width="32" height="14" rx="2"
                                    fill="#f59e0b" stroke="#fef3c7" strokeWidth="1"
                                />
                                <rect
                                    x="34" y="4" width="32" height="14" rx="2"
                                    fill="#f59e0b" stroke="#fef3c7" strokeWidth="1"
                                />
                                {/* Core */}
                                <rect
                                    x="-6" y="-4" width="36" height="30" rx="4"
                                    fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.5"
                                />
                                {/* Sensor Dish */}
                                <path d="M 4 26 L 20 26 L 16 34 L 8 34 Z" fill="#34d399" />
                            </g>
                        </g>
                    </svg>
                </div>

                {/* Top Live Badge */}
                <div className="relative z-10 flex items-center justify-between">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-xs font-semibold tracking-wider uppercase backdrop-blur-sm">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-400"></span>
                        </span>
                        Live Satellite Telemetry
                    </div>
                    <span className="text-xs text-slate-400 font-mono hidden sm:block">
                        SENTINEL-2 • SAR GRD
                    </span>
                </div>

                {/* Bottom Headline & Metric Cards (inspired by your reference image) */}
                <div className="relative z-10 mt-auto pt-36">
                    <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-white leading-tight">
                        Monitor smarter.
                        <br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-emerald-400">
                            Protect water faster.
                        </span>
                    </h2>
                    <p className="mt-3 text-sm md:text-base text-slate-300 max-w-lg">
                        Satellite-powered early warning system for water quality, shoreline encroachment, and reservoir spread analysis.
                    </p>

                    <div className="mt-6 flex flex-wrap gap-3">
                        <div className="px-4 py-2.5 rounded-xl bg-slate-900/75 border border-white/10 backdrop-blur-md">
                            <div className="text-[11px] uppercase tracking-wider text-slate-400">Indices</div>
                            <div className="text-sm font-semibold text-cyan-300">NDWI • NDCI • NDTI</div>
                        </div>
                        <div className="px-4 py-2.5 rounded-xl bg-slate-900/75 border border-white/10 backdrop-blur-md">
                            <div className="text-[11px] uppercase tracking-wider text-slate-400">Detection</div>
                            <div className="text-sm font-semibold text-emerald-300">SAR + Dynamic World</div>
                        </div>
                        <div className="px-4 py-2.5 rounded-xl bg-slate-900/75 border border-white/10 backdrop-blur-md">
                            <div className="text-[11px] uppercase tracking-wider text-slate-400">Access</div>
                            <div className="text-sm font-semibold text-amber-300">Admin Only</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* RIGHT SIDE: Clean Admin Login Panel */}
            <div className="lg:col-span-5 flex items-center justify-center p-8 sm:p-12 bg-slate-50/60">
                <div className="w-full max-w-sm">

                    {/* Brand Logo Header */}
                    <div className="flex items-center gap-3 mb-2">
                        {/* Replace /logo.png with your generated Pravaah.ai logo inside /public */}
                        <img
                            src="/pravaah-logo.png"
                            alt="Pravaah.ai Logo"
                            className="w-12 h-12 rounded-xl object-cover shadow-md"
                        />
                        <div>
                            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                                Pravaah<span className="text-cyan-600">.ai</span>
                            </h1>
                        </div>
                    </div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 mb-8">
                        Water-Body Intelligence Portal
                    </p>

                    {/* Admin-only badge */}
                    <div className="mb-6 flex items-center gap-2 px-3 py-2 rounded-lg bg-cyan-50 border border-cyan-100 text-cyan-800 text-xs font-medium">
                        <ShieldCheck className="w-4 h-4 shrink-0 text-cyan-600" />
                        <span>Authorized Administrator Login Only</span>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {/* Username Input */}
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                Admin Username
                            </label>
                            <div className="relative">
                                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    placeholder="Enter admin username"
                                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-100/90 border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:bg-white transition"
                                />
                            </div>
                        </div>

                        {/* Password Input */}
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                                Password
                            </label>
                            <div className="relative">
                                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter your password"
                                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-100/90 border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:bg-white transition"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                                    aria-label="Toggle password visibility"
                                >
                                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>

                        {error && (
                            <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                                {error}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full mt-2 py-2.5 px-4 rounded-xl bg-[#0c2d57] hover:bg-[#082040] text-white text-sm font-semibold tracking-wide shadow-md shadow-blue-950/15 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
                        >
                            {isLoading ? 'VERIFYING...' : 'LOGIN'}
                            {!isLoading && <ArrowRight className="w-4 h-4" />}
                        </button>
                    </form>

                    <p className="mt-6 text-center text-[11px] text-slate-400">
                        Powered by Sentinel-2 &amp; SAR Earth Observation Engine
                    </p>
                </div>
            </div>
        </div>
    );
}
