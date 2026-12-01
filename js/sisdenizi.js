// Yedi Kanat v3 · Ç2 sis denizi ve geçiş kapıları (TASARIM_CESITLILIK.md 2.2, 2.4).
// Sis denizi: göl ortasındaki İç Göl'ü örten süt rengi sis. Tek InstancedMesh (kameraya dönük yassı yumak, 1 çizim çağrısı),
// kameraya yakın yumak saydamlaşır (içinden uçarken ekran beyaza boğulmaz). Yüzen adalar sisin üstünde kalır.
// Açılma (kapı F): iki ara boss uzaklaşmış (Reis kaçış/bitti, Gölge kaçış/bitti) ve oyuncu Fırtına heykeline/taşına konmuş:
// sis 6 sn'de aşağı akar ve söner, 'sis_denizi_cekildi' olayı bir kez yayılır. Kayıttan yüklemede iki boss bitmişse açık başlar.
// Kapılar (görsel, kilitsiz; kilitler Ç3): A kanyon kapısı (Şafak→Söğüt, iki tüf kulesi), D sis duvarı (Sazlık→Şelale; Gölge kaçınca çekilir),
// E rüzgâr boğazı (Şelale→Fırtına, iki kırık kaya kanadı). Kayalar tek birleşik geometri (1-2 çağrı).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rastgele } from './dunya.js';
import { yukseklik } from './vadi.js';

export const SIS_DENIZ = { x: 10, z: 50, r: 110, ust: 22 };   // köprü altı tüyü (170, 30) dışarıda kalır
// P7 düzeltme: yakından yuvarlak leke gibi okunan yumak kenarı. Kenar artık iki katmanlı gürültüyle kırılır (yumak başına ayrı faz),
// denizin dış halkasındaki yumaklar inceltilir ve saydamlaşır (kıyıda yumuşak geçiş), kameraya yakın yumak daha erken söner.
const V = `uniform float uZaman, uAcik, uIn, uR; uniform vec2 uMerkez; attribute float aFaz; varying vec2 vUv; varying float vA, vF, vY;
void main(){ vUv = uv; vF = aFaz; vec3 m = vec3(instanceMatrix[3]); float sx = length(instanceMatrix[0].xyz), sy = length(instanceMatrix[1].xyz);
  m.x += sin(uZaman*0.05 + aFaz*6.0) * 6.0; m.z += cos(uZaman*0.04 + aFaz*4.0) * 6.0; m.y -= uAcik * 26.0;
  float kenar = uR > 0.0 ? (1.0 - smoothstep(0.62, 1.0, length(m.xz - uMerkez) / uR)) : 1.0;
  vY = m.y + position.y * sy * (0.75 + 0.25 * kenar);                       // yaklaşık dünya yüksekliği (yumak kameraya dönük)
  vec4 mv = modelViewMatrix * vec4(m, 1.0); mv.xy += position.xy * vec2(sx, sy) * (0.75 + 0.25 * kenar);
  float uz = -mv.z; vA = smoothstep(uIn, uIn + 60.0, uz) * (1.0 - smoothstep(1300.0, 1700.0, uz)) * (1.0 - uAcik) * (0.35 + 0.65 * kenar);
  gl_Position = projectionMatrix * mv; }`;
const F = `uniform vec3 uRenk; uniform float uOpak, uZaman, uAcik; varying vec2 vUv; varying float vA, vF, vY;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
void main(){ vec2 q = vUv - 0.5; vec2 o = vec2(vF * 17.0, vF * 31.0);
  float w = n(vUv * 3.0 + o + uZaman * 0.015) - 0.5, w2 = n(vUv * 7.0 - o - uZaman * 0.02) - 0.5;
  float d = length(q * vec2(1.0, 1.6)) + w * 0.26 + w2 * 0.1;                 // kırık kenar: daire değil, bulut
  float b = n(vUv * 4.0 + o + uZaman * 0.02) * 0.6 + n(vUv * 9.0 - uZaman * 0.03) * 0.4;
  float a = (1.0 - smoothstep(0.06, 0.5, d)) * smoothstep(0.0, 0.25, 0.5 - abs(q.x)) * (0.5 + 0.5 * b) * uOpak * vA * smoothstep(-1.0, 6.0, vY + uAcik * 26.0); if (a < 0.01) discard;   // suya değdiği yerde sert çizgi olmasın
  gl_FragColor = vec4(uRenk * (0.92 + 0.12 * b), a);
  #include <colorspace_fragment>
}`;

function yumakKur(d, liste, renk, opak, ad, kenarR = 0) {
  const g = new THREE.PlaneGeometry(1, 1), faz = new Float32Array(liste.length);
  const mat = new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: F, transparent: true, depthWrite: false, fog: false,
    uniforms: { uZaman: d.U.uZaman, uAcik: { value: 0 }, uIn: { value: 14 }, uRenk: { value: new THREE.Color(renk) }, uOpak: { value: opak },
      uR: { value: kenarR || 0 }, uMerkez: { value: new THREE.Vector2(SIS_DENIZ.x, SIS_DENIZ.z) } } });
  const im = new THREE.InstancedMesh(g, mat, liste.length), M = new THREE.Matrix4(), r = rastgele(77);
  liste.forEach((o, i) => { M.makeScale(o.sx, o.sy, 1); M.setPosition(o.x, o.y, o.z); im.setMatrixAt(i, M); faz[i] = r(); });
  g.setAttribute('aFaz', new THREE.InstancedBufferAttribute(faz, 1));
  im.frustumCulled = false; im.renderOrder = 8; im.name = ad; d.S.add(im); return im;
}

// tüf kulesi / kırık kaya kanadı: torna profili + gürültü, köşe rengi
function kayaGeo(profil, renk1, renk2, tohum, egik = 0) {
  const r = rastgele(tohum), g = new THREE.LatheGeometry(profil.map(([a, b]) => new THREE.Vector2(a, b)), 9, 0, Math.PI * 2);
  const p = g.attributes.position, c = new Float32Array(p.count * 3), k1 = new THREE.Color(renk1), k2 = new THREE.Color(renk2), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), gur = Math.sin(x * 0.7 + y * 0.31) * Math.sin(z * 0.6 - y * 0.23);
    p.setXYZ(i, x * (1 + 0.12 * gur) + egik * y * y * 0.004, y, z * (1 + 0.12 * gur)); k.copy(k1).lerp(k2, 0.5 + 0.5 * Math.sin(y * 0.45 + r() * 0.3)); c.set([k.r, k.g, k.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); return g;
}

export const SisDenizi = {
  kur(d, { tel, olay, carpan }) {
    this.d = d; this.olay = olay; this.acik = 0; this.hedef = 0; this.cekildi = false;
    const r = rastgele(515), L = [], N = tel ? 90 : 160;
    for (let i = 0; i < N; i++) { const a = r() * 6.283, rr = Math.sqrt(r()) * (SIS_DENIZ.r - 25), w = 80 + r() * 70;
      L.push({ x: SIS_DENIZ.x + Math.cos(a) * rr, y: 3 + r() * 16, z: SIS_DENIZ.z + Math.sin(a) * rr, sx: w, sy: w * (0.3 + r() * 0.15) }); }
    this.deniz = yumakKur(d, L, 0xf6f2ea, 0.95, 'C2:sis_denizi', SIS_DENIZ.r);
    // D sis duvarı: Sazlık→Şelale arasında (labirent çıkışından şelale havuzuna giden yol)
    const LD = []; for (let i = 0; i < (tel ? 18 : 28); i++) { const t = r(); LD.push({ x: -190 + t * 90 + (r() - 0.5) * 20, y: 3 + r() * 14, z: 370 + t * 40 + (r() - 0.5) * 20, sx: 40 + r() * 30, sy: 22 + r() * 14 }); }
    this.duvar = yumakKur(d, LD, 0xd8e0e4, 0.8, 'C2:sis_duvari'); this.duvarAcik = 0;
    // A kanyon kapısı (Şafak→Söğüt yolu, rotanın iki yanında 24 m) ve E rüzgâr boğazı (Şelale→Fırtına)
    const parca = [], mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true });
    const koy = (geo, x, z, s, ry) => { const y = Math.min(yukseklik(x, z), yukseklik(x + 3, z), yukseklik(x, z + 3)) - 1;
      geo = geo.clone(); geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s))); parca.push(geo);
      carpan.push(geo === tuf ? { x, z, r: 7.0 * s, rTepe: 3.2 * s, yb: y, h: 30 * s, y0: -5, y1: y + 33 * s } : { x, z, r: 4.2 * s, y0: -5, y1: y + 30 * s }); };     // JAM v2: tüf kulesi koni (görsel 6,7 m taban)
    const tuf = kayaGeo([[6, 0], [5.6, 6], [4.6, 14], [3.6, 22], [2.6, 28], [3.4, 30], [3.0, 31.5], [0.1, 32]], 0xe2c6b0, 0xc89a8a, 3);
    const kanat = kayaGeo([[7, 0], [6.2, 8], [5, 16], [3.2, 24], [1.6, 30], [0.1, 33]], 0x8c8698, 0x5c566c, 9, 3);
    // A: Şafak vadisinin göle açılan ağzı (kıyı, z ~ -395): iki tüf kulesi kanyon kapısını çerçeveler, arkasında sis denizi ve söğüt adası
    const ax = 4, az = -394;
    for (const s of [-1, 1]) { koy(tuf, ax + 30 * s, az - 2, 1.15, r() * 6); koy(tuf, ax + 46 * s, az - 12, 0.85, r() * 6); }
    for (const [x, z, s, ry] of [[150, 372, 1.3, 0.3], [176, 334, 1.1, 2.1], [128, 402, 0.9, 1.0]]) koy(kanat, x, z, s, ry);
    const kg = mergeGeometries(parca); kg.computeBoundingSphere();
    this.kapi = new THREE.Mesh(kg, mat); this.kapi.castShadow = !tel; this.kapi.receiveShadow = true; this.kapi.name = 'C2:kapilar'; d.S.add(this.kapi);
    this.kapiNokta = { A: [ax, az], D: [-145, 390], E: [152, 370], F: [SIS_DENIZ.x, SIS_DENIZ.z] };
  },
  // yükleme: iki boss bitmişse sis denizi açık; Gölge bitmişse sis duvarı açık
  yukle(bd) { if (this.bitti(bd.reis) && this.bitti(bd.golge)) { this.acik = this.hedef = 1; this.cekildi = true; } if (this.bitti(bd.golge)) this.duvarAcik = 1; },
  bitti: x => x === 'kacis' || x === 'bitti',
  kosul(bd, konma) { return this.bitti(bd.reis) && this.bitti(bd.golge) && (konma === 'heykel' || konma === 'firtina'); },
  guncelle(dt, bd, konma, kam) {
    if (!this.deniz) return;
    if (!this.cekildi && this.kosul(bd, konma)) { this.cekildi = true; this.hedef = 1; this.olay('sis_denizi_cekildi', { konma }); }
    this.acik += Math.sign(this.hedef - this.acik) * Math.min(Math.abs(this.hedef - this.acik), dt / 6);   // 6 sn'de akar
    if (this.bitti(bd.golge) && this.duvarAcik < 1) this.duvarAcik = Math.min(1, this.duvarAcik + dt / 5);
    const U = this.deniz.material.uniforms; U.uAcik.value = this.acik; this.deniz.visible = this.acik < 0.999;
    this.duvar.material.uniforms.uAcik.value = this.duvarAcik; this.duvar.visible = this.duvarAcik < 0.999;
  },
  // oyuncu kapalı sis denizinin içinde mi (alçakta): sis yoğunluğu çarpanı için 0..1
  icinde(p) { if (!this.deniz || this.acik > 0.99) return 0; const u = Math.hypot(p.x - SIS_DENIZ.x, p.z - SIS_DENIZ.z);
    const k = Math.max(0, Math.min(1, (SIS_DENIZ.r - u) / 30)) * Math.max(0, Math.min(1, (SIS_DENIZ.ust - p.y) / 8)); return k * (1 - this.acik); },
  // görüş perdesi: nokta kapalı sis denizinin (yumaklar 3-19 m, görsel tavan ~30 m) ya da sis duvarının içinde mi
  ortuyor(q) { if (!this.deniz) return false;
    if (this.acik < 0.5 && Math.hypot(q.x - SIS_DENIZ.x, q.z - SIS_DENIZ.z) < SIS_DENIZ.r - 10 && q.y < 30) return true;
    if (this.duvarAcik < 0.5 && q.y < 24) { const t = Math.max(0, Math.min(1, ((q.x + 190) * 90 + (q.z - 370) * 40) / (90 * 90 + 40 * 40)));
      if (Math.hypot(q.x - (-190 + 90 * t), q.z - (370 + 40 * t)) < 18) return true; }
    return false; },
  bilgi() { return { acik: +this.acik.toFixed(3), cekildi: this.cekildi, duvar: +this.duvarAcik.toFixed(3), gorunur: !!this.deniz?.visible, kapi: this.kapiNokta, n: this.deniz?.count || 0 }; },
};
