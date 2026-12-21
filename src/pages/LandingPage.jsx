import { useEffect, useRef, useState } from 'react';
import { CITIES_DATA } from '../data/waterBodies';
import { PAST_REPORTS } from '../data/pastReports';
import ReportList from '../components/ReportList';

import {
  LogOut,
  ArrowUpRight,
  X,
  CalendarClock,
  AlertTriangle,
  MapPin,
  SlidersHorizontal,
  ArrowDown,
} from 'lucide-react';

const NAV_SECTIONS = {
  about: {
    index: '01 / ABOUT',
    title: 'Purity in intelligence.',
    subtitle: 'Water-Body Intelligence (W1)',
    body: 'Pravaah.ai pairs Sentinel-2 multispectral and Sentinel-1 SAR satellite imagery into an early warning system for lakes, reservoirs, and rivers. Built for MPCB, Water Resources Department, BMC, PMC, and NMC.',
  },
  reports: {
    index: '02 / REPORTS',
    title: 'Evidence across every season.',
    subtitle: 'Dated Spectral & Area Logs',
    body: 'Dated NDWI, NDCI and NDTI trend reports, checked against MPCB field samples.',
    reports: PAST_REPORTS,
  },
  location: {
    index: '03 / LOCATION',
    title: 'Monitored waters.',
    subtitle: 'Active Basins (> 1 Hectare)',
    body: 'Currently tracking Ambazari Lake & Futala Lake (NMC, Nagpur), Khadakwasla Reservoir (PMC, Pune), and Powai Lake (BMC, Mumbai) with automated buffer-zone monitoring.',
  },
};

const MODULES = [
  {
    id: 'weekly',
    num: '01',
    tag: 'SATELLITE INGEST',
    title: 'Weekly data update',
    metric: 'Sentinel-2 • S1 SAR',
    summary: 'Fresh multispectral & radar passes synced with automatic cloud-gap tracking.',
    details:
      'Monitors COPERNICUS/S2_SR_HARMONIZED and COPERNICUS/S1_GRD revisit windows. When monsoon cloud obscures optical imagery, the pipeline falls back to SAR for reliable water-spread estimation.',
    icon: CalendarClock,
    glow: 'text-cyan-300',
  },
  {
    id: 'alerts',
    num: '02',
    tag: 'EARLY WARNING',
    title: 'Alert & Warnings',
    metric: '3 Active Flags',
    summary: 'Unusual algae spikes, turbidity surges, and suspected encroachment.',
    details:
      'Powered by Isolation Forest anomaly detection on historical readings and pretrained Dynamic World deep-learning segmentation to catch water turning into built-up or bare land.',
    icon: AlertTriangle,
    glow: 'text-amber-300',
  },
  {
    id: 'select',
    num: '03',
    tag: 'BASIN EXPLORER',
    title: 'Select water body',
    metric: 'BMC • PMC • NMC',
    summary: 'Jump into any lake or reservoir to inspect boundaries and storage curves.',
    details:
      'Filter monitored water bodies by municipal jurisdiction and inspect seasonal area-elevation-capacity trends alongside official GIS boundary polygons.',
    icon: MapPin,
    glow: 'text-emerald-300',
  },
  {
    id: 'process',
    num: '04',
    tag: 'CV PIPELINE',
    title: 'Clean and Process',
    metric: 'NDWI • NDCI • NDTI',
    summary: 'Cloud masking, SAR speckle filtering, Otsu thresholding & cleanup.',
    details:
      'Masks clouds and shadows, cleans SAR speckle noise, applies morphological shoreline cleanup, and calculates normalized water quality indices strictly over verified water pixels.',
    icon: SlidersHorizontal,
    glow: 'text-teal-300',
  },
];

// Accurate lat/lon outline of India [longitude, latitude]
const INDIA_LON_LAT = [
  [74.7, 37.0], [77.8, 35.5], [79.0, 32.8], [80.2, 30.2], [81.0, 28.8],
  [84.5, 27.4], [88.1, 27.8], [89.0, 26.7], [92.0, 27.8], [95.0, 29.0],
  [97.3, 28.1], [96.0, 26.5], [94.8, 25.2], [93.2, 22.2], [92.2, 23.0],
  [91.8, 25.2], [89.8, 25.8], [89.0, 22.0], [87.0, 21.4], [85.0, 19.8],
  [83.3, 17.7], [80.8, 16.0], [80.3, 13.1], [79.8, 10.3], [77.5, 8.1],
  [76.2, 9.9], [74.8, 12.9], [73.8, 15.5], [72.8, 19.1], [72.6, 21.2],
  [70.8, 20.7], [69.0, 22.2], [68.2, 23.7], [70.2, 24.6], [69.5, 26.9],
  [71.0, 27.9], [73.0, 29.9], [74.5, 31.6], [74.0, 34.4],
];

// Accurate GPS coordinates [longitude, latitude]
const INDIA_MARKERS = [
  { label: 'Nagpur • NMC', lon: 79.09, lat: 21.15, color: '#22d3ee', dx: 10, dy: -4 },
  { label: 'Pune • PMC', lon: 73.86, lat: 18.52, color: '#34d399', dx: 10, dy: 12 },
  { label: 'Mumbai • BMC', lon: 72.88, lat: 19.08, color: '#fbbf24', dx: -88, dy: -2 },
];

function projectIndia(lon, lat, scale) {
  const x = (lon - 79.0) * Math.cos((22.5 * Math.PI) / 180) * scale;
  const y = -(lat - 22.5) * scale;
  return [x, y];
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function fadeBand(p, start, end, feather = 0.08) {
  if (p < start || p > end) return 0;
  if (p < start + feather) return (p - start) / feather;
  if (p > end - feather) return (end - p) / feather;
  return 1;
}

export default function LandingPage({ onLogout, onOpenMap }) {
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedLakeId, setSelectedLakeId] = useState('');
  const [showLocationMenu, setShowLocationMenu] = useState(false);

  const availableWaterBodies = selectedCity ? CITIES_DATA[selectedCity] : [];
  const scrollTrackRef = useRef(null);
  const canvasRef = useRef(null);
  const [activeNav, setActiveNav] = useState(null);
  const [drawerData, setDrawerData] = useState(null);
  const [progress, setProgress] = useState(0);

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

  useEffect(() => {
    const canvas = canvasRef.current;
    const track = scrollTrackRef.current;
    if (!canvas || !track) return;
    const ctx = canvas.getContext('2d');

    let raf;
    let w = 0;
    let h = 0;
    let time = 0;
    let targetP = 0;
    let currentP = 0;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

    // 3D starfield with depth for subtle warp on scroll
    const stars = Array.from({ length: 180 }, () => ({
      x: (Math.random() - 0.5) * 2.4,
      y: (Math.random() - 0.5) * 2.2,
      z: Math.random() * 1.0 + 0.05,
      r: Math.random() * 1.6 + 0.4,
      cyan: Math.random() > 0.35,
    }));

    // Floating orbital telemetry nodes around Earth
    const orbitalNodes = Array.from({ length: 28 }, (_, i) => ({
      angle: (i / 28) * Math.PI * 2,
      radiusMult: 1.18 + Math.random() * 0.48,
      tilt: (Math.random() - 0.5) * 0.9,
      speed: (Math.random() > 0.5 ? 1 : -1) * (0.12 + Math.random() * 0.16),
      size: 1.2 + Math.random() * 1.6,
    }));

    const resize = () => {
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onScroll = () => {
      const rect = track.getBoundingClientRect();
      const maxScroll = track.offsetHeight - window.innerHeight;
      if (maxScroll <= 0) return;
      targetP = clamp(-rect.top / maxScroll, 0, 1);
    };

    const onMouseMove = (e) => {
      mouse.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    resize();
    onScroll();
    window.addEventListener('resize', resize);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('mousemove', onMouseMove);

    const getOrbitPoint = (cx, cy, rx, ry, rot, ang) => {
      const localX = Math.cos(ang) * rx;
      const localY = Math.sin(ang) * ry;
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);
      return {
        x: cx + localX * cosR - localY * sinR,
        y: cy + localX * sinR + localY * cosR,
        z: Math.sin(ang),
      };
    };

    const drawOrbitHalf = (cx, cy, tr, isFront, alpha) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      const steps = 64;
      let started = false;
      for (let i = 0; i <= steps; i++) {
        const ang = (i / steps) * Math.PI * 2;
        const pt = getOrbitPoint(cx, cy, tr.rx, tr.ry, tr.rot, ang);
        const match = isFront ? pt.z >= 0 : pt.z < 0;
        if (match) {
          if (!started) {
            ctx.moveTo(pt.x, pt.y);
            started = true;
          } else {
            ctx.lineTo(pt.x, pt.y);
          }
        } else {
          started = false;
        }
      }
      ctx.strokeStyle =
        tr.color === 'amber'
          ? isFront
            ? 'rgba(251, 191, 36, 0.42)'
            : 'rgba(251, 191, 36, 0.12)'
          : isFront
            ? 'rgba(34, 211, 238, 0.45)'
            : 'rgba(34, 211, 238, 0.12)';
      ctx.lineWidth = isFront ? 1.35 : 0.85;
      ctx.setLineDash(isFront ? [6, 8] : [3, 10]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    };

    const drawSatellite = (cx, cy, tr, ang, alpha, beamAlpha) => {
      const pt = getOrbitPoint(cx, cy, tr.rx, tr.ry, tr.rot, ang);
      const isFront = pt.z >= 0;
      const isAmber = tr.color === 'amber';
      const depthScale = 0.72 + ((pt.z + 1) / 2) * 0.46;

      // Glowing trailing arc behind the satellite
      ctx.save();
      ctx.globalAlpha = alpha * (isFront ? 0.9 : 0.35);
      for (let k = 1; k <= 14; k++) {
        const prevAng = ang - Math.sign(tr.speed) * k * 0.055;
        const p1 = getOrbitPoint(cx, cy, tr.rx, tr.ry, tr.rot, prevAng);
        const p2 = getOrbitPoint(
          cx,
          cy,
          tr.rx,
          tr.ry,
          tr.rot,
          ang - Math.sign(tr.speed) * (k - 1) * 0.055
        );
        const fade = 1 - k / 14;
        ctx.strokeStyle = isAmber
          ? `rgba(251, 191, 36, ${fade * 0.65})`
          : `rgba(34, 211, 238, ${fade * 0.65})`;
        ctx.lineWidth = fade * 3.2;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      ctx.restore();

      // Scanning beam only when satellite is in FRONT of Earth
      if (isFront && beamAlpha > 0.05) {
        const targetX = cx + tr.targetX;
        const targetY = cy + tr.targetY;
        const dx = targetX - pt.x;
        const dy = targetY - pt.y;
        const perpX = -dy * 0.085;
        const perpY = dx * 0.085;

        const beam = ctx.createLinearGradient(pt.x, pt.y, targetX, targetY);
        if (isAmber) {
          beam.addColorStop(0, `rgba(251, 191, 36, ${beamAlpha * 0.52})`);
          beam.addColorStop(0.75, `rgba(245, 158, 11, ${beamAlpha * 0.14})`);
          beam.addColorStop(1, 'rgba(245, 158, 11, 0)');
        } else {
          beam.addColorStop(0, `rgba(34, 211, 238, ${beamAlpha * 0.55})`);
          beam.addColorStop(0.75, `rgba(14, 165, 233, ${beamAlpha * 0.16})`);
          beam.addColorStop(1, 'rgba(34, 211, 238, 0)');
        }

        ctx.save();
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(targetX + perpX, targetY + perpY);
        ctx.lineTo(targetX - perpX, targetY - perpY);
        ctx.closePath();
        ctx.fill();

        const ping = (time * 1.1 + (isAmber ? 0.5 : 0)) % 1;
        ctx.strokeStyle = isAmber
          ? `rgba(251, 191, 36, ${(1 - ping) * beamAlpha * 0.7})`
          : `rgba(34, 211, 238, ${(1 - ping) * beamAlpha * 0.7})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(targetX, targetY, 4 + ping * 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw satellite body facing the Earth center
      const faceAngle = Math.atan2(cy - pt.y, cx - pt.x) + Math.PI / 2;
      ctx.save();
      ctx.globalAlpha = alpha * (isFront ? 1 : 0.42);
      ctx.translate(pt.x, pt.y);
      ctx.rotate(faceAngle);
      ctx.scale(depthScale, depthScale);

      const aura = ctx.createRadialGradient(0, 0, 0, 0, 0, 20);
      aura.addColorStop(0, isAmber ? 'rgba(251,191,36,0.55)' : 'rgba(34,211,238,0.55)');
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.fill();

      // Solar wings
      ctx.fillStyle = isAmber ? '#d97706' : '#0284c7';
      ctx.strokeStyle = isAmber ? '#fef3c7' : '#e0f2fe';
      ctx.lineWidth = 1;
      ctx.fillRect(-24, -4, 16, 8);
      ctx.strokeRect(-24, -4, 16, 8);
      ctx.fillRect(8, -4, 16, 8);
      ctx.strokeRect(8, -4, 16, 8);

      // Core chassis
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = isAmber ? '#fcd34d' : '#67e8f9';
      ctx.lineWidth = 1.4;
      ctx.fillRect(-6, -6, 12, 12);
      ctx.strokeRect(-6, -6, 12, 12);

      // Sensor lens
      ctx.fillStyle = isAmber ? '#fbbf24' : '#22d3ee';
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const drawEarthScene = (alpha, zoomScale, indiaAlpha) => {
      const cx = w * 0.5 + mouse.x * 24;
      const cy = h * 0.5 + mouse.y * 16;
      const R = Math.min(w, h) * 0.255 * zoomScale;

      const satOpacity = clamp(1 - indiaAlpha * 0.35, 0.3, 1);
      const orbitTracks = [
        {
          rx: R * 1.66,
          ry: R * 0.52,
          rot: -0.28,
          speed: 0.42,
          phase: 0.85,
          color: 'cyan',
          targetX: -R * 0.14,
          targetY: R * 0.08,
        },
        {
          rx: R * 1.54,
          ry: R * 0.62,
          rot: 0.38,
          speed: -0.34,
          phase: 2.35,
          color: 'amber',
          targetX: R * 0.12,
          targetY: -R * 0.04,
        },
      ];

      ctx.save();
      ctx.globalAlpha = alpha;

      // 1. BACK HALF of orbital tracks & satellites
      orbitTracks.forEach((tr) => drawOrbitHalf(cx, cy, tr, false, alpha * satOpacity));
      orbitTracks.forEach((tr) => {
        const ang = time * tr.speed + tr.phase + currentP * 0.5;
        if (Math.sin(ang) < 0) {
          drawSatellite(cx, cy, tr, ang, alpha * satOpacity, 0);
        }
      });

      // 2. Massive planetary atmospheric halo
      const outerHalo = ctx.createRadialGradient(cx, cy, R * 0.78, cx, cy, R * 1.58);
      outerHalo.addColorStop(0, 'rgba(34, 211, 238, 0.42)');
      outerHalo.addColorStop(0.35, 'rgba(14, 165, 233, 0.22)');
      outerHalo.addColorStop(0.7, 'rgba(16, 185, 129, 0.09)');
      outerHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = outerHalo;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.58, 0, Math.PI * 2);
      ctx.fill();

      // Earth body sphere
      const sphere = ctx.createRadialGradient(cx - R * 0.32, cy - R * 0.3, R * 0.08, cx, cy, R);
      sphere.addColorStop(0, '#0ea5e9');
      sphere.addColorStop(0.28, '#0c4a6e');
      sphere.addColorStop(0.68, '#041d33');
      sphere.addColorStop(1, '#010812');
      ctx.fillStyle = sphere;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();

      // Clip interior wireframe & India map inside Earth
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.clip();

      ctx.strokeStyle = 'rgba(103, 232, 249, 0.26)';
      ctx.lineWidth = 0.9;
      for (let i = -4; i <= 4; i++) {
        const y = cy + (i / 5) * R;
        const rx = Math.sqrt(Math.max(0, R * R - (y - cy) ** 2));
        ctx.beginPath();
        ctx.ellipse(cx, y, rx, rx * 0.16, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI + time * 0.26 + currentP * 1.8;
        const rx = Math.abs(Math.cos(angle)) * R;
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.max(2, rx), R, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      const scanY = cy + Math.sin(time * 0.9) * R * 0.85;
      const scanGrad = ctx.createLinearGradient(0, scanY - 24, 0, scanY + 24);
      scanGrad.addColorStop(0, 'rgba(34,211,238,0)');
      scanGrad.addColorStop(0.5, 'rgba(34,211,238,0.28)');
      scanGrad.addColorStop(1, 'rgba(34,211,238,0)');
      ctx.fillStyle = scanGrad;
      ctx.fillRect(cx - R, scanY - 24, R * 2, 48);

      // Chapter 2: Accurate lat/lon India map centered on Earth
      if (indiaAlpha > 0.02) {
        const scale = R * 0.044;
        ctx.save();
        ctx.translate(cx, cy + R * 0.04);
        ctx.globalAlpha = alpha * indiaAlpha;

        ctx.beginPath();
        INDIA_LON_LAT.forEach(([lon, lat], idx) => {
          const [ix, iy] = projectIndia(lon, lat, scale);
          if (idx === 0) ctx.moveTo(ix, iy);
          else ctx.lineTo(ix, iy);
        });
        ctx.closePath();

        ctx.fillStyle = 'rgba(16, 185, 129, 0.3)';
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 18;
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        INDIA_MARKERS.forEach((m, idx) => {
          const [mx, my] = projectIndia(m.lon, m.lat, scale);
          const pulse = (time * 1.2 + idx * 0.35) % 1;

          ctx.strokeStyle = m.color;
          ctx.globalAlpha = alpha * indiaAlpha * (1 - pulse) * 0.85;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(mx, my, 4 + pulse * 16, 0, Math.PI * 2);
          ctx.stroke();

          ctx.globalAlpha = alpha * indiaAlpha;
          ctx.fillStyle = m.color;
          ctx.beginPath();
          ctx.arc(mx, my, 3.8, 0, Math.PI * 2);
          ctx.fill();

          ctx.font = '600 10.5px Inter, sans-serif';
          ctx.fillStyle = '#e0f2fe';
          ctx.fillText(m.label, mx + m.dx, my + m.dy);
        });

        ctx.restore();
      }

      ctx.restore();

      // Bright Fresnel atmospheric rim
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.78)';
      ctx.lineWidth = 1.8;
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Floating orbital telemetry motes
      orbitalNodes.forEach((n) => {
        const ang = n.angle + time * n.speed;
        const px = cx + Math.cos(ang) * R * n.radiusMult;
        const py = cy + Math.sin(ang) * R * n.radiusMult * 0.42 + Math.sin(n.tilt) * R * 0.28;
        ctx.fillStyle = 'rgba(103, 232, 249, 0.55)';
        ctx.beginPath();
        ctx.arc(px, py, n.size, 0, Math.PI * 2);
        ctx.fill();
      });

      // 3. FRONT HALF of orbital tracks & satellites
      orbitTracks.forEach((tr) => drawOrbitHalf(cx, cy, tr, true, alpha * satOpacity));
      orbitTracks.forEach((tr) => {
        const ang = time * tr.speed + tr.phase + currentP * 0.5;
        if (Math.sin(ang) >= 0) {
          drawSatellite(cx, cy, tr, ang, alpha * satOpacity, satOpacity * alpha);
        }
      });

      ctx.restore();
    };

    const drawFrame = () => {
      time += 0.012;
      currentP += (targetP - currentP) * 0.085;
      mouse.x += (mouse.tx - mouse.x) * 0.06;
      mouse.y += (mouse.ty - mouse.y) * 0.06;

      setProgress((prev) => (Math.abs(prev - currentP) > 0.002 ? currentP : prev));

      ctx.clearRect(0, 0, w, h);

      const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
      bg.addColorStop(0, '#041a2f');
      bg.addColorStop(0.55, '#020a16');
      bg.addColorStop(1, '#010307');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.5;
      stars.forEach((s) => {
        let z = (s.z - (currentP * 1.4 + time * 0.04)) % 1;
        if (z <= 0.02) z += 1;
        const scale = 1 / z;
        const sx = cx + s.x * w * 0.42 * scale;
        const sy = cy + s.y * h * 0.42 * scale;
        if (sx < -10 || sx > w + 10 || sy < -10 || sy > h + 10) return;
        const a = clamp((1 - z) * 0.75, 0, 0.75);
        ctx.fillStyle = s.cyan ? `rgba(186,230,253,${a})` : `rgba(255,255,255,${a})`;
        ctx.beginPath();
        ctx.arc(sx, sy, clamp(s.r * scale * 0.35, 0.4, 2.4), 0, Math.PI * 2);
        ctx.fill();
      });

      const earthAlpha = currentP < 0.72 ? 1 : clamp(1 - (currentP - 0.72) / 0.28, 0.16, 1);
      const zoomScale = 0.92 + clamp(currentP, 0, 0.65) * 0.58;
      const indiaAlpha = fadeBand(currentP, 0.28, 0.78, 0.12);

      drawEarthScene(earthAlpha, zoomScale, indiaAlpha);

      raf = requestAnimationFrame(drawFrame);
    };

    drawFrame();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, []);

  const handleCardMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const ch1Alpha = fadeBand(progress, -0.05, 0.34, 0.08);
  const ch2Alpha = fadeBand(progress, 0.31, 0.69, 0.09);
  const ch3Alpha = clamp((progress - 0.66) / 0.12, 0, 1);
  const chapterIndex = progress < 0.33 ? '01' : progress < 0.67 ? '02' : '03';

  return (
    <div className="min-h-screen flex flex-col bg-[#010409] text-slate-100">
      {/* 1. FIXED TOP HEADER + SUB-NAVBAR */}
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

      {/* 3. 4D SCROLL-PINNED HERO */}
      <section ref={scrollTrackRef} className="relative h-[320vh] w-full">
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />
          <div className="noise-overlay absolute inset-0 pointer-events-none opacity-30" />

          <div className="relative z-10 h-full w-full flex items-center justify-center px-6 pointer-events-none">
            {/* CHAPTER 1 */}
            <div
              style={{
                opacity: ch1Alpha,
                transform: `translate3d(0, ${(0.15 - progress) * 90}px, 0) scale(${0.95 + progress * 0.15})`,
              }}
              className="absolute bottom-20 left-1/2 -translate-x-1/2 text-center w-full max-w-2xl px-4"
            >
              <p className="text-[11px] uppercase tracking-[0.34em] text-cyan-300 mb-2">
                01 — Earth &amp; Sentinel Orbit
              </p>
              <h2 className="font-editorial text-3xl sm:text-5xl text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)]">
                Global eyes watching <span className="italic text-emerald-300">every drop.</span>
              </h2>
            </div>

            {/* CHAPTER 2 */}
            <div
              style={{
                opacity: ch2Alpha,
                transform: `translate3d(0, ${(0.5 - progress) * 90}px, 0)`,
              }}
              className="absolute bottom-20 left-1/2 -translate-x-1/2 text-center w-full max-w-2xl px-4"
            >
              <p className="text-[11px] uppercase tracking-[0.34em] text-emerald-300 mb-2">
                02 — India Monitoring Grid
              </p>
              <h2 className="font-editorial text-3xl sm:text-5xl text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)]">
                Zoomed into <span className="italic text-cyan-300">Maharashtra basins.</span>
              </h2>
            </div>

            {/* CHAPTER 3 */}
            <div
              style={{
                opacity: ch3Alpha,
                transform: `translate3d(0, ${(1 - ch3Alpha) * 32}px, 0) scale(${0.94 + ch3Alpha * 0.06})`,
              }}
              className="absolute max-w-4xl text-center flex flex-col items-center"
            >
              <img
                src="/pravaah-logo.png"
                alt="Pravaah.ai Logo"
                className="w-20 h-20 rounded-2xl object-cover ring-1 ring-cyan-300/50 shadow-[0_0_40px_rgba(34,211,238,0.35)] mb-6"
              />
              <p className="text-[11px] uppercase tracking-[0.36em] text-cyan-300/90 mb-3">
                03 — Water-Body Intelligence (W1)
              </p>
              <h1 className="font-display text-5xl sm:text-7xl md:text-8xl font-bold tracking-tight text-white drop-shadow-[0_12px_40px_rgba(0,0,0,0.85)]">
                Pravaah<span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-emerald-400">.ai</span>
              </h1>
              <p className="mt-4 max-w-xl text-sm sm:text-lg font-light text-slate-200/90 leading-relaxed">
                Satellite monitoring of water quality, shorelines, and water spread for early warning &amp; rapid field action.
              </p>
            </div>
          </div>

          <div
            style={{ opacity: clamp(1 - progress * 6, 0, 1) }}
            className="absolute bottom-7 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 text-[10px] uppercase tracking-[0.3em] text-slate-300 pointer-events-none"
          >
            <span>Scroll to Explore</span>
            <ArrowDown className="w-4 h-4 text-cyan-300 animate-slow-float" />
          </div>

          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#010409] to-transparent pointer-events-none" />
        </div>
      </section>

      {/* 4. FOUR FEATURE CARDS */}
      <main className="relative z-10 max-w-7xl w-full mx-auto px-6 sm:px-10 py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-14">
          <div>
            <p className="text-[11px] uppercase tracking-[0.28em] text-cyan-300/80">
              04 / Command Modules
            </p>
            <h2 className="font-editorial text-4xl sm:text-5xl text-white mt-2">
              Intelligence in <span className="italic text-cyan-200">motion.</span>
            </h2>
          </div>
          <p className="text-xs text-slate-400 max-w-xs leading-relaxed">
            Select any module below to inspect the live W1 satellite workflow for
            MPCB, WRD, BMC, PMC &amp; NMC.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                onMouseMove={handleCardMove}
                onClick={() => {
                  if (mod.id === 'select' && onOpenMap) {
                    onOpenMap();
                  } else {
                    setDrawerData({
                      index: `${mod.num} / ${mod.tag}`,
                      title: mod.title,
                      subtitle: mod.metric,
                      body: mod.details,
                    });
                  }
                }}
                className="morpho-card rounded-3xl p-7 text-left flex flex-col justify-between min-h-[290px] group cursor-pointer"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <span className="font-editorial text-4xl italic text-white/25 group-hover:text-cyan-300/70 transition">
                      {mod.num}
                    </span>
                    <div className="p-2.5 rounded-full bg-white/[0.04] border border-white/10 group-hover:border-cyan-400/40 transition">
                      <Icon className={`w-4 h-4 ${mod.glow}`} />
                    </div>
                  </div>

                  <p className="mt-7 text-[10px] uppercase tracking-[0.22em] text-slate-400">
                    {mod.tag}
                  </p>
                  <h3 className="font-display text-xl font-semibold text-white mt-1.5 tracking-tight">
                    {mod.title}
                  </h3>
                  <p className="mt-2.5 text-xs text-slate-300/75 leading-relaxed">
                    {mod.summary}
                  </p>
                </div>

                <div className="mt-8 pt-4 border-t border-white/[0.07] flex items-center justify-between text-[11px] font-medium">
                  <span className="text-cyan-200/80">{mod.metric}</span>
                  <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-cyan-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition" />
                </div>
              </button>
            );
          })}
        </div>
      </main>

      {/* 5. FOOTER */}
      <footer className="border-t border-white/[0.06] bg-[#010307] py-10 px-6 sm:px-10 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] tracking-[0.14em] uppercase text-slate-500">
          <span>© 2026 Pravaah.ai — Water-Body Intelligence (W1)</span>
          <span>Sentinel-2 MS • Sentinel-1 SAR • Dynamic World</span>
        </div>
      </footer>

      {/* SLIDE-IN DETAIL DRAWER */}
      {drawerData && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex justify-end"
          onClick={() => setDrawerData(null)}
        >
          <div
            className="w-full max-w-md h-full bg-[#030b16] border-l border-cyan-400/20 p-8 sm:p-10 flex flex-col justify-between shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-[0.28em] text-cyan-300">
                  {drawerData.index}
                </span>
                <button
                  onClick={() => setDrawerData(null)}
                  className="p-2 rounded-full bg-white/[0.05] hover:bg-white/10 text-slate-300 transition cursor-pointer"
                  aria-label="Close panel"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <h3 className="font-editorial text-4xl text-white mt-8 leading-tight">
                {drawerData.title}
              </h3>
              <p className="text-xs uppercase tracking-[0.2em] text-emerald-300/90 mt-2">
                {drawerData.subtitle}
              </p>

              <div className="h-[1px] w-full bg-white/10 my-7" />

              <p className="text-sm text-slate-300 leading-7 font-light">
                {drawerData.body}
              </p>

              {drawerData.reports && <ReportList reports={drawerData.reports} />}
            </div>

            <button
              onClick={() => setDrawerData(null)}
              className="w-full py-3 rounded-full bg-cyan-400 hover:bg-cyan-300 text-[#02060c] text-xs font-bold uppercase tracking-[0.2em] transition cursor-pointer"
            >
              Back to Overview
            </button>
          </div>
        </div>
      )}
    </div>
  );
}