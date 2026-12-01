// Yedi Kanat v3 · Sazlı Göl vadisi (açık dünya ~1,2 x 1,2 km). Arazi, bölgeler, bitki yerleşimi, şelale, çark, fırtına.
import * as THREE from 'three';
import { Kalite } from './kalite.js';
import { rastgele, sazMalzemeYama, PERDE } from './dunya.js';
import { agirlik, karisimRenk, baskin, dolguRenk } from './biyom.js';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// Bölge merkezleri (dünya xz). Sıra = ana rota (ışık izi bu sırayla yol gösterir).
export const BOLGELER = [
  { ad: 'safak', x: 0, z: -440, r: 70 },
  { ad: 'sogut', x: -130, z: -170, r: 60 },
  { ad: 'degirmen', x: -352, z: 52, r: 60 },
  { ad: 'sazlik', x: -270, z: 300, r: 120 },
  { ad: 'selale', x: 0, z: 440, r: 70 },
  { ad: 'firtina', x: 250, z: 250, r: 90 },
];
export const SINIR = 540;          // bu yarıçaptan sonra sis koyulaşır ve kuş geri döndürülür
export const KOPRU = { x: 170, z: 30 };

export function golE(x, z) { return Math.hypot(x / 320, z / 380) + 0.06 * Math.sin(x * 0.021 + 1) * Math.sin(z * 0.017); }
export function sazlikF(x, z) { return sm(150, 105, Math.hypot(x + 270, z - 300)); }
export function firtinaF(x, z) { return sm(200, 80, Math.hypot(x - 300, z - 300)); }
// Ç2 (TASARIM_CESITLILIK 2.2): kıyı halkasında komşu bölgeler arasına radyal sırtlar. Kapılar sırttaki çentiklerdir
// (rotanın sırtı kestiği yer). [açı (derece, atan2(x,z)), başlangıç r, yükseklik, çentik r, çentik yarı genişlik]
export const SIRTLAR = [
  [-150, 360, 40, 0, 0],        // Şafak | batı kıyısı (Söğüt yönü): Şafak vadisi ile batı kıyısı arası
  [-112, 330, 38, 0, 0],        // Söğüt koyu | Değirmen (kapı B su altından, kıyıda geçit yok)
  [-62, 330, 42, 352, 26],      // Değirmen | Sazlık: çentik su kemeri ucunda (kapı C), rotanın sırtı kestiği yer
  [-21, 362, 40, 408, 38],      // Sazlık | Şelale: çentik sis duvarında (kapı D)
  [22, 362, 40, 398, 36],       // Şelale | Fırtına: çentik rüzgâr boğazında (kapı E)
  [112, 330, 38, 0, 0],         // Fırtına | Şafak (doğu kıyısı)
];
// sırtın değmediği noktalar: yuva taşları, tüyler, kapı kayaları, boss tünekleri, yapı merkezleri (x, z, r)
const SIRT_KORU = [[0, -445, 30], [-108, -150, 30], [-318, 30, 30], [-250, 285, 30], [-60, 392, 30], [268, 262, 30], [6, 478, 30],
  [4, -372, 25], [-336, 46, 25], [-300, 345, 25], [170, 30, 25], [236, 236, 25], [300, 304, 40], [-356, 52, 30], [-130, -170, 40]];
const SIRT_R = SIRTLAR.map(([a]) => [Math.sin(a * Math.PI / 180), Math.cos(a * Math.PI / 180)]);
export function sirtH(x, z, r = Math.hypot(x, z)) {
  if (r < 300) return 0;
  let h = 0;
  for (let i = 0; i < SIRTLAR.length; i++) {
    const [, r0, H, cr, cw] = SIRTLAR[i], [sx, sz] = SIRT_R[i];
    const boy = x * sx + z * sz; if (boy < r0 - 40) continue;              // sırt doğrultusundaki uzaklık
    const yan = Math.abs(x * sz - z * sx), w = 24 + 0.04 * r + 6 * Math.sin(boy * 0.031 + i);   // kırık kenar
    if (yan > w) continue;
    let k = sm(w, w * 0.3, yan) * sm(r0 - 30, r0 + 25, boy);
    if (cw) k *= 1 - 0.86 * sm(cw, cw * 0.35, Math.abs(boy - cr));
    const tepe = H * (0.78 + 0.14 * Math.sin(boy * 0.052 + i * 1.7) + 0.08 * Math.sin(boy * 0.17 + yan * 0.11));   // kırık sırt çizgisi
    h = Math.max(h, tepe * k);
  }
  if (h <= 0) return 0;
  return sirtKoru(x, z, h);
}
function sirtKoru(x, z, h) {
  for (const [px, pz, pr] of SIRT_KORU) { const u = Math.hypot(x - px, z - pz); if (u < pr + 30) h *= sm(pr, pr + 30, u); }
  return h;
}
// test ölçümü: her sırtın tepe yüksekliği, kapı çentiğindeki yükseklik, korunan noktalarda en büyük sırt payı
export function sirtOlcu() {
  const o = SIRTLAR.map(([a, r0, H, cr, cw], i) => { const [sx, sz] = SIRT_R[i]; let tepe = 0;
    for (let b = r0; b < 640; b += 4) tepe = Math.max(tepe, sirtH(sx * b, sz * b));
    return { a, tepe: +tepe.toFixed(1), centik: cw ? +sirtH(sx * cr, sz * cr).toFixed(1) : null }; });
  const koru = Math.max(...SIRT_KORU.map(([x, z]) => Math.max(sirtH(x, z), golSirtH(x, z))));
  let gol = 0; for (let x = -200; x <= 190; x += 5) gol = Math.max(gol, golSirtH(x, -335));
  return { sirt: o, koru: +koru.toFixed(2), golTepe: +gol.toFixed(1), kanyonAgzi: +golSirtH(4, -336).toFixed(2) };
}
// Göle giren kaya sırtları (su yüzeyinden yükselir): Şafak kanyon duvarları (ağızda yaklaşık 80 m'lik kapı A).
// [x0, z0, x1, z1, yükseklik, yarı genişlik]
export const GOL_SIRT = [[-215, -332, -66, -337, 36, 18], [32, -337, 200, -330, 36, 18]];
export function golSirtH(x, z) {
  let h = 0;
  for (let i = 0; i < GOL_SIRT.length; i++) {
    const [ax, az, bx, bz, H, W] = GOL_SIRT[i], abx = bx - ax, abz = bz - az, L2 = abx * abx + abz * abz;
    const t = Math.max(0, Math.min(1, ((x - ax) * abx + (z - az) * abz) / L2)), yan = Math.hypot(x - ax - abx * t, z - az - abz * t);
    const w = W + 5 * Math.sin(t * 13 + i * 2.1); if (yan > w) continue;
    const uc = Math.min(sm(0, 0.12, t), sm(1, 0.88, t));                       // uçlarda yumuşak iniş
    const tepe = H * (0.76 + 0.16 * Math.sin(t * 9.3 + i) + 0.08 * Math.sin(t * 31 + yan * 0.2));
    h = Math.max(h, tepe * sm(w, w * 0.25, yan) * (0.25 + 0.75 * uc));
  }
  return h > 0 ? sirtKoru(x, z, h) : 0;
}
export function yukseklik(x, z) {
  const e = golE(x, z);
  let gol = sm(1.04, 0.93, e);
  gol = Math.max(gol, sm(72, 46, Math.hypot(x, (z - 405) * 1.1)));        // şelale havuzu
  gol = Math.max(gol, sm(18, 11, Math.hypot(x + 328, z - 52)));             // değirmen göleti
  gol = Math.max(gol, sm(22, 14, Math.hypot(x - 6, z - 492)));               // şelale arkası gizli göl
  const ada = sm(44, 22, Math.hypot(x + 130, z + 170));                     // söğüt adası
  gol *= 1 - ada;
  const t = Math.sin(x * 0.031 + z * 0.017) * Math.sin(z * 0.023 - x * 0.011) + 0.5 * Math.sin(x * 0.11) * Math.sin(z * 0.09);
  const r = Math.hypot(x, z);
  const dag = sm(470, 650, r) * (45 + 30 * Math.sin(Math.atan2(x, z) * 5 + 1.3));
  let ucurum = sm(436, 462, z) * sm(270, 130, Math.abs(x)) * 52;            // kuzey uçurum (şelale duvarı)
  const yarik = sm(13, 8, Math.abs(x - 6)) * sm(425, 440, z) * sm(500, 470, z); // perdenin arkasındaki dar geçit
  ucurum *= (1 - yarik) * (1 - sm(26, 18, Math.hypot(x - 6, z - 492)));
  let kara = 1.0 + Math.max(0, t) * 1.6 + sm(380, 520, r) * 9 + dag + ucurum + ada * 0.8;
  kara *= 1 - 0.85 * yarik;
  kara += sirtH(x, z, r) * (1 - sm(8, 40, ucurum + dag));                    // Ç2 radyal sırtlar (kapılarda çentik); uçurum ve dağda söner
  const saz = sazlikF(x, z) * (1 - ucurum / 52);
  const kanal = Math.sin(x * 0.07 + Math.sin(z * 0.045) * 2.2) * Math.sin(z * 0.06 + 0.5);
  kara = kara * (1 - saz) + saz * (kanal > 0.15 ? -0.6 : 0.3 + 0.2 * kanal);
  const y0 = kara * (1 - gol) + gol * -3.6;
  return gol > 0.02 ? Math.max(y0, golSirtH(x, z) - 3.6) : y0;            // Ç2: göle giren kaya sırtları
}
export const zemin = (x, z) => Math.max(yukseklik(x, z), 0);

// ---------- Arazi ----------
export function araziKur(d) {
  // Ç1: köşe rengine bölge paleti pişirilir (biyom.js; komşu bölgeler 60-80 m'lik bantta karışır). Çalışma anı maliyeti yok.
  const N = d.dokunmatik ? 180 : 230;
  const geo = new THREE.PlaneGeometry(1500, 1500, N, N); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, renk = new Float32Array(p.count * 3), c = new THREE.Color(), w = new Float32Array(7);
  const R = {}; for (const k of ['dip', 'camur', 'cimen', 'kuru', 'kaya', 'dag']) R[k] = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = yukseklik(x, z); p.setY(i, y);
    agirlik(x, z, w); for (const k in R) karisimRenk(w, 'A', k, R[k]);
    if (y < -0.4) c.copy(R.dip); else if (y < 0.7) c.copy(R.camur).lerp(R.cimen, sm(0.1, 0.7, y));
    else c.copy(R.cimen).lerp(R.kuru, 0.35 + 0.35 * Math.sin(x * 0.07 + z * 0.05) * Math.sin(z * 0.031));
    const egim = Math.abs(yukseklik(x + 2, z) - y) + Math.abs(yukseklik(x, z + 2) - y);
    if (egim > 1.6) c.lerp(R.kaya, sm(1.6, 3.5, egim));
    if (y > 12) c.lerp(R.dag, sm(12, 40, y));
    if (y > -0.4) { const n = Math.sin(x * 0.31 + z * 0.17) * Math.sin(z * 0.27 - x * 0.13) + 0.5 * Math.sin(x * 0.83 + 1.7) * Math.sin(z * 0.71); c.multiplyScalar(0.9 + 0.11 * n); }   // ince doku: düz renk bloğu olmasın
    renk[i * 3] = c.r; renk[i * 3 + 1] = c.g; renk[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(renk, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }));
  m.receiveShadow = true; d.S.add(m); return m;
}

// ---------- Hücreli InstancedMesh (uzaktakiler çizilmez) ----------
const HUCRE = 170;
export function hucreliInstance(d, geo, mat, liste, golge, uzak = 760, hucre = HUCRE, sisKes = false) {
  const h = new Map();
  for (const o of liste) { const k = Math.floor(o.x / hucre) + ',' + Math.floor(o.z / hucre); if (!h.has(k)) h.set(k, []); h.get(k).push(o); }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), P = new THREE.Vector3();
  for (const [, l] of h) {
    const im = new THREE.InstancedMesh(geo, mat, l.length);
    let cx = 0, cz = 0;
    l.forEach((o, i) => { E.set(o.rx || 0, o.ry, o.rz || 0); Q.setFromEuler(E); S.set(o.sx || o.s, o.s, o.sz || o.s);
      M.compose(P.set(o.x, o.y, o.z), Q, S); im.setMatrixAt(i, M); if (o.c) im.setColorAt(i, o.c); cx += o.x; cz += o.z; });
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.computeBoundingBox();
    im.castShadow = golge; im.receiveShadow = true; d.S.add(im);
    (d.hucreler ||= []).push({ im, x: cx / l.length, z: cz / l.length, golge, uzak, sisKes, r: hucre * 0.75 });
  }
  return liste.length;
}
export function hucreGuncelle(d, kam) {
  const TEL_K = Kalite.tel ? 0.5 : 0;   // telefon (yatay, kısa ekran) bütçesi; S8: düşük kalite kademesinde de
  for (const b of d.hucreler || []) {
    const u = Math.hypot(b.x - kam.x, b.z - kam.z);
    b.im.visible = u < (TEL_K && b.uzak > 400 ? Math.max(400, b.uzak * TEL_K) : b.uzak * (TEL_K ? 0.7 : d.dokunmatik ? 0.8 : 1));   // telefon: uzak katman erken söner, 400 m içi aynı
    // P6 telefon: sisin tamamen örttüğü saz hücresi çizilmez (FogExp2 örtüsü yüzde 99,5: 2,3 / yoğunluk). Görüntü aynı
    if (b.sisKes && b.im.visible && d.S.fog && d.S.fog.density > 0) b.im.visible = u < 2.3 / d.S.fog.density + b.r;
    if (b.im.visible && u > PERDE[1] + b.r) b.im.visible = false;   // Ç2 görüş perdesi: tamamen sisli hücre çizilmez
    b.im.castShadow = b.golge && !(TEL_K && b.im.name === 'B:saz') && u < (Kalite.tel && (d.dokunmatik || Kalite.kademe === 'dusuk') ? 80 : 140);   // telefon: gölge atan hücre yarıçapı kısa; saz gölgesi yok (P6)
  }
}

// P6 · telefon bütçesi: değirmen önü (gölet çevresi ve göl kıyısı) saz alanı seyrekleşir; labirent duvarları aynı kalır.
// Seçim sıraya göre (tohumlu yerleşim değişmez): değirmen 90 m içinde 4 sazdan 1'i, labirent dışı kıyıda 3'te 2'si,
// labirent içinde yarısı kalır (duvarlar sis içinde aynı okunur; çarpışma sazlikF ile, örneklerden bağımsız).
export function sazSadele(L) {
  return L.filter((o, i) => { const dg = Math.hypot(o.x + 340, o.z - 50);
    if (dg < 90) return i % 4 === 0;
    if (sazlikF(o.x, o.z) < 0.5) return i % 3 !== 2;
    return i % 2 === 0; });
}
// Sazlık labirent yolu (ışık izi bunu izler; yol üstünde saz yok)
export const SAZ_YOL = [V3(-150, 0, 215), V3(-200, 0, 240), V3(-215, 0, 290), V3(-260, 0, 300), V3(-295, 0, 268), V3(-330, 0, 300), V3(-300, 0, 345)];
export function yolUzak(x, z) {
  let en = 1e9;
  for (let i = 0; i < SAZ_YOL.length - 1; i++) {
    const a = SAZ_YOL[i], b = SAZ_YOL[i + 1], abx = b.x - a.x, abz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((x - a.x) * abx + (z - a.z) * abz) / (abx * abx + abz * abz)));
    en = Math.min(en, Math.hypot(x - a.x - abx * t, z - a.z - abz * t));
  }
  return en;
}

export function bitkiVeSazKur(d, M, sazG, kayaG, seyrek, yasak, tel = false) {
  const r = rastgele(1234), L = { soegut: [], kavak: [], nilufer: [], cicek: [], cimen: [], saz: [], kaya: [] };
  const bos = (x, z, rr) => !yasak.some(y => Math.hypot(x - y.x, z - y.z) < y.r + rr);
  const ekle = (ad, x, z, s, ek = {}) => { if (r() > seyrek && ad !== 'kaya') return; L[ad].push({ x, z, y: (ek.y ?? yukseklik(x, z)) - 0.05 * s, s, ry: r() * 6.28, rz: (r() - 0.5) * 0.06, ...ek }); };
  for (let i = 0; i < 26000; i++) {
    const x = (r() - 0.5) * 1150, z = (r() - 0.5) * 1150, h = yukseklik(x, z), rr = Math.hypot(x, z);
    if (rr > 600) continue;
    const sz = sazlikF(x, z), fr = firtinaF(x, z);
    if (sz > 0.3) { // sazlık: yoğun, labirent yolu açık
      if (yolUzak(x, z) > 7 && bos(x, z, 3) && r() < 0.42) { const s = 4.4 + r() * 3.2; ekle('saz', x, z, s, { y: Math.min(h, 0.3) + 0.5 * s - 0.3 }); };
      continue;
    }
    // Ç1 sahiplik: kıyı sazı yalnız Sazlık, nilüfer Söğüt Koyu ve İç Göl, söğüt yalnız Söğüt Koyu, kavak yalnız Değirmen Yamacı,
    // çiçek Şafak (lavanta) ve Değirmen (sıcak bant). Çimen ve kaya taban dolgu: her yerde, bölge rengine boyanır.
    const bb = baskin(x, z), rs = [r(), r(), r(), r(), r(), r(), r()];   // tohumlu sıra bölgeden bağımsız kalsın
    if (h > -0.9 && h < 0.7 && rs[0] < 0.16 && bb === 'sazlik' && bos(x, z, 3)) { const s = 3.4 + r() * 3; ekle('saz', x, z, s, { y: Math.min(h, 0.4) + 0.5 * s - 0.3 }); };
    if (h > -1.8 && h < -0.4 && rs[1] < (bb === 'icgol' ? 0.05 : 0.04) && (bb === 'sogut' || bb === 'icgol') && bos(x, z, 3)) ekle('nilufer', x, z, 2.2 + r() * 2.4, { y: 0.03, rz: 0, c: bb === 'icgol' ? new THREE.Color(1.15, 1.1, 1.2) : undefined });
    if (h > 0.4 && h < 4 && rs[2] < 0.06 && bb === 'sogut' && bos(x, z, 10)) ekle('soegut', x, z, 13 + r() * 8);
    if (h > 1.5 && h < 25 && rs[3] < 0.035 && bb === 'degirmen' && bos(x, z, 8)) ekle('kavak', x, z, 15 + r() * 12);
    if (h > 0.5 && h < 8 && rs[4] < 0.04 && bos(x, z, 2) && fr < 0.6) ekle('cimen', x, z, 1.3 + r() * 1.4, { c: dolguRenk(x, z, 'cimen', 0.85 + rs[6] * 0.3) });
    if (h > 0.5 && h < 6 && rs[5] < 0.05 && (bb === 'safak' || bb === 'degirmen') && bos(x, z, 2)) ekle('cicek', x, z, 1.2 + r() * 1.2, { c: bb === 'safak' ? new THREE.Color(1.05, 0.78, 1.25) : new THREE.Color(1.25, 1.0, 0.55) });
    if (h > -0.6 && h < 4 && r() < (0.008 + fr * 0.05) && bos(x, z, 4)) ekle('kaya', x, z, 1.4 + r() * 4 + fr * 4, { y: Math.max(h, -0.8) + 0.3, rx: (r() - 0.5) * 0.3, c: dolguRenk(x, z, 'kaya', 0.9 + rs[6] * 0.2) });
  }
  // Sisli Sazlık: labirent duvarları (yoğun, uzun saz)
  const sazN = seyrek < 1 ? 900 : 1500;
  for (let i = 0, n = 0; i < 20000 && n < sazN; i++) {
    const a = r() * 6.283, rr = Math.sqrt(r()) * 125, x = -270 + Math.cos(a) * rr, z = 300 + Math.sin(a) * rr;
    if (sazlikF(x, z) < 0.5 || yolUzak(x, z) < 7.5 || !bos(x, z, 2)) continue;
    const s = 5.5 + r() * 4; L.saz.push({ x, z, y: Math.min(yukseklik(x, z), 0.3) + 0.5 * s - 0.3, s, ry: r() * 6.28, rz: (r() - 0.5) * 0.12 }); n++;
  }
  // Şafak Kıyısı: çiçekli başlangıç
  for (let i = 0; i < 90; i++) { const x = -40 + r() * 80, z = -470 + r() * 40; if (bos(x, z, 2)) { const ci = r() < 0.5; ekle(ci ? 'cicek' : 'cimen', x, z, 1.2 + r() * 1.3, { c: ci ? new THREE.Color(1.05, 0.78, 1.25) : dolguRenk(x, z, 'cimen') }); } }
  if (tel) L.saz = sazSadele(L.saz);
  // Ç1 telefon bütçesi: kavak ve çiçek tek bölgeye toplandığı için orada yoğun; telefonda kavağın 3'te 2'si, çiçeğin yarısı kalır
  if (tel) { L.kavak = L.kavak.filter((o, i) => i % 3 !== 2); L.cicek = L.cicek.filter((o, i) => i % 2 === 0); }
  const sayi = {};
  { const h0 = (d.hucreler || []).length; if (sazG) { sazMalzemeYama(sazG.mat, d.U); sayi.saz = hucreliInstance(d, sazG.geo, sazG.mat, L.saz, true, 520, tel ? 60 : HUCRE, tel); }   // telefon: küçük hücre + sis kesimi
    for (const h of (d.hucreler || []).slice(h0)) h.im.name = 'B:saz'; }
  d.kayaListe = L.kaya;     // JAM v3f: büyük dolgu kayaları kuş ve kamera için engel (oyun.js)
  { const h0 = (d.hucreler || []).length; if (kayaG) sayi.kaya = hucreliInstance(d, kayaG.geo, kayaG.mat, L.kaya, true, 700);
    for (const h of (d.hucreler || []).slice(h0)) h.im.name = 'B:kaya'; }
  for (const ad of ['soegut', 'kavak', 'nilufer', 'cicek', 'cimen']) {
    if (!M[ad] || !L[ad].length) { sayi[ad] = 0; continue; }
    const m = M[ad]; m.mat = m.mat.clone(); m.mat.side = THREE.DoubleSide; m.mat.alphaTest = m.mat.map ? 0.3 : 0;
    // Ç1: söğüt ve kavak artık tek bölgeye ait; masaüstünde 700 m (sis örter), telefonda 280 m (bütçe; hucreGuncelle 400 x 0,7)
    const uz = ad === 'soegut' || ad === 'kavak' ? (tel ? 400 : 700) : ad === 'nilufer' ? 380 : 300;
    const h0 = (d.hucreler || []).length; sayi[ad] = hucreliInstance(d, m.geo, m.mat, L[ad], ad === 'soegut' || ad === 'kavak', uz);
    for (const h of d.hucreler.slice(h0)) h.im.name = 'B:' + ad;
  }
  return sayi;
}

// ---------- Model yardımcıları ----------
// Modeli birim yap: tabanı y=0, ortası xz=0, en büyük boyut = boy
export function oturt(kok, boy, eksen = 'max') {
  const b = new THREE.Box3().setFromObject(kok), s = b.getSize(V3()), c = b.getCenter(V3());
  const olc = boy / (eksen === 'y' ? s.y : Math.max(s.x, s.y, s.z));
  const g = new THREE.Group(); kok.position.set(-c.x, -b.min.y, -c.z); g.add(kok); g.scale.setScalar(olc);
  kok.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}
// Tripo alt yüzleri koyu: malzemeye alttan dolgu ekle (aşağı bakan yüzleri aydınlat)
export function altDolgu(kok, guc = 0.35, renk = 0x9a9078) {
  const R = new THREE.Color(renk);
  kok.traverse(m => {
    if (!m.isMesh) return;
    m.material = m.material.clone();
    m.material.onBeforeCompile = sh => {
      sh.uniforms.uAlt = { value: R.clone().multiplyScalar(guc) };
      sh.fragmentShader = 'uniform vec3 uAlt;\n' + sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 nW = inverseTransformDirection(normal, viewMatrix); float alt = (1.0 - smoothstep(-0.8, 0.1, nW.y));
          reflectedLight.indirectDiffuse += uAlt * diffuseColor.rgb * (0.35 + alt * 1.6); }`);
    };
    m.material.customProgramCacheKey = () => 'altdolgu' + guc;
  });
}
// Modelin yüzeyine yukarıdan ışın: konma noktası bulmak için
const RC = new THREE.Raycaster();
export function yuzeyNoktasi(kok, x, z, ust = 200) {
  kok.updateMatrixWorld(true);
  RC.set(V3(x, ust, z), V3(0, -1, 0)); RC.far = ust + 50;
  const h = RC.intersectObject(kok, true);
  return h.length ? h[0].point.clone() : null;
}

// ---------- Şelale perdesi: akan doku (gölgelendirici) ----------
export function selalePerde(d, gen, yuk) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
    uniforms: { uZaman: d.U.uZaman, ...THREE.UniformsLib.fog },
    vertexShader: `varying vec2 vUv;
      #include <fog_pars_vertex>
      void main(){ vUv = uv; vec4 mvPosition = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `uniform float uZaman; varying vec2 vUv;
      #include <fog_pars_fragment>
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec2 p = vec2(vUv.x*26.0, vUv.y*3.0 + uZaman*2.6);
        float s = n(p) * 0.6 + n(p*vec2(2.3,1.7) + 3.1) * 0.4;
        float a = smoothstep(0.35, 0.85, s) * 0.75 + 0.18;
        a *= smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.92, 1.0, vUv.x)) * smoothstep(0.0, 0.05, vUv.y);
        gl_FragColor = vec4(mix(vec3(0.78,0.86,0.9), vec3(1.0), s), a);
        #include <fog_fragment>
        #include <colorspace_fragment>
      }` });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(gen, yuk, 1, 1), mat); m.renderOrder = 7; return m;
}

// ---------- Dönen su çarkı (değirmen) ----------
export function cark(cap = 9, en = 2.4, cubuk = 8) {   // cubuk: çap çubuğu sayısı (2 x cubuk kol)
  const g = new THREE.Group(), don = new THREE.Group(); g.add(don);
  const tahta = new THREE.MeshStandardMaterial({ color: 0x5b4330, roughness: 0.9 }), koyu = new THREE.MeshStandardMaterial({ color: 0x3e2e22, roughness: 0.9 });
  for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.TorusGeometry(cap / 2, 0.22, 6, 40), tahta); t.position.z = s * en / 2; don.add(t); }
  for (let i = 0; i < cubuk; i++) for (const s of [-1, 1]) {
    const k = new THREE.Mesh(new THREE.BoxGeometry(cap, 0.22, 0.22), koyu); k.rotation.z = i * Math.PI / cubuk; k.position.z = s * en / 2; don.add(k);
  }
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, k = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.4, en), tahta);
    k.position.set(Math.cos(a) * (cap / 2 - 0.5), Math.sin(a) * (cap / 2 - 0.5), 0); k.rotation.z = a; don.add(k);
  }
  const mil = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, en + 1.6, 10), koyu); mil.rotation.x = Math.PI / 2; don.add(mil);
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  g.userData.don = don; g.userData.cap = cap; g.userData.en = en; g.userData.cubuk = cubuk; return g;
}

// ---------- Işık sütunu (bölgeyi uzaktan çağıran ince huzme) ----------
let SUTUN_DOKU = null;
function sutunDokusu() {
  if (SUTUN_DOKU) return SUTUN_DOKU;
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const g = cv.getContext('2d');
  const gy = g.createLinearGradient(0, 0, 0, 256); gy.addColorStop(0, 'rgba(255,255,255,0)'); gy.addColorStop(0.6, 'rgba(255,255,255,0.7)'); gy.addColorStop(1, 'rgba(255,255,255,1)');
  g.fillStyle = gy; g.fillRect(0, 0, 64, 256); g.globalCompositeOperation = 'destination-in';
  const gx = g.createLinearGradient(0, 0, 64, 0); gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(0.5, 'rgba(0,0,0,1)'); gx.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gx; g.fillRect(0, 0, 64, 256); SUTUN_DOKU = new THREE.CanvasTexture(cv); return SUTUN_DOKU;
}
export function isikSutunu(renk = 0xffe2a8, gen = 10, boy = 140) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(gen, boy), new THREE.MeshBasicMaterial({ map: sutunDokusu(), color: renk, transparent: true, opacity: 0.16,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  m.geometry.translate(0, boy / 2, 0); m.renderOrder = 6; return m;
}
