// Yedi Kanat v3 · Fantastik ve antik zenginlik (kredisiz, prosedürel, InstancedMesh + tek Points bulutu).
// Doğa: ışıldayan mantar, ışık tohumu, ateş böceği, dev yaşlı ağaç + sarmaşıklı kök, çiçek tarlası, yüzen taş adacık
// (sarkan kök + su ipliği), ışıklı nilüfer halkası, kristal kümesi, uçuşan yaprak/tüy.
// Antik kuş şehri: sütun dizisi, kemer, su kemeri, merdivenli teras, kuş kabartmalı levha, güvercinlik kayası,
// dev taş güvercin heykeli. Kural: yalnız kemer, sütun, teras, su kemeri, güvercinlik, kuş heykeli/kabartması.
import * as THREE from 'three';
import { Kalite } from './kalite.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rastgele, tekGeometri, tabanaOturt } from './dunya.js';
import { baskin } from './biyom.js';
import { yukseklik, zemin, sazlikF, firtinaF, hucreliInstance, SAZ_YOL, yolUzak, oturt, altDolgu, selalePerde, yuzeyNoktasi } from './vadi.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const MX = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V3(sx, sy, sz));

// ---------- geometri yardımcıları ----------
function parca(g, renk, m) {
  if (m) g.applyMatrix4(m);
  if (g.index) g = g.toNonIndexed();
  for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
  const n = g.attributes.position.count, c = new Float32Array(n * 3), k = new THREE.Color(renk);
  for (let i = 0; i < n; i++) { c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
const birlestir = l => { const g = mergeGeometries(l); g.computeBoundingBox(); g.computeBoundingSphere(); return g; };
function yosunla(g, oran = 0.5, yosun = 0x587a36, tohum = 1) {
  const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, Y = new THREE.Color(yosun), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const gur = 0.5 + 0.5 * Math.sin(x * 2.1 + z * 1.7 + tohum) * Math.sin(y * 1.9 + x * 0.9 + tohum * 2);
    const t = Math.min(1, Math.max(0, n.getY(i) * 0.55 + gur * 0.9 - (1 - oran) - Math.max(0, y - 3) * 0.04));
    k.setRGB(c.getX(i), c.getY(i), c.getZ(i)).lerp(Y, t * 0.8);
    const v = 0.88 + 0.22 * gur; c.setXYZ(i, k.r * v, k.g * v, k.b * v);
  }
  return g;
}
const tasMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true });
// ışıyan malzeme: öz ışıma = örnek rengi x köşe rengi (mantar şapkası, kristal, nilüfer)
function isimaMat(guc = 0.9, ek = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: guc, roughness: 0.45, flatShading: true, vertexColors: true, ...ek });
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      #if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
        totalEmissiveRadiance *= vColor.rgb;
      #endif`);
  };
  m.customProgramCacheKey = () => 'isima';
  return m;
}
function salinim(mat, U, guc) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uZaman = U.uZaman;
    sh.vertexShader = 'uniform float uZaman;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ipz = vec3(instanceMatrix[3]);
      #else
        vec3 ipz = vec3(0.0);
      #endif
      float syk = max(position.y, 0.0);
      transformed.x += sin(uZaman*0.8 + ipz.x*0.21 + ipz.z*0.13) * ${guc.toFixed(5)} * syk*syk;
      transformed.z += sin(uZaman*0.6 + ipz.z*0.17 + 0.7) * ${(guc * 0.6).toFixed(5)} * syk*syk;`);
  };
  mat.customProgramCacheKey = () => 'salinim' + guc;
}

// ---------- antik parçalar ----------
const TAS = 0xd2c8b2, TAS2 = 0xb9ae98;
function sutunGeo(kirik) {
  const l = [parca(new THREE.BoxGeometry(2.2, 0.6, 2.2), TAS2, MX(0, 0.3)), parca(new THREE.BoxGeometry(1.8, 0.35, 1.8), TAS, MX(0, 0.78))];
  const H = kirik ? 3.6 : 9;
  l.push(parca(new THREE.CylinderGeometry(0.7, 0.8, H, 10, 1, true), TAS, MX(0, 0.95 + H / 2)));
  l.push(parca(new THREE.CylinderGeometry(0.86, 0.86, 0.25, 10), TAS2, MX(0, 1.1)));
  if (kirik) {
    l.push(parca(new THREE.CylinderGeometry(0.62, 0.7, 0.9, 7), TAS, MX(0.15, 0.95 + H + 0.2, 0, 0.35, 0, 0.3)));
    l.push(parca(new THREE.BoxGeometry(0.7, 0.5, 0.6), TAS2, MX(-0.3, 0.95 + H + 0.35, 0.2, 0.5, 0.4, -0.4)));
  } else {
    l.push(parca(new THREE.CylinderGeometry(0.98, 0.7, 0.55, 10), TAS, MX(0, 0.95 + H + 0.27)));
    l.push(parca(new THREE.BoxGeometry(2.1, 0.5, 2.1), TAS2, MX(0, 0.95 + H + 0.8)));
  }
  return yosunla(birlestir(l), kirik ? 0.55 : 0.45, 0x587a36, kirik ? 3 : 1);
}
function kemerGeo(kirik) {
  const S = 10, W = 1.8, H = 7, D = 2.2, R = S / 2 + W / 2, l = [];
  for (const s of [-1, 1]) {
    const h = kirik && s > 0 ? H * 0.55 : H;
    l.push(parca(new THREE.BoxGeometry(W, h, D), TAS, MX(s * R, h / 2)));
    l.push(parca(new THREE.BoxGeometry(W + 0.6, 0.6, D + 0.6), TAS2, MX(s * R, 0.3)));
    if (!(kirik && s > 0)) l.push(parca(new THREE.BoxGeometry(W + 0.4, 0.4, D + 0.4), TAS2, MX(s * R, H + 0.2)));
  }
  const N = 11;
  for (let i = 0; i < N; i++) {
    if (kirik && i < 5) continue;
    const a = Math.PI * (i + 0.5) / N, tl = R * Math.PI / N * 0.94;
    l.push(parca(new THREE.BoxGeometry(tl, W, D), i === 5 ? TAS2 : TAS, MX(Math.cos(a) * R, H + 0.4 + Math.sin(a) * R, 0, 0, 0, a + Math.PI / 2)));
  }
  if (!kirik) l.push(parca(new THREE.BoxGeometry(S + 2 * W + 1.2, 0.8, D + 0.4), TAS2, MX(0, H + R + W / 2 + 0.75)));
  return yosunla(birlestir(l), 0.5, 0x587a36, kirik ? 5 : 2);
}
// su kemeri modülü: yerel x boyunca 12 m, üst yüzey y=0
function suKemeriGeo() {
  const L = 12, l = [];
  l.push(parca(new THREE.BoxGeometry(2.4, 40, 3.0), TAS, MX(0, -22)));
  l.push(parca(new THREE.BoxGeometry(3.0, 0.6, 3.4), TAS2, MX(0, -8.2)));
  l.push(parca(new THREE.BoxGeometry(L, 3.0, 3.0), TAS, MX(L / 2, -1.5)));
  l.push(parca(new THREE.BoxGeometry(L, 0.5, 3.6), TAS2, MX(L / 2, -3.1)));
  const N = 9, R = 5.4;
  for (let i = 0; i < N; i++) { const a = Math.PI * (i + 0.5) / N; l.push(parca(new THREE.BoxGeometry(R * Math.PI / N * 0.92, 1.2, 3.0), TAS, MX(L / 2 + Math.cos(a) * R, -8.6 + Math.sin(a) * R, 0, 0, 0, a + Math.PI / 2))); }
  for (const s of [-1, 1]) l.push(parca(new THREE.BoxGeometry(L, 0.9, 0.4), TAS2, MX(L / 2, 0.45, s * 1.3)));
  return yosunla(birlestir(l), 0.5, 0x5a7d38, 4);
}
function teraslarGeo(kat = 4, gen = 26) {
  const l = [];
  for (let i = 0; i < kat; i++) {
    const h = 2.4 * (i + 1), z0 = 3 - 6 * i;
    l.push(parca(new THREE.BoxGeometry(gen - i * 2, h, 6), i % 2 ? TAS2 : TAS, MX(0, h / 2, z0 - 3)));
    l.push(parca(new THREE.BoxGeometry(gen - i * 2 + 0.4, 0.35, 0.7), TAS2, MX(0, h + 0.17, z0 - 0.2)));
    for (let j = 0; j < 6; j++) { const top = 2.4 * i + 0.4 * (j + 1); l.push(parca(new THREE.BoxGeometry(4.4, top, 0.8), TAS, MX(0, top / 2, z0 + 4.4 - 0.8 * j))); }
    for (const s of [-1, 1]) l.push(parca(new THREE.CylinderGeometry(0.5, 0.55, 1.4, 8), TAS, MX(s * (gen / 2 - i - 2), h + 0.7, z0 - 1)));
  }
  return yosunla(birlestir(l), 0.62, 0x5f8a3a, 7);
}
// profilden kuş (güvercin, kanat yukarıda); tek kuş, tek baş
function kusSekli() {
  const P = [[-0.62, -0.02], [-0.62, 0.1], [-0.35, 0.07], [-0.15, 0.13], [-0.47, 0.62], [-0.3, 0.68], [-0.1, 0.6], [0.06, 0.42], [0.18, 0.17], [0.3, 0.23],
    [0.38, 0.31], [0.47, 0.3], [0.58, 0.23], [0.47, 0.2], [0.42, 0.12], [0.3, 0.0], [0.1, -0.1], [-0.2, -0.1], [-0.42, -0.05]];
  return new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x, y - 0.28)));
}
function levhaGeo() { // kuş kabartmalı duvar parçası (geniş, alçak, yıkık üst kenar: mezar taşı gibi okunmasın)
  const l = [parca(new THREE.BoxGeometry(5.2, 0.6, 1.3), TAS2, MX(0, 0.3))], r = rastgele(41);
  for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) { if (k === 2 && (i === 0 || i === 3 || r() < 0.3)) continue;
    if (k === 1 && (i === 1 || i === 2)) continue;
    l.push(parca(new THREE.BoxGeometry(1.22, 0.78, 1.0), (i + k) % 2 ? TAS : TAS2, MX(-1.92 + i * 1.28, 0.99 + k * 0.8, 0, 0, 0, (r() - 0.5) * 0.03))); }
  l.push(parca(new THREE.BoxGeometry(2.5, 0.78, 0.9), 0xc8bca4, MX(0, 1.79, -0.04)));
  const k = new THREE.ExtrudeGeometry(kusSekli(), { depth: 0.1, bevelEnabled: false, curveSegments: 1 });
  l.push(parca(k, 0xece4ce, MX(0, 1.8, 0.4, 0, 0, 0, 1.15, 1.0, 1)));
  return yosunla(birlestir(l), 0.45, 0x587a36, 9);
}
const babaGeo = () => birlestir([parca(new THREE.CylinderGeometry(0.32, 0.4, 5.5, 6), 0x6a5440, MX(0, 2.75)), parca(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 6), 0x4a3a2c, MX(0, 4.6))]);
const rihtimGeo = () => yosunla(birlestir([parca(new THREE.BoxGeometry(3.2, 0.35, 4.4), 0x7a6450, MX(0, 0)), parca(new THREE.BoxGeometry(0.3, 0.3, 4.6), 0x5a4838, MX(-1.5, 0.2)), parca(new THREE.BoxGeometry(0.3, 0.3, 4.6), 0x5a4838, MX(1.5, 0.2))]), 0.35, 0x6a7a6a, 19);
const blokGeo = () => yosunla(birlestir([parca(new THREE.BoxGeometry(1.6, 1, 1, 2, 1, 1), TAS)]), 0.6, 0x587a36, 11);
function guvercinlikYedek() { // Tripo modeli yoksa: peri bacası (torna) + koyu delik kuşağı
  const pr = [[4, 0], [3.7, 3], [3, 7], [2.3, 11], [1.7, 14], [1.3, 16], [0.01, 16.2]].map(([r, y]) => new THREE.Vector2(r, y));
  const g = parca(new THREE.LatheGeometry(pr, 14), 0xd9b9a2), p = g.attributes.position, c = g.attributes.color;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getX(i), p.getZ(i)); if (y > 8 && y < 13.5 && Math.sin(a * 7) > 0.55 && Math.sin(y * 2.2) > 0.2) c.setXYZ(i, 0.18, 0.13, 0.11); }
  const kap = parca(new THREE.SphereGeometry(2.4, 8, 4), 0x8d7a66, MX(0, 16.6, 0, 0, 0, 0, 1, 0.45, 1));
  const geo = birlestir([g, kap]); geo.scale(1 / 17, 1 / 17, 1 / 17); geo.computeBoundingBox();
  return { geo, mat: tasMat() };
}

// ---------- doğa parçaları ----------
function agacGeo() { // dev yaşlı ağaç: burgulu gövde, yayılan kökler, sarkan sarmaşık
  const gov = new THREE.CylinderGeometry(0.9, 1.8, 12, 8, 6, true); gov.translate(0, 6, 0);
  const p = gov.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = y * 0.09, x = p.getX(i), z = p.getZ(i);
    p.setXYZ(i, x * Math.cos(a) - z * Math.sin(a) + Math.sin(y * 0.25) * 0.8, y, x * Math.sin(a) + z * Math.cos(a) + Math.cos(y * 0.3) * 0.5); }
  gov.computeVertexNormals();
  const kab = [parca(gov, 0x6b5642)];
  for (let k = 0; k < 6; k++) { const ry = k * Math.PI / 3 + 0.3, c = new THREE.ConeGeometry(0.75, 6.5, 5, 1); c.translate(0, 3.25, 0);
    kab.push(parca(c, 0x5f4b39, new THREE.Matrix4().makeRotationY(ry).multiply(MX(0, 1.6, 0, 0, 0, -(Math.PI / 2 + 0.28))))); }
  for (let k = 0; k < 4; k++) { const ry = k * Math.PI / 2 + 0.7, c = new THREE.CylinderGeometry(0.22, 0.55, 7, 5); c.translate(0, 3.5, 0);
    kab.push(parca(c, 0x67523f, new THREE.Matrix4().makeRotationY(ry).multiply(MX(0.6, 10.5, 0, 0, 0, -0.95)))); }
  const kabuk = yosunla(birlestir(kab), 0.45, 0x4f7a3a, 13);
  const tac = [], r = rastgele(5), uclar = [];
  for (let k = 0; k < 6; k++) { const a = k * 1.05, rr = k ? 4.2 : 0, s = 4.2 + r() * 2;
    tac.push(parca(new THREE.IcosahedronGeometry(s, 1), 0xe6f0d0, MX(Math.cos(a) * rr + Math.sin(a) * 0.8, k ? 13.5 + r() * 2 : 17, Math.sin(a) * rr, 0, 0, 0, 1, 0.68, 1))); }
  for (let k = 0; k < 12; k++) { const a = r() * 6.28, rr = 3 + r() * 4, L = 4 + r() * 5;
    tac.push(parca(new THREE.CylinderGeometry(0.07, 0.04, L, 3, 1, true), 0xb8d8a0, MX(Math.cos(a) * rr, 11.5 - L / 2, Math.sin(a) * rr)));
    uclar.push(V3(Math.cos(a) * rr, 11.5 - L, Math.sin(a) * rr)); }
  return { kabuk, tac: birlestir(tac), uclar };
}
function kokKemerGeo() { // sarmaşıklı kök kemeri
  const l = [parca(new THREE.TorusGeometry(1, 0.13, 5, 10, Math.PI), 0x5d4a36)];
  const r = rastgele(8);
  for (let i = 0; i < 6; i++) { const a = r() * Math.PI; l.push(parca(new THREE.IcosahedronGeometry(0.16 + r() * 0.1, 0), 0x4f8a3c, MX(Math.cos(a), Math.sin(a), (r() - 0.5) * 0.2))); }
  return yosunla(birlestir(l), 0.4, 0x4f7a3a, 15);
}
function mantarGeo() {
  const sap = [], kep = [], noktalar = [], r = rastgele(17);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + r(), rr = i ? 0.35 + r() * 0.55 : 0, h = i ? 0.35 + r() * 0.5 : 1.0, cr = i ? 0.2 + r() * 0.2 : 0.5, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    sap.push(parca(new THREE.CylinderGeometry(cr * 0.22, cr * 0.32, h, 5, 1, true), 0xe8e2d0, MX(x, h / 2, z)));
    kep.push(parca(new THREE.SphereGeometry(cr, 6, 2, 0, Math.PI * 2, 0, Math.PI / 2), 0xffffff, MX(x, h - 0.02, z, 0, 0, 0, 1, 0.55, 1)));
    kep.push(parca(new THREE.CircleGeometry(cr, 7), 0x8a8a8a, MX(x, h - 0.02, z, Math.PI / 2)));
    noktalar.push(V3(x, h + cr * 0.2, z));
  }
  return { sap: birlestir(sap), kep: birlestir(kep), noktalar };
}
function kristalGeo() {
  const l = [parca(new THREE.IcosahedronGeometry(0.7, 0), 0x2e3140, MX(0, 0.1, 0, 0, 0, 0, 1, 0.5, 1))], r = rastgele(23);
  for (let i = 0; i < 6; i++) {
    const h = i ? 0.6 + r() * 1.1 : 2.0, rr = i ? 0.12 + r() * 0.12 : 0.3, ry = i * 1.15, egim = i ? 0.35 + r() * 0.4 : 0.05;
    const p = new THREE.CylinderGeometry(rr, rr, h, 6); p.translate(0, h / 2, 0);
    const u = new THREE.ConeGeometry(rr, h * 0.45, 6); u.translate(0, h + h * 0.225, 0);
    const m = new THREE.Matrix4().makeRotationY(ry).multiply(MX(i ? 0.25 : 0, 0.1, 0, 0, 0, -egim));
    l.push(parca(p, 0xffffff, m.clone()), parca(u, 0xffffff, m.clone()));
  }
  return birlestir(l);
}
function nilGeo() {
  const yap = birlestir([parca(new THREE.CircleGeometry(1, 10, 0.3, Math.PI * 2 - 0.6), 0x4f7f3a, MX(0, 0, 0, -Math.PI / 2))]);
  const l = [];
  for (const [n, eg, b] of [[7, 0.75, 1], [5, 0.35, 0.8]]) for (let k = 0; k < n; k++) {
    const c = new THREE.ConeGeometry(0.15 * b, 0.55 * b, 3); c.translate(0, 0.27 * b, 0);
    l.push(parca(c, 0xffffff, new THREE.Matrix4().makeRotationY(k * Math.PI * 2 / n + b).multiply(MX(0, 0.04, 0, eg))));
  }
  l.push(parca(new THREE.IcosahedronGeometry(0.1, 0), 0xffd070, MX(0, 0.2)));
  return { yap, cicek: birlestir(l) };
}
function cicekGeo(palet, tohum) {
  const l = [], r = rastgele(tohum);
  for (let i = 0; i < 6; i++) { const a = r() * 6.28, rr = Math.sqrt(r()) * 0.5, h = 0.25 + r() * 0.35, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    l.push(parca(new THREE.CylinderGeometry(0.012, 0.016, h, 3, 1, true), 0x5a8a3a, MX(x, h / 2, z)));
    l.push(parca(new THREE.OctahedronGeometry(0.06 + r() * 0.04, 0), palet[i % palet.length], MX(x, h, z, 0, r(), 0, 1, 0.6, 1))); }
  return birlestir(l);
}
function adacikGeo() {
  const kaya = new THREE.IcosahedronGeometry(1, 2), p = kaya.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const g = Math.sin(x * 5.1 + z * 3.3) * Math.sin(z * 4.7 - y * 2.1) * 0.18;
    if (y > 0) y *= 0.22; else y *= 2.0 + g * 2; x *= 1 + g * 0.6; z *= 1 + g * 0.6; p.setXYZ(i, x, y, z); }
  kaya.computeVertexNormals();
  const l = [parca(kaya, 0x8c7a62), parca(new THREE.CylinderGeometry(1.0, 0.92, 0.16, 12), 0x5f9a40, MX(0, 0.2))];
  const r = rastgele(29);
  for (let i = 0; i < 8; i++) { const a = r() * 6.28, rr = 0.25 + r() * 0.5, L = 0.8 + r() * 1.3, c = new THREE.ConeGeometry(0.045, L, 3); c.translate(0, -L / 2, 0);
    l.push(parca(c, i % 2 ? 0x5a4632 : 0x4e7a38, MX(Math.cos(a) * rr, -0.9 - r() * 0.6 + (1 - rr) * 0.4, Math.sin(a) * rr, (r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3))); }
  l.push(parca(new THREE.CylinderGeometry(0.035, 0.05, 0.5, 4), 0x5d4a36, MX(0.3, 0.5, 0.1)), parca(new THREE.IcosahedronGeometry(0.32, 0), 0x6fa050, MX(0.3, 0.85, 0.1)));
  l.push(parca(new THREE.CylinderGeometry(0.12, 0.13, 0.42, 8), TAS, MX(-0.4, 0.45, -0.2)), parca(new THREE.CylinderGeometry(0.12, 0.13, 0.22, 8), TAS, MX(-0.15, 0.35, -0.5)));
  return yosunla(birlestir(l), 0.55, 0x5f8a3a, 21);
}
function ipMat(d) { // yüzen adacıktan dökülen su ipliği (örnekli)
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
    uniforms: { uZaman: d.U.uZaman, ...THREE.UniformsLib.fog },
    vertexShader: `varying vec2 vUv;
      #include <fog_pars_vertex>
      void main(){ vUv = uv; vec4 p = vec4(position,1.0);
      #ifdef USE_INSTANCING
        p = instanceMatrix * p;
      #endif
      vec4 mvPosition = modelViewMatrix * p; gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uZaman; varying vec2 vUv;
      #include <fog_pars_fragment>
      void main(){ float s = 0.5 + 0.5*sin(vUv.y*40.0 + uZaman*9.0 + vUv.x*6.0);
        float a = (0.35 + 0.4*s) * smoothstep(0.0, 0.3, vUv.x) * (1.0 - smoothstep(0.7, 1.0, vUv.x)) * smoothstep(0.0, 0.55, vUv.y);
        gl_FragColor = vec4(mix(vec3(0.75,0.88,0.95), vec3(1.0), s), a);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }` });
}

// ---------- tek çizimli ışık bulutu: tohum, ateş böceği, mantar/kristal/nilüfer halesi ----------
const IV = `uniform float uZaman, uOlcek, uUzak; attribute vec3 aRenk; attribute vec4 aV; varying vec3 vR; varying float vA;
void main(){ vec3 p = position; float t = uZaman + aV.y*10.0; float a;
  if (aV.z > 0.5 && aV.z < 1.5) { p += vec3(sin(t*0.7+aV.y*3.0)*aV.w, sin(t*1.3)*0.4*aV.w, cos(t*0.55+aV.y*5.0)*aV.w); a = 0.5+0.5*sin(t*2.6+aV.y*20.0); a = 0.15 + a*a*0.85; }
  else if (aV.z > 1.5) { float u = fract(t*0.045 + aV.y); p += vec3(sin(t*0.4+aV.y*7.0)*1.6, u*aV.w, cos(t*0.33+aV.y*3.0)*1.6); a = sin(u*3.14159); }
  else { a = 0.75 + 0.25*sin(t*1.4); }
  vec4 mv = modelViewMatrix*vec4(p,1.0); float uz = -mv.z;
  gl_PointSize = clamp(aV.x*uOlcek/max(uz,0.1), 1.5, 90.0);
  vA = a * (1.0 - smoothstep(uUzak*0.55, uUzak, uz)) * smoothstep(0.5, 3.0, uz); vR = aRenk; gl_Position = projectionMatrix*mv; }`;
const IF = `varying vec3 vR; varying float vA; void main(){ float d = length(gl_PointCoord-0.5);
  float a = ((1.0 - smoothstep(0.0, 0.5, d))*0.45 + (1.0 - smoothstep(0.0, 0.14, d))*0.9) * vA; if (a < 0.01) discard; gl_FragColor = vec4(vR, a);
  #include <colorspace_fragment>
}`;
class Isiklar {
  constructor() { this.p = []; this.c = []; this.v = []; this.r = rastgele(61); }
  ekle(x, y, z, renk, boy, tip = 0, yar = 0) { const k = new THREE.Color(renk); this.p.push(x, y, z); this.c.push(k.r, k.g, k.b); this.v.push(boy, this.r(), tip, yar); }
  kur(d, uzak) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('aRenk', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aV', new THREE.Float32BufferAttribute(this.v, 4));
    this.mat = new THREE.ShaderMaterial({ vertexShader: IV, fragmentShader: IF, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uZaman: d.U.uZaman, uOlcek: { value: 400 }, uUzak: { value: uzak } } });
    this.nokta = new THREE.Points(g, this.mat); this.nokta.frustumCulled = false; this.nokta.renderOrder = 9; d.S.add(this.nokta);
    return this.p.length / 3;
  }
}

// ---------- yerleşim ----------
const ROTA = [[0, -445, 0, -350], [0, -445, 4, -372], [4, -372, -130, -170], [-131, -164, -340, 46], [-340, 46, -200, 240], [-336, 46, -150, 215],
  [-300, 345, 6, 420], [6, 395, 6, 494], [6, 494, 186, 39], [186, 39, 150, 120], [150, 120, 236, 236], [4, -372, -112, -150]];
for (let i = 0; i < SAZ_YOL.length - 1; i++) ROTA.push([SAZ_YOL[i].x, SAZ_YOL[i].z, SAZ_YOL[i + 1].x, SAZ_YOL[i + 1].z]);
function rotaUzak(x, z) {
  let en = 1e9;
  for (const [ax, az, bx, bz] of ROTA) { const abx = bx - ax, abz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * abx + (z - az) * abz) / (abx * abx + abz * abz)));
    en = Math.min(en, Math.hypot(x - ax - abx * t, z - az - abz * t)); }
  return en;
}
const egim = (x, z) => Math.abs(yukseklik(x + 2, z) - yukseklik(x - 2, z)) + Math.abs(yukseklik(x, z + 2) - yukseklik(x, z - 2));

export async function fantastikKur(d, { glbYukle, varMi, dokun, yasak = [] }) {
  const yog = dokun || Kalite.tel ? 0.5 : 1;
  // Telefon bütçesi (innerHeight < 500): uzak nesneler daha yakında söner, gölge atanlar azalır; yakın plan aynı kalır
  const tel = Kalite.tel, uzakK = tel ? 0.55 : 1;
  const r = rastgele(4242), I = new Isiklar(), L = {}, sayi = {}, carpan = [], konma = [], vay = [];
  const liste = ad => (L[ad] ||= []);
  const bos = (x, z, rr) => !yasak.some(y => Math.hypot(x - y.x, z - y.z) < y.r + rr);
  const ekle = (ad, o) => liste(ad).push(Object.assign({ ry: r() * 6.28 }, o));
  const renk = h => new THREE.Color(h);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
  const dunyaNokta = (o, v) => { E.set(o.rx || 0, o.ry, o.rz || 0); Q.setFromEuler(E); M4.compose(V3(o.x, o.y, o.z), Q, V3(o.sx || o.s, o.s, o.sz || o.s)); return v.clone().applyMatrix4(M4); };

  // modeller (Tripo): güvercinlik kayası, dev taş güvercin heykeli
  const yol = a => 'model/v3/' + a + '.glb';
  // P7 telefon bütçesi: telefonda (innerHeight < 500) güvercinlik bacası 11.820 yerine 2.471 üçgenlik yerel LOD (meshopt sloppy, kredisiz)
  const [gk, hk] = await Promise.all([tel && varMi(yol('guvercinlik_lod')) ? 'guvercinlik_lod' : 'guvercinlik', 'kus_heykeli'].map(a => varMi(yol(a)) ? glbYukle(yol(a)) : Promise.resolve(null)));

  // --- geometriler ---
  const G = {
    sutun: sutunGeo(false), sutunK: sutunGeo(true), kemer: kemerGeo(false), kemerK: kemerGeo(true), suKemeri: suKemeriGeo(), levha: levhaGeo(), blok: blokGeo(),
    agac: agacGeo(), kok: kokKemerGeo(), mantar: mantarGeo(), kristal: kristalGeo(), nil: nilGeo(), adacik: adacikGeo(),
    cicekS: cicekGeo([0xfff6e0, 0xffd54a, 0xff9a5a, 0xff8fb8], 31), cicekK: cicekGeo([0xb48cff, 0x7fc8ff, 0xfff6e0, 0xff8fb8], 37),
  };
  const kayaM = tasMat();
  const KEP = [0x5ff0ff, 0xb18cff, 0xffc86a, 0x8fffc0, 0xff9ad8], KRI = [0x8fe8ff, 0xc09cff, 0xffa8d8, 0x9fffd8], NIL = [0xffd6ec, 0xfff0c0, 0xffffff, 0xd8e8ff];

  // ===== yardımcı yerleştiriciler =====
  const mantarKoy = (x, z, s, kr, zorla) => {
    if (!zorla && !bos(x, z, 1)) return;
    const h = yukseklik(x, z); if (h < -0.4) return;
    const o = { x, z, y: Math.max(h, -0.2) - 0.05, s, ry: r() * 6.28, c: renk(kr ?? KEP[Math.floor(r() * KEP.length)]) };
    liste('mantarSap').push(o); liste('mantarKep').push(o);
    for (const n of G.mantar.noktalar) { const w = dunyaNokta(o, n); I.ekle(w.x, w.y, w.z, o.c, 0.9 * s * (0.6 + n.y * 0.4), 0); }
  };
  const kristalKoy = (x, z, s, kr, ry) => {
    const o = { x, z, y: Math.max(yukseklik(x, z), -0.6) - 0.2, s, ry: ry ?? r() * 6.28, rx: (r() - 0.5) * 0.2, c: renk(kr ?? KRI[Math.floor(r() * KRI.length)]) };
    liste('kristal').push(o); I.ekle(x, o.y + 1.2 * s, z, o.c, 3.2 * s, 0); I.ekle(x, o.y + 2.2 * s, z, o.c, 1.2 * s, 1, 1.5 * s);
  };
  const nilKoy = (x, z, s) => { const o = { x, z, y: 0.04, s, ry: r() * 6.28, c: renk(NIL[Math.floor(r() * NIL.length)]) };
    liste('nilYap').push(o); liste('nilCicek').push(o); I.ekle(x, 0.35 * s, z, 0xffd890, 1.3 * s, 0); };
  const nilHalka = (cx, cz, R, n) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r() * 0.2, x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R; if (yukseklik(x, z) < -0.25) nilKoy(x, z, 1.1 + r() * 0.7); } };
  const cicekTarla = (cx, cz, R, n, soguk) => {
    for (let i = 0, k = 0; i < n * 4 && k < n; i++) { const a = r() * 6.28, rr = Math.sqrt(r()) * R, x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr, h = yukseklik(x, z);
      if (h < 0.35 || h > 30 || sazlikF(x, z) > 0.3 || !bos(x, z, 1) || egim(x, z) > 3) continue;
      const t = 0.85 + r() * 0.15;
      ekle(soguk ? 'cicekK' : 'cicekS', { x, z, y: h - 0.05, s: 1.6 + r() * 1.4, c: new THREE.Color(t, t, t) }); k++;
      if (r() < 0.06) I.ekle(x, h + 1 + r(), z, soguk ? 0xb8d8ff : 0xffe2a0, 0.35, 1, 1.2); }
  };
  const tohumBulutu = (cx, cy, cz, R, n, kr = 0xfff0c0, H = 18) => { for (let i = 0; i < n * yog; i++) { const a = r() * 6.28, rr = Math.sqrt(r()) * R;
    I.ekle(cx + Math.cos(a) * rr, cy + r() * 6, cz + Math.sin(a) * rr, r() < 0.7 ? kr : 0xd8ffd0, 0.8 + r() * 0.6, 2, H * (0.6 + r() * 0.6)); } };
  const atesBocegi = (cx, cz, R, n, kr = 0xd8ff8a, y0 = 0.8, y1 = 5) => { for (let i = 0; i < n * yog; i++) { const a = r() * 6.28, rr = Math.sqrt(r()) * R, x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
    I.ekle(x, zemin(x, z) + y0 + r() * (y1 - y0), z, kr, 0.32 + r() * 0.2, 1, 1.5 + r() * 2.5); } };
  const sutunKoy = (x, z, kirik, s = 1, ek = {}) => { const h = yukseklik(x, z); ekle(kirik ? 'sutunK' : 'sutun', { x, z, y: h - 0.4 - (ek.bat || 0), s, rx: (r() - 0.5) * (ek.egik ?? 0.06), rz: (r() - 0.5) * (ek.egik ?? 0.06), ry: r() * 6.28 }); return h; };
  const sutunDizisi = (x0, z0, yon, n, ara, ek = {}) => {
    const dx = Math.sin(yon), dz = Math.cos(yon); let onceki = null;
    for (let i = 0; i < n; i++) { const x = x0 + dx * ara * i, z = z0 + dz * ara * i;
      if (r() < 0.12) { onceki = null; ekle('sutunYat', { x: x + dz * 3, z: z - dx * 3, y: Math.max(yukseklik(x + dz * 3, z - dx * 3), -2.5) + 0.7, s: 1, rz: Math.PI / 2, ry: yon + (r() - 0.5) * 0.8 }); continue; }
      const kirik = r() < (ek.kirik ?? 0.5), h = yukseklik(x, z) - 0.4 - (ek.bat || 0);
      ekle(kirik ? 'sutunK' : 'sutun', { x, z, y: h, s: 1, rx: (r() - 0.5) * 0.05, rz: (r() - 0.5) * 0.05, ry: yon });
      if (!kirik && onceki && r() < 0.8) ekle('blok', { x: (x + onceki.x) / 2, z: (z + onceki.z) / 2, y: Math.max(h, onceki.h) + 11.2, s: 1, sx: ara / 1.6 + 0.6, sz: 1.6, ry: yon - Math.PI / 2, c: new THREE.Color(1, 1, 1) });
      onceki = kirik ? null : { x, z, h };
      if (r() < 0.4) ekle('blok', { x: x + (r() - 0.5) * 7, z: z + (r() - 0.5) * 7, y: Math.max(yukseklik(x, z), -2.5) + 0.2, s: 0.7 + r() * 0.6, sx: 0.8 + r(), rx: (r() - 0.5) * 0.5, rz: (r() - 0.5) * 0.5 });
    }
  };
  const levhaKoy = (x, z, yuz, s = 1.2, egik = 0.1) => ekle('levha', { x, z, y: yukseklik(x, z) - 0.25, s, ry: yuz, rx: (r() - 0.5) * egik, rz: (r() - 0.5) * egik });
  const bakYaw = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);

  // Ç1 SAHİPLİK (TASARIM_CESITLILIK.md K1): her ana yapı türü tek bölgede. Güvercinlik + badem: Şafak. Dev ağaç, kök kemeri: Söğüt.
  // Su kemeri + kavak: Değirmen. Fener kalıntısı + iskele: Sazlık. Teras, kabartmalı levha, kristal, eğrelti: Şelale.
  // Sütun, kemer, heykel, ardıç: Fırtına. Yüzen adacık: İç Göl. Global saçılım kaldırıldı.
  const SAHIP = {}; const sahip = (tur, bolge) => { (SAHIP[tur] ||= new Set()).add(bolge); };
  const yeniM = a => 'model/v3/cesitlilik/' + a + '.glb';
  const [mBadem, mArdic, mEgrelti, mFener] = await Promise.all(['badem_agaci', 'ardic', 'egrelti_perdesi', 'fener_kalintisi'].map(a => varMi(yeniM(a)) ? glbYukle(yeniM(a)) : Promise.resolve(null)));
  // modelin baskın yön vektörü (yerel xz): üst/alt kütle merkezleri farkı (ardıç eğilmesi, eğrelti saçak yüzü)
  const yonBul = (geo, ust) => { const p = geo.attributes.position; let ax = 0, az = 0, an = 0, bx = 0, bz = 0, bn = 0; geo.computeBoundingBox(); const H = geo.boundingBox.max.y;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (ust ? y > H * 0.6 : y < H * 0.45) { ax += p.getX(i); az += p.getZ(i); an++; } else if (ust ? y < H * 0.15 : y > H * 0.75) { bx += p.getX(i); bz += p.getZ(i); bn++; } }
    return Math.atan2(ax / Math.max(1, an) - bx / Math.max(1, bn), az / Math.max(1, an) - bz / Math.max(1, bn)); };   // yerel açı (atan2(x,z))
  const GM = {}; for (const [ad, m] of [['badem', mBadem], ['ardic', mArdic], ['egrelti', mEgrelti], ['fener', mFener]]) if (m) { const t = tabanaOturt(tekGeometri(m)); t.mat = t.mat.clone(); GM[ad] = t; }

  // ===== 1) ŞAFAK KIYISI: güvercinlik vadisi, çiçekli badem, lavanta tarlası =====
  const bacalar = [];
  const bacaAday = [[-40, -425, 28], [44, -418, 26], [-72, -400, 32], [80, -395, 30], [-112, -425, 40], [118, -418, 38], [-150, -400, 46], [152, -392, 44],
    [-60, -440, 24], [66, -436, 24], [-190, -430, 52], [192, -425, 50], [-36, -472, 26], [42, -476, 28], [-100, -470, 36], [104, -468, 34], [-130, -370, 34], [136, -365, 34]];
  for (const [x, z, s] of bacaAday) { if (bacalar.length >= Math.round(16 * (yog === 1 ? 1 : 0.6))) break;
    const h = yukseklik(x, z); if (h < 0.4 || Math.abs(x) < 22) continue;
    bacalar.push({ x, z, y: h - 0.8, s, ry: r() * 6.28, rx: (r() - 0.5) * 0.05 }); carpan.push({ x, z, r: s * 0.36 + 0.4, rTepe: s * 0.17 + 0.4, yb: h - 0.8, h: s, y0: -5, y1: s * 0.85 }); }     // JAM v2: koni (görsel taban yarıçapı 0,34 s)
  L.baca = bacalar; sahip('baca', 'safak');
  const LAV = [0xd6b8ff, 0xb48cff, 0xffd8f0, 0xfff6e0];
  cicekTarla(0, -420, 48, Math.round(240 * yog), true); cicekTarla(-70, -430, 30, Math.round(100 * yog), true); cicekTarla(70, -425, 30, Math.round(100 * yog), true);
  // çiçekli badem: bacaların arasında, rota dışında (çarpışma silindiri gövdede)
  if (GM.badem) { const bd = [];
    for (let i = 0; i < 3000 && bd.length < (tel ? 9 : 16); i++) { const x = (r() - 0.5) * 360, z = -470 + r() * 120, h = yukseklik(x, z);
      if (h < 0.8 || h > 30 || egim(x, z) > 3.5 || !bos(x, z, 8) || rotaUzak(x, z) < 12 || Math.abs(x) < 16) continue;
      if (bd.some(a => Math.hypot(a.x - x, a.z - z) < 18) || bacalar.some(a => Math.hypot(a.x - x, a.z - z) < a.s * 0.28 + 6)) continue;
      const s = 9 + r() * 5; bd.push({ x, z, y: h - 0.3, s, ry: r() * 6.28 }); carpan.push({ x, z, r: 0.9, y0: -5, y1: s * 0.5 });
      for (let k = 0; k < 3; k++) I.ekle(x + (r() - 0.5) * s * 0.6, h + s * (0.55 + r() * 0.3), z + (r() - 0.5) * s * 0.6, 0xffd8e8, 0.7, 2, 6); }
    L.badem = bd; sahip('badem', 'safak'); }
  tohumBulutu(0, 1, -430, 60, 160, 0xffd8e0, 22); atesBocegi(0, -440, 55, 50, 0xffe0f0);
  vay.push('Şafak: peri bacası güvercinlikleri, çiçekli badem ağaçları, lavanta tarlası, pembe şafak');

  // ===== 2) SÖĞÜT KOYU: dev söğüt, ışık tohumu, mantar halkası, nilüfer halkaları, kök kemerleri, dev yaşlı ağaçlar =====
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283 + r() * 0.2, rr = 12 + r() * 8; mantarKoy(-130 + Math.cos(a) * rr, -170 + Math.sin(a) * rr, 2.6 + r() * 2.6, undefined, true); }
  for (let i = 0; i < 26; i++) { const a = r() * 6.28, rr = 6 + r() * 14; I.ekle(-130 + Math.cos(a) * rr, 4 + r() * 18, -170 + Math.sin(a) * rr, 0xfff2b0, 1.6 + r() * 1.4, 1, 2 + r() * 2); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.4, rr = 22 + r() * 6, x = -130 + Math.cos(a) * rr, z = -170 + Math.sin(a) * rr;
    ekle('kok', { x, z, y: Math.max(yukseklik(x, z), -0.8) - 0.4, s: 3 + r() * 3, ry: a + Math.PI / 2 }); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.2, rr = 50 + r() * 10; nilHalka(-130 + Math.cos(a) * rr, -170 + Math.sin(a) * rr, 5 + r() * 3, 9); }
  tohumBulutu(-130, 2, -170, 30, 320, 0xfff4c8, 34); atesBocegi(-130, -170, 40, 90, 0xd8ff8a, 1, 8);
  // dev yaşlı ağaçlar yalnız Söğüt Koyu çevresinde (eski genel saçılım 34 ağaç)
  const agaclar = [];
  for (let i = 0; i < 4000 && agaclar.length < 9 * yog + 1; i++) {
    const a = r() * 6.28, rr = 40 + r() * 170, x = -130 + Math.cos(a) * rr, z = -170 + Math.sin(a) * rr, h = yukseklik(x, z);
    if (h < 1.0 || h > 24 || !bos(x, z, 14) || rotaUzak(x, z) < 16 || egim(x, z) > 4 || baskin(x, z) !== 'sogut') continue;
    if (agaclar.some(q => Math.hypot(q.x - x, q.z - z) < 30)) continue;
    const s = 1.1 + r() * 0.9, o = { x, z, y: h - 0.6, s, ry: r() * 6.28, c: renk([0x5e9a48, 0x4f9a86, 0x6aa850][Math.floor(r() * 3)]) };
    agaclar.push(o); carpan.push({ x, z, r: 1.9 * s, y0: -5, y1: 12 * s });
    for (const u of G.agac.uclar) if (r() < 0.6) { const w = dunyaNokta(o, u); I.ekle(w.x, w.y, w.z, r() < 0.5 ? 0xd8ff9a : 0xffe0a0, 0.6 * s, 0); }
    for (let k = 0; k < 4; k++) { const b2 = r() * 6.28, r2 = (3 + r() * 6) * s; mantarKoy(x + Math.cos(b2) * r2, z + Math.sin(b2) * r2, 1 + r() * 1.3); }
    atesBocegi(x, z, 14 * s, 10, 0xd8ff8a, 1, 6);
  }
  L.agacKabuk = agaclar; L.agacTac = agaclar; sahip('agac', 'sogut'); sahip('kok', 'sogut');
  // uçuşan yapraklar yalnız söğüt çevresinde
  for (let i = 0, k = 0; i < 3000 && k < 220 * yog; i++) { const a = r() * 6.28, rr = Math.sqrt(r()) * 120, x = -130 + Math.cos(a) * rr, z = -170 + Math.sin(a) * rr;
    ekle('yaprak', { x, z, y: zemin(x, z) + 14 + r() * 12, s: 1, ry: 0, c: renk([0x9bc860, 0xd8e850, 0x80b868][Math.floor(r() * 3)]) }); k++; }
  vay.push('Söğüt: dev söğüt, yükselen ışık tohumları, ışıldayan mantar halkası, nilüfer halkaları, kök kemerleri, yaşlı dev ağaçlar');

  // ===== 3) DEĞİRMEN YAMACI: su kemeri (tek yerde), sıcak çiçek bantları =====
  const A = [-455, -15], B = [-330, 170], uz = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.floor(uz / 12), ry = Math.atan2(-(B[1] - A[1]), B[0] - A[0]);
  const ux = (B[0] - A[0]) / uz, uzz = (B[1] - A[1]) / uz;
  for (let i = 0; i < n; i++) {
    if (i === 7 || i === 8) continue;                           // yıkık aralık
    const x = A[0] + ux * 12 * i, z = A[1] + uzz * 12 * i, bat = i >= n - 3 ? 6 + (i - n + 3) * 3 : 0;
    const o = { x, z, y: 24 - bat, s: 1, ry, rz: bat ? 0.05 : 0 }; ekle('suKemeri', o); ekle('suSerit', o);
    if (i === 6) { const p = selalePerde(d, 2.4, 25); p.position.set(x + ux * 12, 12, z + uzz * 12); p.rotation.y = ry + Math.PI / 2; d.S.add(p); }
  }
  sahip('suKemeri', 'degirmen');
  tohumBulutu(-328, 0.5, 55, 16, 60, 0xfff0b0, 16);
  for (const [cx, cz, R] of [[-310, 10, 30], [-380, 100, 26], [-410, 40, 22], [-300, 110, 24]]) cicekTarla(cx, cz, R, Math.round(110 * yog), false);
  vay.push('Değirmen: yarı yıkık su kemeri (aralıktan dökülen su), kavak sırası, bal sarısı çiçek bantları, öğle ışığı');

  // ===== 4) SİSLİ SAZLIK: batık liman (fener kalıntıları, iskele babaları, rıhtım), dev fener mantarlar =====
  const FEN = [[-180, 330, 26], [-236, 318, 17], [-340, 250, 19], [-318, 384, 15]];
  if (GM.fener) { L.fener = [];
    for (const [x, z, s] of FEN) { const h = Math.min(yukseklik(x, z), 0.3); L.fener.push({ x, z, y: h - 1.6, s, ry: r() * 6.28, rx: (r() - 0.5) * 0.06 }); carpan.push({ x, z, r: s * 0.26, y0: -5, y1: s * 0.92 });
      I.ekle(x, h - 1.6 + s * 0.78, z, 0xffe6a8, 5 * s / 20, 0); }
    sahip('fener', 'sazlik'); }
  // iskele babaları ve yıkık rıhtım: labirent girişinde ve fenerin önünde (ahşap renkli blok)
  for (const [x0, z0, yon, adet] of [[-160, 236, 2.0, 7], [-196, 324, 0.4, 6], [-326, 268, 2.5, 5]]) {
    const dx = Math.sin(yon), dz = Math.cos(yon);
    for (let i = 0; i < adet; i++) for (const sd of [-1, 1]) { const x = x0 + dx * i * 4.2 + dz * sd * 1.8, z = z0 + dz * i * 4.2 - dx * sd * 1.8;
      if (yolUzak(x, z) < 6) continue; ekle('baba', { x, z, y: Math.min(yukseklik(x, z), 0.2) - 0.8, s: 1, sx: 1, rx: (r() - 0.5) * 0.18, rz: (r() - 0.5) * 0.18 }); }
    for (let i = 0; i < adet - 2; i++) { const x = x0 + dx * i * 4.2, z = z0 + dz * i * 4.2; if (yolUzak(x, z) < 5 || r() < 0.3) continue;
      ekle('rihtim', { x, z, y: 0.35 + (r() - 0.5) * 0.2, s: 1, ry: yon, rz: (r() - 0.5) * 0.12 }); } }
  sahip('baba', 'sazlik'); sahip('rihtim', 'sazlik');
  for (let i = 0; i < 70 * yog; i++) { const a = r() * 6.28, rr = 30 + r() * 100, x = -270 + Math.cos(a) * rr, z = 300 + Math.sin(a) * rr;
    if (sazlikF(x, z) > 0.2 && yolUzak(x, z) > 7) mantarKoy(x, z, 2.2 + r() * 2.2, [0x9fe0ff, 0xc8d8ff, 0x8fffd8][Math.floor(r() * 3)]); }
  // yol kenarında sazların üstüne çıkan dev ışıldayan mantarlar (sisin içinde fener gibi)
  for (let i = 0; i < SAZ_YOL.length - 1; i++) { const a = SAZ_YOL[i], b = SAZ_YOL[i + 1], L2 = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / L2, dz = (b.z - a.z) / L2;
    for (let t = 4; t < L2; t += 11) { const sd = i % 2 ? 1 : -1, x = a.x + dx * t - dz * sd * 8.5, z = a.z + dz * t + dx * sd * 8.5;
      if (yolUzak(x, z) < 7.5) continue; mantarKoy(x, z, 4.5 + r() * 3, [0x5ff0ff, 0xb8e8ff, 0x8fffc0][Math.floor(r() * 3)]);
      I.ekle(x, 6, z, 0xb8f8ff, 7, 0); } }
  atesBocegi(-270, 300, 110, 180, 0xd8f0ff, 1.5, 7);
  vay.push('Sazlık: gümüş sisin içinde batık liman: basık fener kalıntıları, iskele babaları, yıkık rıhtım, dev fener mantarlar');

  // ===== 5) ŞELALE UÇURUMU: taş teras şehri, eğrelti perdeleri, kristal oda (perde arkası), kabartmalı levhalar =====
  const OX = 6, OZ = 492;
  const odaY = (x, z) => Math.max(-0.7, Math.min(yukseklik(x, z), 0.3));
  for (let i = 0; i < 14; i++) { const a = Math.PI * (-0.1 + 1.2 * i / 13), rr = 9 + r() * 3.5, x = OX + Math.cos(a) * rr, z = OZ + Math.sin(a) * rr, s = 1.1 + r() * 0.9, kr = renk(i % 3 ? 0x8fe8ff : 0x9fffd8);
    const o = { x, z, y: odaY(x, z) - 0.3, s, ry: r() * 6.28, rx: (r() - 0.5) * 0.3, rz: (r() - 0.5) * 0.3, c: kr }; liste('kristal').push(o);
    I.ekle(x, o.y + 1.2 * s, z, kr, 3.4 * s, 0); I.ekle(x, o.y + 2.2 * s, z, kr, 1.2 * s, 1, 1.5 * s); }
  // oda duvarı: sütun yerine alçak teras basamakları (sütun yalnız Fırtına'da)
  for (let i = 0; i < 6; i++) { const a = Math.PI * (0.15 + 0.7 * i / 5), x = OX + Math.cos(a) * 12, z = OZ + Math.sin(a) * 12;
    ekle('blok', { x, z, y: odaY(x, z) + 0.2, s: 1.4, sx: 2.2, ry: a + Math.PI / 2, c: new THREE.Color(0.85, 1, 1) }); }
  for (const sx of [-1, 1]) { const x = OX + sx * 7.5, z = OZ + 9.5; ekle('levha', { x, z, y: odaY(x, z) - 0.3, s: 1.5, ry: bakYaw(x, z, OX, OZ) }); }
  for (let i = 0; i < 90; i++) { const a = r() * 6.28, rr = r() * 14; I.ekle(OX + Math.cos(a) * rr, 0.5 + r() * 12, OZ + Math.sin(a) * rr, r() < 0.6 ? 0x9fe8ff : 0xb8fff0, 0.4 + r() * 0.4, 1, 1 + r() * 2); }
  // Teras Şehri: uçurum yüzünde kat kat taş teraslar (yükselen basamak uçuruma doğru)
  const TER = [[-96, 420, 1.1], [-132, 428, 1.0], [76, 420, 1.1], [116, 426, 0.95], [-88, 470, 1.0], [96, 472, 0.95], [-150, 446, 0.9], [156, 446, 0.9]];
  for (const [x, z, s] of TER) { const y = Math.min(yukseklik(x, z), yukseklik(x, z + 10)) - 0.6;
    ekle('teras', { x, z, y, s, ry: Math.PI + (x > 0 ? -0.12 : 0.12) }); carpan.push({ x, z: z + 10 * s, r: 12 * s, y0: -5, y1: y + 10 * s }); }
  levhaKoy(-40, 404, bakYaw(-40, 404, 6, 360), 1.3); levhaKoy(52, 406, bakYaw(52, 406, 6, 360), 1.2);
  for (let i = 0; i < 16; i++) { const sx = i % 2 ? 1 : -1, x = 6 + sx * (14 + r() * 40), z = 424 + r() * 10; kristalKoy(x, z, 1.2 + r() * 1.3, i % 3 ? 0x8fe8ff : 0x9fffd8); }
  // eğrelti perdeleri: uçurum yüzüne asılı, saçaklı yüz havuza, çıplak arka yüz uçuruma
  // P7 düzeltme: uzaktan küçük yeşil leke gibi okunuyordu. Artık daha az ama 2-2,5 kat büyük perde, uçurum kenarından sarkar
  // (tepesi uçurum dudağında), şelalenin iki yanında kümelenir; hafif kendi ışığı gri duvardan ayırır.
  if (GM.egrelti) { const yon = yonBul(GM.egrelti.geo, false); L.egrelti = [];
    GM.egrelti.mat.emissive = new THREE.Color(0x3c7a5a); GM.egrelti.mat.emissiveIntensity = 0.45; if (GM.egrelti.mat.map) GM.egrelti.mat.emissiveMap = GM.egrelti.mat.map;
    const EG = [[-24, 20], [-44, 17], [38, 21], [58, 18], [-30, 13, 0.55], [46, 14, 0.6], [-74, 19], [86, 19], [-104, 16], [116, 16]];
    for (const [x, s, alt = 0] of EG.slice(0, tel ? 7 : 10)) { const ust = yukseklik(x, 476), y = ust * (1 - alt) - s * 0.92 + alt * 6;   // tepe uçurum dudağında (alt: duvarın ortası)
      let z = 420; while (z < 490 && yukseklik(x, z) < y + s * 0.55) z += 0.5;   // uçurum yüzü: arazinin perdenin ortası yüksekliğine çıktığı z
      L.egrelti.push({ x, z: z - s * 0.22, y, s, ry: Math.PI - yon }); }     // saçak yüzü -z (havuz) yönüne, çıplak arka yüz uçuruma
    sahip('egrelti', 'selale'); }
  tohumBulutu(6, 0.5, 410, 38, 200, 0xd8fff8, 30); atesBocegi(6, 400, 50, 60, 0xb8fff0, 1, 9);
  sahip('teras', 'selale'); sahip('levha', 'selale'); sahip('kristal', 'selale');
  vay.push('Şelale: uçurum yüzünde taş teras şehri, sarkan eğrelti perdeleri, kıyıda kristaller, perde arkasında kristal oda');

  // ===== 6) FIRTINA PLATOSU: rüzgâr meydanı (sütun dizileri, kemerler, yalnız burada), dev taş güvercin, rüzgârla eğilmiş ardıç =====
  const HX = 300, HZ = 304;
  let heykel = null;
  if (hk) { altDolgu(hk, 0.5, 0xb8b0a0);
    const h = oturt(hk, 34, 'y'); h.position.set(HX, yukseklik(HX, HZ) - 1.2, HZ); h.rotation.set(0.05, bakYaw(HX, HZ, 236, 236) - 0.6, -0.06); d.S.add(h); heykel = h;
    if (tel) h.traverse(m => { if (m.isMesh) m.castShadow = false; });   // telefonda 39 bin üçgenlik heykel gölge geçişine girmez
    carpan.push({ x: HX, z: HZ, r: 9, y0: -5, y1: 30 });
    const n = yuzeyNoktasi(h, HX, HZ, 120); if (n) konma.push({ poz: n.add(V3(0, 0.15, 0)), yaw: 0, ad: 'heykel' });
    sahip('heykel', 'firtina'); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, x = HX + Math.cos(a) * 30, z = HZ + Math.sin(a) * 30; if (r() < 0.2) continue; sutunKoy(x, z, r() < 0.6, 1, { egik: 0.12 }); }
  ekle('kemerK', { x: HX - 40, z: HZ + 18, y: yukseklik(HX - 40, HZ + 18) - 0.4, s: 1.2, ry: bakYaw(HX - 40, HZ + 18, HX, HZ) });
  ekle('kemer', { x: HX + 22, z: HZ - 42, y: yukseklik(HX + 22, HZ - 42) - 0.4, s: 1.1, ry: bakYaw(HX + 22, HZ - 42, HX, HZ) });
  // meydana çıkan sütunlu yol ve iki ek kemer (eski genel saçılımdaki kemer/sütunlar buraya toplandı)
  sutunDizisi(330, 230, -0.35, 7, 7, { kirik: 0.45 }); sutunDizisi(250, 350, 1.9, 6, 7, { kirik: 0.55 }); sutunDizisi(352, 330, 0.6, 5, 7, { kirik: 0.6 });
  ekle('kemer', { x: 322, z: 252, y: yukseklik(322, 252) - 0.4, s: 1.05, ry: -0.35 });
  ekle('kemerK', { x: 262, z: 340, y: yukseklik(262, 340) - 0.4, s: 1.0, ry: 1.9 });
  for (let i = 0; i < 16; i++) ekle('blok', { x: HX + (r() - 0.5) * 50, z: HZ + (r() - 0.5) * 50, y: yukseklik(HX, HZ) + 0.1, s: 0.8 + r(), sx: 1 + r(), rx: (r() - 0.5) * 0.6, rz: (r() - 0.5) * 0.6 });
  // ardıç: hepsi aynı rüzgârla eğik; eğilme düzlemi ana bakış yönüne (güneybatıdan meydana) dik, siluet yandan okunur
  if (GM.ardic) { const yon = yonBul(GM.ardic.geo, true), ruz = Math.atan2(0.76, -0.65); L.ardic = [];
    for (let i = 0; i < 3000 && L.ardic.length < (tel ? 9 : 15); i++) { const a = r() * 6.28, rr = 36 + r() * 85, x = HX - 30 + Math.cos(a) * rr, z = HZ - 30 + Math.sin(a) * rr, h = yukseklik(x, z);
      if (h < 0.6 || h > 40 || !bos(x, z, 6) || rotaUzak(x, z) < 12 || egim(x, z) > 4 || baskin(x, z) !== 'firtina' || L.ardic.some(q => Math.hypot(q.x - x, q.z - z) < 16)) continue;
      const s = 8 + r() * 5; L.ardic.push({ x, z, y: h - 0.4, s, ry: ruz - yon + (r() - 0.5) * 0.25 }); carpan.push({ x, z, r: 0.8, y0: -5, y1: s * 0.5 }); }
    sahip('ardic', 'firtina'); }
  tohumBulutu(HX, 2, HZ, 30, 60, 0xc8c0ff, 30);
  sahip('sutun', 'firtina'); sahip('kemer', 'firtina');
  vay.push('Fırtına: sütunlu rüzgâr meydanı ve kemerler, kanatları açık dev taş güvercin, rüzgârla eğilmiş ardıçlar, kurşuni gök');

  // ===== 7) İÇ GÖL: yüzen adalar takımadası, beyaz nilüfer tarlaları, altın akşam =====
  const ADA = [[60, 34, 40, 13], [130, 46, 100, 15], [10, 40, 110, 11], [90, 52, -20, 12], [170, 38, 20, 10], [40, 58, 160, 14], [-30, 48, -10, 9],
    [140, 64, 170, 12], [150, 50, 100, 11], [20, 36, 60, 8], [100, 42, 150, 10], [80, 70, 70, 13], [-40, 54, 130, 10], [160, 60, -40, 11], [40, 50, -60, 12]];
  for (const [x, y, z, s] of ADA) { const o = { x, y, z, s, ry: r() * 6.28, rz: (r() - 0.5) * 0.08 }; ekle('adacik', o); if (r() < 0.75) ekle('ip', o);
    tohumBulutu(x, y - 6, z, s * 1.3, 14, 0xffe0a8, 14); I.ekle(x, y + 0.6 * s, z, 0xffd8a0, 2.5, 0); }
  sahip('adacik', 'icgol');
  for (let i = 0, k = 0; i < 4000 && k < 16; i++) { const x = -60 + r() * 260, z = -80 + r() * 240, h = yukseklik(x, z);
    if (h > -0.8 || h < -3.4 || baskin(x, z) !== 'icgol' || !bos(x, z, 8)) continue; nilHalka(x, z, 4 + r() * 4, 7 + Math.floor(r() * 5)); k++; }
  vay.push('İç Göl: yüzen taş adalar takımadası, beyaz nilüfer halkaları, altın akşam ışığı');
  // uçuşan tüyler yalnız Şafak'ta (güvercinlik)
  for (let i = 0, k = 0; i < 2000 && k < 140 * yog; i++) { const x = (r() - 0.5) * 300, z = -470 + r() * 110; ekle('tuy', { x, z, y: zemin(x, z) + 14 + r() * 12, s: 1, ry: 0, c: new THREE.Color(1, 0.97, 0.9) }); k++; }
  // sahiplik denetimi için yerleşim bölgesi (gerçek konumdan)
  const YER = {}; for (const [tur, l] of Object.entries(L)) if (l && l.length) { const t2 = tur.replace(/K$|Yat$|Kabuk$|Tac$|Sap$|Kep$|Yap$|Cicek$/, ''); YER[t2] ||= new Set(); for (const o of l) YER[t2].add(baskin(o.x, o.z)); }
  // ===== InstancedMesh kurulumu =====
  const tac = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true }); salinim(tac, d.U, 0.0006);
  const yap = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });
  const ucusMat = (renk0) => { const m = new THREE.MeshBasicMaterial({ color: renk0, side: THREE.DoubleSide, fog: true });
    m.onBeforeCompile = sh => { sh.uniforms.uZaman = d.U.uZaman; sh.vertexShader = 'uniform float uZaman;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ipz = vec3(instanceMatrix[3]);
      #else
        vec3 ipz = vec3(0.0);
      #endif
      float ph = fract(sin(dot(ipz.xz, vec2(12.9898,78.233)))*43758.5453)*6.2831;
      float a1 = uZaman*(1.2+ph*0.2)+ph, a2 = uZaman*0.9+ph*1.7;
      transformed.xy = mat2(cos(a1), -sin(a1), sin(a1), cos(a1)) * transformed.xy;
      transformed.xz = mat2(cos(a2), -sin(a2), sin(a2), cos(a2)) * transformed.xz;
      float u = fract(uZaman*0.03 + ph*0.159);
      transformed += vec3(sin(uZaman*0.4+ph)*4.0 + (u-0.5)*18.0, -u*20.0 + sin(uZaman*1.7+ph)*0.7, cos(uZaman*0.3+ph*2.0)*4.0);`); };
    m.customProgramCacheKey = () => 'ucus'; return m; };
  const yaprakGeo = new THREE.PlaneGeometry(0.34, 0.2), tuyGeo = new THREE.PlaneGeometry(0.1, 0.42);
  const suGeo = parca(new THREE.BoxGeometry(12, 0.1, 2.2), 0xffffff, MX(6, 0.55, 0));
  const ipGeo = new THREE.PlaneGeometry(0.1, 3.2); ipGeo.translate(0.92, -1.45, 0);
  let bacaG = null;
  if (gk) { const t = tabanaOturt(tekGeometri(gk)); t.mat = t.mat.clone(); bacaG = t; } else bacaG = guvercinlikYedek();
  const KUR = [
    ['sutun', G.sutun, kayaM, true, 700], ['sutunK', G.sutunK, kayaM, true, 700], ['sutunYat', G.sutunK, kayaM, true, 500], ['kemer', G.kemer, kayaM, true, 900], ['kemerK', G.kemerK, kayaM, true, 900],
    ['suKemeri', G.suKemeri, kayaM, true, 1000], ['suSerit', suGeo, isimaMat(0.6, { roughness: 0.15, flatShading: false }), false, 700], ['levha', G.levha, kayaM, true, 450], ['blok', G.blok, kayaM, true, 500],
    ['teras', teraslarGeo(), kayaM, true, 1000], ['baca', bacaG.geo, bacaG.mat, true, 1100],
    ['agacKabuk', G.agac.kabuk, kayaM, true, 1000], ['agacTac', G.agac.tac, tac, true, 1000], ['kok', G.kok, kayaM, false, 400],
    ['mantarSap', G.mantar.sap, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), false, 320], ['mantarKep', G.mantar.kep, isimaMat(1.1), false, 360],
    ['kristal', G.kristal, isimaMat(0.75, { roughness: 0.2, metalness: 0.1 }), false, 600],
    ['nilYap', G.nil.yap, yap, false, 380], ['nilCicek', G.nil.cicek, isimaMat(0.9), false, 420],
    ['cicekS', G.cicekS, isimaMat(0.22, { roughness: 0.8 }), false, 300], ['cicekK', G.cicekK, isimaMat(0.22, { roughness: 0.8 }), false, 300],
    ['adacik', G.adacik, kayaM, true, 1400], ['ip', ipGeo, ipMat(d), false, 1400],
    ['yaprak', yaprakGeo, ucusMat(0xffffff), false, 160], ['tuy', tuyGeo, ucusMat(0xffffff), false, 160],
    ['baba', babaGeo(), kayaM, false, 420], ['rihtim', rihtimGeo(), kayaM, false, 420],
    // Ç1 yeni modeller (yerel simplify ile sadeleştirildi): yalnız kendi bölgesinde, telefonda mesafe kısa
    ...[['badem', 520], ['ardic', 520], ['egrelti', 480], ['fener', 700]].filter(([a2]) => GM[a2]).map(([a2, u]) => [a2, GM[a2].geo, GM[a2].mat, a2 !== 'egrelti', tel ? Math.min(u, 360) / uzakK : u]),
  ];
  const SEYREK = { cicekS: 3, cicekK: 3, yaprak: 2, tuy: 2, blok: 3, mantarSap: 4, mantarKep: 4 };   // telefonda her n'den biri atlanır
  for (const [ad, geo, mat, golge, uzak] of KUR) {
    const l = L[ad] || []; if (!l.length) { sayi[ad] = 0; continue; }
    const renkli = ['mantarKep', 'kristal', 'nilCicek', 'cicekS', 'cicekK', 'agacTac', 'yaprak', 'tuy', 'suSerit', 'blok'].includes(ad);
    const l2 = l.map(o => ({ ...o, c: ad === 'suSerit' ? new THREE.Color(0.55, 0.85, 1) : renkli ? (o.c || new THREE.Color(1, 1, 1)) : undefined }));
    const h0 = (d.hucreler || []).length; sayi[ad] = hucreliInstance(d, geo, mat, tel && SEYREK[ad] ? l2.filter((o, i) => i % SEYREK[ad] !== 1) : l2, golge, uzak * uzakK);
    for (const h of d.hucreler.slice(h0)) h.im.name = 'F:' + ad;
  }
  const nIsik = I.kur(d, tel ? 200 : dokun ? 260 : 340); sayi.isik = nIsik;
  if (heykel) (YER.heykel ||= new Set()).add(baskin(HX, HZ));
  const takim = Object.fromEntries(Object.entries(SAHIP).map(([k, v]) => [k, { sahip: [...v], yer: [...(YER[k] || [])] }]));
  return { sayi, carpan, konma, vay, isik: I, heykel, takim };
}

export function fantastikGuncelle(F, C, H) {
  if (!F || !F.isik || !F.isik.mat) return;
  F.isik.mat.uniforms.uOlcek.value = H / (2 * Math.tan(THREE.MathUtils.degToRad(C.fov) / 2));
}
