// Yedi Kanat v3 · Bölüm 2 · B2-P1 biyom tablosu (TASARIM_v3_B2 §2.3, §2.6). Altı durak: palet, gün saati (güneş yönü/yüksekliği), gök, sis, toz.
// Gün saati duraktan durağa ilerler (geç sabah → gün batımı): renk farkının ana kaldıracı. Ağırlık: yol boyunca en yakın durağa yumuşak (T m).
import * as THREE from 'three';
const C = h => new THREE.Color(h);
const yon = (az, yuk) => new THREE.Vector3(Math.sin(az) * Math.cos(yuk), Math.sin(yuk), Math.cos(az) * Math.cos(yuk));
// arazi: dip (taban), dip2 (taban ikinci renk), bitki (tutam), duvar1/duvar2 (katman), cizgi (ince bant), golge (gölge yüzü), ust (duvar üstü)
// gok: sis, tepe, gunesR (hale), hemiU/hemiA, gunes (renk), gK (güneş gücü), hK, sisY (sis yoğunluğu), gunes yönü (azimut, yükseklik), toz (zerre)
export const BIYOM2 = [
  { ad: 'd1', x: 0, z: 0, r: 105,
    arazi: { dip: 0xc4a892, dip2: 0xb89c8a, bitki: 0x76805a, duvar1: 0xa64a30, duvar2: 0x8a3a26, cizgi: 0xe3c39c, golge: 0x6f4b58, ust: 0xb0704c },
    gok: { sis: 0xd8b493, tepe: 0x7ea7d2, gunesR: 0xffd9a8, hemiU: 0xc4d6ec, hemiA: 0x8a553a, gunes: 0xffe0b8, gK: 3.0, hK: 1.25, sisY: 0.0026, yon: yon(2.4, 0.62), toz: 0.2 } },
  { ad: 'd2', x: 60, z: 330, r: 40,
    arazi: { dip: 0x9a5426, dip2: 0xb4682c, bitki: 0x6a4a1e, duvar1: 0xe0761e, duvar2: 0xb8501a, cizgi: 0xf6c060, golge: 0x22316e, ust: 0xd0802a },
    gok: { sis: 0xe8a858, tepe: 0x2a64c8, gunesR: 0xffffff, hemiU: 0x9cbcf0, hemiA: 0x7a3a12, gunes: 0xfff6e6, gK: 3.8, hK: 0.9, sisY: 0.0034, yon: yon(1.9, 1.25), toz: 1 } },
  { ad: 'd3', x: -80, z: 600, r: 110,
    arazi: { dip: 0xdcc394, dip2: 0xcfa866, bitki: 0x9a9450, duvar1: 0xe3c896, duvar2: 0xc79c5e, cizgi: 0xf6efdc, golge: 0x8794bc, ust: 0xd8b878 },
    gok: { sis: 0xdcd2b4, tepe: 0x6ea8e6, gunesR: 0xfff2cc, hemiU: 0xe6f0ff, hemiA: 0xb09a6a, gunes: 0xfff0d0, gK: 2.6, hK: 1.35, sisY: 0.0022, yon: yon(0.9, 0.95), toz: 0.45 } },
  { ad: 'd4', x: 120, z: 820, r: 85,
    arazi: { dip: 0x6e7470, dip2: 0x7d8a76, bitki: 0xc9b340, duvar1: 0x5f6a66, duvar2: 0x7d8a76, cizgi: 0xc9b340, golge: 0x2e3638, ust: 0x9a5a32 },
    gok: { sis: 0xe0bb72, tepe: 0x6a8ec0, gunesR: 0xffc060, hemiU: 0xf0d8a8, hemiA: 0x3a4038, gunes: 0xffc47a, gK: 3.2, hK: 0.85, sisY: 0.003, yon: yon(-0.3, 0.32), toz: 0.6 } },
  { ad: 'd5', x: -200, z: 1000, r: 95,
    arazi: { dip: 0xb8bfae, dip2: 0x9aa48e, bitki: 0x2f4a36, duvar1: 0x5d6b80, duvar2: 0x707c8c, cizgi: 0xe4ddcf, golge: 0x2a3446, ust: 0xa8b0a0 },
    gok: { sis: 0xa8b4c2, tepe: 0x56708e, gunesR: 0xe8e0d0, hemiU: 0xc0cede, hemiA: 0x40503a, gunes: 0xe6e2da, gK: 2.0, hK: 1.1, sisY: 0.0036, yon: yon(-0.9, 0.42), toz: 0.8 } },
  { ad: 'd6', x: 100, z: 1200, r: 140,
    arazi: { dip: 0x7a5a5a, dip2: 0x8c6658, bitki: 0x4a3226, duvar1: 0x7a5a8a, duvar2: 0x5e4466, cizgi: 0xf0b48c, golge: 0x3a2a4a, ust: 0x9a6a62 },
    gok: { sis: 0xe49a8c, tepe: 0x5a3e88, gunesR: 0xffa040, hemiU: 0xf0b0b8, hemiA: 0x4a3226, gunes: 0xffa868, gK: 2.6, hK: 0.9, sisY: 0.0028, yon: yon(-1.6, 0.1), toz: 0.35 } },
];
for (const b of BIYOM2) { for (const k in b.arazi) b.arazi[k] = C(b.arazi[k]); for (const k of ['sis', 'tepe', 'gunesR', 'hemiU', 'hemiA', 'gunes']) b.gok[k] = C(b.gok[k]); }
const T = 55;
// ağırlık: durak çemberinin kenarına uzaklıkla yumuşak en yakın
export function agirlik2(x, z, w = new Float32Array(BIYOM2.length)) {
  let s = 0; const d = BIYOM2.map(b => Math.max(0, Math.hypot(x - b.x, z - b.z) - b.r * 0.6)); const m = Math.min(...d);
  for (let i = 0; i < d.length; i++) { w[i] = Math.exp(-(d[i] - m) / T); s += w[i]; }
  for (let i = 0; i < d.length; i++) w[i] /= s; return w;
}
export function baskin2(x, z) { const w = agirlik2(x, z); let e = 0; for (let i = 1; i < w.length; i++) if (w[i] > w[e]) e = i; return e; }
export function karisim(w, sec, anahtar, o = new THREE.Color()) { o.setRGB(0, 0, 0); for (let i = 0; i < w.length; i++) if (w[i] > 1e-3) { const c = BIYOM2[i][sec][anahtar]; o.r += c.r * w[i]; o.g += c.g * w[i]; o.b += c.b * w[i]; } return o; }
export function karisimSayi(w, anahtar) { let v = 0; for (let i = 0; i < w.length; i++) v += BIYOM2[i].gok[anahtar] * w[i]; return v; }
export function karisimYon(w, o = new THREE.Vector3()) { o.set(0, 0, 0); for (let i = 0; i < w.length; i++) o.addScaledVector(BIYOM2[i].gok.yon, w[i]); return o.normalize(); }
