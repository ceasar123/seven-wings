// Yedi Kanat v3 · Boss çekirdeği (Fable planı 2.1) ve Karga Reisi perde 1 (2.3, P4) ile perde 2 (P5).
// Kurallar: yalnız ctx.rnd (tohumlu) ve dt; Math.random ve performance.now yok. Her durum geçişi olay('boss', ...) yazar.
// Ölüm yok, kan yok: kargalar gagalar (hız ve cep ışığı düşer), çarka takılan kargalar dağılır ve uçup gider.
import * as THREE from 'three';
import { Kalite } from './kalite.js';
import { Vehicle, ArriveBehavior, SeparationBehavior, AlignmentBehavior, CohesionBehavior, Vector3 as YV3 } from 'yuka';     // S8 adım 5: Reis sürüsü steering (MIT, yerel lib/yuka)
import { DENGE, DG } from './denge.js';
import { Gelisim } from './gelisim.js';
import { Canli } from './canli.js';
import { Golge } from './golge.js';
import { Bekci } from './bekci.js';
import { SAVAS_HAZIR } from './pusula.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TAM = Math.PI * 2;
const TUY_REIS = [[0.09, 0.09, 0.11], [0.16, 0.17, 0.2], [0.26, 0.27, 0.31]];
const R1 = DENGE.reis1, R2 = DENGE.reis2;      // bütün sayılar denge.js'te
const PERDE2 = new Set(['cagir', 'suru', 'yuksel', 'katla', 'pike', 'savruldu', 'vurdu']);

export class Makine {
  constructor(ad, tablo, ctx) { this.ad = ad; this.T = tablo; this.c = ctx; this.d = 'uyku'; this.t = 0; this.v = {}; }
  gec(yeni, ek) {
    const eski = this.d; this.d = yeni; this.t = 0;
    this.c.olay('boss', { b: this.ad, d: yeni, onceki: eski, ...(ek || {}) });   // testler bu olayı bekler
    const s = this.T[yeni]; if (s && s.gir) s.gir(this, ek);
  }
  guncelle(dt) { this.t += dt; const s = this.T[this.d]; if (s && s.adim) s.adim(this, dt); }
  guc(tur, veri) { const s = this.T[this.d]; if (s && s.guc) s.guc(this, tur, veri); }
}

let C = null, reis = null;
const ck = { g: null, C: V3(), cap: 12, cubuk: 4, hiz: R1.carkHiz, dur: false };
const sr = { s: null, n: 8, durum: [], tun: [], hedef: [], t: [], aktif: 0, saldiriT: 0, gagalar: [], dagilan: 0, ces: [] };     // S4: ces: karga başına cesaret (kanat/gaga)

// ---------------- Çark geçişi (a: önceki kare konumu, b: şimdiki) ----------------
// Çark düzlemi dünya x = C.x (ck.rotation.y = PI/2): yerel x dünya -z'ye, yerel y dünya y'ye bakar.
export function carkGecis(a, b) {
  if (!ck.g) return null;
  const C0 = ck.C, da = a.x - C0.x, db = b.x - C0.x;
  if (da === 0 && db === 0) return null;
  if (da * db > 0) return null;                                  // düzlem kesilmedi
  const u = da / (da - db || 1e-6);
  const y = a.y + (b.y - a.y) * u - C0.y, z = a.z + (b.z - a.z) * u - C0.z, r = Math.hypot(y, z);
  if (r > ck.cap / 2 + 0.6) return null;                         // çarkın dışından geçti
  const dilim = Math.PI / ck.cubuk, fi = ck.g.userData.don.rotation.z;
  let m = (Math.atan2(y, -z) - fi) % dilim; if (m < 0) m += dilim;
  const fark = Math.min(m, dilim - m);                           // en yakın kola açı
  const kolda = r * Math.sin(fark) < 0.11 + 0.5;                 // kol yarı kalınlığı + kuş yarıçapı
  const kenarda = r > ck.cap / 2 - 1.3 || r < 0.9;               // kürekler ve göbek
  return { sonuc: (kolda || kenarda) ? 'carpti' : 'gecti', r: +r.toFixed(2), aci: +(fark * 180 / Math.PI).toFixed(1), yon: da > 0 ? -1 : 1 };
}

// ---------------- Karga sürüsü ----------------
function sruKur() {
  const K = Canli.karga; if (!K) return;
  sr.s = K.s; sr.n = K.s.n;
  const dg = C.D.degirmen, kutu = new THREE.Box3().setFromObject(dg), mx = (kutu.min.x + kutu.max.x) / 2, mz = (kutu.min.z + kutu.max.z) / 2;
  for (let i = 0; i < sr.n; i++) {                               // tünek: çatıya yukarıdan ışın
    const x = mx + (i - (sr.n - 1) / 2) * ((kutu.max.x - kutu.min.x) * 0.7 / sr.n), z = mz + ((i % 2) - 0.5) * 2;
    const n = C.yuzeyNoktasi(dg, x, z) || V3(x, kutu.max.y, z);
    sr.tun.push(n.add(V3(0, 0.55, 0))); sr.hedef.push(V3()); sr.durum.push('tunek'); sr.t.push(0); sr.ces.push(R1.kargaCes);
  }
  tunege(true);
}
function tunege(hemen) {
  const sakla = SAVAS_HAZIR && !hemen && reis && !reis.v.perde1;     // S5: perde 1 yarıda kalınca dağılan kargalar geri gelmez, yaralı kargalar cesaretini korur (ilerleme silinmez)
  for (let i = 0; i < sr.n; i++) {
    if (sakla && (sr.durum[i] === 'gitti' || sr.durum[i] === 'dagil')) { sr.durum[i] = 'gitti'; sr.s.gor[i] = 0; continue; }
    sr.durum[i] = hemen ? 'tunek' : 'don'; sr.t[i] = 0; sr.s.gor[i] = 1; if (!sakla) sr.ces[i] = R1.kargaCes;
    if (hemen) { sr.s.poz[i].copy(sr.tun[i]); sr.s.hiz[i].set(0, 0, 0); sr.s.kapa[i] = 1; sr.s.yaw[i] = Math.PI / 2 + (i % 3 - 1) * 0.5; }
  }
  sr.dagilan = sakla ? sr.durum.filter(d => d === 'gitti').length : 0; sr.gagalar = []; sr.s.im.visible = true;
}
const aktifKarga = i => sr.durum[i] === 'izle' || sr.durum[i] === 'telgraf' || sr.durum[i] === 'dal' || sr.durum[i] === 'geri';
function kargaDagit(i, neden) {
  if (!aktifKarga(i) && sr.durum[i] !== 'kalk') return false;
  sr.durum[i] = neden === 'cark' ? 'takildi' : 'dagil'; sr.t[i] = 0; sr.dagilan++;
  const a = C.rnd() * TAM; sr.s.hiz[i].set(Math.cos(a) * 6, 9, Math.sin(a) * 6); sr.s.kapa[i] = 0;
  Gelisim.kazan(R1.oduKarga); C.olay('karga_dagildi', { i, neden, n: sr.dagilan });
  C.Ses.gak(0.35, 1.25, 1);
  for (let k = 0; k < 10; k++) { const b = C.rnd() * TAM;            // siyah tüy savrulur (kan yok)
    C.P.ekle({ x: sr.s.poz[i].clone(), v: V3(Math.cos(b) * 2, 1 + C.rnd() * 2, Math.sin(b) * 2), yer: 1.2, surt: 1.2, omur: 1.5 + C.rnd(), boy: 0.12 + C.rnd() * 0.08, alfa: 0.9, renk: [0.16, 0.16, 0.2] }); }
  return true;
}
// S8 adım 5 (yuka): izle / geri / telgraf durumundaki kargalar yuvaya (V düzeni ya da perde 2 halkası, oyuncuyu çevreler) Arrive ile gider,
// komşularla Separation / Alignment / Cohesion. Dalış, gaga, dağılma ve tohumlu rnd akışı aynı (yuka Math.random kullanan Wander'ı içermez).
// Oyunda açık; ?test=1 iken yalnız &s8=1 (DENGE.reis1.yuka). Sürü üyeleri arası en küçük mesafe sert sınırla R1.yukaMin altına inmez.
const YK = { v: [], olc: { min: 1e9, n: 0 } };
function yukaArac(i) {
  let v = YK.v[i]; if (v) return v;
  v = new Vehicle(); v.maxSpeed = R1.kargaHiz; v.maxForce = 60; v.mass = 1; v.updateOrientation = false;
  v.ar = new ArriveBehavior(new YV3(), 1.6, 0.3); v.ay = new SeparationBehavior(); v.hz = new AlignmentBehavior(); v.bt = new CohesionBehavior();
  v.ar.weight = 1; v.ay.weight = 9; v.hz.weight = 0.5; v.bt.weight = 0.25;
  for (const b of [v.ar, v.ay, v.hz, v.bt]) v.steering.add(b);
  return (YK.v[i] = v);
}
function yukaAdim(i, P0, H, hedef, vmax, dt) {
  const v = yukaArac(i), s = sr.s; v.maxSpeed = vmax; v.position.set(P0.x, P0.y, P0.z); v.velocity.set(H.x, H.y, H.z); v.ar.target.set(hedef.x, hedef.y, hedef.z);
  v.neighbors.length = 0;
  for (let j = 0; j < sr.n; j++) if (j !== i && aktifKarga(j) && sr.durum[j] !== 'dal' && s.poz[j].distanceTo(P0) < R1.yukaKomsu) { const w = yukaArac(j); w.position.set(s.poz[j].x, s.poz[j].y, s.poz[j].z); w.velocity.set(s.hiz[j].x, s.hiz[j].y, s.hiz[j].z); v.neighbors.push(w); }
  v.update(dt); P0.set(v.position.x, v.position.y, v.position.z); H.set(v.velocity.x, v.velocity.y, v.velocity.z);
}
function yukaSert() {     // sert alt sınır: iki aktif karga yukaMin'den yakınsa eşit itilir; en küçük mesafe ölçülür
  const s = sr.s, M = R1.yukaMin; let en = 1e9;
  for (let i = 0; i < sr.n; i++) { if (!aktifKarga(i) || sr.durum[i] === 'dal') continue;
    for (let j = i + 1; j < sr.n; j++) { if (!aktifKarga(j) || sr.durum[j] === 'dal') continue; const a = V3().subVectors(s.poz[i], s.poz[j]), l = a.length();
      if (l < M) { const k = (M - l) / 2 / Math.max(l, 1e-3); if (l < 1e-3) a.set(1, 0, 0); s.poz[i].addScaledVector(a, k); s.poz[j].addScaledVector(a, -k); }
      en = Math.min(en, Math.max(l, M)); } }
  if (en < 1e9) { YK.olc.min = Math.min(YK.olc.min, en); YK.olc.n++; }
}
function sruGuncelle(dt, oyuncu) {
  if (!sr.s) return;
  const p = C.O.p, fw = V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)), sg = V3(-Math.cos(p.yaw), 0, Math.sin(p.yaw));
  const kov = reis && (reis.d === 'kovalama' || reis.d === 'suru'), sersem = p.sersem > C.O.t;
  sr.halka = !!reis && (reis.d === 'suru' || reis.d === 'cagir' || (reis.d === 'kovalama' && !!reis.v.cember));     // JAM v3f: perde 1 ikinci aşama (çember)
  // saldırı zamanlayıcı: aynı anda tek karga telgraf/dalış
  if (kov && !sersem) {
    sr.saldiriT -= dt;
    if (sr.saldiriT <= 0 && !sr.durum.some(d => d === 'telgraf' || d === 'dal')) {
      let en = -1, ed = 1e9; for (let i = 0; i < sr.n; i++) if (sr.durum[i] === 'izle') { const dd = sr.s.poz[i].distanceTo(oyuncu); if (dd < ed) { ed = dd; en = i; } }
      if (en >= 0 && ed < 40) { sr.durum[en] = 'telgraf'; sr.t[en] = 0; C.Ses.gak(0.45, 1, 1); C.olay('karga_telgraf', { i: en }); }
      sr.saldiriT = R1.saldiriAra[0] + C.rnd() * (R1.saldiriAra[1] - R1.saldiriAra[0]);
    }
  }
  let sira = 0;
  for (let i = 0; i < sr.n; i++) {
    const s = sr.s, P0 = s.poz[i], H = s.hiz[i], d = sr.durum[i]; sr.t[i] += dt;
    if (d === 'tunek') { s.hiz[i].set(0, 0, 0); s.kapa[i] = 1; s.bas[i] = Math.max(0, Math.sin(C.O.t * 0.7 + i * 1.7)) * 0.25; continue; }
    if (d === 'gitti') { s.gor[i] = 0; continue; }
    let hedef = null, vmax = R1.kargaHiz, k = 2.5;
    if (d === 'kalk') { hedef = sr.tun[i].clone().add(V3(0, 9, 0)); vmax = 9; if (sr.t[i] > 1.2) { sr.durum[i] = 'izle'; } }
    else if (d === 'izle' || d === 'geri' || d === 'telgraf') {
      const sat = 1 + (sira >> 1), yan = (sira % 2 ? 1 : -1) * sat * R1.vAra; sira++;   // V düzeni: oyuncunun arkasında yuva
      hedef = V3().copy(oyuncu).addScaledVector(fw, -6 - sat * 3.4).addScaledVector(sg, yan).add(V3(0, 1.4 + sat * 0.7, 0));
      if (sr.halka && d !== 'geri') { const a = C.O.t * 1.1 + i * TAM / (reis.d === 'kovalama' ? sr.n : R2.cagirN);   // perde 2: Reis'in çağırdığı kargalar oyuncunun çevresinde halka çizer
        hedef.copy(oyuncu).add(V3(Math.cos(a) * 6, 1 + Math.sin(C.O.t * 2 + i) * 0.8, Math.sin(a) * 6)); }
      if (d === 'geri' && sr.t[i] > R1.geriSure) sr.durum[i] = 'izle';
      if (d === 'telgraf') { s.kapa[i] = Math.min(1, sr.t[i] / R1.telgraf); if (sr.t[i] >= R1.telgraf) { sr.durum[i] = 'dal'; sr.t[i] = 0; } }
      else s.kapa[i] = 0;
    } else if (d === 'dal') {
      hedef = oyuncu.clone().addScaledVector(fw, p.hiz * 0.3); vmax = R1.dalisHiz; k = 9; s.kapa[i] = 1;   // 0,3 sn öngörü
      if (P0.distanceTo(oyuncu) < R1.gagaR) { gaga(i); continue; }
      if (sr.t[i] > R1.dalisSure) { sr.durum[i] = 'geri'; sr.t[i] = 0; C.olay('karga_iska', { i }); }
    } else if (d === 'don') { hedef = sr.tun[i]; vmax = 14; s.kapa[i] = 0; if (P0.distanceTo(sr.tun[i]) < 0.6) { sr.durum[i] = 'tunek'; P0.copy(sr.tun[i]); s.yaw[i] = Math.PI / 2; continue; } }
    else if (d === 'takildi') {                                    // çarka takılır, döner, sonra dağılır
      const c0 = ck.C, a = sr.t[i] * 5 + i; hedef = V3(c0.x, c0.y + Math.sin(a) * 3, c0.z + Math.cos(a) * 3); vmax = 20; k = 6;
      if (sr.t[i] > 0.9) { sr.durum[i] = 'dagil'; sr.t[i] = 0; }
    } else if (d === 'dagil') {
      H.y += dt * 4; P0.addScaledVector(H, dt); s.kapa[i] = 0;
      if (sr.t[i] > 3.5) { sr.durum[i] = 'gitti'; s.gor[i] = 0; }
      continue;
    }
    if (hedef && R1.yuka && (d === 'izle' || d === 'geri' || d === 'telgraf') && dt > 0) {     // S8: yuka steering
      yukaAdim(i, P0, H, hedef, vmax, dt);
      const zm = C.zemin(P0.x, P0.z) + 0.8; if (P0.y < zm) P0.y = zm;
    } else if (hedef) {
      const ist = hedef.sub(P0).multiplyScalar(k), L = ist.length(); if (L > vmax) ist.multiplyScalar(vmax / L);
      H.lerp(ist, 1 - Math.exp(-dt * (d === 'dal' ? 10 : 4)));
      for (let j = 0; j < sr.n; j++) if (j !== i && aktifKarga(j)) { const ay = V3().subVectors(P0, s.poz[j]), l = ay.length(), A = R1.ayrisma; if (l < A && l > 1e-3) H.addScaledVector(ay, (A - l) * 4 / l); }
      P0.addScaledVector(H, dt);
      const zm = C.zemin(P0.x, P0.z) + 0.8; if (P0.y < zm) P0.y = zm;
    }
  }
  if (R1.yuka) yukaSert();
  // JAM v3g: kargalar kameranın 3 m içine girmez (testçi: 03:37-03:47 karga ekranı kaplıyor, kuş ve hedef seçilmiyor)
  { const kc = C.d.C.position; for (let i = 0; i < sr.n; i++) { if (!aktifKarga(i) || sr.durum[i] === 'dal') continue; const P0 = sr.s.poz[i], a = V3().subVectors(P0, kc), l = a.length();
    if (l < 3) { if (l < 1e-3) a.set(0, 1, 0); P0.copy(kc).addScaledVector(a.normalize(), 3); } } }
}
function kasirgaDagit(m) {        // kasırga girdabı 0,7 sn yaşar: içine giren aktif karga dağılır
  const k = m.v.kas; if (!k || C.O.t - k.t > 0.7) return;
  for (let i = 0; i < sr.n; i++) if (aktifKarga(i) && sr.s.poz[i].distanceTo(k.merkez) < k.R) { kargaDagit(i, 'kasirga'); m.v.dag = (m.v.dag || 0) + 1; }
}
function gaga(i) {
  const p = C.O.p, s = sr.s; sr.durum[i] = 'geri'; sr.t[i] = 0;
  if (SAVAS_HAZIR && C.Savas && C.Savas.dokunulmaz()) { C.olay('kil_payi', { id: 'reis_karga_' + i }); C.Ses.hisirti(0.5); s.hiz[i].multiplyScalar(-0.4).add(V3(0, 6, 0)); return; }     // S5: Takla Kaçışı Reis kargalarının dalışında da dokunulmaz (sıradan rakiplerdeki gibi)
  p.hiz *= 0.5; const k = Gelisim.cepKaybet(R1.gagaKayip);
  sr.gagalar = sr.gagalar.filter(t => C.O.t - t < R1.gagaPencere); sr.gagalar.push(C.O.t);
  C.olay('gaga', { i, n: sr.gagalar.length, kayip: k }); C.Ses.cal('carpma', 0.35); C.Ses.gak(0.4, 1.1, 1);
  if (SAVAS_HAZIR && C.Savas) { C.Savas.dayan = Math.max(1, C.Savas.dayan - R1.gagaDayan); C.Savas.sonVurus = C.O.t; }     // S4: karga gagası dayanıklılık -12 (eski gaga sayacı korunur)
  s.hiz[i].multiplyScalar(-0.4).add(V3(0, 6, 0));
  for (let q = 0; q < 6; q++) { const a = C.rnd() * TAM;
    C.P.ekle({ x: p.poz.clone().add(V3(0, 0.3, 0)), v: V3(Math.cos(a) * 1.5, 1 + C.rnd() * 1.5, Math.sin(a) * 1.5), yer: 1.2, surt: 1.2, omur: 1.2 + C.rnd(), boy: 0.12, alfa: 0.9, renk: [0.78, 0.8, 0.84] }); }
  if (sr.gagalar.length >= R1.gagaSinir) { sr.gagalar = []; C.sersemle(1.5, 0); }
}

// ---------------- Karga Reisi tablosu (perde 1) ----------------
function reisPoz(R, poz, bak, kapa, dt, k = 2.5) {
  const r = Canli.reis; if (!r) return;
  r.g.position.lerp(poz, 1 - Math.exp(-dt * k)); r.g.lookAt(bak);
  r.U.uKapa.value += (kapa - r.U.uKapa.value) * (1 - Math.exp(-dt * 4));
}
// Reis oyuncunun önünde, biraz üstünde süzülür (ileri uz m, yukarı ust m, yanal salınım yan m)
function reisOnde(m, dt, uz, ust, yan, k = 1.4) {
  const p = C.O.p, fw = V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)), sg = V3(-Math.cos(p.yaw), 0, Math.sin(p.yaw));
  const h = V3().copy(p.poz).addScaledVector(fw, uz).addScaledVector(sg, Math.sin(m.t * 0.5) * yan); h.y = Math.max(p.poz.y + ust, C.zemin(h.x, h.z) + 9);
  reisPoz(m, h, V3().copy(h).addScaledVector(fw, 5), 0, dt, k);
}
function kargaCagir(n) {          // perde 2: Reis son kargalarını çağırır (batıdan, Reis'in yanından gelirler)
  const r = Canli.reis; sr.s.im.visible = true;
  for (let i = 0; i < sr.n; i++) {
    if (i < n) { sr.durum[i] = 'izle'; sr.t[i] = 0; sr.s.gor[i] = 1; sr.s.kapa[i] = 0; sr.s.poz[i].copy(r ? r.g.position : ck.C).add(V3(-6 - i * 2, 2 + i, (i % 2 ? 1 : -1) * 4)); sr.s.hiz[i].set(0, 0, 0); }
    else { sr.durum[i] = 'gitti'; sr.s.gor[i] = 0; }
  }
  sr.gagalar = []; sr.saldiriT = 1.5; sr.dagilan = sr.n - n;
}
function kargaKaldir() { for (let i = 0; i < sr.n; i++) if (sr.durum[i] !== 'gitti') { sr.durum[i] = 'dagil'; sr.t[i] = 0; } }
// pike isabeti: kasırga başladıktan 0,2-0,7 sn sonra Reis girdap merkezine R içinde ve oyuncunun önündeki 120 derecelik konide
function pikeIsabet(m) {
  const k = m.v.kas, r = Canli.reis; if (!k || !r) return false;
  const ge = C.O.t - k.t; if (ge < R2.pencere[0] || ge > R2.pencere[1]) return false;
  const rp = r.g.position; if (rp.distanceTo(k.merkez) > k.R) return false;
  if (V3().subVectors(C.O.p.poz, rp).dot(m.v.pD) < 0) return false;    // Reis oyuncuyu geçtiyse isabet sayılmaz (yüzün ona dönük olmalı)
  const ok = V3().subVectors(rp, C.O.p.poz).setY(0); if (ok.lengthSq() < 0.25) return false;
  return ok.normalize().dot(V3(k.fw.x, 0, k.fw.z).normalize()) >= Math.cos(R2.koni * Math.PI / 180);
}
function tuyler(poz, n, renk = [0.12, 0.12, 0.15]) {
  for (let k = 0; k < n; k++) { const b = C.rnd() * TAM;
    C.P.ekle({ x: poz.clone(), v: V3(Math.cos(b) * 3, 1 + C.rnd() * 3, Math.sin(b) * 3), yer: 1.0, surt: 1.0, omur: 1.6 + C.rnd(), boy: 0.22 + C.rnd() * 0.12, alfa: 0.95, renk }); }
}
function perde2Arena(m, dt) {      // perde 2 sırasında arenadan uzak kalınırsa Reis çatıya döner (isabet sayısı saklanır)
  const r = Canli.reis, p = C.O.p.poz, uzak = r && r.g.position.distanceTo(p) > R2.arena;
  m.v.uzak2 = uzak ? (m.v.uzak2 || 0) + dt : 0;
  if (m.v.uzak2 > R2.arenaDisi) { m.v.uzak2 = 0; m.gec('cekil', { neden: 'uzak' }); return true; }
  return false;
}

const REIS = {
  uyku: {
    gir(m) { if (Canli.reis) Canli.reis.mod = 'devriye'; ck.hiz = R1.carkHiz; if (sr.s) tunege(false); m.v.uzak = 0; },
    adim(m) {
      const p = C.O.p; if (C.O.asama !== 'ucus' || p.konma || C.pilotAktif() || (SAVAS_HAZIR && C.Savas && C.Savas.aktif())) return;     // S5: sıradan karşılaşma sürerken Reis uyanmaz
      if (V3(p.poz.x, p.poz.y, p.poz.z).distanceTo(ck.C) < R1.tetik) m.gec('fark_etti');
    },
  },
  fark_etti: {
    gir(m) { if (Canli.reis) { Canli.reis.mod = 'boss'; Canli.reis.suzul = 0; } C.Ses.gak(0.7, 0.85, 3); ck.hiz = R1.carkHizDovus; m.v.kam = 0;
      for (let i = 0; i < sr.n; i++) if (sr.durum[i] === 'tunek' || sr.durum[i] === 'don') { sr.durum[i] = 'kalk'; sr.t[i] = -i * 0.12; }
      if (SAVAS_HAZIR && sr.dagilan > 0) C.olay('reis_devam', { dagilan: sr.dagilan }); },
    adim(m, dt) {
      const r = Canli.reis; if (r) { const a = m.t * 0.6; reisPoz(m, V3(ck.C.x - 10 + Math.cos(a) * 18, 34, ck.C.z + Math.sin(a) * 18), C.O.p.poz, 0, dt, 1.2); r.hz = 1.6; }
      if (m.t >= R1.farkSure) m.gec('kovalama');
    },
  },
  kovalama: {
    gir(m) { sr.saldiriT = 1.2; m.v.cember = false; for (let i = 0; i < sr.n; i++) if (sr.durum[i] === 'kalk') sr.durum[i] = 'izle'; },
    adim(m, dt) {
      const p = C.O.p, r = Canli.reis;
      if (r) { reisOnde(m, dt, 30, 7, 10); r.hz = 1.4; }        // Reis sürünün önünde uçar: oyuncu kamerasının kadrajında kalır
      if (sr.dagilan >= Math.min(sr.n, R1.bitir || sr.n)) { m.gec('cekil', { ankara: !!C.O.ankaraVar }); return; }     // JAM v3f: perde 1 kısaldı (6 karga)
      if (!m.v.cember && sr.dagilan >= (R1.cember || 99)) { m.v.cember = true; m.v.cemberT = m.t; C.Ses.gak(0.7, 0.75, 3); C.olay('reis_cember', { dagilan: sr.dagilan }); C.uyari && C.uyari(C.O.ankaraVar ? 'reis_cember' : 'reis_cember_tek'); }     // JAM v3f: ikinci aşama: kalan sürü çember kurar, karar anı (Ankara kasırgası)
      if (m.t > R1.kovalamaSure) { m.gec('uyku', { neden: 'sure' }); return; }
      const uzak = Math.hypot(p.poz.x - ck.C.x, p.poz.z - ck.C.z) > R1.arena; m.v.uzak = uzak ? (m.v.uzak || 0) + dt : 0;
      if (m.v.uzak > R1.arenaDisi) m.gec('uyku', { neden: 'uzak' });
    },
    guc(m, tur, v) {
      if (tur !== 'takla') return;
      for (let i = 0; i < sr.n; i++) if (aktifKarga(i) && sr.s.poz[i].distanceTo(v.merkez) < v.R) kargaDagit(i, 'kasirga');
    },
  },
  cekil: {   // Reis çatıya konar, kanat silker, oyuncuya bakıp gaklar. Perde 2 (P5) Ankara ile buradan açılır.
    gir(m) {
      ck.hiz = R1.carkHiz; m.v.gak = 2; m.v.kas = null; if (Canli.reis) Canli.reis.mod = 'boss';
      if (sr.s) kargaKaldir();
      if (!m.v.perde1) { m.v.perde1 = true; if (!m.v.yuklendi) { Gelisim.kazan(R1.oduPerde); C.Kayit.yaz(); } C.olay('reis_perde1', { ankara: !!C.O.ankaraVar }); }
    },
    adim(m, dt) {
      const r = Canli.reis; if (!r) return;
      // perde 2: Ankara sürüdeyken çatıya 60 m yaklaşınca açılır
      { const p0 = C.O.p; if (C.O.ankaraVar && (!C.O.shk || Golge.kayit() >= 1) && m.t > 1.5 && C.O.asama === 'ucus' && !p0.konma && !C.pilotAktif() && m.v.tunek && p0.poz.distanceTo(m.v.tunek) < R2.acilis) { m.gec('cagir'); return; } }
      const tun = m.v.tunek, p = C.O.p.poz; if (!tun) return;
      const bak = V3(p.x, tun.y, p.z); if (bak.distanceTo(tun) < 1) bak.set(tun.x + 1, tun.y, tun.z);
      reisPoz(m, tun, bak, m.t < 1.2 ? 0 : 1, dt, m.v.yuklendi ? 50 : 2);
      const silk = (m.t % 6) < 0.8 && m.t > 1.5;                       // ara sıra kanat silker
      r.U.uKapa.value = silk ? 0.35 : r.U.uKapa.value; r.hz = silk ? 3 : 0.4; r.suzul = silk ? 0 : 0.8;
      if (silk && m.t > m.v.gak && p.distanceTo(tun) < 120) { m.v.gak = m.t + 6; C.Ses.gak(0.5, 0.85, 2); }
    },
  },
  // ---------------- Perde 2 (Ankara sürüde): son kargalar kasırgayla dağılır, sonra Reis'in üç pikesi ----------------
  cagir: {   // Reis çatıdan kalkar, üç kez gaklar, son kargalarını çağırır
    gir(m) { m.v.isabet = m.v.isabet || 0; if (m.v.ces === undefined || m.v.isabet === 0) m.v.ces = R2.ces; m.v.dag = 0; m.v.kas = null; ck.hiz = R1.carkHizDovus; C.Ses.gak(0.75, 0.8, 3); if (Canli.reis) { Canli.reis.mod = 'boss'; Canli.reis.suzul = 0; }
      if (sr.s) kargaCagir(R2.cagirN); },
    adim(m, dt) { const r = Canli.reis; if (r) { reisOnde(m, dt, 30, 8, 6, 1.0); r.hz = 1.8; } if (m.t >= 2.0) m.gec('suru'); },
  },
  suru: {    // kargalar oyuncunun çevresinde halka çizer ve gagalar; yalnız Takla Kasırgası (ya da çark) dağıtır
    gir(m) { m.v.dag = 0; },
    adim(m, dt) {
      const r = Canli.reis; if (r) { reisOnde(m, dt, 32, 9, 12); r.hz = 1.3; }
      kasirgaDagit(m);
      if (!sr.durum.some((d, i) => aktifKarga(i))) { m.gec('yuksel', { dagilan: m.v.dag }); return; }
      perde2Arena(m, dt);
    },
    guc(m, tur, v) { if (tur === 'takla') m.v.kas = { t: C.O.t, merkez: v.merkez.clone(), R: v.R, fw: v.fw.clone() }; },
  },
  yuksel: {  // Reis oyuncunun önünde 35 m'ye tırmanır, üç kez gaklar
    gir(m) { const p = C.O.p; m.v.fw = V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)); C.Ses.gak(0.6, 0.9, 3); if (Canli.reis) Canli.reis.suzul = 0; },
    adim(m, dt) {
      const r = Canli.reis, p = C.O.p.poz;
      if (r) { const h = V3().copy(p).addScaledVector(m.v.fw, R2.onUzak); h.y = Math.max(p.y + R2.ustYuk, R2.minY, C.zemin(h.x, h.z) + 10); reisPoz(m, h, p, 0, dt, 2.2); r.hz = 1.6; }
      if (m.t >= R2.yukselSure) m.gec('katla', { sure: R2.katla[Math.min(m.v.isabet, 2)] });
      else perde2Arena(m, dt);
    },
    guc(m, tur, v) { if (tur === 'takla') m.v.kas = { t: C.O.t, merkez: v.merkez.clone(), R: v.R, fw: v.fw.clone() }; },
  },
  katla: {   // telgraf: kanatlar kapanır, gövde öne eğilir, ıslık tizleşir
    gir(m) { m.v.katla = R2.katla[Math.min(m.v.isabet, 2)]; C.Ses.islik(m.v.katla + 0.9, 0.3); },
    adim(m, dt) {
      const r = Canli.reis, p = C.O.p.poz;
      if (r) { r.g.lookAt(p); r.U.uKapa.value = Math.min(1, m.t / m.v.katla); r.hz = 0; r.suzul = 1; r.g.rotateX(0.25 * r.U.uKapa.value); }
      if (m.t >= m.v.katla) m.gec('pike');
    },
    guc(m, tur, v) { if (tur === 'takla') m.v.kas = { t: C.O.t, merkez: v.merkez.clone(), R: v.R, fw: v.fw.clone() }; },
  },
  pike: {    // oyuncunun 0,4 sn sonraki konumuna 38 m/sn ile düz iner
    gir(m) {
      const p = C.O.p, r = Canli.reis, vel = V3(Math.sin(p.yaw) * p.hiz, p.vy, Math.cos(p.yaw) * p.hiz);
      const T = V3().copy(p.poz).addScaledVector(vel, R2.ongoru), S = r ? r.g.position.clone() : T.clone().add(V3(0, 20, 30));
      const D = V3().subVectors(T, S), L = D.length(); D.normalize();
      Object.assign(m.v, { pS: S, pD: D, pL: L, varis: C.O.t + L / R2.pikeHiz, pikeBas: C.O.t });
      C.Ses.gak(0.5, 1.2, 1);
    },
    adim(m, dt) {
      const r = Canli.reis;
      if (r) { r.g.position.copy(m.v.pS).addScaledVector(m.v.pD, R2.pikeHiz * m.t); r.g.position.y = Math.max(r.g.position.y, C.zemin(r.g.position.x, r.g.position.z) + 1); r.g.lookAt(V3().copy(r.g.position).add(m.v.pD)); r.U.uKapa.value = 1; r.hz = 0; }
      if (pikeIsabet(m)) { m.gec('savruldu', { n: m.v.isabet + 1, gecikme: +(m.v.varis - m.v.kas.t).toFixed(2) }); return; }
      if (m.t >= m.v.pL / R2.pikeHiz + R2.asim) m.gec('vurdu', { kas: m.v.kas ? +(m.v.varis - m.v.kas.t).toFixed(2) : null });
    },
    guc(m, tur, v) { if (tur === 'takla') m.v.kas = { t: C.O.t, merkez: v.merkez.clone(), R: v.R, fw: v.fw.clone() };
      // S4: kenetlenme isabeti: pike varışından önceki/sonraki 0,2 sn içinde GAGA ile karşıla (Reis 14 m içinde): havada kenetlenip birlikte düşüş
      if (tur === 'sv_gaga' && SAVAS_HAZIR && Canli.reis) { const fark = C.O.t - m.v.varis, uz = Canli.reis.g.position.distanceTo(C.O.p.poz);
        C.olay('reis_gaga', { fark: +fark.toFixed(3), uz: +uz.toFixed(1) });
        if (Math.abs(fark) <= R2.kenetPencere + 1e-6 && uz <= R2.kenetUzak) m.gec('savruldu', { n: m.v.isabet + 1, kenet: true, fark: +fark.toFixed(3) }); } },
  },
  savruldu: {   // isabet: Reis takla atarak savrulur, siyah tüyler saçılır (kan yok), kısa yavaş çekim
    gir(m, ek) {
      const kenet = !!(ek && ek.kenet); m.v.kenet = kenet ? { y0: C.O.p.poz.y, mrk: V3().lerpVectors(C.O.p.poz, Canli.reis ? Canli.reis.g.position : C.O.p.poz, 0.5), a: 0 } : null;
      m.v.isabet++; m.v.kas = null; Gelisim.kazan(R2.odul.isabet + (kenet ? R2.odul.kenet : 0));
      const once = m.v.ces ?? R2.ces; m.v.ces = Math.max(0, once - (kenet ? R2.kenetHasar : R2.kasHasar));     // S4: Reis cesareti (kasırga ve kenetlenme -34)
      C.olay('reis_isabet', { n: m.v.isabet, tur: kenet ? 'kenet' : 'kasirga', ces: +m.v.ces.toFixed(1) });
      C.O.yavas = 0.5; C.O.yavasBit = C.O.t + 0.5; C.Ses.gak(0.7, 1.3, 2); C.Ses.cal('guc_kasirga', 0.5);
      const r = Canli.reis; if (r) { tuyler(r.g.position, 6); m.v.sv = V3().copy(m.v.pD).multiplyScalar(SAVAS_HAZIR ? -5 : -14).setY(SAVAS_HAZIR ? 4 : 10); }     // S4: savaşta Reis yakında sersemler (açık pencere vurulabilsin)
      m.v.acikEk = SAVAS_HAZIR ? R2.acikEk : 0;
      if (SAVAS_HAZIR && C.Savas && r) {     // belgesel vuruş: hitstop, tüy bulutu, yakın alçak kamera (kenetlenmede birlikte düşüş boyunca)
        C.Savas.his(kenet ? 'kenet' : 'agir', r.g.position.clone(), TUY_REIS); C.Savas.bossOdakAc(r.g.position, kenet ? 1.7 : 0.9, kenet);
        if (kenet) { C.Ses.darbe(1.1); C.Ses.nefes(0.7); C.Ses.hisirti(0.8); C.olay('reis_kenet', { ces: +m.v.ces.toFixed(1) }); C.Savas.huner && C.Savas.huner('kenet', { e: { poz: r.g.position } }); } }     // S6: Reis ile göğüs göğüse hüner anı
    },
    adim(m, dt) {
      const r = Canli.reis, K = m.v.kenet;
      if (K && r && m.t < 1.6) {     // havada göğüs göğüse kenetlenme: birlikte dönerek 8 m düşüş (çatıya ya da çark önüne), sonra Reis savrulur
        const u = m.t / 1.6; K.a += dt * 7.5; const y = Math.max(C.zemin(K.mrk.x, K.mrk.z) + 1.4, K.y0 - 8 * u * u), ox = Math.sin(K.a) * 0.9, oz = Math.cos(K.a) * 0.9, p = C.O.p;
        r.g.position.set(K.mrk.x - ox, y, K.mrk.z - oz); r.g.lookAt(V3(K.mrk.x + ox, y, K.mrk.z + oz)); r.g.rotateZ(Math.sin(m.t * 11) * 0.6); r.U.uKapa.value = 0.3 + 0.4 * Math.abs(Math.sin(m.t * 15)); r.hz = 4; r.suzul = 0;
        p.poz.set(K.mrk.x + ox, y + 0.15, K.mrk.z + oz); p.yaw = Math.atan2(-ox, -oz); p.hiz = 0; p.vy = 0;
        if (Math.floor(m.t / 0.25) !== Math.floor((m.t - dt) / 0.25) && C.Savas) C.Savas.tuyBulut(r.g.position.clone(), 3, TUY_REIS, 0.6);
        if (m.t + dt >= 1.6) { m.v.sv = V3(-ox, 0.4, -oz).normalize().multiplyScalar(12).setY(8); p.vy = 3; }
        return;
      }
      if (r) { r.g.position.addScaledVector(m.v.sv, dt); m.v.sv.multiplyScalar(Math.exp(-dt * 1.5)); r.g.rotateX(dt * 9 * Math.max(0, 1 - m.t / R2.savrulSure)); r.U.uKapa.value = Math.max(0, 1 - m.t * 2); r.hz = 3; r.suzul = 0; }
      if (m.t >= R2.savrulSure + (K ? 1.6 : 0) + (m.v.acikEk || 0)) m.gec(m.v.isabet >= R2.isabet || m.v.ces <= 0 ? 'kacis' : 'yuksel', { ces: +(m.v.ces ?? 0).toFixed(1) });     // S4: kaçış 3 isabet YA DA cesaret 0
    },
  },
  vurdu: {   // ıska: Reis oyuncuyu sıyırır (sersemletir, cepten ışık düşer), yükselip yeniden dener
    gir(m) {
      m.v.kas = null; const it = V3(m.v.pD.x, 0, m.v.pD.z).normalize().multiplyScalar(R2.itme);
      C.sersemle(R2.sersem[0], R2.sersem[1], it); C.Ses.gak(0.6, 1, 1);
      if (SAVAS_HAZIR && C.Savas) { C.Savas.dayan = Math.max(1, C.Savas.dayan - R2.iskaDayan); C.Savas.sonVurus = C.O.t; C.olay('oyuncu_vuruldu', { id: 'reis', tip: 'reis', kayip: R2.iskaDayan, dayan: C.Savas.dayan }); }
    },
    adim(m, dt) {
      const r = Canli.reis;
      if (r) { r.g.position.addScaledVector(V3().copy(m.v.pD).setY(0).normalize().multiplyScalar(18), dt); r.g.position.y += dt * 14; r.U.uKapa.value = Math.max(0, r.U.uKapa.value - dt * 2); r.hz = 2; r.suzul = 0; }
      if (m.t >= R2.vurduSure) m.gec('yuksel');
    },
  },
  kacis: {   // 3 isabet: Reis batıya, dağların üstüne uzaklaşır. Çark yavaşlar, bacadan ışıklı duman, gökyüzü bir kademe
    gir(m) {
      C.Ses.cal('dusman_kacar', 0.9); C.Ses.gak(0.5, 0.7, 2); ck.hiz = R2.carkMuhur; C.O.gunKademe = Math.max(C.O.gunKademe || 0, 1);
      Gelisim.kazan(R2.odul.kacis); C.Kayit.yaz(); if (sr.s) kargaKaldir();
      if (SAVAS_HAZIR && C.Savas && Canli.reis && !(m.v.yuklendi)) C.Savas.bossKesit({ id: 'reis', tip: 'reis', poz: Canli.reis.g.position });     // S4: bitirme kesiti (atlanabilir), Reis batıya kaçar
    },
    adim(m, dt) {
      const r = Canli.reis;
      if (r) { const h = V3(-720, 140, r.g.position.z * 0.5), ok = V3().subVectors(h, r.g.position), L = ok.length();     // S4: kaçış hızı sınırlı (en çok 26 m/sn, kesit kamerası yetişir; eski üstel yaklaşım ilk anda 140 m/sn idi)
        if (L > 0.01) r.g.position.addScaledVector(ok, Math.min(L, Math.min(26, 4 + m.t * 9) * dt) / L); r.g.lookAt(h);
        r.U.uKapa.value += (0 - r.U.uKapa.value) * (1 - Math.exp(-dt * 4)); r.hz = 1.4; r.suzul = 0; }
      if (m.t >= R2.kacisSure) m.gec('bitti');
    },
  },
  bitti: {
    gir(m) { if (Canli.reis) { Canli.reis.g.visible = false; Canli.reis.mod = 'boss'; } ck.hiz = R2.carkMuhur; C.O.gunKademe = Math.max(C.O.gunKademe || 0, 1); if (!m.v.yuklendi) C.Kayit.yaz(); },
  },
};

export const Boss = {
  kur(ctx) {
    C = ctx; ck.g = C.D.cark; if (ck.g) { ck.C.copy(ck.g.position); ck.cap = ck.g.userData.cap; ck.cubuk = ck.g.userData.cubuk; }
    reis = new Makine('reis', REIS, C);
    sruKur();
    Golge.kur(C, Makine);                                             // P6: Sis Gölgesi (Sisli Sazlık)
    Bekci.kur(C, Makine);                                             // P7: Göl Bekçisi (İç Göl, bölüm sonu)
    // Reis'in çatı tüneği
    const dg = C.D.degirmen; if (dg) { const kutu = new THREE.Box3().setFromObject(dg), x = (kutu.min.x + kutu.max.x) / 2 + 3, z = (kutu.min.z + kutu.max.z) / 2;
      const n = C.yuzeyNoktasi(dg, x, z) || V3(x, kutu.max.y, z); reis.v.tunek = n.add(V3(0, 2.2, 0));
      ck.duman = V3((kutu.min.x + kutu.max.x) / 2 - 4, kutu.max.y + 0.5, (kutu.min.z + kutu.max.z) / 2 + 3); }
  },
  yukle(b) { if (b && b.golge >= 1) Golge.yukle(b.golge); if (b && b.bekci >= 1) Bekci.yukle(b.bekci);
    if (b && b.reis >= 1 && reis) { reis.v.yuklendi = true; reis.v.perde1 = true; for (let i = 0; i < sr.n; i++) { sr.durum[i] = 'gitti'; if (sr.s) sr.s.gor[i] = 0; } sr.dagilan = sr.n;
    if (Canli.reis) Canli.reis.mod = 'boss'; reis.gec(b.reis >= 2 ? 'bitti' : 'cekil', { yuklendi: true }); } },
  // kayıt: 0 hiç, 1 perde 1 bitti (çekildi), 2 kaçırıldı
  kayit(b) { const k = Object.assign({ reis: 0, golge: 0, bekci: 0 }, b || {});
    if (reis && (reis.d === 'kacis' || reis.d === 'bitti')) k.reis = 2; else if (reis && (reis.d === 'cekil' || PERDE2.has(reis.d))) k.reis = Math.max(k.reis, 1);
    k.golge = Math.max(k.golge, Golge.kayit()); k.bekci = Math.max(k.bekci | 0, Bekci.kayit()); return k; },
  guncelle(dt) {
    if (!reis) return;
    if (ck.g && !ck.dur) ck.g.userData.don.rotation.z -= dt * ck.hiz;
    reis.guncelle(dt); Golge.guncelle(dt); Bekci.guncelle(dt, this.durumlar());
    if ((reis.d === 'kacis' || reis.d === 'bitti') && ck.duman && C.d.C.position.distanceTo(ck.duman) < 320 && C.rnd() < 0.5) {   // değirmen mührü: bacadan ışıklı duman
      C.PI.ekle({ x: ck.duman.clone().add(V3((C.rnd() - 0.5) * 1.2, 0, (C.rnd() - 0.5) * 1.2)), v: V3(0.6 + C.rnd() * 0.5, 2.2 + C.rnd(), (C.rnd() - 0.5) * 0.4), omur: 3 + C.rnd() * 2, boy: 0.7 + C.rnd() * 0.9, boy2: 2.2, alfa: 0.4, renk: [1, 0.9, 0.68], surt: 0.2 }); }
    if (sr.s) { const yakin = C.d.C.position.distanceTo(ck.C) < (Kalite.tel ? 220 : 420) || reis.d !== 'uyku';   /* telefon: tünekteki sürü 220 m dışında çizilmez */ sr.s.im.visible = yakin && sr.durum.some(d => d !== 'gitti'); if (yakin) sruGuncelle(dt, C.O.p.poz); }
  },
  guc(tur, veri) { reis?.guc(tur, veri); Golge.guc(tur, veri); Bekci.guc(tur, veri); },     // S5: Bekçi aşama 3 dalgayı kasırga yarar
  // ---------------- S4: savaş hamleleri boss hedeflerine (kanat, gaga) ----------------
  // hedefler: perde 1/2 etkin kargalar (30 cesaret), savruldu açık penceresinde Reis, açıktaki Sis Gölgesi
  savasHedefler() {
    if (!SAVAS_HAZIR) return []; const L = [];
    if (reis && sr.s && (reis.d === 'kovalama' || reis.d === 'suru')) for (let i = 0; i < sr.n; i++) if (aktifKarga(i)) L.push({ tur: 'karga', i, poz: sr.s.poz[i] });
    if (reis && reis.d === 'savruldu' && Canli.reis && !(reis.v.kenet && reis.t < 1.6)) L.push({ tur: 'reis', poz: Canli.reis.g.position });
    const g = Golge.savasHedef(); if (g) L.push(g);
    return L;
  },
  // S6: kilitlenebilir boss hedefleri (vurulamasa da kilit, HUD, kenar oku, kamera ve yön yardımı için): perde 1/2 etkin kargalar,
  // Reis (fark etti, kovalama ve perde 2 boyunca; yalnız savruldu penceresinde vurulur), açıktaki Sis Gölgesi, Bekçi'nin vurulabilir pencereleri
  kilitHedefler() {
    if (!SAVAS_HAZIR) return []; const L = [];
    if (reis && sr.s && (reis.d === 'kovalama' || reis.d === 'suru' || reis.d === 'cagir')) for (let i = 0; i < sr.n; i++) if (aktifKarga(i))
      L.push({ key: 'karga' + i, tur: 'karga', i, poz: sr.s.poz[i], vurulur: reis.d !== 'cagir', ces: sr.ces[i] ?? R1.kargaCes, cesMax: R1.kargaCes, r: 1.3, telgraf: sr.durum[i] === 'telgraf' });
    if (reis && Canli.reis && Canli.reis.g.visible !== false && (reis.d === 'fark_etti' || reis.d === 'kovalama' || PERDE2.has(reis.d)))
      L.push({ key: 'reis', tur: 'reis', poz: Canli.reis.g.position, vurulur: reis.d === 'savruldu' && !(reis.v.kenet && reis.t < 1.6), ces: reis.v.ces ?? R2.ces, cesMax: R2.ces, r: 2.2, yedek: true, telgraf: reis.d === 'katla' });
    const g = Golge.kilitHedef && Golge.kilitHedef(); if (g) L.push(g);
    const b = Bekci.kilitHedef && Bekci.kilitHedef(); if (b) L.push(b);
    return L;
  },
  savasHedef(p, menzil, yaw) {
    let en = null, ed = menzil;
    for (const h of this.savasHedefler()) { const d = h.poz.distanceTo(p); if (d >= ed) continue;
      const b = Math.atan2(h.poz.x - p.x, h.poz.z - p.z) - yaw; if (Math.abs(Math.atan2(Math.sin(b), Math.cos(b))) > 1.4 && d > 4) continue; ed = d; en = h; }
    return en;
  },
  // dönüş: { ok, hasar, kacti }
  savasVurus(h, tur, hasar, agir) {
    const S = C.Savas; if (!S) return { ok: false };
    if (h.tur === 'karga') { if (!aktifKarga(h.i)) return { ok: false };
      sr.ces[h.i] = Math.max(0, (sr.ces[h.i] ?? R1.kargaCes) - hasar); C.olay('reis_karga_vurus', { i: h.i, tur, hasar: +hasar.toFixed(2), ces: +sr.ces[h.i].toFixed(1) });
      const kac = sr.ces[h.i] <= 0; S.his(kac ? 'bitir' : agir ? 'agir' : 'hafif', sr.s.poz[h.i].clone(), TUY_REIS); if (agir || kac) S.bossOdakAc(sr.s.poz[h.i], 0.6, false);     // ağır vuruşta kısa yan kamera: karga kadrajda
      if (kac) kargaDagit(h.i, tur); else { const it = V3().subVectors(sr.s.poz[h.i], C.O.p.poz).setY(0.2).normalize(); sr.s.hiz[h.i].addScaledVector(it, agir ? 6 : 3); sr.durum[h.i] = 'geri'; sr.t[h.i] = 0; C.Ses.gak(0.45, 1.3, 1); }
      return { ok: true, hasar, kacti: kac }; }
    if (h.tur === 'reis') { const n = Math.min(hasar, R2.acikMaks); reis.v.ces = Math.max(0, (reis.v.ces ?? R2.ces) - n);
      C.olay('reis_acik_vurus', { tur, hasar: +n.toFixed(2), ces: +reis.v.ces.toFixed(1) }); S.his(agir ? 'agir' : 'hafif', Canli.reis.g.position.clone(), TUY_REIS); C.Ses.gak(0.55, 1.2, 1);
      if (reis.v.sv) reis.v.sv.addScaledVector(V3().subVectors(Canli.reis.g.position, C.O.p.poz).setY(0).normalize(), 2);
      return { ok: true, hasar: n }; }
    if (h.tur === 'golge') return Golge.savasVurus(tur, hasar, agir);
    return { ok: false };
  },
  svHamle(tur) { this.guc('sv_' + tur, {}); Bekci.svHamle && Bekci.svHamle(tur); },
  // S4: boss cesaret çubuğu (HUD): Reis perde 1 sürü cesareti, perde 2 Reis cesareti; Gölge cesareti; Bekçi aşama ilerlemesi
  cubuk() {
    if (reis && (reis.d === 'kovalama' || reis.d === 'fark_etti') && sr.s) { let c = 0; for (let i = 0; i < sr.n; i++) if (sr.durum[i] !== 'gitti' && sr.durum[i] !== 'dagil' && sr.durum[i] !== 'takildi') c += sr.ces[i] ?? R1.kargaCes;
      return { ad: 'sv_reis_suru', ces: c, max: sr.n * R1.kargaCes }; }
    if (reis && PERDE2.has(reis.d)) return { ad: 'sv_reis', ces: reis.v.ces ?? R2.ces, max: R2.ces, isabet: reis.v.isabet || 0 };
    const g = Golge.cubuk(); if (g) return g;
    return Bekci.cubuk ? Bekci.cubuk() : null;
  },
  bekci: Bekci,
  golgeDovus: () => Golge.dovus(), golgeIz: () => Golge.iz(), sisK: () => Golge.sisK(),
  // oyun.js carpisma() sonrası: çark geçişi (a: önceki konum)
  carpisma(p, a) {
    const g = carkGecis(a, p.poz); if (!g) return null;
    C.olay('cark_' + g.sonuc, { r: g.r, aci: g.aci, d: reis?.d });
    if (g.sonuc === 'carpti') {                                     // kola çarptı: geldiği yana itilir, yavaşlar
      p.poz.x = ck.C.x - g.yon * 1.4; p.hiz = Math.min(p.hiz, 3); p.vy = Math.max(p.vy, 1); C.Ses.cal('carpma', 0.45);
    } else {
      C.Ses.cal('kanat', 0.6);
      if (C.carkTuy) C.carkTuy();                                   // tüy 3: ilk temiz geçişte
      if (reis && reis.d === 'kovalama') {                          // en yakın 3 kargayı çarka takar
        const sira = [...Array(sr.n).keys()].filter(aktifKarga).sort((x, y) => sr.s.poz[x].distanceTo(ck.C) - sr.s.poz[y].distanceTo(ck.C));
        for (const i of sira.slice(0, R1.takilan)) kargaDagit(i, 'cark');
      }
    }
    return g;
  },
  srCes: () => sr.ces.slice(),
  reisCes(v) { if (reis) reis.v.ces = v; },     // test kancası
  yukaOlc: () => ({ acik: !!R1.yuka, min: YK.olc.min < 1e9 ? +YK.olc.min.toFixed(2) : null, n: YK.olc.n, arac: YK.v.filter(Boolean).length }), yukaSifirla: () => { YK.olc = { min: 1e9, n: 0 }; },
  kargaPoz: () => sr.s ? sr.durum.map((d, i) => aktifKarga(i) ? sr.s.poz[i].toArray().map(x => +x.toFixed(2)) : null) : [],
  durumlar: () => ({ reis: reis?.d || null, golge: Golge.d(), bekci: Bekci.d() }),
  dovus: () => (!!reis && (reis.d === 'fark_etti' || reis.d === 'kovalama' || PERDE2.has(reis.d))) || Golge.dovus() || Bekci.dovus(),
  konma(ad) { Golge.konma(ad); Bekci.konma(ad); if (!reis) return; if (reis.d === 'fark_etti' || reis.d === 'kovalama') reis.gec('uyku', { neden: 'konma', yer: ad });
    else if (PERDE2.has(reis.d)) reis.gec('cekil', { neden: 'konma', yer: ad }); },     // perde 2: Reis çatıya döner, isabet sayısı saklanır
  // fark_etti anında kamera 0,8 sn Reis'e döner (kontrol kilitlenmez). Kovalama ve perde 2'de bakış Reis'e hafifçe çekilir:
  // Reis oyuncunun önündeyse kadrajda kalır (arkadaysa kamera dönmez, uçuş yönü korunur)
  kamBak() {
    const gk = Golge.kamBak() || Bekci.kamBak(); if (gk) return gk;
    if (!reis || !Canli.reis) return null; const rp = Canli.reis.g.position;
    if (reis.d === 'fark_etti') return reis.t > 0.8 ? null : { poz: rp, w: Math.sin(reis.t / 0.8 * Math.PI) * 0.75 };
    if (reis.d !== 'kovalama' && !PERDE2.has(reis.d)) return null;
    const p = C.O.p, ok = V3().subVectors(rp, p.poz), L = ok.length(); if (L > 90 || L < 3) return null;
    const on = (ok.x * Math.sin(p.yaw) + ok.z * Math.cos(p.yaw)) / L; if (on < 0.15) return null;
    return { poz: rp, w: 0.3 * Math.min(1, (on - 0.15) / 0.4) };
  },
  // test kancaları
  zorla(ad, d) {
    if (ad === 'golge') return Golge.zorla(d);
    if (ad === 'bekci') return Bekci.zorla(d);
    if (ad !== 'reis' || !REIS[d]) return false;
    if (PERDE2.has(d)) { reis.v.perde1 = true; if (d === 'yuksel' || d === 'cagir') reis.v.isabet = 0; if (Canli.reis) { Canli.reis.mod = 'boss'; Canli.reis.g.visible = true; }
      if (d !== 'cagir' && sr.s) for (let i = 0; i < sr.n; i++) { sr.durum[i] = 'gitti'; sr.s.gor[i] = 0; } }
    if (d === 'kovalama' && sr.s) { for (let i = 0; i < sr.n; i++) { sr.durum[i] = 'izle'; sr.s.gor[i] = 1; sr.s.poz[i].copy(C.O.p.poz).add(V3(-4 - i, 2, (i % 2 ? 1 : -1) * 2)); sr.s.hiz[i].set(0, 0, 0); sr.ces[i] = R1.kargaCes; }
      sr.dagilan = 0; sr.gagalar = []; sr.s.im.visible = true; if (Canli.reis) Canli.reis.mod = 'boss'; ck.hiz = R1.carkHizDovus; }
    reis.gec(d, { zorla: true }); return true; },
  // çarkın gerçek ağından nokta (atan2 işaretinden bağımsız doğrulama için): i. kol ya da i ile i+1 arasındaki boşluk, merkezden r m
  kolNoktasi(i, r, ara) { const don = ck.g.userData.don; ck.g.updateMatrixWorld(true); const a = (i + (ara ? 0.5 : 0)) * Math.PI / ck.cubuk;
    return don.localToWorld(V3(Math.cos(a) * r, Math.sin(a) * r, 0)).toArray(); },
  carkDur(b) { ck.dur = !!b; },
  ozet() {
    return { reis: reis ? { d: reis.d, t: +reis.t.toFixed(2), dagilan: sr.dagilan, kargalar: sr.durum.slice(), kargaCes: sr.ces.map(x => +x.toFixed(1)), ces: +(reis.v.ces ?? R2.ces).toFixed(1), isabet: reis.v.isabet || 0, poz: Canli.reis ? Canli.reis.g.position.toArray().map(x => +x.toFixed(1)) : null } : null,
      golge: Golge.ozet(), bekci: Bekci.ozet(),
      cark: ck.g ? { x: ck.C.x, y: ck.C.y, z: ck.C.z, fi: ck.g.userData.don.rotation.z, w: ck.dur ? 0 : ck.hiz, cap: ck.cap, cubuk: ck.cubuk } : null };
  },
  // telgraf: katla bitişi ve tahmini varış (mutlak oyun zamanı); pikede gerçek varış. Testin usta senaryosu bunu okur.
  telgraf(ad) {
    if (ad === 'golge') return Golge.telgraf();
    if (ad === 'bekci') return Bekci.telgraf();
    if (ad !== 'reis') return null; const r = Canli.reis, p = C.O.p, o = { d: reis.d, t: +reis.t.toFixed(3), isabet: reis.v.isabet || 0, now: +C.O.t.toFixed(3),
      saldiri: sr.durum.map((d, i) => d === 'telgraf' || d === 'dal' ? i : -1).filter(i => i >= 0), aktifKarga: sr.durum.filter((d, i) => aktifKarga(i)).length };
    if (reis.d === 'katla' && r) { o.katlaBit = +(C.O.t + reis.v.katla - reis.t).toFixed(3); o.varis = +(o.katlaBit + r.g.position.distanceTo(p.poz) / R2.pikeHiz).toFixed(3); }
    if (reis.d === 'pike') o.varis = +reis.v.varis.toFixed(3);
    if (r) { o.reis = r.g.position.toArray().map(x => +x.toFixed(1)); }
    return o;
  },
  // Reis'in ekran konumu (NDC, -1..1 kadraj içi) ve kameraya uzaklığı
  ekran() { const r = Canli.reis; if (!r) return null; const v = r.g.position.clone().project(C.d.C); return { x: +v.x.toFixed(3), y: +v.y.toFixed(3), z: +v.z.toFixed(3), uz: +r.g.position.distanceTo(C.d.C.position).toFixed(1) }; },
};
