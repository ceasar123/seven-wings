// Yedi Kanat v3 · Sis Gölgesi, Sisli Sazlık bossu (Fable planı 2.4, P6).
// Baykuş saldırmaz, yanıltır: ışık izini yutar, sahte bir iz çizer. Oyuncu onu ötüşünden, göz parıltısından ve
// "ışık ondan kaçar" kuralından bulur, Takla Kasırgası ile açığa çıkarır. Ölüm yok, kan yok; üç açığa çıkmada sisin
// üstüne yükselip dağılır ve sazlık sisi kalıcı olarak incelir.
// Kurallar boss.js ile aynı: yalnız ctx.rnd ve dt; her durum geçişi olay('boss', { b: 'golge', d }) yazar.
import * as THREE from 'three';
import { DENGE, DG } from './denge.js';
import { Gelisim } from './gelisim.js';
import { Canli } from './canli.js';
import { SAZ_YOL, sazlikF, yolUzak } from './vadi.js';
import { SAVAS_HAZIR } from './pusula.js';
const TUY_B = [[0.7, 0.72, 0.76], [0.55, 0.57, 0.6], [0.82, 0.8, 0.74]];

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TAM = Math.PI * 2;
const G = DENGE.golge;
const kis = (v, a, b) => Math.min(b, Math.max(a, v));
export const GOLGE_DOVUS = new Set(['yutma', 'yaniltma', 'pusu', 'savurma', 'acik']);
const TUN = G.tunekler.map(([x, z]) => V3(x, G.tunekY, z));
const MERKEZ = V3(G.merkez[0], 0, G.merkez[1]);
const yatay = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

let C = null, m = null;
const B = () => Canli.baykus;

function gorun(v, dt, k = 3) { const b = B(); if (!b) return; const U = b.U.uGorun; U.value = dt === undefined ? v : U.value + (v - U.value) * (1 - Math.exp(-dt * k)); }
function yerles(poz, bak, dt, k = 2) {
  const b = B(); if (!b) return;
  if (dt === undefined) b.g.position.copy(poz); else b.g.position.lerp(poz, 1 - Math.exp(-dt * k));
  const h = V3(bak.x, b.g.position.y, bak.z); if (h.distanceToSquared(b.g.position) > 0.01) b.g.lookAt(h);
}
// tünek: oyuncudan 28-80 m uzaktaki tüneklerden biri (tohumlu); yoksa herhangi biri (şimdikinden başka)
function tunekSec(haric) {
  const p = C.O.p.poz, aday = TUN.map((t, i) => i).filter(i => i !== haric);
  const uygun = aday.filter(i => { const u = yatay(TUN[i], p); return u > 28 && u < 80; });
  const L = uygun.length ? uygun : aday; return L[Math.min(L.length - 1, Math.floor(C.rnd() * L.length))];
}
// sahte iz ucu: baykuştan uzağa (iz ile baykuş yönü arası en az 129 derece), gerçek yoldan uzak, sazların içinde bir çıkmaz cep
function sahteSec() {
  const p = C.O.p.poz, b = B() ? B().g.position : TUN[m.v.tun], uz = V3(p.x - b.x, 0, p.z - b.z);
  if (uz.lengthSq() < 1) uz.set(1, 0, 0); uz.normalize();
  const a0 = Math.atan2(uz.x, uz.z); let en = null, es = -1e9;
  for (const da of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) {
    const a = a0 + da, x = p.x + Math.sin(a) * G.sahteUz, z = p.z + Math.cos(a) * G.sahteUz;
    const s = Math.min(yolUzak(x, z), 20) + sazlikF(x, z) * 10 - Math.abs(da) * 6 - (Math.hypot(x - MERKEZ.x, z - MERKEZ.z) > G.arena - 20 ? 30 : 0);
    if (s > es) { es = s; en = V3(x, 4, z); }
  }
  m.v.sahte = en;
}
// iz yönü ile baykuş yönü arasındaki açı (derece), oyuncudan bakınca
function izAci(hedef) {
  const p = C.O.p.poz, b = B() ? B().g.position : TUN[m.v.tun];
  const a = V3(hedef.x - p.x, 0, hedef.z - p.z), c = V3(b.x - p.x, 0, b.z - p.z);
  if (a.lengthSq() < 1e-4 || c.lengthSq() < 1e-4) return 180;
  return Math.acos(kis(a.normalize().dot(c.normalize()), -1, 1)) * 180 / Math.PI;
}
// stereo konum: baykuşun kameranın sağına göre yönü (-1 sol, +1 sağ)
function panHesap() {
  const b = B(); if (!b) return 0; const cam = C.d.C; cam.updateMatrixWorld();
  const sag = V3().setFromMatrixColumn(cam.matrixWorld, 0).setY(0), yon = V3().subVectors(b.g.position, cam.position).setY(0);
  if (yon.lengthSq() < 1e-4 || sag.lengthSq() < 1e-6) return 0;
  return +kis(yon.normalize().dot(sag.normalize()), -1, 1).toFixed(3);
}
// ötüş: 3,5 sn'de bir, yönlü, uzaklıkla kısılır. İkinci açığa çıkmadan sonra yanlış yönden %30 sesle bir yankı
function otusGuncelle(dt) {
  m.v.pan = panHesap();
  m.v.otusT = (m.v.otusT ?? 0.8) - dt; if (m.v.otusT > 0) return;
  m.v.otusT = G.otusAra;
  const u = B() ? B().g.position.distanceTo(C.O.p.poz) : 100, ses = 0.55 * kis(1 - u / 230, 0.1, 1);
  C.Ses.otus(m.v.pan, ses, 1); m.v.otusSay = (m.v.otusSay || 0) + 1;
  if ((m.v.n || 0) >= 2) C.Ses.otus(-m.v.pan, ses * G.yanki, 1.04, 0.9);
}
// göz parıltısı: yalnız 35 m içinde ve baykuş oyuncuya bakarken; açık süre her açığa çıkmadan sonra kısalır
function gozGuncelle(dt, izin) {
  const b = B(); if (!b || !b.goz) return;
  const acik = G.gozAcik[Math.min(m.v.n || 0, 2)], dong = acik + G.gozKapali;
  m.v.gozT = ((m.v.gozT || 0) + dt) % dong;
  const yakin = b.g.position.distanceTo(C.O.p.poz) < G.gozUzak;
  const bakar = (() => { const f = V3(0, 0, 1).applyQuaternion(b.g.quaternion).setY(0).normalize(), o = V3().subVectors(C.O.p.poz, b.g.position).setY(0).normalize(); return f.dot(o) > 0.5; })();
  const gor = izin && yakin && bakar && m.v.gozT < acik;
  m.v.goz = gor; const hedef = gor ? 0.95 * Math.min(1, m.v.gozT / 0.12, (acik - m.v.gozT) / 0.12) : 0;
  b.goz.mat.opacity += (hedef - b.goz.mat.opacity) * (1 - Math.exp(-dt * 18));
  for (const s of b.goz.gz) s.visible = b.goz.mat.opacity > 0.02;
}
function tuyler(poz, n, renk) {
  for (let k = 0; k < n; k++) { const a = C.rnd() * TAM;
    C.P.ekle({ x: poz.clone(), v: V3(Math.cos(a) * 2.6, 1 + C.rnd() * 2.5, Math.sin(a) * 2.6), yer: 0.8, surt: 0.9, omur: 2 + C.rnd(), boy: 0.3 + C.rnd() * 0.15, alfa: 0.9, renk }); }
}
function sisAc(merkez, R) {   // açığa çıkma: sis R içinde açılır (kasırga gibi iter)
  for (const s of C.D.sazSis || []) { const dv = s.position.clone().sub(merkez), l = dv.length();
    if (l < R) { dv.y *= 0.2; dv.normalize().multiplyScalar(18 * (1 - l / (R * 1.4))); s.userData.itme = dv; s.userData.hedef = 0.04; s.userData.donus = C.O.t + DG('an_sis', 'an_sis'); } }
}
function arenaDisi(dt) {      // arenadan 8 sn uzak kalan oyuncu: baykuş uykuya döner (açığa çıkma sayısı saklanır)
  const uz = yatay(C.O.p.poz, MERKEZ) > G.arena; m.v.uzak = uz ? (m.v.uzak || 0) + dt : 0;
  if (m.v.uzak > G.arenaDisi) { m.v.uzak = 0; m.gec('uyku', { neden: 'uzak' }); return true; }
  return false;
}
function kasirgaIsabet(v) {   // kasırga merkezi baykuşa R x 2,2 içinde mi
  const b = B(); if (!b) return false;
  const u = b.g.position.distanceTo(v.merkez); m.v.sonKas = +u.toFixed(1);
  return u <= v.R * G.kasCarpan;
}
function sesNormal() { C.Ses.sus(false); C.muzikGeri && C.muzikGeri(); }

const GOLGE = {
  uyku: {
    gir(mm) { const b = B(); if (b) { b.mod = 'devriye'; b.g.visible = true; b.hz = undefined; b.g.scale.setScalar(1); } gorun(G.gorun.uyku); mm.v.uzak = 0; mm.v.gecis = null;
      if (b && b.goz) { b.goz.mat.opacity = 0; for (const s of b.goz.gz) s.visible = false; } if (mm.v.sesKis) { mm.v.sesKis = false; sesNormal(); } },
    adim(mm) {
      const O = C.O, p = O.p; if (O.asama !== 'ucus' || p.konma || C.pilotAktif() || !O.ankaraVar) return;
      if (O.t - (O.ankaraT ?? -99) < G.bekle || mm.t < G.bekle) return;          // Ankara katıldıktan 4 sn sonra
      if (yatay(p.poz, MERKEZ) < G.arena - 20) mm.gec('yutma');
    },
  },
  yutma: {   // iz zerreleri yön değiştirip baykuşun tüneğine akar ve söner; derin ötüş, müzik kısılır, sis koyulaşır
    gir(mm) {
      const b = B(); if (b) { b.mod = 'boss'; b.g.visible = true; b.hz = 0.8; b.suzul = undefined; b.g.scale.setScalar(1); }
      mm.v.tun = tunekSec(mm.v.tun ?? -1); mm.v.gecis = null; mm.v.sesKis = true;
      C.Ses.muzikSes(0.08); C.Ses.otus(panHesap(), 0.6, 0.72); C.Ses.otus(panHesap(), 0.45, 0.66, 0.5);
    },
    adim(mm, dt) {
      yerles(TUN[mm.v.tun], C.O.p.poz, dt, 1.6); gorun(G.gorun.yaniltma, dt, 1.5); mm.v.pan = panHesap(); gozGuncelle(dt, false);
      if (arenaDisi(dt)) return;
      if (mm.t >= G.yutmaSure) mm.gec('yaniltma');
    },
    guc(mm, tur, v) { if (tur === 'takla' && kasirgaIsabet(v)) mm.gec('acik', { u: mm.v.sonKas }); },
  },
  yaniltma: {   // sahte iz (soğuk yeşilimsi, titrer) çıkmaz bir cebe götürür; baykuş tünek değiştirir
    gir(mm) {
      const b = B(); if (b) { b.mod = 'boss'; b.g.visible = true; b.hz = 0.8; b.suzul = undefined; b.g.scale.setScalar(1); }
      if (mm.v.tun === undefined) mm.v.tun = tunekSec(-1);
      mm.v.tunT = G.tunekAra[Math.min(mm.v.n || 0, 2)]; mm.v.gecis = null; mm.v.otusT = 0.6; sahteSec();
      if (!mm.v.sesKis) { mm.v.sesKis = true; C.Ses.muzikSes(0.08); }
    },
    adim(mm, dt) {
      const p = C.O.p, b = B();
      // tünek değiştirme: tepeden 0,6 sn'lik gölge geçişi ve kanat hışırtısı
      mm.v.tunT -= dt;
      if (mm.v.tunT <= 0 && !mm.v.gecis) { const yeni = tunekSec(mm.v.tun); mm.v.gecis = { a: (b ? b.g.position : TUN[mm.v.tun]).clone(), b: yeni, t: 0 }; C.Ses.cal('kanat', 0.55); C.olay('golge_tunek', { i: yeni }); }
      if (mm.v.gecis) {
        const g = mm.v.gecis; g.t += dt; const u = Math.min(1, g.t / G.gecis), hed = TUN[g.b];
        const poz = V3().lerpVectors(g.a, hed, u); poz.y += Math.sin(u * Math.PI) * 6;
        if (b) { b.g.position.copy(poz); b.g.lookAt(V3(hed.x, poz.y, hed.z).add(V3(0.001, 0, 0))); b.hz = 2.2; }
        if (u >= 1) { mm.v.tun = g.b; mm.v.gecis = null; mm.v.tunT = G.tunekAra[Math.min(mm.v.n || 0, 2)]; sahteSec(); if (b) b.hz = 0.8; }
      } else yerles(TUN[mm.v.tun], p.poz, dt, 3);
      gorun(G.gorun.yaniltma, dt, 2); otusGuncelle(dt); gozGuncelle(dt, !mm.v.gecis);
      if (izAci(mm.v.sahte) < 100) sahteSec();                         // ışık her zaman ondan kaçar
      if (arenaDisi(dt)) return;
      // tuzak: sahte izin ucuna 8 m ya da sazların üstüne (y > 9) çıkan oyuncu pusu yer
      const ucu = yatay(p.poz, mm.v.sahte) < G.sahteUcu, ust = p.poz.y > G.tavan && sazlikF(p.poz.x, p.poz.z) > 0.5;
      if (!p.konma && mm.t > 1.2 && !(p.sersem > C.O.t) && (ucu || ust)) mm.gec('pusu', { neden: ucu ? 'sahte_iz' : 'tavan', y: +p.poz.y.toFixed(1) });
    },
    guc(mm, tur, v) { if (tur === 'takla' && kasirgaIsabet(v)) mm.gec('acik', { u: mm.v.sonKas }); },
  },
  pusu: {   // ani sessizlik, sazların üstünde büyüyen gölge. 1,1 sn içinde kasırga: karşı hamle
    gir(mm) { mm.v.karsi = false; C.Ses.muzikSes(0.05); C.Ses.sus(true); const b = B(); mm.v.pusuA = (b ? b.g.position : TUN[mm.v.tun]).clone(); if (b) b.hz = 0.4; },
    adim(mm, dt) {
      const p = C.O.p.poz, b = B(), u = Math.min(1, mm.t / (G.pusuTelgraf + G.pusuPencere));
      const hed = V3(p.x, p.y + 7 - 4 * u, p.z), poz = V3().lerpVectors(mm.v.pusuA, hed, u * u);
      if (b) { b.g.position.copy(poz); const ok = V3().subVectors(p, poz).setY(0); if (ok.lengthSq() > 0.04) b.g.lookAt(V3().copy(poz).add(ok)); b.suzul = 1; }
      gorun(0.35 + 0.3 * u, dt, 4); mm.v.pan = panHesap(); gozGuncelle(dt, false);
      if (mm.t >= G.pusuTelgraf + G.pusuPencere) mm.gec('savurma');
    },
    guc(mm, tur) { if (tur === 'takla' || tur === 'sv_takla') mm.gec('acik', { karsi: true, takla: tur === 'sv_takla' }); },     // S4: Takla Kaçışı da karşı hamle sayılır
  },
  savurma: {   // baykuş sessizce üstünden geçer; kanat rüzgârı kuşu önceki yol noktasına iter, kısa sersemleme
    gir(mm) {
      C.Ses.sus(false); C.Ses.cal('kanat', 0.9);
      const p = C.O.p.poz; let en = 0, ed = 1e9; SAZ_YOL.forEach((q, i) => { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < ed) { ed = d; en = i; } });
      const hedef = SAZ_YOL[Math.max(0, en - (ed < 12 ? 1 : 0))], it = V3(hedef.x - p.x, 0, hedef.z - p.z);
      if (it.lengthSq() < 1) it.set(Math.sin(C.O.p.yaw), 0, Math.cos(C.O.p.yaw)).negate();
      it.normalize().multiplyScalar(G.itme); mm.v.itme = it.clone(); mm.v.itPoz = C.O.p.poz.clone();
      C.sersemle(G.sersem[0], G.sersem[1]);            // kanat rüzgârı itmesi 1 sn boyunca yumuşak uygulanır (adim)
      const b = B(); mm.v.sv = (b ? b.g.position : p).clone(); mm.v.svYon = it.clone().normalize();
    },
    adim(mm, dt) {
      const T = G.savurmaSure, k = Math.max(0, 2 * (1 - mm.t / T)) * dt / T;   // toplam itme = 25 m
      if (mm.t <= T + dt) C.O.p.poz.addScaledVector(mm.v.itme, Math.min(k, 1));
      const b = B(); if (b) { b.g.position.addScaledVector(mm.v.svYon, -22 * dt); b.g.position.y += dt * 8; b.hz = 1.6; b.suzul = 0; }
      gorun(G.gorun.yaniltma, dt, 2); mm.v.pan = panHesap();
      if (mm.t >= G.savurmaSure) { if (b) b.suzul = undefined; mm.gec('yaniltma'); }
    },
  },
  acik: {   // isabet: sis açılır, baykuş tam görünür, irkilir, geriye sert kanat vurur. 5 gri tüy, 10 ışık
    gir(mm, ek) {
      mm.v.n = (mm.v.n || 0) + 1; const karsi = !!(ek && ek.karsi); if (mm.v.ces === undefined) mm.v.ces = G.ces; mm.v.ces = Math.max(0, mm.v.ces - 20); mm.v.vurSay = 0;     // S4: her açığa çıkma cesareti -20
      const od = Math.round(G.odul.acik * (karsi ? G.pusuCarpan : 1)); Gelisim.kazan(od);
      C.olay('golge_acik', { n: mm.v.n, karsi, odul: od, takla: !!(ek && ek.takla), ces: +mm.v.ces.toFixed(1) });
      mm.v.izBit = C.O.t + DG('an_sisIz', 'an_sis'); mm.v.gecis = null;
      const b = B(); if (b) { b.hz = 3.2; b.suzul = 0; tuyler(b.g.position, 5, [0.7, 0.72, 0.76]); sisAc(b.g.position, DG('an_cap', 'an_cap') * G.kasCarpan); mm.v.acikPoz = b.g.position.clone(); }
      sesNormal(); mm.v.sesKis = false; C.Ses.sus(false); C.Ses.otus(panHesap(), 0.7, 1.35); C.Ses.cal('kanat', 0.9);
      C.O.yavas = 0.5; C.O.yavasBit = C.O.t + 0.4;
    },
    adim(mm, dt) {
      const b = B(), p = C.O.p.poz;
      if (b) {
        const gor = mm.t < G.acikGor ? 1 : G.gorun.yaniltma; gorun(gor, dt, mm.t < G.acikGor ? 9 : 1.2);
        const geri = V3().subVectors(mm.v.acikPoz, p).setY(0); if (geri.lengthSq() > 0.01) geri.normalize();
        if (mm.t < 1.0) { b.g.position.copy(mm.v.acikPoz).addScaledVector(geri, 5 * Math.sin(Math.min(1, mm.t) * Math.PI / 2)); b.g.position.y += 2.5 * Math.min(1, mm.t); }
        b.g.lookAt(V3(p.x, b.g.position.y, p.z)); b.g.scale.setScalar(1 + 0.06 * Math.sin(Math.min(1, mm.t * 2.5) * Math.PI));
        b.hz = mm.t < 1.2 ? 3.2 : 0.8;
      }
      mm.v.pan = panHesap(); gozGuncelle(dt, false);
      if (mm.t >= G.acikGor && ((mm.v.n || 0) >= G.isabet || mm.v.ces <= 0)) { mm.gec('kacis', { ces: +mm.v.ces.toFixed(1) }); return; }     // S4: 3 açığa çıkma YA DA cesaret 0
      if (mm.t >= G.acikGor && C.O.t >= mm.v.izBit) { if (b) b.g.scale.setScalar(1); mm.gec('yutma'); return; }
      if (mm.t >= G.acikGor) arenaDisi(dt);
    },
  },
  kacis: {   // üç açığa çıkma: baykuş sisin üstüne yükselir ve dağılır; sazlık sisi kalıcı incelir, hüzmeler iner, tüy 4 sütunu yanar
    gir(mm) {
      mm.v.kalici = true; sesNormal(); C.Ses.cal('dusman_kacar', 0.9); C.Ses.otus(panHesap(), 0.5, 0.9);
      Gelisim.kazan(G.odul.kacis); C.olay('golge_kacti', { odul: G.odul.kacis }); kaliciIz(); C.Kayit.yaz();
      if (SAVAS_HAZIR && C.Savas && B() && !mm.v.yuklendi) C.Savas.bossKesit({ id: 'golge', tip: 'golge', poz: B().g.position });     // S4: bitirme kesiti (atlanabilir)
      const b = B(); if (b) { b.hz = 1.4; b.suzul = 0; b.g.scale.setScalar(1); mm.v.kacA = b.g.position.clone(); }
    },
    adim(mm, dt) {
      const b = B(); if (b) { const u = Math.min(1, mm.t / G.kacisSure); b.g.position.copy(mm.v.kacA).add(V3(-30 * u, 70 * u * u + 6 * u, 25 * u));
        gorun(Math.max(0, 0.9 * (1 - u * 1.2)), dt, 3); b.hz = 1.2; }
      huzmeIndir(Math.min(1, mm.t / 3));
      if (mm.t >= G.kacisSure) mm.gec('bitti');
    },
  },
  bitti: {
    gir(mm) { mm.v.kalici = true; const b = B(); if (b) { b.g.visible = false; b.mod = 'boss'; if (b.goz) for (const s of b.goz.gz) s.visible = false; } kaliciIz(); huzmeIndir(1);
      if (!mm.v.yuklendi) C.Kayit.yaz(); },
  },
};

// kalıcı mühür: sazlık sisi incelir (sprite'lar da), tüy 4'ün üstünde sütun
function kaliciIz() {
  if (m.v.muhur) return; m.v.muhur = true;
  for (const s of C.D.sazSis || []) { s.userData.opak *= 0.5; }
  const t = (C.O.tuyler || []).find(x => x.ad === 'sazlik_derin');
  if (t && !t.alindi && !t.sutun && C.isikSutunu) { const s = C.isikSutunu(0xd0e8ff, 4, 70); s.position.copy(t.g.position).setY(0); C.d.S.add(s); t.sutun = s; m.v.sutun = true; }
}
// ışık hüzmeleri sazlığa iner (mevcut hüzmelerden dördü)
function huzmeIndir(u) {
  const H = C.d.huzme || []; if (!H.length) return;
  if (!m.v.huzme) { m.v.huzme = H.slice(0, 4).map((h, i) => ({ h, a: h.position.clone(), b: V3(-270 + Math.cos(i * 1.7) * 38, h.position.y, 300 + Math.sin(i * 1.7) * 34) })); }
  for (const q of m.v.huzme) q.h.position.lerpVectors(q.a, q.b, u);
}

export const Golge = {
  kur(ctx, Makine) {
    C = ctx; m = new Makine('golge', GOLGE, C);
    const b = B(); if (b && !b.goz) { const goz = Canli.gozKur(b.g, C, 'gozOlcuB', 0xd8ecff); if (goz) { goz.mat.opacity = 0; for (const s of goz.gz) s.visible = false; b.goz = goz; } }
  },
  yukle(v) { if (v >= 1 && m) { m.v.yuklendi = true; m.v.n = G.isabet; m.gec('bitti', { yuklendi: true }); } },
  guncelle(dt) { if (m) m.guncelle(dt); },
  guc(tur, v) { m?.guc(tur, v); },
  dovus: () => !!m && GOLGE_DOVUS.has(m.d),
  d: () => m?.d || null,
  konma(ad) { if (m && GOLGE_DOVUS.has(m.d)) m.gec('uyku', { neden: 'konma', yer: ad }); },
  kayit: () => (m && (m.d === 'kacis' || m.d === 'bitti')) ? 1 : 0,
  // sazlık sisi çarpanı: dövüşte koyulaşır, kaçınca kalıcı incelir
  sisK: () => !m ? 1 : m.v.kalici ? G.sisKalici : GOLGE_DOVUS.has(m.d) ? G.sisKoyu : 1,
  // ışık izi: yutmada baykuşa akar; yanıltmada sahte uca; açıkken ve dövüş dışında gerçek iz (null)
  iz() {
    if (!m) return null;
    if (m.d === 'yutma' && B()) return { hedef: B().g.position.clone(), yut: true };
    if ((m.d === 'yaniltma' || m.d === 'pusu' || m.d === 'savurma') && m.v.sahte) return { hedef: m.v.sahte.clone(), sahte: true };
    return null;
  },
  kamBak() {   // açığa çıkma anında kamera kısa süre baykuşa döner (kontrol kilitlenmez)
    if (!m || !B() || m.d !== 'acik' || m.t > 1.2) return null;
    return { poz: B().g.position, w: Math.sin(m.t / 1.2 * Math.PI) * 0.45 };
  },
  zorla(d) {
    if (!GOLGE[d]) return false; const b = B();
    if (b) { b.g.visible = true; if (d !== 'uyku') b.mod = 'boss'; }
    if (GOLGE_DOVUS.has(d) && m.v.tun === undefined) m.v.tun = tunekSec(-1);
    if (b && (d === 'yaniltma' || d === 'acik' || d === 'pusu')) b.g.position.copy(TUN[m.v.tun]);
    m.gec(d, { zorla: true }); return true;
  },
  // S4: açıkken (acikGor içinde) baykuş tam görünür: KANAT/GAGA ile vurulabilir (vuruş başına en çok -15)
  savasHedef() { const b = B(); if (!m || !b || m.d !== 'acik' || m.t >= G.acikGor) return null; return { tur: 'golge', poz: b.g.position }; },
  kilitHedef() { const h = this.savasHedef(); if (!h) return null; return { ...h, key: 'golge', vurulur: true, ces: m.v.ces ?? G.ces, cesMax: G.ces, r: 2.0, menzil: 80 }; },     // açık pencere kısa (2,5 sn): baykuş uzaktaki tünekte açılsa da kilit hemen ona geçer     // S6: yalnız açıktayken kilitlenir
  savasVurus(tur, hasar, agir) {
    const b = B(); if (!m || !b || m.d !== 'acik' || m.t >= G.acikGor) return { ok: false };
    const n = Math.min(hasar, G.vurMaks); m.v.ces = Math.max(0, (m.v.ces ?? G.ces) - n); m.v.vurSay = (m.v.vurSay || 0) + 1;
    C.olay('golge_vurus', { tur, hasar: +n.toFixed(2), ces: +m.v.ces.toFixed(1), n: m.v.n || 0 });
    C.Savas.his(agir ? 'agir' : 'hafif', b.g.position.clone(), TUY_B); C.Savas.bossOdakAc(b.g.position, 0.7, false); C.Ses.otus(panHesap(), 0.5, 1.5);
    if (m.v.acikPoz) m.v.acikPoz.addScaledVector(V3().subVectors(b.g.position, C.O.p.poz).setY(0).normalize(), agir ? 1.5 : 0.8);     // geriye savrulur (göğüs göğüse çarpışma)
    if (m.v.ces <= 0) m.t = Math.max(m.t, G.acikGor);     // cesaret bitti: kaçış hemen
    return { ok: true, hasar: n };
  },
  cubuk: () => (m && GOLGE_DOVUS.has(m.d) ? { ad: 'sv_golge', ces: m.v.ces ?? G.ces, max: G.ces, n: m.v.n || 0 } : null),
  ozet() {
    if (!m) return null; const b = B();
    return { d: m.d, t: +m.t.toFixed(2), n: m.v.n || 0, ces: +(m.v.ces ?? G.ces).toFixed(1), tunek: m.v.tun !== undefined ? TUN[m.v.tun].toArray() : null, tunekler: TUN.map(t => t.toArray()),
      poz: b ? b.g.position.toArray().map(x => +x.toFixed(1)) : null, gorun: b ? +b.U.uGorun.value.toFixed(2) : null, sisK: Golge.sisK(),
      sahte: m.v.sahte ? m.v.sahte.toArray().map(x => +x.toFixed(1)) : null };
  },
  telgraf() {
    if (!m) return null; const b = B();
    return { d: m.d, t: +m.t.toFixed(3), n: m.v.n || 0, now: +C.O.t.toFixed(3), pan: panHesap(), panSes: C.Ses.sonPan ?? null, goz: !!m.v.goz, gozOp: b && b.goz ? +b.goz.mat.opacity.toFixed(2) : 0,
      kamX: b ? +b.g.position.clone().applyMatrix4(C.d.C.matrixWorldInverse).x.toFixed(2) : null,   // kamera uzayında x: eksi = ekranın solu
      otusSay: m.v.otusSay || 0, tunekT: +(m.v.tunT ?? 0).toFixed(2), gecis: !!m.v.gecis, sonKas: m.v.sonKas ?? null, izAci: m.v.sahte ? +izAci(m.v.sahte).toFixed(1) : null,
      baykus: b ? b.g.position.toArray().map(x => +x.toFixed(1)) : null, sahte: m.v.sahte ? m.v.sahte.toArray().map(x => +x.toFixed(1)) : null };
  },
};
