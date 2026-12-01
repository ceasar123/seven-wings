// Yedi Kanat v3 · Bölüm 2 Şahin Kayalıkları · B2-P0 yer tutucu kanyon (TASARIM_v3_B2 §2).
// Yükselen yolculuk: vadinin dibinden (y 0) tepe düzlüğüne (y 160). Yol çizgisi 6 durağı bağlar; zemin = yol yüksekliği + kanyon duvarı.
// Köşe renkli tek arazi ağı (1 çizim): kızıl kumtaşı katmanları duvarda, kuru dere yatağı ve kekik tutamı dipte.
// B2-P1 (Dünya) bu dosyayı durak paletleri, kapılar ve yapılarla genişletir; P0'da yalnız D1 Yuva Duvarı ve G1 yarığı okunur.
import * as THREE from 'three';
import { rastgele } from '../dunya.js';
import { BIYOM2, agirlik2 } from './biyom2.js';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// yol çizgisi: [x, z, zemin y, yarı genişlik]. 1: D1 Yuva Duvarı, 3: D2 Islık Kanyonu, 4: D3 Üç Kemer, 5: D4 Taş Yaprak, 6: D5 Rüzgâr Sırtı, 7: D6 Meclis
export const YOL = [[0, -150, 0, 70], [0, 0, 0, 105], [12, 150, 6, 34], [60, 330, 30, 30], [-80, 600, 60, 110], [120, 820, 95, 85], [-200, 1000, 125, 95], [100, 1200, 160, 140]];
export const DURAK = [{ ad: 'd1', i: 1 }, { ad: 'd2', i: 3 }, { ad: 'd3', i: 4 }, { ad: 'd4', i: 5 }, { ad: 'd5', i: 6 }, { ad: 'd6', i: 7 }];
export const DUVAR = 88;                     // kanyon duvarı yüksekliği (m)
export const SINIR = { x0: -520, x1: 520, z0: -300, z1: 1380 };

// en yakın yol noktası: uzaklık, yol yüksekliği, yarı genişlik, parça ve parametre
export function yolBilgi(x, z) {
  let en = 1e9, ey = 0, ew = 60, ei = 0, eu = 0;
  for (let i = 0; i < YOL.length - 1; i++) {
    const [ax, az, ay, aw] = YOL[i], [bx, bz, by, bw] = YOL[i + 1];
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
    const px = ax + dx * u, pz = az + dz * u, d = Math.hypot(x - px, z - pz);
    if (d < en) { en = d; ei = i; eu = u; const s = u * u * (3 - 2 * u); ey = ay + (by - ay) * s; ew = aw + (bw - aw) * s; }
  }
  return { d: en, y: ey, w: ew, i: ei, u: eu };
}
const gur = (x, z) => Math.sin(x * 0.043 + z * 0.021) * Math.sin(z * 0.037 - x * 0.017) + 0.5 * Math.sin(x * 0.11 + 1.3) * Math.sin(z * 0.09 + 0.4);
export function zemin(x, z) {
  const b = yolBilgi(x, z), w = b.w + 6 * gur(x * 0.7, z * 0.7);
  const duvar = DUVAR * sm(w, w + 30, b.d) + 22 * sm(w + 30, w + 220, b.d);
  const dere = -1.6 * Math.exp(-((b.d - 4) * (b.d - 4)) / 40);          // kuru dere yatağı
  const tumsek = 0.9 * gur(x, z) * (1 - sm(w - 10, w, b.d)) + 2.5 * gur(x * 2.1, z * 1.7) * sm(w, w + 30, b.d);
  return b.y + duvar + dere + tumsek;
}
export function normal(x, z, o = new THREE.Vector3()) {
  const e = 1.2; return o.set(zemin(x - e, z) - zemin(x + e, z), 2 * e, zemin(x, z - e) - zemin(x, z + e)).normalize();
}

// B2-P1: durak paletleri biyom2'den, kenar uzaklığına göre yumuşak karışım (köşe rengi). Duvar: yatay katmanlar + ince bant + gölge yüzü;
// taban: iki renk gürültü + bitki tutamı; duvar üstü: 'ust'. D1 kızıl kumtaşı, D2 oker-turuncu, D3 bal-kireç, D4 şist yeşil-gri, D5 kurşun mavi, D6 menekşe.
const PAL = ['dip', 'dip2', 'bitki', 'duvar1', 'duvar2', 'cizgi', 'golge', 'ust'];
export function arazi(d, adim = 7, sec = {}) {
  const nx = Math.round((SINIR.x1 - SINIR.x0) / adim), nz = Math.round((SINIR.z1 - SINIR.z0) / adim);
  const g = new THREE.PlaneGeometry(SINIR.x1 - SINIR.x0, SINIR.z1 - SINIR.z0, nx, nz); g.rotateX(-Math.PI / 2);
  g.translate((SINIR.x0 + SINIR.x1) / 2, 0, (SINIR.z0 + SINIR.z1) / 2);
  const p = g.attributes.position, renk = new Float32Array(p.count * 3), c = new THREE.Color(), n = new THREE.Vector3(), r = rastgele(212), W = new Float32Array(BIYOM2.length);
  const P = {}; for (const k of PAL) P[k] = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = zemin(x, z); p.setY(i, y);
    agirlik2(x, z, W); for (const k of PAL) { const o = P[k].setRGB(0, 0, 0); for (let j = 0; j < W.length; j++) if (W[j] > 1e-3) { const q = BIYOM2[j].arazi[k]; o.r += q.r * W[j]; o.g += q.g * W[j]; o.b += q.b * W[j]; } }
    normal(x, z, n); const b = yolBilgi(x, z), dik = 1 - n.y, yer = y - b.y;
    if (dik < 0.18 && yer < 12) {                                     // taban: iki renk + bitki tutamı
      c.copy(P.dip).lerp(P.dip2, 0.5 + 0.5 * gur(x * 1.9, z * 1.6));
      const kk = sm(0.35, 0.85, gur(x * 3.1 + 7, z * 2.7)); c.lerp(P.bitki, 0.55 * kk);
    } else if (dik < 0.22) {                                          // duvar üstü düzlük
      c.copy(P.ust).lerp(P.dip2, 0.3 + 0.25 * gur(x * 0.8, z * 0.8));
    } else {                                                          // duvar: yatay katmanlar + ince bant + gölge yüzü
      const k = (yer * 0.075 + 0.35 * gur(x * 0.3, z * 0.3)), bant = k - Math.floor(k);     // ~13 m'lik katman (ızgara 7-9 m: ince bant kaybolmasın)
      c.copy(P.duvar1).lerp(P.duvar2, sm(0.25, 0.75, bant)).lerp(P.ust, 0.25 * sm(0.6, 0.95, bant));
      const ince = 1 - sm(0.06, 0.14, Math.abs(bant - 0.1)); c.lerp(P.cizgi, 0.65 * ince);
      const golge = Math.max(0, -(n.x * 0.75 + n.z * -0.55)); c.lerp(P.golge, 0.35 * golge);
    }
    if (sec.meclis) { const md = Math.hypot(x - BIYOM2[5].x, z - BIYOM2[5].z); if (md < 42) { const hal = 1 - sm(5, 9, Math.abs(md - 25)); c.lerp(P.cizgi, (0.18 * (1 - sm(14, 42, md)) + 0.42 * hal) * (0.8 + 0.2 * gur(x * 2.3, z * 2.3))); } }     // taşların altında açık renkli çiğnenmiş halka (19-31 m)     // B2-P2 (P1 kusuru): Meclis halkasının çiğnenmiş açık zemini (uzaktan halka okunur)
    const kir = 0.92 + 0.12 * r(); renk.set([c.r * kir, c.g * kir, c.b * kir], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(renk, 3)); g.computeVertexNormals();
  const mt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, flatShading: false });
  if (sec.detay) detayYama(mt);
  const m = new THREE.Mesh(g, mt);
  m.receiveShadow = true; m.name = 'b2_arazi'; d.S.add(m);
  return m;
}

// B2-P2 (P1 kusuru: 'kanyon duvarı yakın planda düz'): üçgen eklemeden gölgelendiricide yakın plan ayrıntısı. Dünya konumundan
// katman sırtları (yatay, hafif dalgalı), dikey çatlak/akıntı izleri (yalnız dik yüzde), ufak kum taşı tanesi; yükseklik alanı türevle
// normale işlenir (three perturbNormalArb yöntemi) ve renge hafif koyu/açık olarak karışır. 70 m'den uzakta söner (uzak plan ve telefon yükü değişmez).
// GLSL: smoothstep kenarları her yerde edge0 < edge1.
const DETAY_F = `
float b2h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float b2n(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(b2h(i), b2h(i + vec3(1,0,0)), f.x), mix(b2h(i + vec3(0,1,0)), b2h(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(b2h(i + vec3(0,0,1)), b2h(i + vec3(1,0,1)), f.x), mix(b2h(i + vec3(0,1,1)), b2h(i + vec3(1,1,1)), f.x), f.y), f.z); }
float b2Yuk(vec3 w, float dik){
  vec3 q = w + vec3(b2n(w * 0.05) * 9.0, b2n(w * 0.07 + 5.0) * 4.0, b2n(w * 0.05 + 9.0) * 9.0);     // alan bükümü: katmanlar düz çizgi gibi durmasın
  float n2 = b2n(w * 0.45 + 3.1), n3 = b2n(w * 1.9 + 7.3), lev = b2n(w * 0.16 + 1.7);
  float kat = q.y * 0.32; float sirt = smoothstep(0.15, 0.85, abs(fract(kat) - 0.5) * 2.0) * smoothstep(0.3, 0.7, lev);     // 3 m'lik katman basamağı, yer yer kesik
  float catlak = 1.0 - smoothstep(0.0, 0.06, abs(b2n(vec3(q.x * 0.28, q.y * 0.03, q.z * 0.28)) - 0.5));
  float blok = smoothstep(0.35, 0.75, b2n(q * 0.33));     // kopmuş blok yüzleri
  return (0.45 * sirt + 0.35 * blok - 0.8 * catlak) * dik + 0.3 * n2 + 0.15 * n3;
}
float b2Leke(vec3 w){ return b2n(vec3(w.x * 0.18, w.y * 0.025, w.z * 0.18)); }     // çöl cilası: yukarıdan inen koyu akıntı izi
`;
function detayYama(mt) {
  mt.onBeforeCompile = sh => {
    sh.vertexShader = 'varying vec3 vB2W;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n  vB2W = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vB2W;\n' + DETAY_F + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
  float b2Uz = length(vViewPosition), b2Sol = 1.0 - smoothstep(25.0, 70.0, b2Uz);
  vec3 b2N0 = normalize(cross(dFdx(vB2W), dFdy(vB2W))); float b2Dik = 1.0 - smoothstep(0.55, 0.85, abs(b2N0.y));
  float b2H = b2Yuk(vB2W, b2Dik);
  float b2Ak = smoothstep(0.55, 0.8, b2Leke(vB2W)) * b2Dik; float b2Yak = 1.0 - smoothstep(30.0, 140.0, b2Uz);
  diffuseColor.rgb *= (1.0 - 0.28 * b2Ak * b2Yak) * (1.0 + b2Sol * (0.16 * (b2H - 0.25) + 0.1 * (b2n(vB2W * 0.9) - 0.5)));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  if (b2Sol > 0.001) { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hx = dFdx(b2H), hy = dFdy(b2H);
    vec3 R1 = cross(dpy, normal), R2 = cross(normal, dpx); float det = dot(dpx, R1); vec3 gr = sign(det) * (hx * R1 + hy * R2) * 0.32 * b2Sol;
    normal = normalize(abs(det) * normal - gr); }`);
  };
  mt.customProgramCacheKey = () => 'b2_arazi_detay';
}

// Oyuk Duvarı (yer tutucu): D1 doğu duvarında yüzlerce koyu oyuk (tek InstancedMesh, 1 çizim). Oyuk ağzı duvar normaline bakar.
export function duvarNoktasi(ox, oz, aci, h) {    // merkezden 'aci' yönünde zemin h yüksekliğine ulaşan ilk nokta
  const dx = Math.cos(aci), dz = Math.sin(aci);
  for (let s = 20; s < 320; s += 0.5) { const x = ox + dx * s, z = oz + dz * s; if (zemin(x, z) >= h) return new THREE.Vector3(x, h, z); }
  return null;
}
export function oyuklar(d, adet, tel) {
  // oyuk: ortası koyu, kenarı duvar rengine açılan yumuşak disk (düz siyah leke gibi okunmasın); kenarda ince krem saman izi
  const geo = new THREE.CircleGeometry(1, 12), pr = geo.attributes.position, cr = new Float32Array(pr.count * 3), ic = new THREE.Color(0x2e1610), dis = new THREE.Color(0x7a3a26), cc = new THREE.Color();
  for (let i = 0; i < pr.count; i++) { const r0 = Math.hypot(pr.getX(i), pr.getY(i)); cc.copy(ic).lerp(dis, sm(0.3, 1, r0)); cr.set([cc.r, cc.g, cc.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(cr, 3));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: true });
  const im = new THREE.InstancedMesh(geo, mat, adet), r = rastgele(31), M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), n = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1);
  let k = 0;
  for (let i = 0; i < adet * 3 && k < adet; i++) {
    const aci = -1.25 + 2.5 * r(), h = 6 + 74 * r(), p = duvarNoktasi(0, 0, aci, h); if (!p) continue;
    normal(p.x, p.z, n); if (n.y > 0.6) continue;
    p.addScaledVector(n, 0.25); q.setFromUnitVectors(z, n);
    const b = 0.9 + 1.4 * r(); s.set(b * 1.3, b, 1); M.compose(p, q, s); im.setMatrixAt(k++, M);
  }
  im.count = k; im.instanceMatrix.needsUpdate = true; im.name = 'b2_oyuk'; d.S.add(im);
  void tel; return im;
}
// çakıl/kaya tutamı dipte (kaya.glb örnekli, 1 çizim)
export function kayalar(d, kaya, adet) {
  const g = kaya ? kaya.geo : new THREE.IcosahedronGeometry(0.5, 1), mat = kaya ? kaya.mat.clone() : new THREE.MeshStandardMaterial({ roughness: 1 });
  mat.color = new THREE.Color(0xb27a5a);
  const im = new THREE.InstancedMesh(g, mat, adet), r = rastgele(57), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  let k = 0;
  for (let i = 0; i < adet * 4 && k < adet; i++) {
    const x = -140 + 280 * r(), z = -160 + 360 * r(), b = yolBilgi(x, z); if (b.d > b.w + 8 || b.i > 2) continue;
    const y = zemin(x, z), s = 1.2 + 3.5 * r() * r(); e.set(r() * 0.4, r() * 6.28, r() * 0.4); q.setFromEuler(e);
    M.compose(new THREE.Vector3(x, y - 0.2 * s, z), q, new THREE.Vector3(s, s * (0.6 + 0.4 * r()), s)); im.setMatrixAt(k++, M);
  }
  im.count = k; im.castShadow = true; im.receiveShadow = true; im.name = 'b2_kaya'; d.S.add(im);
  return im;
}
