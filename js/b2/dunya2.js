// Yedi Kanat v3 · Bölüm 2 · B2-P1 Dünya: altı durağın prosedürel ana yapıları (yer tutucu; K2 modelleri gelince değişir), kapılar G1-G5
// (rüzgâr seli perdesi + yol parametresiyle halka kilidi: içeri giriş durur, çıkış serbest, sersem yok, yumuşak geri itme), gök/ışık
// karışımı (gün saati duraktan durağa ilerler) ve B2 haritası. Her yapı birleşik tek geometri (köşe rengi): yapı başına 1-2 çizim.
// Dini çağrışım denetimi (TASARIM §2.3): kemerler süssüz yarım daire, kubbe/kule/niş/sembol yok; Meclis Taşları yatık, yassı (≤ 1,2 m), geniş (≥ 3 m).
import * as THREE from 'three';
import { rastgele } from '../dunya.js';
import { YOL, zemin, yolBilgi, normal, duvarNoktasi, DUVAR } from './kanyon.js';
import { BIYOM2, agirlik2, karisim, karisimSayi, karisimYon } from './biyom2.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// yol parametresi (parça + oran): kapı kilidi ve harita için
export const yolS = (x, z) => { const b = yolBilgi(x, z); return b.i + b.u; };
export function yolNokta(s) {
  const i = Math.max(0, Math.min(YOL.length - 2, Math.floor(s))), u = Math.max(0, Math.min(1, s - i)), a = YOL[i], b = YOL[i + 1], e = u * u * (3 - 2 * u);
  return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, y: a[2] + (b[2] - a[2]) * e, w: a[3] + (b[3] - a[3]) * e, tx: (b[0] - a[0]), tz: (b[1] - a[1]) };
}
// kapılar (TASARIM §2.4): G1 baştan açık; G2 Bursa katılınca, G3 Kelime Kapısı, G4 Kızıl Şahin, G5 Sarıgaga (B2-P2..P5 açar)
export const KAPILAR = [
  { ad: 'G1', s: 2.0, acik: true }, { ad: 'G2', s: 3.55 }, { ad: 'G3', s: 4.5 }, { ad: 'G4', s: 5.5 }, { ad: 'G5', s: 6.5 },
];
export const DURAKLAR = BIYOM2.map((b, i) => ({ ad: b.ad, i, x: b.x, z: b.z, r: b.r, s: [1, 3, 4, 5, 6, 7][i] }));

// --- köşe renkli birleşik geometri ---
function birlestir(L) {     // L: [{ g, m: Matrix4, c: Color, kir: 0..1 }]
  let n = 0; const G = L.map(o => { const g = (o.g.index ? o.g.toNonIndexed() : o.g.clone()).applyMatrix4(o.m); g.computeVertexNormals(); n += g.attributes.position.count; return g; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), r = rastgele(91); let k = 0;
  G.forEach((g, j) => { const c = L[j].c, kir = L[j].kir ?? 0.08, P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++, k++) { pos.set([P.getX(i), P.getY(i), P.getZ(i)], k * 3); nor.set([N.getX(i), N.getY(i), N.getZ(i)], k * 3);
      const f = 1 - kir + 2 * kir * r(), alt = N.getY(i) < -0.3 ? 0.72 : 1; col.set([c.r * f * alt, c.g * f * alt, c.b * f * alt], k * 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeBoundingSphere(); return g;
}
const mat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, flatShading: true });
const M4 = (p, q, s) => new THREE.Matrix4().compose(p, q, s);
const Qy = a => new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), a);
const Qe = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
function gurultu(g, a, tohum) { const r = rastgele(tohum), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const s = 1 + a * (r() - 0.5); P.setXYZ(i, P.getX(i) * s, P.getY(i), P.getZ(i) * s); } return g; }

export function yapilarKur(d, { tel, kayaGeo, ardic, meclisYeni }) {
  const Y = { carpan: [] }, mesh = (ad, g, golge = true) => { const m = new THREE.Mesh(g, mat()); m.name = ad; m.castShadow = golge && !tel; m.receiveShadow = true; d.S.add(m); return m; };
  const A = i => BIYOM2[i].arazi;
  // D2 Islık Kayaları: kanyon tabanında, duvar dibine yakın delikli sütunlar (oyuklar ayrı tek çizim)
  { const L = [], delik = [], r = rastgele(23);
    for (let k = 0; k < 13; k++) { const s = 2.15 + 1.3 * k / 12, p = yolNokta(s), L0 = Math.hypot(p.tx, p.tz), nx = -p.tz / L0, nz = p.tx / L0, yan = (k % 2 ? 1 : -1) * (p.w - 5 - 4 * r());
      const x = p.x + nx * yan, z = p.z + nz * yan, y = zemin(x, z) - 1, h = 18 + 24 * r(), ra = 2.4 + 2.2 * r();
      const g = gurultu(new THREE.CylinderGeometry(ra * 0.75, ra, h, 9, 6), 0.35, 40 + k); g.translate(0, h / 2, 0);
      L.push({ g, m: M4(V3(x, y, z), Qy(r() * 6), V3(1, 1, 1)), c: (k % 3 ? A(1).duvar1 : A(1).duvar2), kir: 0.12 }); Y.carpan.push({ x, z, r: ra, y0: y, y1: y + h });
      for (let j = 0; j < 3; j++) delik.push({ x, z, y: y + h * (0.3 + 0.55 * r()), a: r() * 6.28, ra: ra * 0.85, b: 0.6 + 0.6 * r() }); }
    Y.islik = mesh('b2_islik', birlestir(L)); Y.islikDelik = delik;
    const dg = new THREE.CircleGeometry(1, 10), dm = new THREE.MeshBasicMaterial({ color: 0x3a1a0c }), im = new THREE.InstancedMesh(dg, dm, delik.length), M = new THREE.Matrix4(), z1 = V3(0, 0, 1);
    delik.forEach((o, i) => { const n = V3(Math.cos(o.a), 0, Math.sin(o.a)), p = V3(o.x + n.x * (o.ra + 0.05), o.y, o.z + n.z * (o.ra + 0.05)); M.compose(p, new THREE.Quaternion().setFromUnitVectors(z1, n), V3(o.b, o.b * 1.3, 1)); im.setMatrixAt(i, M); });
    im.name = 'b2_islik_delik'; d.S.add(im); }
  // D3 Üç Kemer: kayaya oyulmuş sade cephe (yarım daire kemerler, düz üst), amfinin batı duvarına gömülü
  { const B = BIYOM2[2], w = duvarNoktasi(B.x, B.z, Math.PI * 0.92, zemin(B.x, B.z) + 14) || V3(B.x - 90, 60, B.z), n = normal(w.x, w.z); n.y = 0; n.normalize();
    const sh = new THREE.Shape(); sh.moveTo(-28, -3); sh.lineTo(28, -3); sh.lineTo(28, 30); sh.lineTo(-28, 30); sh.lineTo(-28, -3);     // alt kenar kemerlerin altında (üçgenleme temiz)
    for (const cx of [-17, 0, 17]) { const h = new THREE.Path(); h.moveTo(cx - 6, 0); h.lineTo(cx - 6, 12); h.absarc(cx, 12, 6, Math.PI, 0, true); h.lineTo(cx + 6, 0); h.lineTo(cx - 6, 0); sh.holes.push(h); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: 36, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -36);     // derin: cephe kayaya gömülü okunur (duvardan kopuk durmaz)
    const ic = new THREE.BoxGeometry(56, 30, 1); ic.translate(0, 15, -9);     // kemerlerin arkası: koyu oyuk
    const yaw = Math.atan2(n.x, n.z), gy = zemin(w.x + n.x * 4, w.z + n.z * 4) - 1.5, P = V3(w.x + n.x * 4, gy, w.z + n.z * 4);
    const L = [{ g, m: M4(P, Qy(yaw), V3(1, 1, 1)), c: B.arazi.duvar2.clone().lerp(B.arazi.duvar1, 0.4), kir: 0.06 }, { g: ic, m: M4(P, Qy(yaw), V3(1, 1, 1)), c: new THREE.Color(0x5a4630), kir: 0.05 }];
    for (const cx of [-17, 0, 17]) for (let j = -2; j <= 2; j++) { const t = new THREE.BoxGeometry(2.1, 2.1, 1.2); t.translate(cx + j * 2.4, 21.5, 0.4); L.push({ g: t, m: M4(P, Qy(yaw), V3(1, 1, 1)), c: B.arazi.cizgi, kir: 0.04 }); }     // harf taşları (harfler B2-P3)
    Y.kemer = mesh('b2_kemer', birlestir(L)); Y.kemerPoz = P.clone(); Y.kemerYon = n.clone(); }
  // D4 Taş Yaprak: eğik, kalın, geniş şist levhalar yelpaze gibi (dik dar levha yok); ortada şahin tüneği
  { const B = BIYOM2[3], r = rastgele(44), L = [], px = B.x + 10, pz = B.z + 15, py = zemin(px, pz) - 1;
    for (let k = 0; k < 9; k++) { const a = -1.1 + 2.2 * k / 8, h = 14 + 20 * Math.cos(a * 0.9) + 5 * r(), w = 20 + 5 * r();     // TASARIM §2.3: 8-25 m yüksek (eğikken), kalın, geniş
      const g = new THREE.BoxGeometry(w, h, 1.4, 3, 3, 1); g.translate(0, h / 2, 0);
      L.push({ g, m: M4(V3(px + Math.sin(a) * 15, py, pz + Math.cos(a) * 15), Qe(-0.5 - 0.15 * r(), a, 0), V3(1, 1, 1)), c: k % 2 ? B.arazi.duvar1 : B.arazi.duvar2, kir: 0.1 }); }
    const tun = new THREE.CylinderGeometry(1.6, 3, 4, 7); tun.translate(0, 2, 0); L.push({ g: tun, m: M4(V3(px, py + 30, pz + 7), Qy(0), V3(1, 1, 1)), c: B.arazi.ust });
    Y.yaprak = mesh('b2_yaprak', birlestir(L)); Y.tunek = V3(px, py + 34.5, pz + 7); Y.carpan.push({ x: px, z: pz + 5, r: 10, y0: py, y1: py + 28 }); }
  // D5 Liken Basamakları: rüzgâraltı kaya terasları + ardıç
  { const B = BIYOM2[4], r = rastgele(55), L = [], w = duvarNoktasi(B.x, B.z, 0.25, zemin(B.x, B.z) + 6) || V3(B.x + 70, 0, B.z), n = normal(w.x, w.z); n.y = 0; n.normalize();
    const yaw = Math.atan2(n.x, n.z);
    for (let k = 0; k < 6; k++) { const g = new THREE.BoxGeometry(34 - k * 3, 3.2, 9, 2, 1, 1); const P = V3(w.x + n.x * (22 - k * 6), 0, w.z + n.z * (22 - k * 6)); P.y = zemin(P.x, P.z) + 1.4 + k * 0.6;
      L.push({ g: gurultu(g, 0.12, 60 + k), m: M4(P, Qy(yaw + 0.08 * (r() - 0.5)), V3(1, 1, 1)), c: k % 2 ? B.arazi.ust : B.arazi.duvar2, kir: 0.12 }); }
    Y.basamak = mesh('b2_basamak', birlestir(L));
    if (ardic) { const n0 = tel ? 10 : 18, im = new THREE.InstancedMesh(ardic.geo, ardic.mat.clone(), n0), M = new THREE.Matrix4(); im.material.color = new THREE.Color(0x6a8a6a); let c = 0;
      for (let k = 0; k < n0 * 4 && c < n0; k++) { const x = B.x - 80 + 160 * r(), z = B.z - 80 + 160 * r(), b = yolBilgi(x, z); if (b.d > b.w - 4 || b.i < 5) continue; const s = 5 + 4 * r();
        M.compose(V3(x, zemin(x, z) - 0.2, z), Qy(r() * 6), V3(s, s, s)); im.setMatrixAt(c++, M); }
      im.count = c; im.castShadow = !tel; im.name = 'b2_ardic'; d.S.add(im); Y.ardic = im; } }
  // D6 Meclis Taşları: düzlüğün ortasında doğal, yassı, alçak kaya halkası (yükseklik ≤ 1,2 m, genişlik ≥ 3 m)
  { const B = BIYOM2[5], r = rastgele(66), n0 = 14, g = kayaGeo ? kayaGeo.geo : new THREE.IcosahedronGeometry(0.5, 1);
    g.computeBoundingBox(); const s0 = g.boundingBox.getSize(V3()), M = new THREE.Matrix4(), im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: B.arazi.duvar2.clone().lerp(new THREE.Color(0x8c7a70), 0.5), roughness: 1, flatShading: true }), n0);
    // B2-P2 (P1 kusuru 'D6 uzakta seçilmiyor'): taşlar daha geniş (5-8 m, yükseklik yine ≤ 1,2 m), gün batımı kenar ışığında sıcak krem-şeftali
    // (menekşe zeminden ayrışır), halka iç içe iki sıra; zemin halkası arazi köşe renginde (kanyon.js). Eski görünüm: meclisYeni=false
    if (meclisYeni) { im.material.color = new THREE.Color(0xe8b48c); im.material.emissive = new THREE.Color(0x5a2a1a); im.material.emissiveIntensity = 0.35; }
    const olc = []; for (let k = 0; k < n0; k++) { const a = k / n0 * 6.283 + 0.2 * r(), R = (meclisYeni ? 24 : 22) + 3 * r(), x = B.x + Math.sin(a) * R, z = B.z + Math.cos(a) * R;
      const gx = meclisYeni ? 5.4 + 2.6 * r() : 3.4 + 2.4 * r(), gy = 0.8 + 0.4 * r(), gz = meclisYeni ? 3.6 + 1.8 * r() : 3 + 1.6 * r();
      M.compose(V3(x, zemin(x, z) - 0.15, z), Qy(meclisYeni ? a + Math.PI / 2 + 0.3 * (r() - 0.5) : a + 0.4 * r()), V3(gx / s0.x, gy / s0.y, gz / s0.z)); im.setMatrixAt(k, M); olc.push([+gx.toFixed(2), +gy.toFixed(2), +gz.toFixed(2)]); }
    im.castShadow = !tel; im.receiveShadow = true; im.name = 'b2_meclis'; d.S.add(im); Y.meclis = im; Y.meclisOlcu = olc; }
  return Y;
}

// --- kapılar: rüzgâr seli perdesi (kilitliyken görünür) ---
const SEL_V = 'varying vec2 vUv; varying float vD; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }';
const SEL_F = `uniform float uZaman, uAcik; varying vec2 vUv; varying float vD;
void main(){ float c = sin(vUv.x * 60.0 + uZaman * 9.0 + sin(vUv.y * 7.0) * 3.0) * 0.5 + 0.5; float c2 = sin(vUv.x * 23.0 - uZaman * 5.0 + vUv.y * 11.0) * 0.5 + 0.5;
  float kenar = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.92, 1.0, vUv.x)) * smoothstep(0.0, 0.05, vUv.y) * (1.0 - smoothstep(0.6, 1.0, vUv.y));
  float a = (0.16 + 0.34 * smoothstep(0.55, 0.95, c) + 0.18 * c2) * kenar * (1.0 - uAcik) * (1.0 - smoothstep(150.0, 260.0, vD));
  gl_FragColor = vec4(mix(vec3(0.93, 0.86, 0.74), vec3(1.0), c), a); }`;
export function kapilarKur(d) {
  for (const K of KAPILAR) { const p = yolNokta(K.s), L = Math.hypot(p.tx, p.tz), W = 2 * p.w + 60, H = DUVAR + 80;
    K.x = p.x; K.z = p.z; K.y = p.y; K.tx = p.tx / L; K.tz = p.tz / L; K.acik = !!K.acik;
    if (K.ad === 'G1') continue;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.ShaderMaterial({ vertexShader: SEL_V, fragmentShader: SEL_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
      uniforms: { uZaman: d.U.uZaman, uAcik: { value: K.acik ? 1 : 0 } } }));
    m.position.set(p.x, p.y + H / 2 - 6, p.z); m.rotation.y = Math.atan2(K.tx, K.tz); m.name = 'b2_kapi_' + K.ad; m.renderOrder = 8; d.S.add(m); K.m = m; m.visible = !K.acik; }
  return KAPILAR;
}
// kilit: kuşun yol parametresi kilitli kapıyı geçerse yumuşakça geri itilir (çıkış serbest, sersem yok). Dönüş: itilen kapı ya da null
export function kapiKilit(p, dt) {
  const s = yolS(p.poz.x, p.poz.z);
  for (const K of KAPILAR) { if (K.acik) continue;
    if (s > K.s - 0.01) { const fark = (s - (K.s - 0.01)) * Math.hypot(YOL[Math.min(YOL.length - 1, Math.floor(K.s) + 1)][0] - YOL[Math.floor(K.s)][0], YOL[Math.min(YOL.length - 1, Math.floor(K.s) + 1)][1] - YOL[Math.floor(K.s)][1]);
      const it = Math.min(fark + 0.5, 6 + 14 * dt); p.poz.x -= K.tx * it; p.poz.z -= K.tz * it;
      const geri = Math.atan2(-K.tx, -K.tz); let f = geri - p.yaw; f = Math.atan2(Math.sin(f), Math.cos(f)); p.yaw += f * Math.min(1, dt * 2.2); p.hiz = Math.min(p.hiz, 10);
      return K; } }
  return null;
}
export function kapiAc(ad, a = true) { const K = KAPILAR.find(k => k.ad === ad); if (!K) return false; K.acik = a; if (K.m) { K.m.visible = !a; K.m.material.uniforms.uAcik.value = a ? 1 : 0; } return true; }

// --- gök ve ışık karışımı (her kare, kamera konumunda) ---
const W = new Float32Array(BIYOM2.length), cS = new THREE.Color();
export function gokGuncelle(d, x, z, gunes) {
  agirlik2(x, z, W);
  karisim(W, 'gok', 'sis', cS); d.S.fog.color.copy(cS); d.S.background.copy(cS); d.S.fog.density = karisimSayi(W, 'sisY');
  const U = d.gok.kubbe.material.uniforms; U.uUfuk.value.copy(cS); karisim(W, 'gok', 'tepe', U.uTepe.value); karisim(W, 'gok', 'gunesR', U.uGunesR.value);
  karisimYon(W, gunes); U.uGunes.value.copy(gunes);
  karisim(W, 'gok', 'hemiU', d.hemi.color); karisim(W, 'gok', 'hemiA', d.hemi.groundColor); d.hemi.intensity = karisimSayi(W, 'hK');
  karisim(W, 'gok', 'gunes', d.gunes.color); d.gunes.intensity = karisimSayi(W, 'gK');
  for (const c of d.gok.grup.children) if (c !== d.gok.kubbe && c.material.uniforms && c.material.uniforms.uSis) { c.material.uniforms.uSis.value.copy(cS); c.material.uniforms.uTepe.value.copy(karisim(W, 'arazi', 'duvar2', c.material.uniforms.uTepe.value)).lerp(cS, 0.35); }
  return W;
}

// --- harita (M): yol, duraklar, kapılar, oyuncu, hedef; keşfedilmeyen durak sis lekesi ---
export function haritaCiz(cv, { ad, ziyaret, oyuncu, yaw, hedef, M }) {
  const s = Math.floor(Math.min(innerWidth - 40, innerHeight - 70, 900)); cv.width = cv.height = s; cv.style.width = cv.style.height = s + 'px';
  const g = cv.getContext('2d'), x0 = -360, x1 = 360, z0 = -220, z1 = 1380, sc = s / Math.max(x1 - x0, (z1 - z0)) * 0.98;
  const X = x => s / 2 - (x - (x0 + x1) / 2) * sc, Y = z => s / 2 - (z - (z0 + z1) / 2) * sc;     // kuzey (+z) yukarı, doğu (-x) sağda (B1 haritasıyla aynı)
  g.clearRect(0, 0, s, s); g.fillStyle = 'rgba(52,34,28,0.96)'; g.beginPath(); g.roundRect ? g.roundRect(0, 0, s, s, 18) : g.rect(0, 0, s, s); g.fill();
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [lw, c] of [[2.2, 'rgba(120,60,40,0.9)'], [1.6, 'rgba(214,176,128,0.95)']]) { g.strokeStyle = c; g.beginPath();
    for (let i = 0; i <= 140; i++) { const p = yolNokta(i / 140 * (YOL.length - 1)); g.lineWidth = Math.max(3, p.w * lw * sc); if (!i) g.moveTo(X(p.x), Y(p.z)); else g.lineTo(X(p.x), Y(p.z)); }
    g.stroke(); }
  g.textAlign = 'center'; g.font = `${Math.max(16, Math.round(s / 44))}px Georgia, serif`;
  for (const D of DURAKLAR) { const gor = ziyaret.includes(D.ad);
    if (!gor) { const gr = g.createRadialGradient(X(D.x), Y(D.z), 0, X(D.x), Y(D.z), D.r * 0.9 * sc); gr.addColorStop(0, 'rgba(236,228,214,0.9)'); gr.addColorStop(1, 'rgba(236,228,214,0)'); g.fillStyle = gr; g.beginPath(); g.arc(X(D.x), Y(D.z), D.r * 0.9 * sc, 0, 7); g.fill(); }
    g.fillStyle = gor ? '#f4ecdf' : 'rgba(60,44,36,0.85)'; g.fillText(M('dur_' + D.ad), X(D.x), Y(D.z) - 6); }
  for (const K of KAPILAR) { g.fillStyle = K.acik ? '#f1cf8f' : '#e8e2d6'; g.strokeStyle = '#2a1f0c'; g.lineWidth = 2; g.beginPath(); g.arc(X(K.x), Y(K.z), 7, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#f4ecdf'; g.fillText(K.ad + (K.acik ? '' : ' ✕'), X(K.x) + 26, Y(K.z) + 5); }
  if (hedef) { g.save(); g.translate(X(hedef.x), Y(hedef.z)); g.rotate(Math.PI / 4); g.fillStyle = '#f1cf8f'; g.strokeStyle = '#3a2c12'; g.lineWidth = 2; g.fillRect(-7, -7, 14, 14); g.strokeRect(-7, -7, 14, 14); g.restore(); }
  g.save(); g.translate(X(oyuncu.x), Y(oyuncu.z)); g.rotate(Math.PI - yaw); g.fillStyle = '#fff'; g.strokeStyle = '#1a1410'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, 12); g.lineTo(8, -8); g.lineTo(0, -3); g.lineTo(-8, -8); g.closePath(); g.fill(); g.stroke(); g.restore();
  g.fillStyle = '#f4ecdf'; g.textAlign = 'left'; g.fillText(ad, 14, Math.max(22, s / 26));
}
