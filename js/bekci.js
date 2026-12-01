// Yedi Kanat v3 · Göl Bekçisi, bölüm sonu bossu (Fable planı 2.5, P7: uyanma, fırtına tavanı, aşama 1 Av, aşama 2 Üç Pırıltı).
// Dev turna balığı İç Göl'ün bekçisidir: kötü değil, heybetli ve mistik. Ölüm yok, kan yok: sıçrayışı kuşu suya savurur (sersem),
// kuyruk dalgası iter. S5: aşama 3 Boran (kuyruk darbesi, dalga duvarı, Ankara kasırgasıyla yarık, fırtınadan kaçan martılar,
// son pırıltıda Adana dalışı) ve kaçış: balık son yayını çizer, derine iner; fırtına dağılır, bölüm biter (bitis).
// Kurallar boss.js ile aynı: yalnız ctx.rnd ve dt; her durum geçişi olay('boss', { b: 'bekci', d }) yazar. Bütün sayılar denge.js'te.
import * as THREE from 'three';
import { DENGE, DG } from './denge.js';
import { Gelisim } from './gelisim.js';
import { Canli } from './canli.js';
import { SAVAS_HAZIR } from './pusula.js';
import { rastgele } from './dunya.js';
import { Dusman } from './dusman.js';
const TUY_SU = [[0.86, 0.93, 1], [0.7, 0.82, 0.92], [0.95, 0.97, 1]];

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TAM = Math.PI * 2;
const B = DENGE.bekci;
const kis = (v, a, b) => Math.min(b, Math.max(a, v));
const MERKEZ = V3(B.merkez[0], 0, B.merkez[1]);
const yatay = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const A1 = new Set(['uyan', 'iz_sur', 'kabar', 'sicra', 'iska', 'carpti']);
const A2 = new Set(['gezin', 'parla', 'pencere', 'irkildi', 'kacirdi']);
const A3 = new Set(['kuyruk', 'dalga', 'yarik', 'carpti3', 'son_pirilti', 'son_pencere']);     // S5: aşama 3 Boran
export const BEKCI_DOVUS = new Set([...A1, ...A2, ...A3]);
const R3 = rastgele(5151);     // S5: aşama 3 kendi tohumlu akışı (ortak rnd dizisi eski testlerde değişmesin)

let C = null, m = null;
// S8 sahip eki P: pırıltı kolaylığı (oyunda açık; ?test=1 iken yalnız &s8=1): isabet yarıçapı ve pencere geniş, yakındaki kuşu yumuşak mıknatıs ve irtifa tutma halkanın üstüne çeker, dalış halkaya yönelir
const PK = a => (B.s8 && B.s8p ? B.s8p[a] : a === 'erken' ? 0 : 1);
const F = () => Canli.bekci;
const gol = (x, z) => C.yukseklik(x, z) < -2.2;                 // balığın yüzebildiği derinlik

// ---------------- görseller: su altı gölgesi, pırıltı halkası ----------------
const G = { golge: null, gMat: null, halka: null, isik: null, kab: null };
function gorselKur() {
  const S = C.d.S, doku = C.sisDokusu();
  G.gMat = new THREE.MeshBasicMaterial({ map: doku, color: 0x06101e, transparent: true, opacity: 0, depthWrite: false });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), G.gMat); pl.rotation.x = -Math.PI / 2; pl.scale.set(4.6, 15, 1); pl.renderOrder = 6;
  G.golge = new THREE.Group(); G.golge.add(pl); G.golge.position.set(MERKEZ.x, 0.09, MERKEZ.z); G.golge.visible = false; S.add(G.golge);
  const hm = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  G.halka = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 56), hm); G.halka.rotation.x = -Math.PI / 2; G.halka.renderOrder = 7; G.halka.visible = false; S.add(G.halka);
  G.isik = new THREE.Sprite(new THREE.SpriteMaterial({ map: doku, color: 0xffe2a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  G.isik.scale.set(9, 3.5, 1); G.isik.visible = false; S.add(G.isik);
  // kabarma halkası: köpük beyazı, genişleyen (telgraf; uzaktan ve kuşun altından okunsun)
  G.kab = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 64), new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  G.kab.rotation.x = -Math.PI / 2; G.kab.renderOrder = 7; G.kab.visible = false; S.add(G.kab);
}
function golgeAyar(poz, yaw, op, dt) {
  if (!G.golge) return; G.golge.visible = op > 0.02 || G.gMat.opacity > 0.02; G.golge.position.set(poz.x, 0.09, poz.z); G.golge.rotation.y = yaw;
  G.gMat.opacity += (op - G.gMat.opacity) * (dt === undefined ? 1 : 1 - Math.exp(-dt * 4));
}
// balık konumu ve yönü (gövde +z başa bakar). y: su yüzeyine göre
function balik(poz, bak, genlik, hz, dt) {
  const K = F(); if (!K) return; K.g.position.copy(poz);
  if (bak && bak.distanceToSquared(poz) > 1e-4) K.g.lookAt(bak);
  K.U.uGenlik.value += (genlik - K.U.uGenlik.value) * (1 - Math.exp(-dt * 3)); K.U.uFaz.value += dt * hz;
  K.U.uBukum.value *= Math.exp(-dt * 3);
}
function kopuk(poz, n, guc = 1, renk = [0.9, 0.95, 1]) {
  for (let i = 0; i < n; i++) { const a = C.rnd() * TAM, r = 0.5 + C.rnd() * 2.5 * guc;
    C.P.ekle({ x: V3(poz.x + Math.cos(a) * 0.8, 0.1, poz.z + Math.sin(a) * 0.8), v: V3(Math.cos(a) * r, 2 + C.rnd() * 5 * guc, Math.sin(a) * r), yer: 9.8, omur: 1 + C.rnd() * 0.6, boy: 0.14 + C.rnd() * 0.2, alfa: 0.85, renk }); }
}
function altinPatla(poz, n) {
  for (let i = 0; i < n; i++) { const a = C.rnd() * TAM;
    C.PI.ekle({ x: poz.clone(), v: V3(Math.cos(a) * 3.5, 3 + C.rnd() * 6, Math.sin(a) * 3.5), yer: 4, omur: 1 + C.rnd(), boy: 0.22, alfa: 1, renk: [1, 0.86, 0.45], surt: 1 }); }
}

// ---------------- oyuncu hareket kestirimi (öngörü) ----------------
// yaw hızı ve ivme yumuşatılarak izlenir; öngörü bunlarla ileri tümlev alır (doğrusal: yaw hızı 0)
function izle(dt) {
  const p = C.O.p, v = m.v;
  if (v.oYaw === undefined) { v.oYaw = p.yaw; v.oHiz = p.hiz; v.w = 0; v.a = 0; return; }
  let dy = p.yaw - v.oYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  const k = 1 - Math.exp(-dt * 8); v.w += (dy / Math.max(dt, 1e-4) - v.w) * k; v.a += ((p.hiz - v.oHiz) / Math.max(dt, 1e-4) - v.a) * k;
  v.oYaw = p.yaw; v.oHiz = p.hiz;
}
function ongoru(tau, yay) {
  const p = C.O.p, v = m.v, n = 16, dt = tau / n; let th = p.yaw, h = p.hiz; const q = p.poz.clone();
  const w = yay ? v.w : 0, a = kis(v.a, -8, 8);
  for (let i = 0; i < n; i++) { th += w * dt; h = kis(h + a * dt, 0, 35); q.x += Math.sin(th) * h * dt; q.z += Math.cos(th) * h * dt; }
  q.y = kis(p.poz.y + p.vy * tau * 0.5, C.zemin(q.x, q.z) + 1, B.tavan[0] + B.tavanSert);
  return { T: q, yon: V3(Math.sin(th), 0, Math.cos(th)), hiz: Math.max(h, 8) };
}
// sıçrayış yayı: yatayda A'dan B'ye (oyuncunun öngörülen hızıyla), dikeyde -4 m'den T.y'ye ve geri. T'den u = 0,5'te geçer
function yayKur(T, yon, hiz, sure, yan = 0) {
  const yar = hiz * sure * 0.5;
  if (yan) {   // çapraz yay: oyuncunun önünde, yanından kalkar, yolunu keserek karşı yana iner (kabarma kadrajda görünür)
    const sg = V3(yon.z, 0, -yon.x).multiplyScalar(yan), A = T.clone().addScaledVector(sg, B.sicraYan).addScaledVector(yon, -B.sicraGeri).setY(0);
    const Bn = T.clone().multiplyScalar(2).sub(A).setY(0), d = V3().subVectors(Bn, A).setY(0).normalize();
    return { A, Bn, y0: B.sicraY0, yT: T.y, sure, yon: d };
  }
  return { A: T.clone().addScaledVector(yon, -yar).setY(0), Bn: T.clone().addScaledVector(yon, yar).setY(0), y0: B.sicraY0, yT: T.y, sure, yon: yon.clone() };
}
function yayNokta(Y, u, o = V3()) { o.lerpVectors(Y.A, Y.Bn, u); o.y = Y.y0 + (Y.yT - Y.y0) * Math.sin(Math.PI * kis(u, 0, 1)); return o; }
// gövde parçası ile oyuncu arası en kısa uzaklık
function govdeUzak(merkez, yon, p) {
  const ab = yon.clone().multiplyScalar(2 * B.govdeYari), a = merkez.clone().addScaledVector(yon, -B.govdeYari);
  const t = kis(V3().subVectors(p, a).dot(ab) / ab.lengthSq(), 0, 1); return a.addScaledVector(ab, t).distanceTo(p);
}

// ---------------- yardımcılar ----------------
function uyari(k) { if (!m.v.uyari) m.v.uyari = {}; if (m.v.uyari[k]) return; m.v.uyari[k] = 1; C.uyari && C.uyari(k); }
function arenaDisi(dt) {
  const p = C.O.p.poz, uz = yatay(p, MERKEZ) > B.disUzak || C.yukseklik(p.x, p.z) > 0.5;
  m.v.uzak = uz ? (m.v.uzak || 0) + dt : 0;
  if (m.v.uzak > B.arenaDisi) { m.v.uzak = 0; m.gec('bekle', { neden: 'uzak' }); return true; }
  return false;
}
function noktaSec() {   // aşama 2: balığın 40-60 m ötesinde, arenada, derin suda; oyuncuya yakın olanı yeğle
  const b = F() ? F().g.position : MERKEZ, p = C.O.p.poz; let en = null, es = -1e9;
  for (let i = 0; i < 40; i++) { const a = C.rnd() * TAM, r = B.noktaAra[0] + C.rnd() * (B.noktaAra[1] - B.noktaAra[0]), x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r;
    if (!gol(x, z) || Math.hypot(x - MERKEZ.x, z - MERKEZ.z) > B.arena) continue;
    const s = -Math.abs(Math.hypot(x - p.x, z - p.z) - 30) + C.rnd() * 10; if (s > es) { es = s; en = V3(x, 0, z); } }
  return en || MERKEZ.clone();
}
function sersemIt(yon, mesafe, sure, kayip) {
  const it = V3(yon.x, 0, yon.z); if (it.lengthSq() < 1e-4) it.set(1, 0, 0); it.normalize().multiplyScalar(mesafe);
  C.sersemle(sure, kayip, it);
}
function yuvayaGonder() { if (!C.O.karar) C.yuvayaDon(); }

// ---------------- durum tablosu ----------------
const BEKCI = {
  uyku: {   // iki ara boss uzaklaşmış ve Fırtına taşına (ya da heykele) konulmuşsa hazır; oyuncu arenaya girince uyanır
    gir() { G.golge && (G.golge.visible = false); },
    adim(mm, dt) {
      if (mm.v.hazir) { balik(V3(MERKEZ.x + Math.cos(mm.t * 0.15) * 20, -7, MERKEZ.z + Math.sin(mm.t * 0.15) * 20), V3(MERKEZ.x + Math.cos(mm.t * 0.15 + 0.1) * 20, -7, MERKEZ.z + Math.sin(mm.t * 0.15 + 0.1) * 20), 0.08, 0.7, dt);
        golgeAyar(F() ? F().g.position : MERKEZ, -mm.t * 0.15, 0.15, dt); }
      const O = C.O, p = O.p; if (!mm.v.hazir || O.asama !== 'ucus' || p.konma || mm.t < 1) return;
      if (yatay(p.poz, MERKEZ) < B.arena) mm.gec('uyan');
    },
  },
  bekle: {  // dövüş arası: oyuncu yuvaya döndü ya da uzaklaştı. Aşama ilerlemesi saklanır; arenaya girince kaldığı aşamadan sürer
    gir(mm) { mm.v.uzak = 0; W3.kapat(); martiKapat(); G.halka && (G.halka.visible = false); G.isik && (G.isik.visible = false); },
    adim(mm, dt) {
      const K = F(); if (K) balik(V3(MERKEZ.x, -7, MERKEZ.z), V3(MERKEZ.x + Math.sin(mm.t * 0.2), -7, MERKEZ.z + Math.cos(mm.t * 0.2)), 0.08, 0.7, dt);
      golgeAyar(MERKEZ, mm.t * 0.2, 0.18, dt);
      const p = C.O.p; if (C.O.asama !== 'ucus' || p.konma || mm.t < 1.5) return;
      if (yatay(p.poz, MERKEZ) < B.arena) mm.gec((mm.v.asama || 1) >= 3 ? 'kuyruk' : (mm.v.asama || 1) >= 2 ? 'gezin' : 'iz_sur', { devam: true, asama: mm.v.asama || 1 });
    },
  },
  uyan: {   // fırtına toplanır, su uğuldar; Bekçi oyuncunun önünden yandan bir yay çizerek atlar ve dalar (hasarsız)
    gir(mm) {
      mm.v.asama = 1; mm.v.sayac = 0; mm.v.carp = 0; mm.v.sicraN = 0;
      const p = C.O.p, f = V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)), T = p.poz.clone().addScaledVector(f, 48); T.y = 11;
      if (!gol(T.x, T.z)) T.set(MERKEZ.x, 11, MERKEZ.z);
      mm.v.yay = yayKur(T, V3(f.z, 0, -f.x), 12, 1.8); C.Ses.ugultu && C.Ses.ugultu(0.7, 1.6); C.Ses.cal('carpma', 0.3);
      uyari('bk_uyan');
    },
    adim(mm, dt) {
      const Y = mm.v.yay, u = mm.t / Y.sure;
      if (u <= 1) { const q = yayNokta(Y, u), q2 = yayNokta(Y, u + 0.02); balik(q, q2, 0.18, 2.6, dt); golgeAyar(q, Math.atan2(Y.yon.x, Y.yon.z), 0.45, dt);
        if (!mm.v.s1 && u > 0.1) { mm.v.s1 = 1; C.sicrama(V3(q.x, 0.05, q.z), 1.6); kopuk(q, 60, 1.4); }
        if (!mm.v.s2 && u > 0.88) { mm.v.s2 = 1; C.sicrama(V3(q.x, 0.05, q.z), 2); kopuk(q, 80, 1.6); C.Ses.cal('carpma', 0.45); } }
      if (mm.t >= B.uyanSure) { mm.v.s1 = mm.v.s2 = 0; mm.gec('iz_sur'); }
    },
  },
  // ---------------- Aşama 1 · Av ----------------
  iz_sur: { // su altında koyu gölge oyuncuyu izler, arkasında V dalga izi. 0,5 sn altında kalınca kabarır
    gir(mm) { mm.v.kilit = 0; mm.v.izS = B.izSure[0] + C.rnd() * (B.izSure[1] - B.izSure[0]);
      if (!mm.v.gp) { const K = F(); mm.v.gp = K ? K.g.position.clone().setY(0) : MERKEZ.clone(); } mm.v.gyaw = mm.v.gyaw || 0; },
    adim(mm, dt) {
      const p = C.O.p, gp = mm.v.gp, hedef = V3(p.poz.x, 0, p.poz.z), ok = V3().subVectors(hedef, gp), L = ok.length();
      const hz = mm.t > mm.v.izS ? B.izHizOfke : B.izHiz;
      if (L > 0.01) { const adim2 = Math.min(L, hz * dt), yeni = gp.clone().addScaledVector(ok, adim2 / L);
        if (gol(yeni.x, yeni.z)) gp.copy(yeni); mm.v.gyaw = Math.atan2(ok.x, ok.z); }
      golgeAyar(gp, mm.v.gyaw, 0.5, dt); balik(V3(gp.x, -3.2, gp.z), V3(gp.x + Math.sin(mm.v.gyaw), -3.2, gp.z + Math.cos(mm.v.gyaw)), 0.14, 2.2, dt);
      if (C.rnd() < 0.7) for (const s of [-1, 1]) { const f = V3(Math.sin(mm.v.gyaw), 0, Math.cos(mm.v.gyaw)), sg = V3(f.z, 0, -f.x);   // V dalga izi
        C.P.ekle({ x: V3(gp.x, 0.12, gp.z).addScaledVector(f, -6), v: sg.clone().multiplyScalar(s * 3).addScaledVector(f, -2), omur: 1.4, boy: 0.35, alfa: 0.55, renk: [0.85, 0.92, 1] }); }
      if (arenaDisi(dt)) return;
      const yakin = yatay(gp, p.poz) < B.izYakin && gol(p.poz.x, p.poz.z) && !p.konma && !(p.sersem > C.O.t) && !C.O.karar;
      mm.v.kilit = yakin ? mm.v.kilit + dt : 0;
      if (mm.v.kilit >= B.izKilit && mm.t >= B.izMin) mm.gec('kabar', { yay: mm.v.sicraN > 0 });
    },
  },
  kabar: {  // telgraf: öngörü burada kilitlenir. Gölge kabarma noktasına kayar, koyulaşır; su kabarır, halka açılır, uğultu
    gir(mm, ek) {
      const tau = B.kabar + B.sicraSure * 0.5, o = ongoru(tau, !!(ek && ek.yay));
      if (!gol(o.T.x, o.T.z)) { mm.v.iptal = true; return; }
      const p = C.O.p, sg = V3(o.yon.z, 0, -o.yon.x), yan = V3().subVectors(mm.v.gp, p.poz).dot(sg) >= 0 ? 1 : -1;   // gölgenin bulunduğu yandan
      mm.v.yay = yayKur(o.T, o.yon, o.hiz, B.sicraSure, yan); if (!gol(mm.v.yay.A.x, mm.v.yay.A.z)) mm.v.yay = yayKur(o.T, o.yon, o.hiz, B.sicraSure, -yan);
      mm.v.kab0 = mm.v.gp.clone(); mm.v.yayTur = ek && ek.yay ? 'yay' : 'dogrusal';
      C.Ses.ugultu && C.Ses.ugultu(0.55, B.kabar + 0.2);
      C.olay('bekci_kabar', { tur: mm.v.yayTur, T: o.T.toArray().map(x => +x.toFixed(1)), w: +(m.v.w || 0).toFixed(2) });
    },
    adim(mm, dt) {
      if (mm.v.iptal) { mm.v.iptal = false; mm.gec('iz_sur', { neden: 'sig' }); return; }
      const u = Math.min(1, mm.t / B.kabar), Y = mm.v.yay;
      mm.v.gp.lerpVectors(mm.v.kab0, Y.A, u); golgeAyar(mm.v.gp, Math.atan2(Y.yon.x, Y.yon.z), 0.75 + 0.2 * u, dt); G.golge.scale.setScalar(1 + 0.6 * u);
      G.kab.visible = true; G.kab.position.set(mm.v.gp.x, 0.14, mm.v.gp.z); G.kab.scale.setScalar(3 + 9 * u); G.kab.material.opacity = 0.75 * (1 - 0.5 * u);
      if (C.rnd() < 0.9) kopuk(mm.v.gp, 3, 0.6 + u, [0.92, 0.97, 1]);
      balik(V3(mm.v.gp.x, -3.2 + u, mm.v.gp.z), V3(Y.A.x + Y.yon.x, -3, Y.A.z + Y.yon.z), 0.2, 3.5, dt);
      if (C.rnd() < 0.6) kopuk(Y.A, 2, 0.4, [0.8, 0.9, 1]);
      if (!mm.v.halka && u > 0.35) { mm.v.halka = 1; C.sicrama(V3(Y.A.x, 0.05, Y.A.z), 0.7); }
      if (mm.t >= B.kabar) { mm.v.halka = 0; G.kab.visible = false; G.golge.scale.setScalar(1); mm.gec('sicra'); }
    },
  },
  sicra: {  // balistik yay: oyuncunun öngörülen konumundan u = 0,5'te geçer. Gövdeye 3,2 m'den yakınsa çarpar
    gir(mm) { mm.v.min = 1e9; mm.v.sicraN++; mm.v.taklaKp = false; const Y = mm.v.yay; C.sicrama(V3(Y.A.x, 0.05, Y.A.z), 1.6); kopuk(Y.A, 70, 1.5); C.Ses.cal('carpma', 0.4); },
    adim(mm, dt) {
      const Y = mm.v.yay, u = mm.t / Y.sure, q = yayNokta(Y, u), q2 = yayNokta(Y, u + 0.01), yon = V3().subVectors(q2, q).normalize();
      balik(q, q2, 0.2, 3.2, dt); golgeAyar(q, Math.atan2(Y.yon.x, Y.yon.z), 0.3, dt);
      const p = C.O.p; if (!(p.sersem > C.O.t) && !C.O.karar && !p.konma) {
        const d = govdeUzak(q, yon, p.poz); mm.v.min = Math.min(mm.v.min, d);
        if (d < B.vurusR) {
          if (SAVAS_HAZIR && C.Savas && C.Savas.dokunulmaz()) { if (!mm.v.taklaKp) { mm.v.taklaKp = true; Gelisim.kazan(B.odul.kilpayi); C.olay('bekci_kilpayi', { min: +d.toFixed(1), takla: true }); C.O.yavas = 0.35; C.O.yavasBit = C.O.t + 0.5; } }     // S4: Takla Kaçışı dokunulmaz penceresinde: çarpmaz, kıl payı (+5 ışık)
          else { mm.gec('carpti', { u: +d.toFixed(2), tur: mm.v.yayTur }); return; } } }
      if (u >= 1) mm.gec('iska', { min: +mm.v.min.toFixed(1), tur: mm.v.yayTur });
    },
  },
  iska: {   // dev sıçrama, şok halkası. Kaçış 6 m'den darsa kıl payı: 0,5 sn yavaş çekim, 5 ışık
    gir(mm) {
      const Y = mm.v.yay; C.sicrama(V3(Y.Bn.x, 0.05, Y.Bn.z), 2.2); kopuk(Y.Bn, 90, 1.8); C.Ses.cal('carpma', 0.5); mm.v.sirtVur = false;
      mm.v.sayac++; mm.v.gp = Y.Bn.clone();
      if (mm.v.min < B.kilPayi && !mm.v.taklaKp) { C.O.yavas = 0.35; C.O.yavasBit = C.O.t + 0.5; Gelisim.kazan(B.odul.kilpayi); C.olay('bekci_kilpayi', { min: +mm.v.min.toFixed(1) }); }
    },
    adim(mm, dt) {
      const Y = mm.v.yay, yuz = SAVAS_HAZIR && mm.t < B.sirtSure;     // S4: ıskadan sonra 1 sn sırtı yüzeyde (Pike Darbesi açığı)
      if (yuz) { balik(V3(Y.Bn.x, -0.9, Y.Bn.z), V3(Y.Bn.x, -0.9, Y.Bn.z).add(Y.yon), 0.1, 1.2, dt); if (C.rnd() < 0.5) kopuk(Y.Bn, 2, 0.4); }
      else balik(V3(Y.Bn.x, -4 - mm.t * 2, Y.Bn.z).addScaledVector(Y.yon, mm.t * 4), V3(Y.Bn.x, -6, Y.Bn.z).addScaledVector(Y.yon, 10), 0.14, 2, dt);
      golgeAyar(mm.v.gp, Math.atan2(Y.yon.x, Y.yon.z), 0.4, dt);
      if (mm.t >= B.iskaSure) { if (mm.v.sayac >= B.sicra) asamaGec(mm, 2); else mm.gec('iz_sur'); }
    },
  },
  carpti: { // oyuncu suya savrulur (ölüm yok): sersem, cepten ışık düşer, sayaç bir geri. Aşamada üç çarpma: yuvaya dönüş
    gir(mm) {
      mm.v.carp++; mm.v.sayac = Math.max(0, mm.v.sayac - 1); const Y = mm.v.yay;
      sersemIt(Y.yon, B.savrul, B.carpti[0], B.carpti[1]); C.Ses.cal('carpma', 0.8); kopuk(C.O.p.poz, 50, 1.2);
      uyari('bk_carpti');
      if (mm.v.carp >= B.carpmaSinir) { mm.v.carp = 0; yuvayaGonder(); }
    },
    adim(mm, dt) {
      const Y = mm.v.yay, u = Math.min(1, 0.5 + mm.t / Y.sure); const q = yayNokta(Y, u), q2 = yayNokta(Y, u + 0.01);
      if (u < 1) balik(q, q2, 0.2, 3, dt); else balik(V3(Y.Bn.x, -5, Y.Bn.z), V3(Y.Bn.x, -6, Y.Bn.z).addScaledVector(Y.yon, 10), 0.14, 2, dt);
      if (!mm.v.cs && u >= 1) { mm.v.cs = 1; C.sicrama(V3(Y.Bn.x, 0.05, Y.Bn.z), 1.8); kopuk(Y.Bn, 60, 1.4); }
      golgeAyar(Y.Bn, Math.atan2(Y.yon.x, Y.yon.z), 0.35, dt); mm.v.gp = Y.Bn.clone();
      if (mm.t >= B.iskaSure) { mm.v.cs = 0; mm.gec('iz_sur'); }
    },
  },
  // ---------------- Aşama 2 · Üç Pırıltı ----------------
  gezin: {  // yorgun balık yüzeye yakın yüzer: sıradaki noktaya 9 / 14 / 19 m/sn
    gir(mm) { mm.v.nokta = noktaSec(); mm.v.pir = mm.v.pir || 0; mm.v.iska2 = mm.v.iska2 || 0; const K = F(); mm.v.bp = K ? K.g.position.clone().setY(-1.6) : MERKEZ.clone().setY(-1.6); },
    adim(mm, dt) {
      const hed = V3(mm.v.nokta.x, -1.6, mm.v.nokta.z), ok = V3().subVectors(hed, mm.v.bp), L = ok.length(), hz = B.gezinHiz[Math.min(mm.v.pir, 2)];
      if (L > 0.01) mm.v.bp.addScaledVector(ok, Math.min(L, hz * dt) / L);
      const yon = L > 0.5 ? ok.clone().setY(0).normalize() : (mm.v.byon || V3(1, 0, 0)); mm.v.byon = yon;
      balik(mm.v.bp, mm.v.bp.clone().add(yon), 0.12, 1.6 + hz * 0.08, dt); golgeAyar(mm.v.bp, Math.atan2(yon.x, yon.z), 0.4, dt);
      if (C.rnd() < 0.5) for (const s of [-1, 1]) { const sg = V3(yon.z, 0, -yon.x);
        C.P.ekle({ x: V3(mm.v.bp.x, 0.12, mm.v.bp.z).addScaledVector(yon, -6), v: sg.clone().multiplyScalar(s * 2).addScaledVector(yon, -1.5), omur: 1.2, boy: 0.3, alfa: 0.5, renk: [0.85, 0.92, 1] }); }
      if (arenaDisi(dt)) return;
      if (L < 1) mm.gec('parla', { i: mm.v.pir });
    },
  },
  parla: {  // sırtın üstünde pırıltı halkası daralır (1,6 sn): yüksekliğine göre zamanında dal
    gir(mm) {
      const k = DG('pencereCarpan', 'ad_pencere') * PK('pen'); mm.v.acilis = C.O.t + B.parla; mm.v.kapanis = mm.v.acilis + B.pencere[Math.min(mm.v.pir, 2)] * k; mm.v.degerlendi = false;
      G.halka.visible = true; G.isik.visible = true; G.halka.position.set(mm.v.bp.x, 0.12, mm.v.bp.z); G.isik.position.set(mm.v.bp.x, 0.9, mm.v.bp.z);
      C.olay('bekci_pirilti', { i: mm.v.pir, acilis: +mm.v.acilis.toFixed(2), kapanis: +mm.v.kapanis.toFixed(2), x: +mm.v.bp.x.toFixed(1), z: +mm.v.bp.z.toFixed(1) });
    },
    adim(mm, dt) {
      const u = Math.min(1, mm.t / B.parla); mm.v.bp.y += (-0.9 - mm.v.bp.y) * (1 - Math.exp(-dt * 4));
      balik(mm.v.bp, mm.v.bp.clone().add(mm.v.byon), 0.05, 0.6, dt); golgeAyar(mm.v.bp, Math.atan2(mm.v.byon.x, mm.v.byon.z), 0.35, dt);
      G.halka.scale.setScalar(4.5 - 4 * u); G.halka.material.opacity = 0.25 + 0.6 * u; G.isik.material.opacity = 0.25 * u;
      if (mm.t >= B.parla) mm.gec('pencere', { i: mm.v.pir });
    },
  },
  pencere: { // sırt yüzeyde, pul pul parlıyor: dalış freni bu aralıkta ve isabet yarıçapı içinde olmalı
    gir() {},
    adim(mm, dt) {
      const p = 0.5 + 0.5 * Math.sin(C.O.t * 22); G.halka.scale.setScalar(0.7 + 0.2 * p); G.halka.material.opacity = 0.9; G.isik.material.opacity = 0.7 + 0.3 * p;
      balik(mm.v.bp, mm.v.bp.clone().add(mm.v.byon), 0.04, 0.5, dt);
      if (C.rnd() < 0.7) C.PI.ekle({ x: V3(mm.v.bp.x + (C.rnd() - 0.5) * 5, 0.4, mm.v.bp.z + (C.rnd() - 0.5) * 5), v: V3(0, 1.5 + C.rnd() * 2, 0), omur: 0.6, boy: 0.14, alfa: 1, renk: [1, 0.86, 0.45] });
      if (C.O.t > mm.v.kapanis + B.gecBekle && !mm.v.degerlendi) {   // kimse dalmadı: yakındaysa kuyruk vurur, uzaktaysa yalnız yer değiştirir
        mm.v.degerlendi = true; const yakin = yatay(C.O.p.poz, mm.v.bp) < B.kuyrukUz;
        mm.gec('kacirdi', { neden: yakin ? 'dalmadi' : 'uzak', ceza: yakin });
      }
    },
  },
  irkildi: { // isabet: 0,6 sn yavaş çekim, altın patlama, balık kıvrılır, 15 ışık
    gir(mm) {
      mm.v.pir++; G.halka.visible = false; G.isik.visible = false; Gelisim.kazan(B.odul.pirilti);
      C.O.yavas = 0.35; C.O.yavasBit = C.O.t + B.irkYavas; altinPatla(V3(mm.v.bp.x, 0.6, mm.v.bp.z), 90); kopuk(mm.v.bp, 60, 1.4);
      C.Ses.cal('bolge_bitti', 0.7); C.Ses.cal('guc_kasirga', 0.35); const K = F(); if (K) K.U.uBukum.value = 0.5;
      C.olay('bekci_irkildi', { n: mm.v.pir });
      belgeselVurus(V3(mm.v.bp.x, 0.3, mm.v.bp.z));     // S4: isabetli dalış belgesel vuruşu (140 ms, su sütunu, 0,4 sn yavaş çekim, alçak kamera)
    },
    adim(mm, dt) {
      const K = F(); if (K) { mm.v.bp.y -= dt * 2; balik(mm.v.bp, mm.v.bp.clone().add(mm.v.byon), 0.22, 4, dt); K.U.uBukum.value = 0.5 * Math.sin(mm.t * 9) * Math.max(0, 1 - mm.t / B.irkildi); }
      golgeAyar(mm.v.bp, Math.atan2(mm.v.byon.x, mm.v.byon.z), 0.4, dt);
      if (mm.t >= B.irkildi) { if (mm.v.pir >= B.pirilti) asamaGec(mm, 3); else mm.gec('gezin'); }
    },
  },
  kacirdi: { // ıska: kuyruk darbesi, dalga oyuncuyu 15 m iter, sersem. Aşamada üç ıska: yuvaya dönüş
    gir(mm, ek) {
      G.halka.visible = false; G.isik.visible = false; C.sicrama(V3(mm.v.bp.x, 0.05, mm.v.bp.z), 1.8); kopuk(mm.v.bp, 70, 1.6); C.Ses.cal('carpma', 0.6);
      const K = F(); if (K) K.U.uBukum.value = -0.6;
      if (ek && ek.ceza) {
        mm.v.iska2 = (mm.v.iska2 || 0) + 1; sersemIt(V3().subVectors(C.O.p.poz, mm.v.bp), B.dalgaItme, B.kacirdi[0], B.kacirdi[1]);
        C.olay('bekci_kacirdi', { n: mm.v.iska2, neden: ek.neden }); uyari('bk_kacirdi');
        if (mm.v.iska2 >= B.iskaSinir) { mm.v.iska2 = 0; yuvayaGonder(); }
      }
    },
    adim(mm, dt) {
      const K = F(); if (K) { mm.v.bp.y += (-2.6 - mm.v.bp.y) * (1 - Math.exp(-dt * 3)); balik(mm.v.bp, mm.v.bp.clone().add(mm.v.byon), 0.2, 3.5, dt); }
      golgeAyar(mm.v.bp, Math.atan2(mm.v.byon.x, mm.v.byon.z), 0.4, dt);
      if (mm.t >= B.kacirdiSure) mm.gec('gezin');
    },
  },
  derin: {  // iki aşama geçildi: balık derine çekilir, fırtına toplanır. S5: derinSure sonra (oyuncu arenadaysa) aşama 3 Boran başlar
    gir(mm) { G.halka.visible = false; G.isik.visible = false; if (!mm.v.yuklendi) { C.Kayit && C.Kayit.yaz(); } },
    adim(mm, dt) {
      const K = F(); if (K) { const q = K.g.position; q.y += (-9 - q.y) * (1 - Math.exp(-dt * 0.8)); K.U.uFaz.value += dt * 0.8; K.U.uGenlik.value = 0.1; }
      if (G.gMat) { G.gMat.opacity *= Math.exp(-dt * 0.8); G.golge.visible = G.gMat.opacity > 0.02; }
      const p = C.O.p; if (C.O.asama !== 'ucus' || p.konma || mm.t < B.derinSure || C.O.karar) return;
      if (yatay(p.poz, MERKEZ) < B.arena) { mm.v.asama = 3; mm.v.dalgaN = mm.v.dalgaN || 0; mm.v.carp3 = 0; mm.v.sonTur = mm.v.sonTur || 0; C.olay('bekci_asama', { asama: 3, devam: !!mm.v.yuklendi }); uyari('bk_asama3'); boranAc(); mm.gec('kuyruk', { asama: 3 }); }
    },
  },
  // ---------------- Aşama 3 · Boran (S5; Fable 2.5 tablosu + martı baskısı) ----------------
  kuyruk: {  // 45 m ötede kuyruk darbesi, şimşek, gök gürültüsü: dalgaya dön
    gir(mm) {
      const p = C.O.p, f = V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)), mk = V3().subVectors(MERKEZ, p.poz).setY(0);
      const yonlar = [0, 0.5, -0.5, 1, -1, 1.6, -1.6].map(a => f.clone().applyAxisAngle(V3(0, 1, 0), a));
      if (mk.length() > 30) yonlar.unshift(mk.normalize());
      let S = null; for (const y of yonlar) { const q = p.poz.clone().addScaledVector(y, B.dalgaUzak).setY(0); if (gol(q.x, q.z) && yatay(q, MERKEZ) < B.disUzak - 40) { S = q; break; } }
      mm.v.kS = S || MERKEZ.clone(); C.O.simsek = 1; C.O.simsekT = C.O.t + 3;
      C.sicrama(V3(mm.v.kS.x, 0.05, mm.v.kS.z), 2.2); kopuk(mm.v.kS, 70, 1.8); C.Ses.cal('carpma', 0.7); C.Ses.ugultu && C.Ses.ugultu(0.8, 1.4);
      C.olay('bekci_kuyruk', { n: mm.v.dalgaN, S: [+mm.v.kS.x.toFixed(1), +mm.v.kS.z.toFixed(1)] });
      martiPlanla(mm);     // S5 denge: martı baskısı her dalga arasında (ilk dalgada da)
    },
    adim(mm, dt) {
      const S = mm.v.kS, K = F(), yon = V3().subVectors(C.O.p.poz, S).setY(0).normalize();
      if (K) { balik(V3(S.x, -0.6 - 0.6 * mm.t, S.z).addScaledVector(yon, -4), V3(S.x, -1.2, S.z).addScaledVector(yon, -12), 0.3, 3.5, dt); K.U.uBukum.value = 0.7 * Math.sin(mm.t * 8) * (1 - mm.t); }
      golgeAyar(S, Math.atan2(yon.x, yon.z), 0.5, dt); martiGuncelle(mm, dt);
      if (arenaDisi(dt)) return;
      if (mm.t >= B.kuyrukSure) mm.gec('dalga', { n: mm.v.dalgaN });
    },
  },
  dalga: {   // 9 m köpüklü dalga yayı 14 m/sn ile gelir. Üstünden geçilemez (tavan). Ankara kasırgasıyla 4-16 m önündeyken yarılır
    gir(mm) {
      const S = mm.v.kS, p = C.O.p.poz;
      mm.v.W = { S: S.clone(), R: 2, yon: Math.atan2(p.x - S.x, p.z - S.z), yarik: null, g0: null, gecti: false, n: mm.v.dalgaN };
      W3.ac(mm.v.W); C.Ses.ugultu && C.Ses.ugultu(0.6, 2.5);
    },
    adim(mm, dt) {
      const W = mm.v.W; W.R += B.dalgaHiz * dt; W3.guncelle(W, dt, 1);
      if (mm.v.dalgaN === B.dalgaN - 1) siluet(W, dt); else { const K = F(); if (K) { const q = K.g.position; q.y += (-7 - q.y) * (1 - Math.exp(-dt * 1.5)); K.U.uFaz.value += dt; } }
      golgeAyar(W.S, W.yon, 0.15, dt); martiGuncelle(mm, dt);
      if (arenaDisi(dt)) { W3.kapat(); return; }
      const r = dalgaGecis(W);
      if (r === 'carpti') { mm.gec('carpti3', { n: mm.v.dalgaN }); return; }
      if (W.R > B.dalgaSon) { C.olay('bekci_dalga_sondu', { n: mm.v.dalgaN }); W3.kapat(); mm.gec('kuyruk', { n: mm.v.dalgaN, neden: 'sondu' }); }
    },
    guc(mm, tur, v) {
      if (tur !== 'takla') return; const W = mm.v.W, p = C.O.p, o = dalgaOlcu(W, p.poz);
      const f = V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)), ic = V3().subVectors(W.S, p.poz).setY(0).normalize(), on = f.dot(ic);
      const ust = B.yarmaMin + DG('an_cap', 'an_cap') * B.yarmaCarpan;
      const ok = o.g >= B.yarmaMin && o.g <= ust && o.yayda && on >= Math.cos(B.yarmaKoni * Math.PI / 180);
      C.olay('bekci_yarma', { ok, g: +o.g.toFixed(1), ust: +ust.toFixed(1), on: +on.toFixed(2), yayda: o.yayda });
      if (!ok) return;
      W.yarik = { a: o.a, yari: Math.atan2(B.yarikGen / 2, Math.max(W.R, 4)) * 1.15 };
      mm.gec('yarik', { n: mm.v.dalgaN, g: +o.g.toFixed(1) });
    },
  },
  yarik: {   // dalgada 10 m genişliğinde yarık: içinden geç. 3. dalgada balığın sırtı açığa çıkar (son pırıltı)
    gir(mm) {
      const W = mm.v.W, q = V3(W.S.x + Math.sin(W.yarik.a) * W.R, 0.3, W.S.z + Math.cos(W.yarik.a) * W.R);
      Gelisim.kazan(B.odul3.yarik); kopuk(q, 90, 2.2); C.Ses.cal('guc_kasirga', 0.5); C.Ses.cal('carpma', 0.5);
      if (SAVAS_HAZIR && C.Savas) C.Savas.his('hafif', q.clone().setY(4), TUY_SU);
      C.olay('bekci_yarik', { n: mm.v.dalgaN });
    },
    adim(mm, dt) {
      const W = mm.v.W; W.R += B.dalgaHiz * dt; W3.guncelle(W, dt, 1); martiGuncelle(mm, dt);
      if (mm.v.dalgaN === B.dalgaN - 1) siluet(W, dt);
      const r = dalgaGecis(W);
      if (r === 'carpti') { mm.gec('carpti3', { n: mm.v.dalgaN }); return; }
      const son = mm.v.dalgaN >= B.dalgaN - 1;
      if ((son && W.gecti && mm.t > 0.25) || mm.t >= B.yarikSure) {
        W3.birak(); mm.v.dalgaN++;
        if (mm.v.dalgaN >= B.dalgaN) mm.gec('son_pirilti', { tur: mm.v.sonTur }); else mm.gec('kuyruk', { n: mm.v.dalgaN });
      }
    },
  },
  carpti3: { // dalga kuşu yutar: 30 m geri itilme, sersem; aynı dalga yeniden. Aşamada üç çarpma: yuvaya dönüş (aşama 3 saklı)
    gir(mm) {
      const W = mm.v.W, p = C.O.p, p0 = p.poz.clone(); mm.v.carp3 = (mm.v.carp3 || 0) + 1;
      sersemIt(V3().subVectors(p.poz, W.S), B.itme3, B.carpti3[0], B.carpti3[1]); mm.v.itme = +yatay(p0, p.poz).toFixed(1); C.Ses.cal('carpma', 0.9); kopuk(p.poz, 80, 1.8);
      W3.birak(); uyari('bk_carpti3'); C.olay('bekci_dalga_carpti', { n: mm.v.dalgaN, carp: mm.v.carp3, itme: mm.v.itme });
      if (mm.v.carp3 >= B.carpma3) { mm.v.carp3 = 0; yuvayaGonder(); }
    },
    adim(mm, dt) { W3.guncelle(mm.v.W, dt, 0); martiGuncelle(mm, dt); if (mm.t >= B.iskaSure) mm.gec('kuyruk', { n: mm.v.dalgaN, neden: 'carpti' }); },
  },
  son_pirilti: { // dalganın arkasında balığın sırtı açıkta, pırıltı yanar: Adana'ya geç, halka kapanırken dal
    gir(mm) {
      const p = C.O.p, W = mm.v.W, f = V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)), ic = W ? V3().subVectors(W.S, p.poz).setY(0).normalize() : f;
      const d = f.clone().add(ic).normalize(); let q = p.poz.clone().addScaledVector(d, B.sonOn).setY(0);
      if (!gol(q.x, q.z)) q = p.poz.clone().addScaledVector(ic, B.sonOn).setY(0); if (!gol(q.x, q.z)) q = MERKEZ.clone();
      mm.v.bp = V3(q.x, -1.4, q.z); mm.v.byon = d.clone(); mm.v.degerlendi = false;
      const k = DG('pencereCarpan', 'ad_pencere') * PK('pen'); mm.v.acilis = C.O.t + B.sonParla; mm.v.kapanis = mm.v.acilis + B.sonPencere * k;
      G.halka.visible = true; G.isik.visible = true; G.halka.position.set(q.x, 0.12, q.z); G.isik.position.set(q.x, 0.9, q.z);
      C.sicrama(V3(q.x, 0.05, q.z), 1.6); kopuk(q, 50, 1.2); C.Ses.cal('irk_degis', 0.5);
      C.olay('bekci_son_pirilti', { tur: mm.v.sonTur, acilis: +mm.v.acilis.toFixed(2), kapanis: +mm.v.kapanis.toFixed(2), x: +q.x.toFixed(1), z: +q.z.toFixed(1) });
      uyari('bk_son');
    },
    adim(mm, dt) {
      const u = Math.min(1, mm.t / B.sonParla); mm.v.bp.y += (-0.9 - mm.v.bp.y) * (1 - Math.exp(-dt * 4));
      balik(mm.v.bp, mm.v.bp.clone().add(mm.v.byon), 0.05, 0.6, dt); golgeAyar(mm.v.bp, Math.atan2(mm.v.byon.x, mm.v.byon.z), 0.35, dt);
      G.halka.scale.setScalar(5 - 4.4 * u); G.halka.material.opacity = 0.3 + 0.6 * u; G.isik.material.opacity = 0.3 * u;
      if (mm.v.W) W3.guncelle(mm.v.W, dt, 0);
      if (mm.t >= B.sonParla) mm.gec('son_pencere');
    },
  },
  son_pencere: {
    gir() {},
    adim(mm, dt) {
      const p = 0.5 + 0.5 * Math.sin(C.O.t * 22); G.halka.scale.setScalar(0.7 + 0.2 * p); G.halka.material.opacity = 0.95; G.isik.material.opacity = 0.75 + 0.25 * p;
      balik(mm.v.bp, mm.v.bp.clone().add(mm.v.byon), 0.04, 0.5, dt);
      if (C.rnd() < 0.7) C.PI.ekle({ x: V3(mm.v.bp.x + (C.rnd() - 0.5) * 5, 0.4, mm.v.bp.z + (C.rnd() - 0.5) * 5), v: V3(0, 1.5 + C.rnd() * 2, 0), omur: 0.6, boy: 0.14, alfa: 1, renk: [1, 0.86, 0.45] });
      if (mm.v.W) W3.guncelle(mm.v.W, dt, 0);
      if (C.O.t > mm.v.kapanis + B.gecBekle && !mm.v.degerlendi) { mm.v.degerlendi = true; sonIska(mm, 'dalmadi'); }
    },
  },
  kacis: {   // balık şimşeğin önünde son yayını çizer ve derine iner (ölüm yok). Fırtına 8 sn'de dağılır, sis altına döner, su durulur
    gir(mm, ek) {
      G.halka.visible = false; G.isik.visible = false; W3.kapat(); martiKapat();
      Gelisim.kazan(B.odul3.son); const K = F(); if (K) K.U.uBukum.value = 0.6;
      if (!ek || !ek.zorla) belgeselVurus(V3(mm.v.bp.x, 0.3, mm.v.bp.z));
      altinPatla(V3(mm.v.bp.x, 0.6, mm.v.bp.z), 110);
      const p = C.O.p.poz, d = V3().subVectors(mm.v.bp, p).setY(0); if (d.lengthSq() < 1e-3) d.set(1, 0, 0); d.normalize();
      mm.v.kY = { A: mm.v.bp.clone().setY(0), Bn: mm.v.bp.clone().setY(0).addScaledVector(d, 26), y0: -3, yT: 9, sure: B.kacisYay, yon: d };
      mm.v.kesit = false; C.olay('bekci_kacti', { odul: B.odul3.kacis }); Gelisim.kazan(B.odul3.kacis); C.Ses.cal('bolge_bitti', 0.9); C.Ses.cal('dusman_kacar', 0.7);
      C.O.durulBas = C.O.t; C.Kayit && C.Kayit.yaz();
    },
    adim(mm, dt) {
      const K = F(), Y = mm.v.kY, t0 = 1.1, u = (mm.t - t0) / Y.sure;
      if (u < 0) { if (K) { balik(mm.v.bp.clone().setY(-1.2 - mm.t), mm.v.bp.clone().setY(-1.5).add(Y.yon), 0.25, 3, dt); } }
      else if (u <= 1) {
        const q = yayNokta(Y, u), q2 = yayNokta(Y, u + 0.02); if (K) balik(q, q2, 0.24, 3.2, dt);
        if (!mm.v.kesit && u > 0.12 && SAVAS_HAZIR && C.Savas && K) { mm.v.kesit = true; C.Savas.bossKesit({ id: 'bekci', tip: 'bekci', poz: K.g.position }); }
        if (!mm.v.s1 && u > 0.08) { mm.v.s1 = 1; C.sicrama(V3(q.x, 0.05, q.z), 2); kopuk(q, 80, 1.8); }
        if (!mm.v.s2 && u > 0.5) { mm.v.s2 = 1; C.O.simsek = 1; C.Ses.ugultu && C.Ses.ugultu(0.6, 1.2); }
        if (!mm.v.s3 && u > 0.9) { mm.v.s3 = 1; C.sicrama(V3(Y.Bn.x, 0.05, Y.Bn.z), 2.4); kopuk(Y.Bn, 100, 2); C.Ses.cal('carpma', 0.6); }
      } else if (K) { const q = K.g.position; q.y += (-16 - q.y) * (1 - Math.exp(-dt * 0.9)); K.U.uFaz.value += dt * 1.5; }
      if (G.gMat) { G.gMat.opacity *= Math.exp(-dt * 0.6); G.golge.visible = G.gMat.opacity > 0.02; }
      if (mm.t >= B.kacisSure) mm.gec('bitti');
    },
  },
  bitti: {
    gir(mm) { const K = F(); if (K) K.g.visible = false; G.golge && (G.golge.visible = false); W3.kapat(); martiKapat(); C.O.durulBas = C.O.durulBas ?? C.O.t - 99; if (!mm.v.yuklendi) { C.Kayit && C.Kayit.yaz(); C.bitis && C.bitis(); } },
  },
};
// S4: belgesel vuruş: 140 ms hitstop + 0,4 sn x0,4 yavaş çekim (savas.his 'pike'), su sütunu, alçak yakın kamera
function belgeselVurus(poz) {
  if (!SAVAS_HAZIR || !C.Savas) return;
  C.Savas.his('pike', poz.clone(), TUY_SU); C.Savas.bossOdakAc(poz, 1.1, true, 'su');
  for (let i = 0; i < 70; i++) { const a = C.rnd() * TAM, r = C.rnd() * 1.2;     // su sütunu: dik yükselen köpük
    C.P.ekle({ x: V3(poz.x + Math.cos(a) * r, 0.2, poz.z + Math.sin(a) * r), v: V3(Math.cos(a) * 0.8, 9 + C.rnd() * 7, Math.sin(a) * 0.8), yer: 9.8, omur: 1.2 + C.rnd() * 0.5, boy: 0.2 + C.rnd() * 0.25, alfa: 0.9, renk: [0.9, 0.95, 1] }); }
  C.sicrama(V3(poz.x, 0.05, poz.z), 2.4); C.Ses.darbe && C.Ses.darbe(1.2);
  C.olay('belgesel_vurus', { b: 'bekci', hitstop: DENGE.savas.his.pike.hitstop, yavas: DENGE.savas.his.pike.yavas });
}

// ---------------- S5 · aşama 3: dalga duvarı (tek çizim, köşe gölgelendiricisinde yay; yarık uYarik ile köşeleri indirir) ----------------
const W3 = {
  m: null, U: null,
  kur() {
    const U = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uM: { value: new THREE.Vector2() }, uR: { value: 2 }, uYon: { value: 0 }, uYar: { value: 1 }, uH: { value: 9 }, uYarik: { value: new THREE.Vector2(0, 0) }, uZ: { value: 0 }, uOp: { value: 0 } }]);
    const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
      vertexShader: `uniform vec2 uM; uniform float uR, uYon, uYar, uH, uZ; uniform vec2 uYarik; varying float vH; varying float vU; varying float vX;
#include <fog_pars_vertex>
void main() {
  float u = position.x * 2.0; float h = position.y + 0.5;
  float ang = uYon + u * uYar;
  float dd = abs(atan(sin(ang - uYarik.x), cos(ang - uYarik.x)));
  float yar = uYarik.y > 0.0 ? smoothstep(uYarik.y, uYarik.y * 1.7, dd) : 1.0;
  float uc = 1.0 - smoothstep(0.72, 1.0, abs(u));
  float dal = sin(u * 23.0 + uZ * 3.0) * 0.35 + sin(u * 51.0 - uZ * 5.0) * 0.15;
  float H = uH * uc * mix(0.06, 1.0, yar);
  float r = uR + h * h * 2.4 + dal * h;
  vec3 p = vec3(uM.x + sin(ang) * r, h * (H + dal * 0.8) - 0.4, uM.y + cos(ang) * r);
  vH = h; vU = uc * yar; vX = u;
  vec4 mvPosition = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
      fragmentShader: `uniform float uOp, uZ; varying float vH; varying float vU; varying float vX;
#include <fog_pars_fragment>
void main() {
  float kop = 0.5 + 0.5 * sin(vH * 38.0 + sin(vX * 23.0 + uZ) * 2.2 - uZ * 4.0);          // yatay köpük şeritleri (dikey çizgi ışık huzmesi gibi okunuyordu)
  float tepe = smoothstep(0.7, 0.86, vH + 0.05 * sin(vX * 61.0 + uZ * 3.0));                  // beyaz köpük tacı
  vec3 su = mix(vec3(0.05, 0.14, 0.18), vec3(0.17, 0.36, 0.41), smoothstep(0.0, 0.75, vH));   // koyu gövde, yukarı doğru açılır
  su = mix(su, vec3(0.78, 0.88, 0.9), smoothstep(0.82, 1.0, kop) * smoothstep(0.25, 0.7, vH) * 0.55);
  vec3 c = mix(su, vec3(0.97, 0.99, 1.0), tepe);
  gl_FragColor = vec4(c, uOp * mix(0.9, 1.0, tepe) * smoothstep(0.0, 0.2, vU));
#include <fog_fragment>
}` });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 40, 6), mat); m.frustumCulled = false; m.renderOrder = 8; m.visible = false; m.name = 'bekci_dalga';
    C.d.S.add(m); this.m = m; this.U = U;
  },
  ac(W) { if (!this.m) this.kur(); this.W = W; this.m.visible = true; this.U.uOp.value = 0; this.U.uYarik.value.set(0, 0); },
  guncelle(W, dt, hedef) {
    if (!this.m || this.W !== W) return; const U = this.U;
    U.uM.value.set(W.S.x, W.S.z); U.uR.value = W.R; U.uYon.value = W.yon; U.uYar.value = Math.min(1.3, (B.dalgaGen / 2) / Math.max(W.R, 1)); U.uH.value = B.dalgaYuk * Math.min(1, W.R / 12);
    U.uZ.value += dt; if (W.yarik) U.uYarik.value.set(W.yarik.a, W.yarik.yari);
    if (W.birak) { W.R += B.dalgaHiz * dt; hedef = 0; }
    U.uOp.value += (hedef - U.uOp.value) * (1 - Math.exp(-dt * (hedef ? 4 : 1.4)));
    this.m.visible = U.uOp.value > 0.01;
    if (U.uOp.value > 0.2 && C.rnd() < 0.8) { const a = W.yon + (C.rnd() * 2 - 1) * U.uYar.value * 0.8; if (!W.yarik || Math.abs(Math.atan2(Math.sin(a - W.yarik.a), Math.cos(a - W.yarik.a))) > W.yarik.yari * 1.3) {
      C.P.ekle({ x: V3(W.S.x + Math.sin(a) * (W.R + 2), U.uH.value * (0.7 + C.rnd() * 0.4), W.S.z + Math.cos(a) * (W.R + 2)), v: V3(Math.sin(a) * 6, 2 + C.rnd() * 3, Math.cos(a) * 6), yer: 9.8, omur: 0.9, boy: 0.4 + C.rnd() * 0.4, boy2: 1.4, alfa: 0.6, renk: [0.92, 0.96, 1] }); } }
  },
  birak() { if (this.W) this.W.birak = true; },
  kapat() { if (this.m) { this.m.visible = false; this.U.uOp.value = 0; } this.W = null; },
};
function dalgaOlcu(W, p) {   // oyuncunun dalga yayına göre konumu: g (> 0 dalga henüz gelmedi), yayda (yay açısının içinde), a (açı)
  const D = Math.hypot(p.x - W.S.x, p.z - W.S.z), a = Math.atan2(p.x - W.S.x, p.z - W.S.z), da = Math.atan2(Math.sin(a - W.yon), Math.cos(a - W.yon));
  const yar = Math.min(1.3, (B.dalgaGen / 2) / Math.max(W.R, 1));
  return { g: D - W.R, a, yayda: Math.abs(da) < yar * 0.85 };
}
function dalgaGecis(W) {     // dalga oyuncuyu bu karede geçti mi: yarıktan (gecti) ya da gövdeden (carpti)
  const p = C.O.p, o = dalgaOlcu(W, p.poz), g0 = W.g0; W.g0 = o.g;
  if (g0 === null || W.gecti || !(g0 > 0 && o.g <= 0)) return null;
  if (!o.yayda || p.poz.y > B.dalgaYuk + 3 || p.sersem > C.O.t || C.O.karar || p.konma) return null;
  if (W.yarik && Math.abs(Math.atan2(Math.sin(o.a - W.yarik.a), Math.cos(o.a - W.yarik.a))) < W.yarik.yari) { W.gecti = true; C.olay('bekci_dalga_gecti', { n: W.n }); Gelisim.kazan(2); return 'gecti'; }
  if (SAVAS_HAZIR && C.Savas && C.Savas.dokunulmaz()) { W.gecti = true; C.olay('bekci_dalga_takla', { n: W.n }); return 'takla'; }   // Takla Kaçışı dalgayı sıyırır ama dalgayı yarmaz (ilerleme yok)
  W.gecti = true; return 'carpti';
}
function siluet(W, dt) {     // 3. dalga: balığın silueti dalganın içinde görünür (oyuncunun karşısında)
  const K = F(); if (!K) return; const p = C.O.p.poz, a = Math.atan2(p.x - W.S.x, p.z - W.S.z), r = Math.max(2, W.R - 1.5);
  const q = V3(W.S.x + Math.sin(a) * r, 2.6, W.S.z + Math.cos(a) * r); K.g.position.lerp(q, 1 - Math.exp(-dt * 6));
  K.g.lookAt(q.clone().add(V3(Math.cos(a), 0, -Math.sin(a)))); K.U.uFaz.value += dt * 2; K.U.uGenlik.value = 0.2;
}
function sonIska(mm, neden) {     // son pırıltı ıskalandı: kuyruk darbesi, 3. dalga yeniden. Üç tur: yuvaya dönüş
  G.halka.visible = false; G.isik.visible = false; mm.v.sonTur = (mm.v.sonTur || 0) + 1; mm.v.dalgaN = B.dalgaN - 1;
  C.sicrama(V3(mm.v.bp.x, 0.05, mm.v.bp.z), 1.8); kopuk(mm.v.bp, 70, 1.6); C.Ses.cal('carpma', 0.6);
  C.olay('bekci_son_iska', { neden, tur: mm.v.sonTur });
  const yakin = yatay(C.O.p.poz, mm.v.bp) < B.kuyrukUz;
  if (yakin && neden !== 'dalmadi') sersemIt(V3().subVectors(C.O.p.poz, mm.v.bp), B.dalgaItme, B.kacirdi[0], B.kacirdi[1]);
  if (mm.v.sonTur >= B.sonTur) { mm.v.sonTur = 0; yuvayaGonder(); return; }
  uyari('bk_son_iska'); mm.gec('kuyruk', { n: mm.v.dalgaN, neden: 'son_iska' });
}
// martı baskısı: dalga arasında fırtınadan kaçan iki martı oyuncunun yolunu keser (telgraf: çığlık + yaklaşma; takla ile sıyrılır; yalnız dayanıklılık)
const MT = { L: [] };
function martiPlanla(mm) {
  if (!SAVAS_HAZIR || !C.Savas) return; const MB = B.marti, p = C.O.p.poz;
  if (!Dusman.hazir('marti')) Dusman.yukle('marti');
  const boran = V3(300, 0, 300), d = V3().subVectors(p, boran).setY(0); if (d.lengthSq() < 1) d.set(-1, 0, -1); d.normalize();
  for (let i = 0; i < MB.n; i++) { const yan = V3(-d.z, 0, d.x).multiplyScalar((i ? -1 : 1) * (10 + R3() * 8));
    MT.L.push({ id: 'bk_marti' + (mm.v.martiN = (mm.v.martiN || 0) + 1), tip: 'marti', d: 'bekle', t: -(MB.ara + i * MB.gecik), poz: p.clone().addScaledVector(d, -38).add(yan).setY(p.y + 4 + R3() * 3), yon: d.clone(), v: V3() }); }
}
function martiGuncelle(mm, dt) {
  if (!MT.L.length) return; const MB = B.marti, p = C.O.p;
  for (const e of MT.L) { e.t += dt;
    if (e.d === 'bekle' && e.t >= 0) { e.d = 'telgraf'; e.t = 0; C.Ses.gak(0.5, 1.6, 2); C.olay('bekci_marti', { id: e.id }); if (!MT.ip) { MT.ip = 1; C.svIpucu && C.svIpucu('bk_marti'); } }
    if (e.d === 'bekle') { e.poz.addScaledVector(e.yon, 6 * dt); continue; }
    if (e.d === 'telgraf') { const h = V3().subVectors(p.poz, e.poz); e.yon.lerp(h.normalize(), 1 - Math.exp(-dt * 3)); e.poz.addScaledVector(e.yon, 9 * dt);
      if (e.t >= MB.telgraf) { e.d = 'dal'; e.t = 0; const T = p.poz.clone().addScaledVector(V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)), p.hiz * 0.35); e.v.subVectors(T, e.poz).normalize().multiplyScalar(MB.hiz); } continue; }
    if (e.d === 'dal') { e.poz.addScaledVector(e.v, dt); e.yon.copy(e.v).normalize();
      if (!e.vurdu && e.poz.distanceTo(p.poz) < MB.r) { e.vurdu = true; const ok = C.Savas.oyuncuyaVurus(e, MB.kayip, { itme: MB.itme }); C.olay('bekci_marti_vurus', { id: e.id, isabet: !!ok }); }
      if (e.t > 2.2) { e.d = 'git'; e.t = 0; } continue; }
    if (e.d === 'git') { e.v.y = Math.max(e.v.y, 4); e.poz.addScaledVector(e.v, dt); if (e.t > 2.5) e.d = 'bitti'; }
  }
  MT.L = MT.L.filter(e => e.d !== 'bitti');
}
function martiCiz(dt) {
  const s = Dusman.gor.marti; if (!s || !MT.L.length) return;
  let i = 0; for (const e of MT.L) { if (i >= s.n) break; s.gor[i] = 1; s.poz[i].copy(e.poz); s.hiz[i].copy(e.yon); s.yat[i] = e.d === 'dal' ? 0.3 : 0; s.kapa[i] = e.d === 'dal' ? 0.6 : 0; s.olc[i] = 1; i++; }
  s.im.visible = true; s.guncelle(dt);
}
function martiKapat() { MT.L = []; }
// fırtına: aşama 3'te Boran toplanır (yalnız görsel; oyun.js O.boran), kaçışta dağılır (O.durulBas)
function boranAc() { C.O.boran = 1; if (SAVAS_HAZIR && !Dusman.hazir('marti')) Dusman.yukle('marti'); }
function asamaGec(mm, a) {
  mm.v.asama = a; mm.v.sayac = 0; mm.v.carp = 0; mm.v.iska2 = 0; mm.v.pir = 0;
  C.olay('bekci_asama', { asama: a }); C.Kayit && C.Kayit.yaz();
  if (a === 2) { C.Ses.ugultu && C.Ses.ugultu(0.5, 1.2); mm.gec('gezin', { asama: 2 }); uyari('bk_asama2'); }
  else { C.olay('bekci_derin'); mm.gec('derin'); }
}

export const Bekci = {
  kur(ctx, Makine) {
    C = ctx; m = new Makine('bekci', BEKCI, C); gorselKur();
    const K = F(); if (K) K.g.traverse(o => { if (o.isMesh && o.material && o.material.emissive) {   // heybetli ama korkutucu değil: hafif sıcak ışıma
      o.material.emissive = new THREE.Color(0x3a3420); o.material.emissiveIntensity = 0.55; if (o.material.map) o.material.emissiveMap = o.material.map; o.material.needsUpdate = true; } });
  },
  hazirla() { if (!m.v.hazir) { m.v.hazir = true; const K = F(); if (K) K.mod = 'boss'; C.olay('bekci_hazir'); } },
  yukle(v) { if (!m || !(v >= 1)) return; m.v.yuklendi = true; this.hazirla(); m.v.asama = v >= 2 ? 3 : 2; m.gec(v >= 3 ? 'bitti' : v >= 2 ? 'derin' : 'bekle', { yuklendi: true }); },
  guncelle(dt, bd) {
    if (!m) return;
    if (!m.v.hazir && SD(bd.reis) && SD(bd.golge) && (C.O.p.konma?.n.ad === 'firtina' || C.O.p.konma?.n.ad === 'heykel')) this.hazirla();
    if (BEKCI_DOVUS.has(m.d) || m.d === 'bekle') izle(dt); else m.v.oYaw = undefined;
    m.guncelle(dt); martiCiz(dt);
  },
  guc(tur, veri) { if (m) m.guc(tur, veri); },
  dovus: () => !!m && BEKCI_DOVUS.has(m.d),
  d: () => m?.d || null,
  hazir: () => !!m?.v.hazir,
  konma(ad) { if (m && BEKCI_DOVUS.has(m.d)) m.gec('bekle', { neden: 'konma', yer: ad }); },
  kayit: () => !m ? 0 : m.d === 'kacis' || m.d === 'bitti' ? 3 : m.d === 'derin' || (m.v.asama || 0) >= 3 ? 2 : (m.v.asama || 0) >= 2 ? 1 : 0,
  // fırtına tavanı: dövüş sürerken (aşama 1: 10 m, aşama 2: 24 m), merkezden 260 m içinde
  tavan(p) { if (!m || !BEKCI_DOVUS.has(m.d) || yatay(p, MERKEZ) > B.disUzak) return null; return B.tavan[(m.v.asama || 1) === 2 ? 1 : 0]; },     // S5: aşama 3'te tavan yine 10 m (dalganın üstünden geçilemez)
  // Adana dalış freni: aşama 2 penceresi değerlendirmesi. İsabette true (kuş suya girmez, sırttan sekip kalkar)
  dalis(poz, t) {   // dönüş: null (Bekçi değerlendirmedi), true (isabet), false (ıska)
    // S4: aşama 1 ıskasından sonraki 1 sn: sırta Pike Darbesi aşama ilerlemesine sayılır (sert dalış çarpışması)
    if (m && SAVAS_HAZIR && m.d === 'iska' && m.t <= B.sirtSure + 0.15 && !m.v.sirtVur && yatay(poz, m.v.yay.Bn) <= B.sirtR) {
      m.v.sirtVur = true; m.v.sayac++; Gelisim.kazan(B.odul.sirt); C.olay('bekci_sirt', { sayac: m.v.sayac, u: +yatay(poz, m.v.yay.Bn).toFixed(2) });
      belgeselVurus(V3(m.v.yay.Bn.x, 0.3, m.v.yay.Bn.z)); const K = F(); if (K) K.U.uBukum.value = 0.6; return true; }
    if (m && (m.d === 'son_pirilti' || m.d === 'son_pencere') && !m.v.degerlendi) {     // S5: son pırıltı: Adana dalışı pencerede ve isabet alanında = kaçış
      const u = yatay(poz, m.v.bp), R = DG('isabetR', 'ad_pencere') * B.sonR * PK('R'); if (u > R * 1.8) return null;
      m.v.degerlendi = true; C.olay('bekci_son_dalis', { u: +u.toFixed(2), t: +t.toFixed(2), acilis: +m.v.acilis.toFixed(2), kapanis: +m.v.kapanis.toFixed(2) });
      if (t >= m.v.acilis - PK('erken') && t <= m.v.kapanis && u <= R) { m.gec('kacis', { u: +u.toFixed(2) }); return true; }
      sonIska(m, t < m.v.acilis ? 'erken' : t > m.v.kapanis ? 'gec' : 'uzak_dalis'); return false; }
    if (!m || (m.d !== 'parla' && m.d !== 'pencere') || m.v.degerlendi) return null;
    const u = yatay(poz, m.v.bp), R = DG('isabetR', 'ad_pencere') * PK('R');
    if (u > R * 1.6) return null;
    m.v.degerlendi = true;
    if (t >= m.v.acilis - PK('erken') && t <= m.v.kapanis && u <= R) { m.gec('irkildi', { u: +u.toFixed(2) }); return true; }
    m.gec('kacirdi', { neden: t < m.v.acilis ? 'erken' : t > m.v.kapanis ? 'gec' : 'uzak_dalis', ceza: true, u: +u.toFixed(2) }); return false;
  },
  cubuk() { if (!m || !BEKCI_DOVUS.has(m.d)) return null; const a = m.v.asama || 1, tot3 = B.dalgaN + 1, max = B.sicra + B.pirilti + tot3;
    if (a >= 3) return { ad: 'sv_bekci', ces: tot3 - (m.v.dalgaN || 0), max, asama: 3 };     // S5: aşama 3: üç dalga + son pırıltı
    const n = a >= 2 ? (m.v.pir || 0) : (m.v.sayac || 0), tot = a >= 2 ? B.pirilti : B.sicra;
    return { ad: 'sv_bekci', ces: (tot - n) + (a >= 2 ? 0 : B.pirilti) + tot3, max, asama: a }; },
  // S6: vurulabilir pencerelerde (aşama 1 sırt, aşama 2 pırıltı, aşama 3 son pırıltı) kilit noktası; kanat/gaga ile vurulmaz (dalışla vurulur)
  kilitHedef() { if (!m || !F()) return null; let poz = null;
    if (m.d === 'iska' && m.v.yay && m.t <= B.sirtSure + 0.15) poz = m.v.yay.Bn;
    else if ((m.d === 'parla' || m.d === 'pencere' || m.d === 'son_pirilti' || m.d === 'son_pencere') && m.v.bp) poz = m.v.bp;
    if (!poz) return null; return { key: 'bekci', tur: 'bekci', poz, vurulur: false, ces: 1, cesMax: 1, r: 3.2, uzakSabit: true }; },
  kamBak() {
    if (!m || !F()) return null; const q = F().g.position;
    if (m.d === 'uyan' && m.t < 3) return { poz: q, w: Math.sin(Math.min(1, m.t / 3) * Math.PI) * 0.55 };
    if ((m.d === 'kuyruk' && m.v.kS) || ((m.d === 'dalga' || m.d === 'yarik') && m.v.W)) {     // S5: dalga oyuncunun önünde kadrajda
      const p = C.O.p, S = m.d === 'kuyruk' ? m.v.kS : m.v.W.S, ok = V3().subVectors(S, p.poz).setY(0), L = ok.length(); if (L < 3) return null;
      const on = (ok.x * Math.sin(p.yaw) + ok.z * Math.cos(p.yaw)) / L; return on > -0.2 ? { poz: S.clone().setY(3), w: 0.25 } : null; }
    if ((m.d === 'son_pirilti' || m.d === 'son_pencere') && m.v.bp) return { poz: m.v.bp, w: 0.2 };
    if (m.d === 'sicra' || m.d === 'kabar') { const p = C.O.p, ok = V3().subVectors(q, p.poz), L = ok.length(); if (L > 80 || L < 3) return null;
      const on = (ok.x * Math.sin(p.yaw) + ok.z * Math.cos(p.yaw)) / L; return on > 0.1 ? { poz: q, w: 0.3 } : null; }
    return null;
  },
  zorla(d) {
    if (!BEKCI[d]) return false; this.hazirla();
    if (A3.has(d) || d === 'kacis' || d === 'derin') { m.v.asama = d === 'derin' ? 2 : 3; m.v.dalgaN = d === 'son_pirilti' || d === 'kacis' ? B.dalgaN : (m.v.dalgaN || 0); m.v.carp3 = 0; m.v.sonTur = m.v.sonTur || 0;
      if (d === 'kacis' && !m.v.bp) { const p = C.O.p; m.v.bp = p.poz.clone().add(V3(Math.sin(p.yaw) * 12, 0, Math.cos(p.yaw) * 12)).setY(-1); }
      if (d === 'dalga' || d === 'yarik') { const p = C.O.p; m.v.kS = p.poz.clone().add(V3(Math.sin(p.yaw) * B.dalgaUzak, 0, Math.cos(p.yaw) * B.dalgaUzak)).setY(0); if (d === 'yarik') { m.gec('dalga', { zorla: true }); m.v.W.yarik = { a: m.v.W.yon + Math.PI, yari: 0.25 }; } }
      if (d !== 'derin') boranAc(); if (d === 'yarik') { m.gec('yarik', { zorla: true }); return true; } }
    else if (A2.has(d)) { m.v.asama = 2; m.v.pir = m.v.pir || 0; } else if (A1.has(d)) { m.v.asama = 1; m.v.sayac = m.v.sayac || 0; m.v.carp = m.v.carp || 0; m.v.sicraN = m.v.sicraN || 0; }
    if (d === 'iz_sur') { const p = C.O.p.poz; m.v.gp = V3(p.x + 30, 0, p.z); if (!gol(m.v.gp.x, m.v.gp.z)) m.v.gp = MERKEZ.clone(); }
    m.gec(d, { zorla: true }); return true;
  },
  ozet() {
    if (!m) return null; const K = F();
    return { d: m.d, t: +m.t.toFixed(2), hazir: !!m.v.hazir, asama: m.v.asama || 0, sayac: m.v.sayac || 0, carp: m.v.carp || 0, pir: m.v.pir || 0, iska2: m.v.iska2 || 0, sicraN: m.v.sicraN || 0,
      poz: K ? K.g.position.toArray().map(x => +x.toFixed(1)) : null, golge: m.v.gp ? m.v.gp.toArray().map(x => +x.toFixed(1)) : null, tavan: this.tavan(C.O.p.poz),
      dalgaN: m.v.dalgaN || 0, carp3: m.v.carp3 || 0, sonTur: m.v.sonTur || 0, marti: MT.L.map(e => e.d), dalgaGor: !!(W3.m && W3.m.visible) };
  },
  // S8 P: pırıltı yardımı. Halka yanarken (parla / pencere / son pırıltı) yakındaki kuşu halkanın üstüne yumuşakça çeker ve irtifayı tutar (girdi yoksa).
  // Dönüş: dalış yönlendirme noktası (dalış freni halkaya doğru kayar) ya da null
  piriltiNokta() { if (!m || !B.s8 || !m.v.bp || !(m.d === 'parla' || m.d === 'pencere' || m.d === 'son_pirilti' || m.d === 'son_pencere') || m.v.degerlendi) return null; return m.v.bp; },
  yardim(p, dt, g) {
    const bp = this.piriltiNokta(); if (!bp || p.konma || p.dalis) return false; const P2 = B.s8p, u = yatay(p.poz, bp); if (u > P2.mik) return false;
    const w = 1 - u / P2.mik, k = 1 - Math.exp(-dt * P2.mikHiz * (0.35 + w));
    p.poz.x += (bp.x - p.poz.x) * k; p.poz.z += (bp.z - p.poz.z) * k;
    if (Math.abs(g.dikey) < 0.1) p.vy += ((P2.irtifa - p.poz.y) * 1.5 - p.vy) * (1 - Math.exp(-dt * 3));
    if (u < 6) p.hiz *= Math.exp(-dt * 2.5);     // üstüne gelince yavaşlar (asılı kalma kendiliğinden)
    if (!this.yardimOlay) { this.yardimOlay = true; C.olay('bekci_yardim', { u: +u.toFixed(1) }); }
    return true;
  },
  telgraf() {
    if (!m) return null;
    const o = { d: m.d, t: +m.t.toFixed(3), now: +C.O.t.toFixed(3), asama: m.v.asama || 0, sayac: m.v.sayac || 0, pir: m.v.pir || 0, w: +(m.v.w || 0).toFixed(3) };
    if (m.v.bp && (m.d === 'gezin' || m.d === 'parla' || m.d === 'pencere')) { o.nokta = [+m.v.nokta.x.toFixed(1), +m.v.nokta.z.toFixed(1)]; o.balik = [+m.v.bp.x.toFixed(1), +m.v.bp.z.toFixed(1)]; }
    if (m.d === 'parla' || m.d === 'pencere') { o.acilis = +m.v.acilis.toFixed(3); o.kapanis = +m.v.kapanis.toFixed(3); }
    if (m.v.yay && m.d === 'iska') o.Bn = [m.v.yay.Bn.x, m.v.yay.Bn.z].map(x => +x.toFixed(1));
    if (m.v.yay && (m.d === 'kabar' || m.d === 'sicra')) o.T = [m.v.yay.A.x, m.v.yay.yT, m.v.yay.A.z].map(x => +x.toFixed(1));
    if (m.v.asama >= 3) { o.dalgaN = m.v.dalgaN || 0;     // S5: dalga duvarının oyuncuya göre konumu (g: önündeki uzaklık; ekranda görünen dalga)
      if (m.v.W && (m.d === 'dalga' || m.d === 'yarik')) { const w = dalgaOlcu(m.v.W, C.O.p.poz); o.dalga = { g: +w.g.toFixed(2), yayda: w.yayda, R: +m.v.W.R.toFixed(1), S: [+m.v.W.S.x.toFixed(1), +m.v.W.S.z.toFixed(1)], yarik: !!m.v.W.yarik, ust: +(B.yarmaMin + DG('an_cap', 'an_cap') * B.yarmaCarpan).toFixed(1) }; }
      if (m.v.kS && m.d === 'kuyruk') o.S = [+m.v.kS.x.toFixed(1), +m.v.kS.z.toFixed(1)];
      if (m.d === 'son_pirilti' || m.d === 'son_pencere') { o.acilis = +m.v.acilis.toFixed(3); o.kapanis = +m.v.kapanis.toFixed(3); o.balik = [+m.v.bp.x.toFixed(1), +m.v.bp.z.toFixed(1)]; }
      o.marti = MT.L.map(e => ({ d: e.d, poz: e.poz.toArray().map(x => +x.toFixed(1)) })); }
    return o;
  },
};
const SD = x => x === 'kacis' || x === 'bitti';
