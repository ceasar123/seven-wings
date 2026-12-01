// Yedi Kanat v3 · Bölüm 2 · B2-P2 Bursa Oynarı (TASARIM_v3_B2 §3.2): yer tutucu boyama (kus_ucan / telefonda kus_lod; K2 modeli B2-P8'de),
// HUD ikonu (çalışma anında çizilir, yeni dosya yok), taş yağmuru perdeleri (3 perde, yeşil dalga ritmi, telgraf tozu kuşun ÖNÜNDE),
// Bursa'nın hava akımı (rüzgâr çizgileri) ve D1 şahin korkutması (atmaca boyaması x1,3, vurulmaz, korku 3 = kaçar).
// Kural: kan ve ölüm yok (vurulan kuş sersemler, kanyon girişine döner); GLSL smoothstep kenarları her zaman edge0 < edge1.
import * as THREE from 'three';
import { yolNokta } from './dunya2.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------------- Bursa boyaması: siyah gövde, ak kanat ucu, ak kuyruk, boyun 'şal'ı mor-yeşil (hızda yanar) ----------------
// Model uzayı (kus_ucan / kus_lod): kanat x (±0,49), gövde z (baş +z), y yukarı. kanatYama'dan SONRA sarılır (onun yamasını korur).
export function bursaBoya(kus) {
  const U = { uSal: { value: 0 } };
  kus.yon.traverse(m => {
    if (!m.isMesh) return;
    const ob = m.material.onBeforeCompile;
    m.material.roughness = 0.85; m.material.metalness = 0;
    m.material.onBeforeCompile = sh => {
      ob(sh); sh.uniforms.uSal = U.uSal;
      // siyah tüyde ortak krem kenar ışığı griye boyuyordu: Bursa'da kenar ışığı soğuk ve yarı güçte (kuş yine kara siluet olmaz: dolgu albedo ile orantılı kalır)
      sh.fragmentShader = sh.fragmentShader.replace('reflectedLight.indirectDiffuse += vec3(0.95, 0.88, 0.72) * rim * 0.30;', 'reflectedLight.indirectDiffuse += vec3(0.55, 0.6, 0.75) * rim * 0.12;');
      sh.vertexShader = 'varying vec3 vBoya;\n' + sh.vertexShader.replace('#include <project_vertex>', 'vBoya = position;\n#include <project_vertex>');
      sh.fragmentShader = 'varying vec3 vBoya;\nuniform float uSal;\n' + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
      { float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
        float ax = abs(vBoya.x);
        float uc = smoothstep(0.27, 0.35, ax);
        float kuy = (1.0 - smoothstep(-0.24, -0.15, vBoya.z)) * (1.0 - smoothstep(0.09, 0.15, ax));
        float sal = smoothstep(0.07, 0.12, vBoya.z) * (1.0 - smoothstep(0.2, 0.26, vBoya.z)) * (1.0 - smoothstep(0.07, 0.12, ax));
        vec3 siyah = vec3(0.035, 0.033, 0.042) * (0.8 + 0.6 * lum);
        vec3 ak = vec3(0.93, 0.92, 0.9) * (0.8 + 0.3 * lum);
        float yon = 0.5 + 0.5 * sin(vBoya.x * 40.0 + vBoya.y * 30.0);
        vec3 salR = mix(vec3(0.34, 0.12, 0.5), vec3(0.08, 0.42, 0.26), yon);
        vec3 c = mix(siyah, ak, max(uc, kuy));
        c = mix(c, salR, sal * (0.55 + 0.45 * uSal));
        diffuseColor.rgb = c; }`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { float sal2 = smoothstep(0.07, 0.12, vBoya.z) * (1.0 - smoothstep(0.2, 0.26, vBoya.z)) * (1.0 - smoothstep(0.07, 0.12, abs(vBoya.x)));
        float yon2 = 0.5 + 0.5 * sin(vBoya.x * 40.0 + vBoya.y * 30.0);
        reflectedLight.indirectDiffuse += mix(vec3(0.5, 0.2, 0.8), vec3(0.15, 0.75, 0.45), yon2) * sal2 * (0.12 + 0.9 * uSal); }`);
    };
    m.material.customProgramCacheKey = () => 'kanat_dolgu_bursa';
    m.material.needsUpdate = true;
  });
  return U;
}

// HUD ikonu: siyah güvercin silueti, ak kanat ucu ve kuyruk, mor-yeşil boyun (yer tutucu; K2 portresi B2-P8'de assets/'e girer)
export function bursaIkon() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const bg = g.createRadialGradient(64, 54, 8, 64, 64, 80); bg.addColorStop(0, '#d8b48a'); bg.addColorStop(1, '#7a4630'); g.fillStyle = bg; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#16141a';
  g.beginPath(); g.moveTo(64, 30); g.bezierCurveTo(30, 40, 10, 52, 4, 66); g.bezierCurveTo(30, 62, 46, 66, 58, 72); g.lineTo(70, 72); g.bezierCurveTo(82, 66, 98, 62, 124, 66); g.bezierCurveTo(118, 52, 98, 40, 64, 30); g.fill();
  g.beginPath(); g.ellipse(64, 66, 10, 26, 0, 0, 7); g.fill();
  g.fillStyle = '#f2efe8'; g.beginPath(); g.moveTo(4, 66); g.lineTo(18, 58); g.lineTo(22, 64); g.closePath(); g.fill(); g.beginPath(); g.moveTo(124, 66); g.lineTo(110, 58); g.lineTo(106, 64); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(56, 90); g.lineTo(72, 90); g.lineTo(68, 112); g.lineTo(60, 112); g.closePath(); g.fill();
  const sg = g.createLinearGradient(56, 40, 72, 52); sg.addColorStop(0, '#7a3cae'); sg.addColorStop(1, '#2fa86a'); g.fillStyle = sg; g.beginPath(); g.ellipse(64, 46, 7, 6, 0, 0, 7); g.fill();
  g.fillStyle = '#16141a'; g.beginPath(); g.arc(64, 36, 6, 0, 7); g.fill();
  return c.toDataURL('image/jpeg', 0.85);
}

// ---------------- Taş yağmuru: 3 perde, tek Points çizimi ----------------
// Perde k, yol parametresi s_k'da kanyonu duvardan duvara keser. Periyot P; aralık (taşların durduğu, havanın açıldığı an) G sn;
// aralıktan 0,6 sn önce kayadan toz iner (telgraf). Aralıklar perdeden perdeye 0,434 sn kayar (18 m / 42 m/sn 'yeşil dalga': Bursa'nın çizgisi).
export const YAG = { s: [3.12, 3.18, 3.24], P: 4.2, kay: 0.434, telgraf: 0.6, kalin: 4 };     // perdeler 18 m arayla: tek Süper Hız (1,5 sn x 42 m/sn) üçünü birden geçer
const YAG_V = `attribute vec4 aV; uniform float uZaman; uniform vec3 uAcik; uniform vec3 uToz; uniform float uBoy; uniform float uOlcek;
varying float vA; varying float vTur;
void main(){
  float k = aV.x; float acik = k < 0.5 ? uAcik.x : (k < 1.5 ? uAcik.y : uAcik.z); float toz = k < 0.5 ? uToz.x : (k < 1.5 ? uToz.y : uToz.z);
  vec3 p = position; float tur = aV.w; float H = 70.0;
  float d = fract(aV.z + uZaman * (tur > 0.5 ? 0.12 : 0.55));
  p.y += H * (1.0 - d) - 8.0;
  vA = tur > 0.5 ? toz * (0.35 + 0.65 * smoothstep(0.0, 0.35, d)) : (1.0 - 0.92 * acik) * (0.55 + 0.45 * aV.y);
  vTur = tur;
  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uBoy * (tur > 0.5 ? 5.0 + 3.0 * aV.y : 0.35 + 0.4 * aV.y) * uOlcek / max(1.0, -mv.z), 1.5, tur > 0.5 ? 160.0 : 48.0);
}`;
const YAG_F = `varying float vA; varying float vTur;
void main(){ vec2 q = gl_PointCoord - 0.5; float r = length(q);
  float a = vTur > 0.5 ? (1.0 - smoothstep(0.1, 0.5, r)) * 0.55 : (1.0 - smoothstep(0.32, 0.5, r));
  vec3 c = vTur > 0.5 ? vec3(0.96, 0.84, 0.66) : vec3(0.36, 0.2, 0.12);
  if (a * vA < 0.02) discard; gl_FragColor = vec4(c, a * vA); }`;
export function yagmurKur(d, tel) {
  const N = tel ? 150 : 260, T = 26, n = 3 * (N + T), pos = new Float32Array(n * 3), av = new Float32Array(n * 4);
  const P = []; let k = 0, a = 1;
  const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  for (let j = 0; j < 3; j++) {
    const p = yolNokta(YAG.s[j]), L = Math.hypot(p.tx, p.tz), tx = p.tx / L, tz = p.tz / L, nx = -tz, nz = tx, w = p.w + 6;
    P.push({ k: j, s: YAG.s[j], x: p.x, z: p.z, y: p.y, tx, tz, w });
    for (let i = 0; i < N + T; i++, k++) { const tur = i >= N ? 1 : 0, u = (r() * 2 - 1) * w, ka = (r() * 2 - 1) * (tur ? 2.5 : YAG.kalin);
      pos.set([p.x + nx * u + tx * ka, p.y, p.z + nz * u + tz * ka], k * 3); av.set([j, r(), r(), tur], k * 4); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aV', new THREE.BufferAttribute(av, 4));
  g.boundingSphere = new THREE.Sphere(V3(P[1].x, P[1].y + 30, P[1].z), 140);
  const U = { uZaman: d.U.uZaman, uAcik: { value: V3() }, uToz: { value: V3() }, uBoy: { value: tel ? 1.3 : 1 }, uOlcek: { value: 700 } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: YAG_V, fragmentShader: YAG_F, uniforms: U, transparent: true, depthWrite: false, fog: false }));
  m.name = 'b2_yagmur'; m.frustumCulled = true; m.renderOrder = 6; d.S.add(m);
  return { m, U, P };
}
// perde k'nın evresi: f ∈ [0, P). Aralık açık: f < G. Telgraf: f ≥ P - 0,6
export const yagEvre = (t, k) => { const f = (t - k * YAG.kay) % YAG.P; return f < 0 ? f + YAG.P : f; };

// ---------------- Bursa'nın hava akımı: kuyruğun arkasında ince beyaz rüzgâr çizgileri (tek LineSegments) ----------------
export function akimKur(d) {
  const n = 10, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 2 * 3), 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xfaf6ee, transparent: true, opacity: 0.75, depthWrite: false, fog: true }));
  m.frustumCulled = false; m.name = 'b2_akim'; m.visible = false; d.S.add(m); return { m, n, iz: [] };
}
export function akimGuncelle(A, poz, f, t, gor) {
  A.m.visible = gor; if (!gor) return;
  const P = A.m.geometry.attributes.position, sg = V3(-f.z, 0, f.x);
  for (let i = 0; i < A.n; i++) { const a = 1.5 + (i * 1.37 + t * 9) % 12, u = Math.sin(i * 2.3) * (0.6 + a * 0.22), v = Math.cos(i * 1.7) * (0.4 + a * 0.12);
    const b = V3().copy(poz).addScaledVector(f, -a).addScaledVector(sg, u).add(V3(0, v, 0)), e = V3().copy(b).addScaledVector(f, -1.6 - a * 0.12);
    P.setXYZ(i * 2, b.x, b.y, b.z); P.setXYZ(i * 2 + 1, e.x, e.y, e.z); }
  P.needsUpdate = true;
}

// ---------------- Tüy bulutu (sersem anı): koyu gri/ak yavaş düşen noktalar, tek çizim ----------------
export function tuyBulutKur(d) {
  const n = 18, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xe8e2d8, size: 0.35, transparent: true, opacity: 0.9, depthWrite: false }));
  m.visible = false; m.frustumCulled = false; m.name = 'b2_tuy_bulut'; d.S.add(m); return { m, n, v: [], t: 0 };
}
export function tuyBulutAc(B, poz) { const P = B.m.geometry.attributes.position; B.v = []; B.t = 1.6; B.m.visible = true;
  for (let i = 0; i < B.n; i++) { P.setXYZ(i, poz.x, poz.y, poz.z); B.v.push(V3(Math.sin(i * 2.1) * 2.2, 1 + (i % 5) * 0.4, Math.cos(i * 1.3) * 2.2)); } P.needsUpdate = true; }
export function tuyBulutGuncelle(B, dt) { if (!B.m.visible) return; B.t -= dt; if (B.t <= 0) { B.m.visible = false; return; }
  const P = B.m.geometry.attributes.position; for (let i = 0; i < B.n; i++) { const v = B.v[i]; v.multiplyScalar(1 - dt * 1.5); v.y -= dt * 1.2; P.setXYZ(i, P.getX(i) + v.x * dt, P.getY(i) + v.y * dt, P.getZ(i) + v.z * dt); }
  P.needsUpdate = true; B.m.material.opacity = Math.min(0.9, B.t); }

// ---------------- Şahin gölgesi (pike telgrafı): kuşun önünde büyüyen koyu yumuşak leke, normal karışım ----------------
// şahin silueti (kanatlar açık, geniş kanat, parmak tüyler) + krem dış çizgi: koyu kızıl duvarın önünde de okunur
function golgeDoku() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  const yol = () => { g.beginPath(); g.moveTo(128, 34); g.bezierCurveTo(100, 40, 60, 30, 8, 52); g.lineTo(22, 58); g.lineTo(12, 64); g.lineTo(30, 66); g.lineTo(24, 74); g.bezierCurveTo(70, 70, 100, 68, 116, 72);
    g.lineTo(110, 104); g.lineTo(128, 98); g.lineTo(146, 104); g.lineTo(140, 72); g.bezierCurveTo(156, 68, 186, 70, 232, 74); g.lineTo(226, 66); g.lineTo(244, 64); g.lineTo(234, 58); g.lineTo(248, 52);
    g.bezierCurveTo(196, 30, 156, 40, 128, 34); g.closePath(); };
  g.filter = 'blur(2px)'; g.lineJoin = 'round'; yol(); g.lineWidth = 9; g.strokeStyle = 'rgba(250,236,210,0.85)'; g.stroke(); yol(); g.fillStyle = 'rgba(28,16,12,0.95)'; g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function golgeKur(d) {
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: golgeDoku(), color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false }));
  m.renderOrder = 7; m.visible = false; m.name = 'b2_sahin_golge'; d.S.add(m); return m;
}
