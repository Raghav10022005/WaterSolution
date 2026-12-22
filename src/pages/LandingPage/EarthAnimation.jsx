import { useEffect, useRef } from 'react';
import { INDIA_MARKERS } from './constants';
import { INDIA_RINGS } from './indiaOutline';
import { clamp, fadeBand, projectIndia } from './helpers';

function getOrbitPoint(cx, cy, rx, ry, rot, ang) {
  const localX = Math.cos(ang) * rx;
  const localY = Math.sin(ang) * ry;
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);
  return {
    x: cx + localX * cosR - localY * sinR,
    y: cy + localX * sinR + localY * cosR,
    z: Math.sin(ang),
  };
}

function drawOrbitHalf(ctx, cx, cy, tr, isFront, alpha) {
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
}

function drawSatellite(ctx, cx, cy, tr, ang, alpha, beamAlpha, time) {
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
}

export default function EarthAnimation({ scrollTrackRef, setProgress }) {
  const canvasRef = useRef(null);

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
      orbitTracks.forEach((tr) => drawOrbitHalf(ctx, cx, cy, tr, false, alpha * satOpacity));
      orbitTracks.forEach((tr) => {
        const ang = time * tr.speed + tr.phase + currentP * 0.5;
        if (Math.sin(ang) < 0) {
          drawSatellite(ctx, cx, cy, tr, ang, alpha * satOpacity, 0, time);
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

      // Chapter 2: accurate India map (real boundary data) centered on Earth
      if (indiaAlpha > 0.02) {
        const scale = R * 0.044;
        ctx.save();
        ctx.translate(cx, cy + R * 0.04);
        ctx.globalAlpha = alpha * indiaAlpha;

        // mainland + island groups are drawn as one path (one ring each)
        ctx.beginPath();
        INDIA_RINGS.forEach((ring) => {
          ring.forEach(([lon, lat], idx) => {
            const [ix, iy] = projectIndia(lon, lat, scale);
            if (idx === 0) ctx.moveTo(ix, iy);
            else ctx.lineTo(ix, iy);
          });
          ctx.closePath();
        });

        ctx.fillStyle = 'rgba(16, 185, 129, 0.3)';
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 1.6;
        ctx.lineJoin = 'round';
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
      orbitTracks.forEach((tr) => drawOrbitHalf(ctx, cx, cy, tr, true, alpha * satOpacity));
      orbitTracks.forEach((tr) => {
        const ang = time * tr.speed + tr.phase + currentP * 0.5;
        if (Math.sin(ang) >= 0) {
          drawSatellite(ctx, cx, cy, tr, ang, alpha * satOpacity, satOpacity * alpha, time);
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
  }, [scrollTrackRef, setProgress]);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />;
}