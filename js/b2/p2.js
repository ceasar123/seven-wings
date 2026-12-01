// Yedi Kanat v3 · Bölüm 2 · B2-P2 oynanış: Bursa Oynarı (TASARIM_v3_B2 §3.2, §3.4, §6.2 olay 1-2), oyun2.js'e bağlanır.
//  - Süper Hız (Bursa): 1,5 sn (bu_sure) 15 → 42 m/sn, bekleme 8 sn, dönüş x0,8, FOV +6°, hız çizgisi, şal yanar, ses boğuklaşır;
//    yalnız ilk kullanımda 0,6 sn dünya x0,5 ('bursa_ilk'); bitişte bu_makara kadar takla (her biri 0,25 sn dokunulmaz).
//  - Taş yağmuru (D2): 3 perde, her perdede 1,2 sn aralık (kolay; klasik 0,9), aralıktan 0,6 sn önce toz (telgraf, kuşun önünde);
//    aralıklar 42 m/sn'lik 'yeşil dalga' ile kayar. Süper Hız / Bursa akımı (≥ 0,5 sn içinde) / makara: aralık penceresi + 0,4 sn öngörü payı;
//    hızsız uçuşta perde geçilmez (taşlar ancak hızla aşılır). Kapalı perde: sersem 1,2 sn, tüy bulutu, kanyon girişindeki taşa dönüş.
//  - Bursa'yı izle: Bursa sürüde değilken kanyonda bekler, oyuncu yaklaşınca dalga evresine göre fırlar; kuyruğunun gerisindeki
//    konide (≤ 18 m) kalan oyuncu onun hızına çekilir. Üç perde sonunda Bursa durur, döner, sürüye katılır; G2 açılır.
//  - Şahin korkutma (D1): tüy alınınca vadi susar, şahin (atmaca boyaması x1,3) duvar üstünde döner; pike telgrafı (gölge kuşun önünde
//    büyür, tiz çığlık); varıştan önceki 0,5 sn (kolay; klasik 0,35; + bu_urkek) içinde GÜÇ = ıska + korku; 3 korku = kaçar. Vurulmaz.
//  - Kolay şema: GÜÇ tek tuş; gerekenKus() taş yağmuru / pike telgrafında Bursa'ya (sürüde yoksa Ankara) kendiliğinden geçer.
// Ölüm ve kan yok. Test kipinde yalnız &p2=1 ile açılır (B2-P0/P1 testleri birebir eski davranışta koşar).
import * as THREE from 'three';
import { DENGE, DG, G } from '../denge.js';
import { Kus } from '../kus.js';
import { yolNokta, yolS, kapiAc } from './dunya2.js';
import { yolBilgi, YOL } from './kanyon.js';
import { bursaBoya, bursaIkon, yagmurKur, yagEvre, YAG, akimKur, akimGuncelle, tuyBulutKur, tuyBulutAc, tuyBulutGuncelle, golgeKur } from './bursa.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const kis = (v, a, b) => Math.min(b, Math.max(a, v));
const sar = a => Math.atan2(Math.sin(a), Math.cos(a));
const UST = V3(0, 1, 0);
const SUPER = 42, SEYIR = 15, BEKLE = { bursa: 8, adana: 3 };
const BEKLE_S = 2.96;              // Bursa'nın bekleme noktası (yol parametresi; kanyon girişi taşının hemen önü)
const DON_S = 3.48;                // Bursa üç perdeyi geçince burada durur ve döner (G2 = 3,55)
const YAG_S0 = 2.97, YAG_S1 = 3.46;   // taş yağmuru bölgesi (gerekenKus)

export function P2kur(C) {
  const { O, d, olay, M, MG, yaziEkle, kaydet, KOLAY, TEL } = C;
  const P = { kolay: KOLAY, ikon: { bursa: bursaIkon() }, gucT: -99, hazir: { bursa: 0, ankara: 0, adana: 0 }, ilkSuper: true, dunyaK: 1, yagT: 0,
    yavas: 0, yavasK: {}, ipT: {}, kartGor: new Set(), tus: new Set() };
  // --- varlıklar ---
  const B = { k: null, durum: 'bekle', poz: V3(), yaw: 0, hiz: 0, s: BEKLE_S, t: 0, lat: 0, katildi: false, kosu: 0 };
  const kaynak = TEL ? C.modeller.kusLod || C.modeller.kus : C.modeller.kus;
  B.k = new Kus(kaynak ? kaynak.clone(true) : C.yerTutucuKus(0x18161c), { donus: 0, boy: 2.4 }); B.U = bursaBoya(B.k); d.S.add(B.k.grup);
  const Y = yagmurKur(d, TEL);
  const A = akimKur(d), H = akimKur(d); H.m.material.opacity = 0.55;
  const TB = tuyBulutKur(d), golge = golgeKur(d);
  const S = { k: null, durum: 'yok', t: 0, korku: 0, varis: 0, poz: V3(), yaw: 0, bas: V3(), hedef: V3(), dene: 0, sonraki: 0 };
  { const at = TEL ? C.modeller.atmacaLod || C.modeller.atmaca : C.modeller.atmaca;
    S.k = new Kus(at ? at.clone(true) : C.yerTutucuKus(0x8a5030), { donus: -Math.PI / 2, boy: 2.4 * 1.3 * 1.25 });
    S.k.yon.traverse(m => { if (m.isMesh) { m.material.color = new THREE.Color(0xd08a60); } });     // kızıl-kahve boyama (Kızıl Şahin ön adımı)
    S.k.grup.visible = false; d.S.add(S.k.grup); }
  // --- yardımcılar ---
  const suruVar = ad => O.suru.some(s => s.ad === ad);
  const aktifAd = () => O.suru[O.aktif]?.ad;
  const segLen = s => { const i = Math.max(0, Math.min(YOL.length - 2, Math.floor(s))); const a = YOL[i], b = YOL[i + 1]; return Math.hypot(b[0] - a[0], b[1] - a[1]); };
  const yolMesafe = (s0, s1) => { let m = 0; for (let s = s0; s < s1 - 1e-6;) { const e = Math.min(s1, Math.floor(s) + 1); m += (e - s) * segLen(s); s = e; } return m; };
  function cigli() { const c = C.Ses.ctx; if (!c) return; try { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = 'triangle';
    o.frequency.setValueAtTime(2300, t); o.frequency.exponentialRampToValueAtTime(3400, t + 0.12); o.frequency.exponentialRampToValueAtTime(2600, t + 0.4);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45); o.connect(g); g.connect(C.Ses.efektBus || C.Ses.ana); o.start(t); o.stop(t + 0.5); } catch (e) { /* yok */ } }
  const yolYon = s => { const p = yolNokta(s), L = Math.hypot(p.tx, p.tz); return { p, t: V3(p.tx / L, 0, p.tz / L), n: V3(-p.tz / L, 0, p.tx / L) }; };
  // tehdit ipuçları (şahin, taş) eski ipuçlarının önüne geçer: kuyruktaki eski ipucu ('Altın işarete uç') düşer, ekrandaki ipucu kapanır
  function ip(anahtar, sure = 5, aralik = 12) { if (O.t - (P.ipT[anahtar] ?? -99) < aralik) return; P.ipT[anahtar] = O.t; yaziEkle('ipucu', MG(anahtar), sure, undefined, true); }
  // ---------------- Bursa'yı sürüye ekle (yükleme ya da katılım) ----------------
  function bursaKat(yukleme) {
    if (suruVar('bursa')) return; B.katildi = true; B.durum = 'suru'; O.suru.push({ ad: 'bursa', kus: B.k }); kapiAc('G2', true);
    C.suruHud(); if (!yukleme) { olay('katildi', { kus: 'bursa' }); if (!O.tekOlay.includes('bursa_donus')) O.tekOlay.push('bursa_donus');
      yaziEkle('hatira', M('b2_bursa_kart'), 6, M('b2_bursa_kart_b')); yaziEkle('kus', M('bursa'), 1.8); P.kartGor.add('bursa'); ip('b2_bursa_guc', 6, 0); kaydet(); }
  }
  // ---------------- Güç ----------------
  const bekliyor = ad => O.t < (P.hazir[ad] || 0);
  function gerekenKus() {
    if (!C.P2) return null;
    if (S.durum === 'telgraf' || S.durum === 'pike') return suruVar('bursa') ? 'bursa' : suruVar('ankara') ? 'ankara' : null;
    const s = yolS(O.p.poz.x, O.p.poz.z);
    if (s > YAG_S0 && s < YAG_S1 && suruVar('bursa')) return 'bursa';
    return null;
  }
  function kusaGec(ad) { if (aktifAd() === ad || !suruVar(ad)) return false; const i = O.suru.findIndex(s => s.ad === ad); O.aktif = i; const a = O.suru[i].kus; a.grup.position.copy(O.p.poz);
    olay('kus_degis', { kus: ad, oto: true }); C.suruHud(); if (!P.kartGor.has(ad)) { P.kartGor.add(ad); yaziEkle('kus', M(ad), 1.8); } C.Ses.cal('irk_degis', 0.5); return true; }
  function gucKullan() {
    const ad = aktifAd(), p = O.p; if (p.sersem > O.t) return false;
    if (bekliyor(ad)) { olay('guc_bekle', { kus: ad }); return false; }
    if (ad === 'bursa') {
      p.super = { t: 0, sure: DG('bu_sure', 'bu_sure'), makara: DENGE.bu_makara[G('bu_makara')], ilk: P.ilkSuper };
      P.hazir.bursa = O.t + BEKLE.bursa; olay('super_hiz', { sure: p.super.sure, ilk: P.ilkSuper }); C.Ses.cal('guc_dalis', 0.55);
      if (P.ilkSuper) { P.ilkSuper = false; P.yavas = 0.6; }
      try { C.Muzik.ses(0.45); } catch (e) { /* yok */ }
    } else if (ad === 'ankara') {
      p.kasirga = { t: 0 }; P.hazir.ankara = O.t + DG('taklaBekle', 'an_zincir'); olay('guc_kasirga'); C.Ses.cal('guc_kasirga', 0.6);
    } else if (ad === 'adana') {
      p.dalis2 = { t: 0 }; P.hazir.adana = O.t + BEKLE.adana; olay('guc_dalis'); C.Ses.cal('guc_dalis', 0.6);
    } else return false;
    P.gucT = O.t; return true;
  }
  // GÜÇ basışı (E / GÜÇ düğmesi / kol). Kolay: tehdit (taş yağmuru, pike) varsa güç önce; yoksa taşın yanında kon/kalk
  function gucBas() {
    const p = O.p; P.tus.add('guc');
    if (p.konma) { C.kalk(); olay('kolay_kalk'); return; }
    const ist = P.kolay ? gerekenKus() : null, n = C.yakinKonma(), sY = yolS(p.poz.x, p.poz.z), tehdit = S.durum === 'telgraf' || S.durum === 'pike' || (sY > YAG_S0 && sY < YAG_S1);
    if (!ist && !tehdit && n) { C.konKur(n, false); olay('kon', { yer: n.ad }); C.Ses.cal('kanat', 0.6); kaydet(); return; }
    if (ist && ist !== aktifAd()) { kusaGec(ist); olay('kolay_degis', { kus: ist, oldu: aktifAd() === ist }); }
    gucKullan();
  }
  // ---------------- Uçuşa etki (oyun2.ucus içinden) ----------------
  // girdi düzeltmesi (sersem): true dönerse oyuncu girdisi yok sayılır
  function sersemMi() { return O.p.sersem > O.t; }
  function hizAyar(dt) {      // p.hiz hesaplandıktan sonra: Süper Hız, akım, sersem, kasırga, dalış
    const p = O.p, f = V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)); let fov = 0, donK = 1;
    if (p.super) { const s = p.super; s.t += dt; const L = s.sure;
      if (s.t < L) { p.hiz += (SUPER - p.hiz) * (1 - Math.exp(-dt * 14)); donK = 0.8; fov = 6; B.U && aktifAd() === 'bursa' && (B.U.uSal.value = 1); }
      else if (s.t < L + 0.6) { p.hiz = SUPER + (SEYIR - SUPER) * ((s.t - L) / 0.6); fov = 6 * (1 - (s.t - L) / 0.6); }
      else { const n = s.makara | 0; const tk = s.t - L - 0.6; const k = C.aktifKus();
        if (tk < n * 0.25) { k.takla.rotation.x = -((tk / 0.25) % 1) * Math.PI * 2; p.dokunulmaz = O.t + 0.05; }
        else { k.takla.rotation.x = 0; p.super = null; B.U.uSal.value = 0; olay('super_bitti', { makara: n }); try { C.Muzik.ses(1); } catch (e) { /* yok */ } } }
      if (p.super && O.t - (P.kalpT || 0) > 0.42) { P.kalpT = O.t; C.Ses.cal('kanat', 0.8); }
    }
    if (p.kasirga) { const k = C.aktifKus(); p.kasirga.t += dt; const u = p.kasirga.t / 0.9; k.takla.rotation.x = -Math.min(1, u) * Math.PI * 2; p.vy = Math.max(p.vy, 1.5);
      if (u >= 1) { k.takla.rotation.x = 0; p.kasirga = null; } }
    if (p.dalis2) { p.dalis2.t += dt; p.vy = Math.min(p.vy, -12); p.hiz = Math.max(p.hiz, 28); if (p.dalis2.t > 0.7) p.dalis2 = null; }
    // Bursa'nın akımı: kuyruğunun gerisindeki koni (≤ 18 m, yanal ≤ 2,5 + 0,3 x geri) ve W basılıyken oyuncu onun hızına çekilir
    // Bursa'nın akımı (TASARIM §3.2 'Bursa'yı izle'): kuyruğunun gerisindeki koni. Yakalama ≤ 26 m, bırakma ≥ 32 m (histerezis); içindeyken ve W
    // basılıyken oyuncu onun hızına (+ aradaki boşluğu kapatan pay) çekilir, yanal/dikey yumuşak mıknatısla onun açtığı çizgiye oturur.
    const once = P.akimIc; P.akimIc = false;
    if (!B.katildi && B.durum === 'kos') { const bf = V3(Math.sin(B.yaw), 0, Math.cos(B.yaw)), r = V3().subVectors(p.poz, B.poz), geri = -r.dot(bf), yan = V3().copy(r).addScaledVector(bf, geri).length();
      const sinir = once ? 32 : 26, yanS = (once ? 6 : 4) + 0.35 * geri;
      if (geri > 0.5 && geri < sinir && yan < yanS && C.girdi.ileri > 0.3 && Math.abs(sar(B.yaw - p.yaw)) < (once ? 1.2 : 0.9)) {
        P.akimIc = true; const hedef = Math.min(52, B.hiz + kis((geri - 7) * 1.3, -6, 12)); p.hiz += (hedef - p.hiz) * (1 - Math.exp(-dt * 6)); fov = Math.max(fov, 4);
        const iz = V3().copy(B.poz).addScaledVector(bf, -Math.max(4, geri)), yanK = V3().subVectors(iz, p.poz); yanK.addScaledVector(bf, -yanK.dot(bf));
        p.poz.addScaledVector(yanK, Math.min(1, dt * 3.5)); p.vy *= 1 - Math.min(1, dt * 3); p.yaw += sar(B.yaw - p.yaw) * Math.min(1, dt * 3); } }
    if (P.akimIc && !once) { P.akimT = O.t; olay('akim_gir'); } else if (!P.akimIc && once) olay('akim_cik');
    if (sersemMi()) { p.hiz *= 1 - Math.min(0.6, dt * 2.5); fov = 0; }
    P.fovEk = fov; return donK;
  }
  // ---------------- Taş yağmuru ----------------
  const yagAcik = (k, t) => { const f = yagEvre(t, k), G = P.kolay ? 1.2 : 0.9, genis = !!O.p.super || (P.akimIc && O.t - P.akimT > 0.5) || O.p.dokunulmaz > O.t;     // akım: en az 0,5 sn içinde kalınmış olmalı (rastgele girdi geçemez)
    return genis && (f < G || f >= YAG.P - 0.4); };     // hızsız (Süper Hız / akım / makara yok) perde hiç geçilmez: taşlar ancak hızla aşılır
  function yagmur(dt) {
    const p = O.p, s = yolS(p.poz.x, p.poz.z), s0 = P.sOnce ?? s; P.sOnce = s;
    const ac = V3(), toz = V3();
    for (let k = 0; k < 3; k++) { const f = yagEvre(P.yagT, k), G = P.kolay ? 1.2 : 0.9;
      const a = f < G ? Math.min(1, f / 0.12, (G - f) / 0.15) : 0; ac.setComponent(k, kis(a, 0, 1));
      toz.setComponent(k, f >= YAG.P - YAG.telgraf ? (f - (YAG.P - YAG.telgraf)) / YAG.telgraf : f < 0.2 ? 1 - f / 0.2 : 0); }
    Y.U.uAcik.value.copy(ac); Y.U.uToz.value.copy(toz); Y.U.uOlcek.value = innerHeight / (2 * Math.tan(d.C.fov * Math.PI / 360));
    if (O.asama !== 'ucus' || p.konma || sersemMi()) return;
    if (!P.gecti) P.gecti = new Set();
    if (s < YAG.s[0] - 0.03) P.gecti.clear();
    for (let k = 0; k < 3; k++) { const sk = YAG.s[k]; if (s0 < sk && s >= sk) {     // yalnız ileri geçiş sınanır (geri dönen oyuncu cezalanmaz)
      const ileri = true;
      if (yagAcik(k, P.yagT)) { if (ileri) { P.gecti.add(k); olay('perde_gecti', { k, f: +yagEvre(P.yagT, k).toFixed(2), super: !!p.super, akim: !!P.akimIc }); if (P.gecti.size === 3) { olay('yagmur_tamam', { super: !!p.super, akim: !!P.akimIc }); P.gecti.clear(); P.sonTamamT = O.t; } } }
      else { yagVurdu(k); return; } } }
  }
  function yagVurdu(k) {
    const p = O.p; olay('yag_vurdu', { k, f: +yagEvre(P.yagT, k).toFixed(2), super: !!p.super, akim: !!P.akimIc }); P.gecti?.clear();
    const yy = yolYon(YAG.s[k]); p.sersem = O.t + 1.2; p.donus = O.t + 1.2; p.super = null; B.U.uSal.value = 0; p.hiz = 8; p.vy = 2;
    p.poz.addScaledVector(yy.t, -3 * Math.sign(yolS(p.poz.x, p.poz.z) - YAG.s[k] + 1e-3)); tuyBulutAc(TB, p.poz); C.Ses.cal('carpma', 0.6);
    try { C.Muzik.ses(1); } catch (e) { /* yok */ }
    ip(B.katildi ? 'b2_yag_vurdu2' : 'b2_yag_vurdu', 5, 8);
  }
  function donusKontrol() {     // sersem bitince kanyon girişindeki taşa (son konma noktası) dönüş
    const p = O.p; if (!p.donus || O.t < p.donus) return; p.donus = 0;
    const n = O.konmalar.find(k => k.ad === 'd2_tas'); if (n) { C.konKur(n, true); C.kamSifirla(); olay('yuvaya_don', { yer: n.ad }); }
  }
  // ---------------- Bursa NPC (sürüde değilken) ----------------
  function bursaNPC(dt) {
    const k = B.k, p = O.p; B.t += dt;
    if (B.katildi) { akimGuncelle(A, B.poz, UST, 0, false); return; }
    k.guncelle(dt);
    const yy = yolYon(B.s), yb = yy.p.y;
    if (B.durum === 'bekle' || B.durum === 'fark') {
      B.s = BEKLE_S; const m = yolYon(BEKLE_S), t = B.t;
      B.poz.set(m.p.x + Math.sin(t * 1.7) * 3 + m.n.x * Math.sin(t * 0.9) * 2, m.p.y + 12 + Math.sin(t * 2.3) * 1.2, m.p.z + Math.cos(t * 1.3) * 3 + m.n.z * Math.sin(t * 0.9) * 2);
      B.yaw = Math.atan2(m.t.x, m.t.z) + 0.35 * Math.sin(t * 1.1); B.hiz = 4;
      k.hedef(4.6 + 1.6 * Math.sin(t * 7.3), 1.0, 0);
      const uz = B.poz.distanceTo(p.poz);
      if (B.durum === 'bekle' && uz < 22 && O.asama === 'ucus' && !p.konma) { B.durum = 'fark'; B.farkT = O.t; olay('bursa_fark'); ip('b2_bursa_ip', 5.5, 30); }
      if (B.durum === 'fark') {
        // kalkış zamanı: Bursa kanyon girişinden 42 m/sn'ye ~1 sn'de çıkar; ilk perdeye aralığın ilk üçte birinde varacak anı seçer (yeşil dalga)
        const dP = yolMesafe(B.s, YAG.s[0]); let eta = 0, v = 10, x = 0; while (x < dP && eta < 5) { v += (SUPER - v) * (1 - Math.exp(-0.05 * 3)); x += v * 0.05; eta += 0.05; }
        const f = yagEvre(P.yagT + eta, 0), arka = V3().subVectors(p.poz, B.poz), bf0 = V3(Math.sin(B.yaw), 0, Math.cos(B.yaw));
        if (uz < 26 && arka.dot(bf0) < 2 && f > 0.15 && f < 0.5 && O.t - B.farkT > 0.8) { B.durum = 'kos'; B.hiz = 10; B.kosu++; olay('bursa_kos', { n: B.kosu, eta: +eta.toFixed(2) }); C.Ses.cal('kanat', 0.9); }
        if (uz > 60) B.durum = 'bekle';
      }
    } else if (B.durum === 'kos') {
      B.hiz += (SUPER - B.hiz) * (1 - Math.exp(-dt * 3)); B.s += B.hiz * dt / segLen(B.s); B.lat = 3.5 * Math.sin(B.t * 3.1);
      const m = yolYon(B.s); B.poz.set(m.p.x + m.n.x * B.lat, m.p.y + 12 + Math.sin(B.t * 5) * 0.6, m.p.z + m.n.z * B.lat);
      B.yaw = Math.atan2(m.t.x, m.t.z) + 0.25 * Math.cos(B.t * 3.1); B.U.uSal.value = 1;
      k.hedef(5.2 + 1.8 * Math.sin(B.t * 9.1), 0.95, 0);
      if (B.s >= DON_S) { B.durum = 'don'; B.donT = 0; B.basari = !!P.sonTamamT && O.t - P.sonTamamT < 4; olay('bursa_durdu', { basari: !!B.basari }); }
    } else if (B.durum === 'don') {
      B.donT += dt; B.hiz = Math.max(0, B.hiz - dt * 60); B.s += B.hiz * dt / segLen(B.s); B.U.uSal.value = Math.max(0, 1 - B.donT);
      const m = yolYon(Math.min(B.s, 3.53)); B.poz.set(m.p.x + m.n.x * B.lat, m.p.y + 12, m.p.z + m.n.z * B.lat);
      const a0 = Math.atan2(m.t.x, m.t.z); B.yaw = a0 + Math.PI * Math.min(1, B.donT / 0.8);
      k.takla.rotation.x = B.donT < 0.6 ? -(B.donT / 0.6) * Math.PI * 2 : 0;     // ilk kez durup dönerken tek makara
      k.hedef(4.2, 1.05, 0);
      if (B.donT > 0.9) { if (B.basari) { B.durum = 'katil'; B.katT = 0; olay('bursa_donus'); C.kesit && C.kesit(B, 2.6); } else { B.durum = 'geri'; olay('bursa_geri'); } }
    } else if (B.durum === 'katil') {
      B.katT += dt; const h = V3().copy(p.poz).addScaledVector(V3(-Math.cos(p.yaw), 0, Math.sin(p.yaw)), -7).add(V3(0, 1, 0));
      B.poz.lerp(h, 1 - Math.exp(-dt * 2.2)); B.yaw += sar(p.yaw - B.yaw) * Math.min(1, dt * 3); k.hedef(4.5, 1.0, 0);
      if (B.katT > 2.6) bursaKat(false);
    } else if (B.durum === 'geri') {
      const m = yolYon(BEKLE_S), h = V3(m.p.x, m.p.y + 12, m.p.z), r = V3().subVectors(h, B.poz), L = r.length();
      B.poz.addScaledVector(r, Math.min(1, 22 * dt / Math.max(L, 1e-3))); B.yaw = Math.atan2(r.x, r.z); k.hedef(4.8, 1.0, 0);
      if (L < 2) { B.durum = 'bekle'; B.s = BEKLE_S; }
    }
    k.grup.position.copy(B.poz); k.grup.rotation.set(0, B.yaw, B.durum === 'kos' ? -0.35 * Math.cos(B.t * 3.1) : 0);
    k.grup.visible = (!O.kanitKare || C.kanitKus) && B.poz.distanceTo(d.C.position) < 260;     // görüş perdesinin (180-280 m) ötesinde çizilmez (telefon yükü)
    akimGuncelle(A, B.poz, V3(Math.sin(B.yaw), 0, Math.cos(B.yaw)), O.t, B.durum === 'kos' && !O.kanitKare);
  }
  // ---------------- Şahin (D1) ----------------
  function sahin(dt) {
    const p = O.p, k = S.k, s = yolS(p.poz.x, p.poz.z); if (k.grup.visible) k.guncelle(dt);
    if (S.durum === 'yok') {
      if (O.tuyler[0]?.alindi && !O.tekOlay.includes('sahin_d1') && s < 1.95 && O.asama === 'ucus' && !p.konma) { S.bekle = (S.bekle || 0) + dt;
        if (S.bekle > 2.5) { S.durum = 'sur'; S.t = 0; S.sonraki = 4.5; S.korku = 0; k.grup.visible = true; olay('vadi_sus'); if (!O.tekOlay.includes('vadi_sus')) O.tekOlay.push('vadi_sus');
          ip('b2_sahin_ip', 5, 30); cigli(); S.poz.copy(p.poz).add(V3(30, 30, 0)); } }
      return;
    }
    if (S.durum === 'bitti') return;
    S.t += dt;
    if (S.durum !== 'kacis' && s > 2.08) { S.durum = 'yok'; S.bekle = -6; k.grup.visible = false; golge.visible = false; olay('sahin_birakti'); return; }     // yarığa girildi: şahin bırakır (zincir atlanır)
    const fw = V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)), erken = DENGE.bu_urkek[G('bu_urkek')];
    if (S.durum === 'sur') {
      const a = O.t * 0.45, h = V3(p.poz.x + Math.sin(a) * 26, p.poz.y + 22, p.poz.z + Math.cos(a) * 26);
      S.poz.lerp(h, 1 - Math.exp(-dt * 1.5)); S.yaw = a + Math.PI / 2; k.hedef(0.9, 0.5, 0); golge.visible = false;
      if (S.t > S.sonraki && !sersemMi()) { S.durum = 'telgraf'; S.t = 0; S.tg = 1.2 + erken; olay('sahin_telgraf', { n: ++S.dene }); cigli(); S.bas.copy(S.poz); }
    } else if (S.durum === 'telgraf') {
      const u = S.t / S.tg; S.poz.lerp(V3().copy(p.poz).addScaledVector(fw, -10).add(V3(0, 18, 0)), 1 - Math.exp(-dt * 2.5)); S.yaw = p.yaw; k.hedef(0.6, 0.35, 0.3);
      golge.visible = !O.kanitKare; golge.position.copy(p.poz).addScaledVector(fw, 9 - 4 * u).add(V3(0, -0.6, 0)); golge.scale.set(3 + 7 * u, (3 + 7 * u) * 0.5, 1); golge.material.opacity = 0.35 + 0.6 * u;
      if (S.t >= S.tg) { S.durum = 'pike'; S.t = 0; S.bas.copy(S.poz); S.varis = O.t + 0.5; }
    } else if (S.durum === 'pike') {
      const u = Math.min(1, S.t / 0.5); S.hedef.copy(p.poz).addScaledVector(fw, 1.5); S.poz.lerpVectors(S.bas, S.hedef, u * u); S.yaw = Math.atan2(S.hedef.x - S.bas.x, S.hedef.z - S.bas.z); k.hedef(0, 0, 1);
      golge.position.copy(p.poz).addScaledVector(fw, 5 - 3 * u).add(V3(0, -0.6, 0)); golge.scale.set(10 + 4 * u, (10 + 4 * u) * 0.5, 1); golge.material.opacity = 0.95;
      if (u >= 1) { golge.visible = false; const pen = (P.kolay ? 0.5 : 0.35) + erken, ok = P.gucT >= S.varis - pen - 0.02 && P.gucT <= S.varis + 0.02;
        if (ok || p.dokunulmaz > O.t) { S.korku++; S.durum = 'iska'; S.t = 0; S.bas.copy(S.poz); olay('sahin_iska', { korku: S.korku, kus: aktifAd(), fark: +(S.varis - P.gucT).toFixed(2) }); C.Ses.cal('kanat', 0.9); }
        else { S.durum = 'iska'; S.t = 0; S.bas.copy(S.poz); olay('sahin_vurdu', { gucFark: +(S.varis - P.gucT).toFixed(2) }); p.sersem = O.t + 1.0; p.hiz = Math.min(p.hiz, 8); tuyBulutAc(TB, p.poz); C.Ses.cal('carpma', 0.5);
          C.suruDagit && C.suruDagit(); ip(suruVar('bursa') ? 'b2_sahin_ip3' : 'b2_sahin_ip2', 5, 6); } }
    } else if (S.durum === 'iska') {     // ıskalayan şahin önden aşağı süzülüp yeniden yükselir
      S.poz.addScaledVector(V3(Math.sin(S.yaw), 0, Math.cos(S.yaw)), 26 * dt); S.poz.y += (S.t < 0.6 ? -6 : 14) * dt; k.hedef(1.1, 0.7, 0);
      if (S.t > 1.6) { if (S.korku >= 3) { S.durum = 'kacis'; S.t = 0; olay('sahin_kacti', { yer: 'd1' }); O.tekOlay.push('sahin_d1'); ip('b2_sahin_kacti', 4.5, 0); kaydet(); }
        else { S.durum = 'sur'; S.t = 0; S.sonraki = 2.8 + 1.2 * ((S.dene * 7) % 3) / 2; if (S.korku === 1) ip(suruVar('bursa') ? 'b2_sahin_ip3' : 'b2_sahin_ip2', 4.5, 40); } }
    } else if (S.durum === 'kacis') {     // dağınık kanatla vadinin dışına (kan yok)
      S.poz.add(V3(Math.sin(S.yaw) * 22 * dt, 12 * dt, Math.cos(S.yaw) * 22 * dt)); S.yaw += Math.sin(O.t * 9) * dt * 2; k.hedef(5.5 + 2 * Math.sin(O.t * 13), 1.1, 0);
      if (S.t > 4) { S.durum = 'bitti'; k.grup.visible = false; }
    }
    k.grup.position.copy(S.poz); k.grup.rotation.set(S.durum === 'pike' ? 0.7 : 0, S.yaw, S.durum === 'kacis' ? 0.6 * Math.sin(O.t * 7) : 0);
    if (O.kanitKare && !C.kanitKus) k.grup.visible = false; else if (S.durum !== 'yok' && S.durum !== 'bitti') k.grup.visible = true;
  }
  // ---------------- Her kare ----------------
  function guncelle(dt) {
    if (!C.P2) return;
    if (P.yavas > 0) { P.yavas -= dt; P.dunyaK = 0.5; P.yavasK.bursa_ilk = (P.yavasK.bursa_ilk || 0) + dt; } else P.dunyaK = 1;
    P.yagT += dt * P.dunyaK;
    yagmur(dt); donusKontrol(); bursaNPC(dt * P.dunyaK); sahin(dt * P.dunyaK); tuyBulutGuncelle(TB, dt);
    if (B.katildi) B.U.uSal.value = O.p.super && aktifAd() === 'bursa' ? 1 : B.U.uSal.value * (1 - Math.min(1, dt * 3));
    akimGuncelle(H, O.p.poz, V3(Math.sin(O.p.yaw), 0, Math.cos(O.p.yaw)), O.t * 1.7, !!O.p.super && !O.kanitKare && O.asama === 'ucus');
    { const h = !!O.p.super && O.p.super.t < O.p.super.sure + 0.3 && O.asama === 'ucus'; if (h !== P.hizCss) { P.hizCss = h; document.body.classList.toggle('b2hiz', h); } }
    gucHud();
  }
  // GÜÇ düğmesi: geçilecek kuşun ikonu (önceden görünür), güç adı, bekleme halkası
  function gucHud() {
    if (!C.P2) return; const g = C.$('guc'), ist = P.kolay ? gerekenKus() : null, ad = ist && suruVar(ist) ? ist : aktifAd();
    const kon = O.p.konma || (!ist && C.yakinKonma());
    const anah = kon ? (O.p.konma ? 'kalk' : 'kon') : ({ bursa: 'gucBursa', ankara: 'gucAnkara', adana: 'gucAdana' })[ad];
    if (P.gucYazi !== anah) { P.gucYazi = anah; C.$('guc_ad').textContent = M(anah); }
    const ikon = kon ? '' : ad === 'bursa' ? `url(${P.ikon.bursa})` : `url(${new URL(`assets/ikon_${ad}.jpg`, location.href).href})`;
    if (P.gucIkon !== ikon) { P.gucIkon = ikon; g.style.setProperty('--guc_ikon', ikon || 'none'); g.classList.toggle('ikonlu', !!ikon); }
    const kal = (P.hazir[ad] || 0) - O.t, top = ad === 'bursa' ? BEKLE.bursa : ad === 'adana' ? BEKLE.adana : DG('taklaBekle', 'an_zincir');
    g.classList.toggle('bekle', !kon && kal > 0); if (kal > 0) g.style.setProperty('--dol', `${(100 * (1 - kal / top)).toFixed(0)}%`);
    g.classList.toggle('nabiz2', !!ist && !kon && kal <= 0 && (S.durum === 'telgraf' || Y.U.uToz.value.x + Y.U.uToz.value.y + Y.U.uToz.value.z > 0.3));
  }
  // taş yağmuru bölgesinde rüzgâr seli tavanı (TASARIM §2.4: duvar üstünden kestirme yok): yol + 56 m, yumuşak itme
  function tavan(p) { const s = yolS(p.poz.x, p.poz.z); if (s < YAG.s[0] - 0.08 || s > YAG.s[2] + 0.06) return; const t = yolBilgi(p.poz.x, p.poz.z).y + 56;
    if (p.poz.y > t) { p.poz.y += (t - p.poz.y) * 0.25; p.vy = Math.min(p.vy, -1); if (O.t - (P.tavanT || -9) > 3) { P.tavanT = O.t; olay('yag_tavan'); } } }
  function golgeEkran() { if (!golge.visible) return null; const v = golge.position.clone().project(d.C), f = V3(Math.sin(O.p.yaw), 0, Math.cos(O.p.yaw)), r = V3().subVectors(golge.position, O.p.poz);
    return { x: +v.x.toFixed(2), y: +v.y.toFixed(2), z: +v.z.toFixed(3), onde: +r.dot(f).toFixed(1), boy: +golge.scale.x.toFixed(1) }; }
  // ---------------- Dışa açık ----------------
  return {
    P, B, S, Y, gucBas, gerekenKus, hizAyar, guncelle, sersemMi, bursaKat, kusaGec, tavan, golgeEkran,
    hedefBursa: () => (!B.katildi ? B.poz : null),
    bilgi: () => ({ bursa: { durum: B.durum, poz: B.poz.toArray().map(x => +x.toFixed(1)), yaw: +B.yaw.toFixed(3), hiz: +B.hiz.toFixed(1), s: +B.s.toFixed(3), katildi: B.katildi, kosu: B.kosu },
      sahin: { durum: S.durum, korku: S.korku, kalan: S.durum === 'pike' ? +(S.varis - O.t).toFixed(2) : S.durum === 'telgraf' ? +(S.tg - S.t + 0.5).toFixed(2) : null, golge: golge.visible ? +golge.material.opacity.toFixed(2) : 0 },
      yag: { t: +P.yagT.toFixed(2), evre: [0, 1, 2].map(k => +yagEvre(P.yagT, k).toFixed(2)), toz: Y.U.uToz.value.toArray().map(x => +x.toFixed(2)), acik: Y.U.uAcik.value.toArray().map(x => +x.toFixed(2)), s: YAG.s, P: YAG.P },
      super: O.p.super ? { t: +O.p.super.t.toFixed(2), sure: O.p.super.sure } : null, akim: !!P.akimIc, sersem: sersemMi(), hazir: Object.fromEntries(Object.entries(P.hazir).map(([a, v]) => [a, +Math.max(0, v - O.t).toFixed(2)])),
      gereken: gerekenKus(), kolay: P.kolay, ilkSuper: P.ilkSuper, fovEk: P.fovEk || 0, yavas: P.yavasK, tuslar: [...P.tus] }),
  };
}
