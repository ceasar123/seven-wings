// Yedi Kanat v3 · Ç1 biyom tablosu (TASARIM_CESITLILIK.md 2.3). Yedi durak: palet, ışık/gök kümesi, bitki ve süs sahipliği.
// Bölge merkezleri BOLGELER ile aynı (oyun mantığı değişmez); İç Göl ek duraktır. Ağırlık: kenar uzaklığına göre yumuşak en yakın
// (sıcaklık T m): bölge içinde 1'e yakın, iki bölge arasında ~60-80 m'lik bantta karışır.
import * as THREE from 'three';

const C = h => new THREE.Color(h);
// arazi: dip (su altı), camur (kıyı), cimen, kuru, kaya (eğim), dag (yükseklik). gok: sis, tepe (kubbe), gunesR (güneş halesi),
// hemiU/hemiA (yarım küre üst/alt), gunes (renk), gK/hK (güneş/yarım küre gücü), sisK (taban sis çarpanı), su, sil (gök görseli rengi), silOp, tepeler
// tint: taban dolgu (çimen, kaya, saz) örnek rengi çarpanı
export const BIYOM = [
  { ad: 'safak', x: 0, z: -430, r: 70,
    arazi: { dip: 0x5a4a58, camur: 0x8a7064, cimen: 0xa89474, kuru: 0xd8bea0, kaya: 0xe6d0ba, dag: 0xc8968c },
    gok: { sis: 0xeac2c6, tepe: 0xa48ad0, gunesR: 0xffa07e, hemiU: 0xf4c4d8, hemiA: 0x8a6474, gunes: 0xffb08a, gK: 0.85, hK: 1.0, sisK: 1.3,
      su: 0x6a5272, sil: 0xffcad2, silOp: 1.0, tepeler: 0xb88aac },
    tint: { cimen: 0xf2d890, kaya: 0xfff0e0 } },
  { ad: 'sogut', x: -130, z: -170, r: 60,
    arazi: { dip: 0x263c30, camur: 0x4a5a32, cimen: 0x3a8a3a, kuru: 0x5c9c34, kaya: 0x5a7456, dag: 0x3c6a46 },
    gok: { sis: 0xb6d89c, tepe: 0x84bc92, gunesR: 0xffe088, hemiU: 0xcfeaa6, hemiA: 0x2a4a24, gunes: 0xffe6a0, gK: 0.95, hK: 1.0, sisK: 1.2,
      su: 0x24583a, sil: 0xd0ffb8, silOp: 0.45, tepeler: 0x40785a },
    tint: { cimen: 0xa8ffa0, kaya: 0x9ac090 } },
  { ad: 'degirmen', x: -352, z: 52, r: 60,
    arazi: { dip: 0x4a4a30, camur: 0x8a6a3a, cimen: 0xcca43c, kuru: 0xe6c25a, kaya: 0xb8744c, dag: 0xa88a4e },
    gok: { sis: 0xf4dea6, tepe: 0x5e98e2, gunesR: 0xfff0c0, hemiU: 0xe2eeff, hemiA: 0x8a6a2e, gunes: 0xfff2d4, gK: 1.2, hK: 1.05, sisK: 0.65,
      su: 0x5a6a48, sil: 0xfff2d0, silOp: 0.3, tepeler: 0xb89660 },
    tint: { cimen: 0xffe070, kaya: 0xffc8a0 } },
  { ad: 'sazlik', x: -270, z: 300, r: 110,
    arazi: { dip: 0x3a4448, camur: 0x666c66, cimen: 0x7e8c86, kuru: 0x949c94, kaya: 0x8a9098, dag: 0x6c7880 },
    gok: { sis: 0xa2aeb8, tepe: 0x98a6b6, gunesR: 0xd0d8e2, hemiU: 0xc2ccd8, hemiA: 0x4a5452, gunes: 0xd8e0ea, gK: 0.6, hK: 0.95, sisK: 1.0,
      su: 0x3a4854, sil: 0xc8d0d8, silOp: 0.15, tepeler: 0x7a8898 },
    tint: { cimen: 0xc8d8d0, kaya: 0xc0c8d0, saz: 0xc8d4cc } },
  { ad: 'selale', x: 0, z: 445, r: 95,
    arazi: { dip: 0x22484e, camur: 0x4e6a60, cimen: 0x3e9a78, kuru: 0x6aac8c, kaya: 0x76847e, dag: 0x8a9690 },
    gok: { sis: 0xc4e6e2, tepe: 0x52c0de, gunesR: 0xe8fffa, hemiU: 0xd0f6ff, hemiA: 0x285a58, gunes: 0xeefff8, gK: 1.0, hK: 1.05, sisK: 1.0,
      su: 0x1a8c8e, sil: 0xc0ffff, silOp: 0.3, tepeler: 0x569cac },
    tint: { cimen: 0x90ffe0, kaya: 0xb0e0f0 } },
  { ad: 'firtina', x: 280, z: 270, r: 90,
    arazi: { dip: 0x262434, camur: 0x48424e, cimen: 0x5a546c, kuru: 0x6e6880, kaya: 0x9c96a4, dag: 0x484458 },
    gok: { sis: 0x5c5672, tepe: 0x352e4e, gunesR: 0x9080b0, hemiU: 0x8c84aa, hemiA: 0x2a2634, gunes: 0xa898c8, gK: 0.45, hK: 0.7, sisK: 1.3,
      su: 0x24223a, sil: 0x7a6c9c, silOp: 0.25, tepeler: 0x3a3450 },
    tint: { cimen: 0xb0a8c8, kaya: 0xd8d0e0 } },
  // P7: İç Göl lacivert-altın (eski altın akşam Şafak'ın pembe-somonuna çok yakındı, ton farkı 1,1): derin lacivert su ve gök,
  // mavi-çelik sis, altın güneş halesi ve altın kıyı. Fırtına'nın kurşuni morundan ton olarak ayrı (mavi-camgöbeğine yakın).
  { ad: 'icgol', x: 20, z: 20, r: 120,
    arazi: { dip: 0x101c44, camur: 0x5a5a48, cimen: 0x6a8a5a, kuru: 0xc8a650, kaya: 0x9a8a70, dag: 0x4a5a70 },
    gok: { sis: 0x86a6c4, tepe: 0x1c2c6a, gunesR: 0xffbe50, hemiU: 0xd6dcec, hemiA: 0x24304a, gunes: 0xffd88a, gK: 1.0, hK: 1.0, sisK: 1.0,
      su: 0x112458, sil: 0x9ab4e0, silOp: 0.6, tepeler: 0x34507a },
    tint: { cimen: 0xd8f0b0, kaya: 0xe0e4f0 } },
];
export const BIYOM_AD = BIYOM.map(b => b.ad);
const T = 32;

// 7 ağırlık (toplam 1). out verilirse onu doldurur
export function agirlik(x, z, out = new Float32Array(BIYOM.length)) {
  let en = 1e9;
  for (let i = 0; i < BIYOM.length; i++) { const b = BIYOM[i]; out[i] = Math.max(0, Math.hypot(x - b.x, z - b.z) - b.r); if (out[i] < en) en = out[i]; }
  let s = 0; for (let i = 0; i < BIYOM.length; i++) { out[i] = Math.exp(-(out[i] - en) / T); s += out[i]; }
  for (let i = 0; i < BIYOM.length; i++) out[i] /= s;
  return out;
}
export function baskin(x, z) {
  let en = 1e9, ad = null;
  for (const b of BIYOM) { const u = Math.max(0, Math.hypot(x - b.x, z - b.z) - b.r) + Math.hypot(x - b.x, z - b.z) * 1e-3; if (u < en) { en = u; ad = b.ad; } }
  return ad;
}
export const biyom = ad => BIYOM.find(b => b.ad === ad);

// Renk tablolarını bir kez Color'a çevir
for (const b of BIYOM) {
  b.A = Object.fromEntries(Object.entries(b.arazi).map(([k, v]) => [k, C(v)]));
  b.G = Object.fromEntries(Object.entries(b.gok).map(([k, v]) => [k, typeof v === 'number' && v > 4 ? C(v) : v]));
  b.Tn = Object.fromEntries(Object.entries(b.tint).map(([k, v]) => [k, C(v)]));
}
// Ağırlıklı karışım: alan adı ('A' arazi, 'G' gök, 'Tn' renk çarpanı), anahtar
const K = new THREE.Color();
export function karisimRenk(w, alan, anahtar, hedef = new THREE.Color()) {
  hedef.setRGB(0, 0, 0);
  for (let i = 0; i < BIYOM.length; i++) { if (w[i] < 1e-4) continue; const c = BIYOM[i][alan][anahtar]; if (!c) { K.setRGB(1, 1, 1); } else K.copy(c);
    hedef.r += K.r * w[i]; hedef.g += K.g * w[i]; hedef.b += K.b * w[i]; }
  return hedef;
}
export function karisimSayi(w, anahtar) { let s = 0; for (let i = 0; i < BIYOM.length; i++) s += BIYOM[i].G[anahtar] * w[i]; return s; }
// Taban dolgu örnek rengi (biraz rastgele açıklık ile)
export function dolguRenk(x, z, tur, acik = 1) {
  const w = agirlik(x, z), c = karisimRenk(w, 'Tn', tur); return c.multiplyScalar(acik);
}
