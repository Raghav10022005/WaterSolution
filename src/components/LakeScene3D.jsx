import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  W, D, NX, NZ, BOTTOM, M_PER_UNIT, shorelinePoints, pointAt, hash, rng,
} from '../utils/terrain3d';

const DEFAULT_VIEW = { radius: 19.5, polar: 1.02, azimuth: 0.6 };
const TOP_VIEW = { radius: 22, polar: 0.12, azimuth: 0.6 };
// low, almost head-on angle so the cut face (the water column) fills the view
const CUT_VIEW = { radius: 13.5, polar: 1.25, azimuth: 0.14 };

const desiredView = (p) => (p.view === 'top' ? TOP_VIEW : p.layers?.cutaway ? CUT_VIEW : DEFAULT_VIEW);
const MODE_ID = { water: 0, ndci: 1, ndti: 2 };
const SUN = new THREE.Vector3(-7, 10, 6);

/* ======================= GLSL ======================= */

const NOISE_GLSL = /* glsl */ `
  float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x),
               mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  // bright, drifting caustic network (light focused by the moving surface)
  float caustic(vec2 p, float t) {
    float c = 0.0;
    vec2 q = p;
    for (int i = 0; i < 3; i++) {
      q += vec2(sin(q.y * 1.6 + t * 0.7), cos(q.x * 1.8 - t * 0.6)) * 0.55;
      float v = abs(sin(q.x * 2.3) * sin(q.y * 2.1));
      c += pow(1.0 - v, 10.0);
    }
    return clamp(c * 0.45, 0.0, 1.0);
  }
`;

// Injected into the terrain material: everything below the water level is tinted by
// the water column (light absorption), lit by caustics and fades to deep blue.
const UNDERWATER_GLSL = /* glsl */ `
  float wd = uLevel - vWPos.y;
  if (wd > 0.0) {
    float absorb = 1.0 - exp(-wd * 3.4);
    vec3 shallowTint = vec3(0.45, 0.82, 0.88);
    vec3 deepCol = vec3(0.012, 0.085, 0.20);
    vec3 c = diffuseColor.rgb * shallowTint;
    c += caustic(vWPos.xz * 2.2, uTime) * 0.12 * exp(-wd * 5.0);
    diffuseColor.rgb = mix(c, deepCol, absorb);
  }
`;

const WATER_VERT = /* glsl */ `
  attribute float aH;
  uniform float uLevel;
  varying vec3 vWPos;
  varying float vDepth;
  void main() {
    vec3 p = position;
    p.y = uLevel;
    vec4 w = modelMatrix * vec4(p, 1.0);
    vWPos = w.xyz;
    vDepth = uLevel - aH;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const WATER_FRAG = /* glsl */ `
  uniform float uMode;
  uniform float uIntensity;
  uniform float uTime;
  uniform float uIso;
  uniform float uCut;
  uniform float uCutZ;
  uniform float uLevel;
  uniform float uMinH;
  uniform float uMaxBed;
  uniform float uRain;
  uniform float uContours;
  uniform vec3 uSunDir;
  uniform vec3 uGlitterDir;
  uniform sampler2D uHeights;
  varying vec3 vWPos;
  varying float vDepth;
  ${NOISE_GLSL}

  float texH(int ix, int iz) {
    ix = clamp(ix, 0, ${NX});
    iz = clamp(iz, 0, ${NZ});
    return texelFetch(uHeights, ivec2(ix, iz), 0).r;
  }
  // bilinear lake-bed / ground height at a world x,z
  float bedH(vec2 xz) {
    float fx = clamp((xz.x + ${(W / 2).toFixed(3)}) / ${W.toFixed(3)} * ${NX}.0, 0.0, ${NX}.0 - 0.001);
    float fz = clamp((xz.y + ${(D / 2).toFixed(3)}) / ${D.toFixed(3)} * ${NZ}.0, 0.0, ${NZ}.0 - 0.001);
    int ix = int(floor(fx));
    int iz = int(floor(fz));
    float ax = fx - float(ix);
    float az = fz - float(iz);
    return mix(mix(texH(ix, iz), texH(ix + 1, iz), ax),
               mix(texH(ix, iz + 1), texH(ix + 1, iz + 1), ax), az);
  }

  float waveH(vec2 p, float t) {
    return sin(p.x * 3.1 + t * 1.3) * 0.5
         + sin(p.y * 4.3 - t * 1.1) * 0.4
         + sin((p.x + p.y) * 6.7 + t * 1.9) * 0.25
         + (vnoise(p * 5.0 + t * 0.4) - 0.5) * 0.6
         + (vnoise(p * 11.0 - t * 0.7) - 0.5) * 0.3
         + (vnoise(p * 23.0 + vec2(t * 0.5, -t * 0.3)) - 0.5) * 0.12;
  }

  // sky seen in the reflection: gradient + drifting clouds
  vec3 skyColor(vec3 R, vec3 L) {
    float y = clamp(R.y, 0.0, 1.0);
    vec3 col = mix(vec3(0.80, 0.89, 0.97), vec3(0.18, 0.40, 0.80), pow(y, 0.55));
    vec2 cp = R.xz / (R.y + 0.28) * 1.7 + uTime * 0.012;
    float cl = smoothstep(0.50, 0.86, vnoise(cp) * 0.65 + vnoise(cp * 2.3) * 0.35);
    col = mix(col, vec3(1.0), cl * 0.65 * smoothstep(0.0, 0.25, y));
    col = mix(col, vec3(0.46, 0.52, 0.58), uRain * 0.65);
    float sd = max(dot(R, L), 0.0);
    return col + pow(sd, 14.0) * 0.12 * vec3(1.0, 0.9, 0.7) * (1.0 - uRain);
  }

  void main() {
    if (vDepth <= 0.0) discard;
    if (uCut > 0.5 && vWPos.z > uCutZ) discard;

    float t = uTime;
    vec2 p = vWPos.xz;
    float d = vDepth;
    vec3 Ls = normalize(uSunDir);

    // animated ripple normal
    float e = 0.02;
    float h0 = waveH(p, t);
    float hx = waveH(p + vec2(e, 0.0), t);
    float hz = waveH(p + vec2(0.0, e), t);
    vec3 n = normalize(vec3(-(hx - h0) / e * (0.05 + 0.03 * uRain), 1.0, -(hz - h0) / e * (0.05 + 0.03 * uRain)));

    // rain: expanding rings where drops hit the surface
    if (uRain > 0.01) {
      vec2 cp = p * 3.2;
      vec2 cid = floor(cp);
      vec2 cf = fract(cp) - 0.5;
      float ph = fract(t * 0.9 + h21(cid));
      vec2 jit = (vec2(h21(cid + 7.1), h21(cid + 13.3)) - 0.5) * 0.6;
      vec2 dv = cf - jit;
      float ring = smoothstep(0.05, 0.0, abs(length(dv) - ph * 0.55)) * (1.0 - ph);
      n.xz += normalize(dv + 1e-4) * ring * 0.55 * uRain;
      n = normalize(n);
    }

    vec3 V = normalize(cameraPosition - vWPos);
    float fres = 0.05 + 0.95 * pow(1.0 - max(dot(n, V), 0.0), 3.5);
    vec3 R = reflect(-V, n);

    // ---- look THROUGH the surface: refract the view ray and march down to the lake bed ----
    vec3 I = -V;
    vec3 Rf = refract(I, n, 1.0 / 1.33);
    if (Rf.y > -0.06) Rf = normalize(vec3(Rf.x, -0.06, Rf.z));
    float tMax = (uLevel - uMinH) / (-Rf.y) + 0.05;
    float tPrev = 0.0;
    float tHit = tMax;
    for (int i = 1; i <= 26; i++) {
      float ts = tMax * float(i) / 26.0;
      vec3 q = vWPos + Rf * ts;
      if (q.y < bedH(q.xz)) {
        float a = tPrev;
        float b = ts;
        for (int j = 0; j < 5; j++) {
          float m = 0.5 * (a + b);
          vec3 qm = vWPos + Rf * m;
          if (qm.y < bedH(qm.xz)) b = m; else a = m;
        }
        tHit = b;
        break;
      }
      tPrev = ts;
    }
    vec3 hitP = vWPos + Rf * tHit;
    float pathL = tHit;

    // bed colour: sandy shallows -> dark silt, lit by the sun using the bed's own slope
    float hb = bedH(hitP.xz);
    float bf = clamp(-hb / uMaxBed, 0.0, 1.0);
    vec3 bed = mix(vec3(0.725, 0.663, 0.498), vec3(0.416, 0.353, 0.251), bf);
    bed *= 0.88 + 0.24 * (0.5 + 0.5 * sin(hitP.x * 2.3) * cos(hitP.z * 2.9 + 1.3));
    float e2 = 0.06;
    float gx = bedH(hitP.xz + vec2(e2, 0.0)) - bedH(hitP.xz - vec2(e2, 0.0));
    float gz = bedH(hitP.xz + vec2(0.0, e2)) - bedH(hitP.xz - vec2(0.0, e2));
    vec3 bn = normalize(vec3(-gx / (2.0 * e2), 1.0, -gz / (2.0 * e2)));
    bed *= 0.36 + 0.62 * max(dot(bn, Ls), 0.0);
    float below = max(uLevel - hitP.y, 0.0);
    bed += caustic(hitP.xz * 2.4, t) * 0.14 * exp(-below * 4.5);

    // red light is absorbed first, so the shallows are turquoise and the deep is blue
    vec3 absorbC = vec3(5.0, 2.0, 1.2);
    vec3 sub = bed * exp(-pathL * absorbC) + vec3(0.010, 0.17, 0.30) * (1.0 - exp(-pathL * 2.8));

    float n1 = vnoise(p * 1.1) * 0.6 + vnoise(p * 2.9) * 0.4;
    if (uMode > 0.5 && uMode < 1.5) {
      // NDCI: floating algae, thickest in the shallows
      vec3 algae = mix(vec3(0.10, 0.62, 0.26), vec3(0.92, 0.80, 0.10), smoothstep(0.55, 0.9, n1));
      float a = smoothstep(0.34, 0.74, n1) * uIntensity * (0.35 + 0.65 * exp(-pathL * 1.6));
      sub = mix(sub, algae * (0.55 + 0.5 * max(n.y, 0.0)), a * 0.9);
    } else if (uMode > 1.5) {
      // NDTI: silt plumes, strongest near the shore
      vec3 silt = mix(vec3(0.62, 0.50, 0.32), vec3(0.40, 0.26, 0.12), n1);
      float m = clamp(exp(-pathL * 2.2) * 0.95 + n1 * 0.4 - 0.3, 0.0, 1.0) * 0.9;
      sub = mix(sub, silt, m);
    }

    // water next to the bank sits in its shadow
    sub *= 0.80 + 0.20 * smoothstep(0.0, 0.14, d);

    vec3 Lg = normalize(uGlitterDir);
    vec3 col = mix(sub, skyColor(R, Lg), fres);
    // sun glitter: a bright sparkling path on the ripples
    float gl = pow(max(dot(R, Lg), 0.0), 140.0) * 1.8 + pow(max(dot(R, Lg), 0.0), 600.0) * 3.0;
    col += gl * vec3(1.0, 0.95, 0.82) * (1.0 - uRain * 0.8);

    // faint equal-depth contour lines
    float q = d / uIso;
    float fw = max(fwidth(q), 0.0001);
    float line = 1.0 - smoothstep(0.0, 1.3, abs(fract(q - 0.5) - 0.5) / fw);
    col = mix(col, vec3(1.0), line * 0.14 * uContours);

    // shore foam + soft edge so the water blends into the wet bank
    float foam = smoothstep(0.024, 0.0, d) * (0.5 + 0.5 * vnoise(p * 15.0 + t * 0.5));
    col = mix(col, vec3(1.0), foam * 0.85);
    float alpha = 0.97 * smoothstep(0.0, 0.04, d);
    alpha = max(alpha, foam * 0.75);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Vertical cut face through the lake: ground strata + the water column
const CUT_VERT = /* glsl */ `
  varying vec3 vWPos;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWPos = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const CUT_FRAG = /* glsl */ `
  uniform float uProf[${NX + 1}];
  uniform float uLevel;
  uniform float uTime;
  varying vec3 vWPos;
  ${NOISE_GLSL}

  float ground(float x) {
    float f = clamp((x + ${(W / 2).toFixed(3)}) / ${W.toFixed(3)}, 0.0, 1.0) * ${NX.toFixed(1)};
    int i = int(floor(f));
    int j = min(i + 1, ${NX});
    return mix(uProf[i], uProf[j], f - float(i));
  }

  void main() {
    float gh = ground(vWPos.x);
    float y = vWPos.y;
    if (y > max(gh, uLevel)) discard;

    vec3 col;
    if (y > gh) {
      // water column: clear and bright at the surface, deep blue below
      float dpt = uLevel - y;
      float k = 1.0 - exp(-dpt * 3.0);
      col = mix(vec3(0.30, 0.72, 0.86), vec3(0.015, 0.09, 0.26), k);
      col += caustic(vec2(vWPos.x * 2.0, y * 3.0), uTime) * 0.10 * (1.0 - k);
      col = mix(col, vec3(1.0), smoothstep(0.02, 0.0, uLevel - y) * 0.85);
    } else {
      // ground: topsoil / sediment then soil strata
      float dd = gh - y;
      float band = 0.5 + 0.5 * sin(dd * 26.0 + vWPos.x * 0.6 + vnoise(vec2(vWPos.x * 1.5, dd * 6.0)) * 2.0);
      col = mix(vec3(0.43, 0.30, 0.17), vec3(0.35, 0.24, 0.13), band);
      col = mix(col, vec3(0.20, 0.13, 0.07), clamp(dd * 0.9, 0.0, 1.0));
      if (dd < 0.035) col = gh > 0.0 ? vec3(0.26, 0.45, 0.15) : vec3(0.62, 0.55, 0.40);
    }
    gl_FragColor = vec4(col, 1.0);
  }
`;

/* ======================= geometry helpers ======================= */

function buildGrid(terrain) {
  const heights = terrain.heights;
  const pos = new Float32Array((NX + 1) * (NZ + 1) * 3);
  const col = new Float32Array((NX + 1) * (NZ + 1) * 3);
  const c = new THREE.Color();
  const sand = new THREE.Color('#b9a97f');
  const silt = new THREE.Color('#6a5a40');
  for (let iz = 0; iz <= NZ; iz++) {
    for (let ix = 0; ix <= NX; ix++) {
      const i = iz * (NX + 1) + ix;
      const x = -W / 2 + (ix * W) / NX;
      const z = -D / 2 + (iz * D) / NZ;
      const h = heights[i];
      pos.set([x, h, z], i * 3);

      if (h < -0.001) {
        // lake bed sediment: sandy in the shallows, darker silt in the deep, with patches
        const patch = 0.88 + 0.24 * (0.5 + 0.5 * Math.sin(x * 2.3) * Math.cos(z * 2.9 + 1.3));
        c.copy(sand).lerp(silt, Math.min(1, -h / terrain.maxDepth)).multiplyScalar(patch);
      } else {
        const chk = (Math.floor(x + W / 2) + Math.floor(z + D / 2)) & 1;
        c.set(chk ? '#4c8230' : '#559037');
        c.multiplyScalar(0.92 + Math.min(0.3, h * 0.35));
        // wet, muddy strip along the shoreline and a darker foot of the bank
        const sh = terrain.locate(x, z).s;
        if (sh < 1.3) {
          const mud = Math.max(0, 1 - (sh - 1) / 0.07);
          c.lerp(new THREE.Color('#6b5a3a'), Math.min(1, mud));
          c.multiplyScalar(0.8 + 0.2 * Math.min(1, (sh - 1) / 0.3));
        }
      }
      col.set([c.r, c.g, c.b], i * 3);
    }
  }
  const idx = [];
  for (let iz = 0; iz < NZ; iz++) {
    for (let ix = 0; ix < NX; ix++) {
      const a = iz * (NX + 1) + ix;
      const b = a + 1;
      const d = a + NX + 1;
      const e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
  }
  return { pos, col, idx };
}

function buildWalls(heights) {
  const top = new THREE.Color('#6b4a2a');
  const bottom = new THREE.Color('#3b2815');
  const edges = [
    Array.from({ length: NX + 1 }, (_, ix) => [ix, 0]),
    Array.from({ length: NX + 1 }, (_, ix) => [ix, NZ]),
    Array.from({ length: NZ + 1 }, (_, iz) => [0, iz]),
    Array.from({ length: NZ + 1 }, (_, iz) => [NX, iz]),
  ];
  const pos = [];
  const col = [];
  const at = ([ix, iz]) => [-W / 2 + (ix * W) / NX, heights[iz * (NX + 1) + ix], -D / 2 + (iz * D) / NZ];
  const push = (p, c) => {
    pos.push(...p);
    col.push(c.r, c.g, c.b);
  };
  edges.forEach((edge) => {
    for (let i = 0; i < edge.length - 1; i++) {
      const a = at(edge[i]);
      const b = at(edge[i + 1]);
      const a0 = [a[0], BOTTOM, a[2]];
      const b0 = [b[0], BOTTOM, b[2]];
      push(a, top); push(a0, bottom); push(b, top);
      push(b, top); push(a0, bottom); push(b0, bottom);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * Interactive 3D terrain + water for one lake.
 *
 * Props
 *  terrain     result of makeTerrain(lakeId)
 *  mode        'water' | 'ndci' | 'ndti'      surface overlay
 *  level       water level in scene units (0 = FRL)
 *  layers      { boundary, structures, samples, cutaway }  booleans
 *  view        'oblique' | 'top'
 *  ndci        number, drives algae intensity
 *  onAzimuth   (radians) => void              camera orbit (for the compass)
 *  onProbe     ({ x, y, depthM } | null) => void   depth under the mouse pointer
 *
 * Ref methods: rotate(deg), zoom(factor), reset()
 */
const LakeScene3D = forwardRef(function LakeScene3D(
  { terrain, mode = 'water', level = 0, layers, view = 'oblique', ndci = 0.15, rain = 0, onAzimuth, onProbe },
  ref
) {
  const mountRef = useRef(null);
  const stateRef = useRef(null);
  const propsRef = useRef({});
  propsRef.current = { mode, level, layers, view, ndci, rain, onAzimuth, onProbe };

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return undefined;
    const P = propsRef.current;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.localClippingEnabled = true;
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block;touch-action:none;outline:none';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
    const target = new THREE.Vector3(0, -0.2, 0);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 7;
    controls.maxDistance = 40;
    controls.maxPolarAngle = 1.45;
    controls.minPolarAngle = 0.05;

    const setCamera = (v) => {
      camera.position.setFromSpherical(new THREE.Spherical(v.radius, v.polar, v.azimuth)).add(target);
      camera.lookAt(target);
    };
    setCamera(desiredView(P));
    controls.update();

    /* lights */
    scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x2a3a22, 0.9));
    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.position.copy(SUN);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 });
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    scene.add(sun);

    /* shared uniforms (terrain + water read the same objects) */
    const uni = {
      uLevel: { value: P.level },
      uTime: { value: 0 },
      uMode: { value: MODE_ID[P.mode] ?? 0 },
      uIntensity: { value: Math.min(1, Math.max(0.25, P.ndci * 2.6)) },
      uRain: { value: P.rain || 0 },
    };
    // cutaway: everything in front of the plane z = lake centre is removed
    const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1000);
    const clip = [clipPlane];

    /* terrain top, with underwater lighting injected */
    const { pos, col, idx } = buildGrid(terrain);
    const tGeo = new THREE.BufferGeometry();
    tGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    tGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    tGeo.setIndex(idx);
    tGeo.computeVertexNormals();
    const tMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.95,
      metalness: 0,
      clippingPlanes: clip,
    });
    tMat.onBeforeCompile = (shader) => {
      shader.uniforms.uLevel = uni.uLevel;
      shader.uniforms.uTime = uni.uTime;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>\nvarying vec3 vWPos;\nuniform float uLevel;\nuniform float uTime;\n${NOISE_GLSL}`
        )
        .replace('#include <color_fragment>', `#include <color_fragment>\n${UNDERWATER_GLSL}`);
    };
    const terrainMesh = new THREE.Mesh(tGeo, tMat);
    terrainMesh.receiveShadow = true;
    terrainMesh.castShadow = true;
    scene.add(terrainMesh);

    /* side walls + base plate */
    const wMat = new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 1, side: THREE.DoubleSide, clippingPlanes: clip,
    });
    scene.add(new THREE.Mesh(buildWalls(terrain.heights), wMat));
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x2a1c10, side: THREE.DoubleSide, clippingPlanes: clip });
    const base = new THREE.Mesh(new THREE.PlaneGeometry(W, D), baseMat);
    base.rotation.x = Math.PI / 2;
    base.position.y = BOTTOM;
    scene.add(base);

    /* soft shadow under the block so it sits in the scene instead of floating */
    {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 256;
      const g2 = cv.getContext('2d');
      const grad = g2.createRadialGradient(128, 128, 20, 128, 128, 128);
      grad.addColorStop(0, 'rgba(0,0,0,0.6)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g2.fillStyle = grad;
      g2.fillRect(0, 0, 256, 256);
      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(W * 1.55, D * 1.75),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false })
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = BOTTOM - 0.02;
      shadow.renderOrder = -1;
      scene.add(shadow);
    }

    /* water surface */
    const wtGeo = new THREE.BufferGeometry();
    wtGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    wtGeo.setAttribute('aH', new THREE.BufferAttribute(new Float32Array(terrain.heights), 1));
    wtGeo.setIndex(idx);
    // the lake bed as a float texture, so the water shader can ray-march into it
    const heightTex = new THREE.DataTexture(new Float32Array(terrain.heights), NX + 1, NZ + 1, THREE.RedFormat, THREE.FloatType);
    heightTex.minFilter = THREE.NearestFilter;
    heightTex.magFilter = THREE.NearestFilter;
    heightTex.generateMipmaps = false;
    heightTex.needsUpdate = true;
    const wtMat = new THREE.ShaderMaterial({
      vertexShader: WATER_VERT,
      fragmentShader: WATER_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        ...uni,
        uIso: { value: terrain.terraceH },
        uCut: { value: 0 },
        uCutZ: { value: terrain.cz },
        uSunDir: { value: SUN.clone().normalize() },
        uHeights: { value: heightTex },
        uMinH: { value: terrain.minH },
        uMaxBed: { value: terrain.maxDepth },
        uRain: uni.uRain,
        uContours: { value: 0 },
        uGlitterDir: { value: new THREE.Vector3(-6, 7, -9).normalize() },
      },
    });
    const water = new THREE.Mesh(wtGeo, wtMat);
    water.frustumCulled = false;
    water.renderOrder = 2;
    scene.add(water);

    /* cutaway face through the lake centre */
    const prof = new Float32Array(NX + 1);
    for (let ix = 0; ix <= NX; ix++) prof[ix] = terrain.heightAt(-W / 2 + (ix * W) / NX, terrain.cz);
    const capTop = 0.55;
    const capGeo = new THREE.PlaneGeometry(W, capTop - BOTTOM);
    const capMat = new THREE.ShaderMaterial({
      vertexShader: CUT_VERT,
      fragmentShader: CUT_FRAG,
      side: THREE.DoubleSide,
      uniforms: { uProf: { value: prof }, uLevel: uni.uLevel, uTime: uni.uTime },
    });
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(0, (capTop + BOTTOM) / 2, terrain.cz);
    cap.visible = false;
    scene.add(cap);

    /* boundary + buffer lines */
    const lineGroup = new THREE.Group();
    const toLine = (pts, material, lift) => {
      const v = pts.map(([x, z]) => new THREE.Vector3(x, terrain.heightAt(x, z) + lift, z));
      const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(v), material);
      if (material.isLineDashedMaterial) line.computeLineDistances();
      return line;
    };
    lineGroup.add(toLine(shorelinePoints(terrain, 1.0), new THREE.LineBasicMaterial({ color: 0xffffff, clippingPlanes: clip }), 0.05));
    lineGroup.add(
      toLine(
        shorelinePoints(terrain, 1.2),
        new THREE.LineDashedMaterial({ color: 0xfacc15, dashSize: 0.28, gapSize: 0.2, clippingPlanes: clip }),
        0.05
      )
    );
    scene.add(lineGroup);

    /* suspected structures */
    const structGroup = new THREE.Group();
    const rand = rng(hash(terrain.id + ':structures'));
    const count = 2 + (hash(terrain.id) % 2);
    const boxGeo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    const boxMat = new THREE.MeshStandardMaterial({ color: 0xe03a3a, roughness: 0.5, clippingPlanes: clip });
    for (let i = 0; i < count; i++) {
      const th = rand() * Math.PI * 2;
      const [x, z] = pointAt(terrain, 1.1 + rand() * 0.18, th);
      const box = new THREE.Mesh(boxGeo, boxMat);
      box.position.set(x, terrain.heightAt(x, z) + 0.25, z);
      box.rotation.y = rand() * 1.5;
      box.castShadow = true;
      structGroup.add(box);
    }
    scene.add(structGroup);

    /* MPCB sample points on the water surface */
    const sampleGroup = new THREE.Group();
    const discGeo = new THREE.CircleGeometry(0.16, 24);
    const ringGeo = new THREE.RingGeometry(0.16, 0.23, 24);
    const discMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, clippingPlanes: clip });
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x111111, side: THREE.DoubleSide, clippingPlanes: clip });
    const srand = rng(hash(terrain.id + ':samples'));
    for (let i = 0; i < 3; i++) {
      const [x, z] = pointAt(terrain, 0.2 + srand() * 0.45, srand() * Math.PI * 2);
      const g = new THREE.Group();
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.z = -0.001;
      g.add(ring, new THREE.Mesh(discGeo, discMat));
      g.rotation.x = -Math.PI / 2;
      g.position.set(x, 0, z);
      sampleGroup.add(g);
    }
    scene.add(sampleGroup);

    /* staff gauge standing in the lake: striped pole, 1 stripe = 1 m, shows the water level */
    const gaugeGroup = new THREE.Group();
    {
      const cv = document.createElement('canvas');
      cv.width = 8;
      cv.height = 64;
      const g2 = cv.getContext('2d');
      g2.fillStyle = '#f8fafc';
      g2.fillRect(0, 0, 8, 32);
      g2.fillStyle = '#dc2626';
      g2.fillRect(0, 32, 8, 32);
      const tex = new THREE.CanvasTexture(cv);
      tex.wrapT = THREE.RepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      const [gx, gz] = pointAt(terrain, 0.5, 0.3 + rng(hash(terrain.id + ':gauge'))() * 5);
      const gh = terrain.heightAt(gx, gz);
      const top = 0.55;
      const len = top - gh;
      tex.repeat.set(1, len / (2 / M_PER_UNIT));
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, len, 12),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, clippingPlanes: clip })
      );
      pole.position.set(gx, gh + len / 2, gz);
      pole.castShadow = true;
      const capMesh = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 8), new THREE.MeshStandardMaterial({ color: 0xf8fafc, clippingPlanes: clip }));
      capMesh.position.set(gx, top, gz);
      gaugeGroup.add(pole, capMesh);
    }
    scene.add(gaugeGroup);

    /* rain streaks (only visible while it rains) */
    const DROPS = 700;
    const rainPos = new Float32Array(DROPS * 6);
    const rainBase = new Float32Array(DROPS * 3);
    const rr = rng(hash(terrain.id + ':rain'));
    for (let i = 0; i < DROPS; i++) {
      rainBase[i * 3] = (rr() - 0.5) * W;
      rainBase[i * 3 + 1] = rr() * 5;
      rainBase[i * 3 + 2] = (rr() - 0.5) * D;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainLines = new THREE.LineSegments(
      rainGeo,
      new THREE.LineBasicMaterial({ color: 0xc4dcff, transparent: true, opacity: 0.45, clippingPlanes: clip })
    );
    rainLines.frustumCulled = false;
    rainLines.visible = false;
    scene.add(rainLines);
    const stepRain = (dt) => {
      for (let i = 0; i < DROPS; i++) {
        let y = rainBase[i * 3 + 1] - dt * 9;
        if (y < 0) y += 5;
        rainBase[i * 3 + 1] = y;
        const x = rainBase[i * 3];
        const z = rainBase[i * 3 + 2];
        rainPos.set([x, y, z, x + 0.05, y + 0.38, z + 0.02], i * 6);
      }
      rainGeo.attributes.position.needsUpdate = true;
    };

    /* depth probe marker */
    const probeMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.14, 0.2, 32),
      new THREE.MeshBasicMaterial({ color: 0x67e8f9, side: THREE.DoubleSide, depthTest: false, transparent: true })
    );
    probeMesh.rotation.x = -Math.PI / 2;
    probeMesh.renderOrder = 5;
    probeMesh.visible = false;
    scene.add(probeMesh);

    /* camera tween */
    let tween = null;
    const currentView = () => {
      const sp = new THREE.Spherical().setFromVector3(camera.position.clone().sub(target));
      return { radius: sp.radius, polar: sp.phi, azimuth: sp.theta };
    };
    const goTo = (to, ms = 600) => {
      tween = { from: currentView(), to, t0: performance.now(), ms };
    };
    const stepTween = () => {
      if (!tween) return;
      const k = Math.min(1, (performance.now() - tween.t0) / tween.ms);
      const e = k * k * (3 - 2 * k);
      const { from, to } = tween;
      setCamera({
        radius: from.radius + (to.radius - from.radius) * e,
        polar: from.polar + (to.polar - from.polar) * e,
        azimuth: from.azimuth + (to.azimuth - from.azimuth) * e,
      });
      if (k >= 1) tween = null;
    };

    controls.addEventListener('change', () => {
      propsRef.current.onAzimuth?.(controls.getAzimuthalAngle());
    });
    propsRef.current.onAzimuth?.(controls.getAzimuthalAngle());

    /* depth probe: hover the water to read its depth */
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const hit = new THREE.Vector3();
    let dragging = false;
    const clearProbe = () => {
      probeMesh.visible = false;
      propsRef.current.onProbe?.(null);
    };
    const onMove = (ev) => {
      if (dragging) return;
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const lvl = propsRef.current.level;
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -lvl);
      if (!ray.ray.intersectPlane(plane, hit)) return clearProbe();
      const cut = propsRef.current.layers?.cutaway;
      if (Math.abs(hit.x) > W / 2 || Math.abs(hit.z) > D / 2 || (cut && hit.z > terrain.cz)) return clearProbe();
      const depth = lvl - terrain.heightAt(hit.x, hit.z);
      if (depth <= 0.004) return clearProbe();
      probeMesh.position.set(hit.x, lvl + 0.03, hit.z);
      probeMesh.visible = true;
      propsRef.current.onProbe?.({ x: ev.clientX - rect.left, y: ev.clientY - rect.top, depthM: depth * M_PER_UNIT });
    };
    const onDown = () => {
      dragging = true;
      clearProbe();
    };
    const onUp = () => {
      dragging = false;
    };
    const dom = renderer.domElement;
    dom.addEventListener('pointermove', onMove);
    dom.addEventListener('pointerleave', clearProbe);
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);

    /* resize + render loop */
    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      // setSize() clears the canvas, so redraw now to avoid a blank frame (blink)
      renderer.render(scene, camera);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      stepTween();
      const nowS = performance.now() / 1000;
      const dt = Math.min(0.05, nowS - uni.uTime.value || 0.016);
      uni.uTime.value = nowS;
      if (rainLines.visible) stepRain(dt);
      controls.update();
      renderer.render(scene, camera);
    };
    loop();

    stateRef.current = {
      uni, wtMat, clipPlane, cap, lineGroup, structGroup, sampleGroup, gaugeGroup, probeMesh, rainLines, cz: terrain.cz,
      goTo, currentView, viewKey: `${P.view}|${!!P.layers?.cutaway}`,
    };
    applyProps(stateRef.current, propsRef.current);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      dom.removeEventListener('pointermove', onMove);
      dom.removeEventListener('pointerleave', clearProbe);
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      controls.dispose();
      heightTex.dispose();
      scene.traverse((o) => {
        o.geometry?.dispose?.();
        const m = o.material;
        if (Array.isArray(m)) m.forEach((x) => x.dispose());
        else m?.dispose?.();
      });
      renderer.dispose();
      renderer.forceContextLoss?.();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
      stateRef.current = null;
    };
  }, [terrain]);

  useEffect(() => {
    if (stateRef.current) applyProps(stateRef.current, { mode, level, layers, view, ndci, rain });
  }, [mode, level, layers, view, ndci, rain]);

  useImperativeHandle(ref, () => ({
    rotate(deg) {
      const s = stateRef.current;
      if (!s) return;
      const v = s.currentView();
      s.goTo({ ...v, azimuth: v.azimuth + (deg * Math.PI) / 180 }, 450);
    },
    zoom(factor) {
      const s = stateRef.current;
      if (!s) return;
      const v = s.currentView();
      s.goTo({ ...v, radius: Math.min(40, Math.max(7, v.radius * factor)) }, 300);
    },
    reset() {
      const s = stateRef.current;
      if (!s) return;
      s.goTo(desiredView(propsRef.current), 600);
    },
  }));

  return <div ref={mountRef} className="absolute inset-0" />;
});

function applyProps(s, p) {
  s.uni.uLevel.value = p.level;
  s.uni.uMode.value = MODE_ID[p.mode] ?? 0;
  s.uni.uIntensity.value = Math.min(1, Math.max(0.25, p.ndci * 2.6));
  s.uni.uRain.value = p.rain || 0;
  s.rainLines.visible = (p.rain || 0) > 0.01;
  s.sampleGroup.position.y = p.level + 0.035;
  if (p.layers) {
    s.lineGroup.visible = !!p.layers.boundary;
    s.structGroup.visible = !!p.layers.structures;
    s.sampleGroup.visible = !!p.layers.samples;
    s.gaugeGroup.visible = !!p.layers.samples;
    const cut = !!p.layers.cutaway;
    s.clipPlane.constant = cut ? s.cz : 1000;
    s.cap.visible = cut;
    s.wtMat.uniforms.uCut.value = cut ? 1 : 0;
    s.wtMat.uniforms.uContours.value = p.layers.contours ? 1 : 0;
  }
  const key = `${p.view}|${!!p.layers?.cutaway}`;
  if (key !== s.viewKey) {
    s.viewKey = key;
    s.goTo(desiredView(p), 800);
  }
}

export default LakeScene3D;