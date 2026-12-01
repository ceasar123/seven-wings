// Yedi Kanat v3 · Bölüm 1 Sazlı Göl · Faz 1: açık vadi, serbest uçuş, 6 bölge, 7 Kanat İzi.
// Test: ?test=1 (sabit adım; OYUN.ilerle), ?oto=1 (oto pilot tüyleri sırayla toplar), ?dil=en, ?dokun=1
import * as THREE from 'three';
import { dunyaKur, gunesTakip, gokKur, gokGorselEkle, ortamUret, suKur, glbYukle, tekGeometri, varlikOku, varMi,
  sisBulutu, sisDokusu, Parcacik, SIS_RENK, SIS_TABAN, rastgele, tabanaOturt, yerTutucuSaz, yerTutucuKaya, PERDE } from './dunya.js';
import { BOLGELER, SINIR, KOPRU, SAZ_YOL, yukseklik, zemin, sazlikF, firtinaF, araziKur, bitkiVeSazKur, hucreGuncelle,
  oturt, altDolgu, yuzeyNoktasi, selalePerde, cark, isikSutunu, sazSadele, sirtOlcu } from './vadi.js';
import { Kus, yerTutucuKus } from './kus.js';
import { DENGE, DG, G as GS, eskiDenge } from './denge.js';
import { Pirilti } from './pirilti.js';
import { Gelisim } from './gelisim.js';
import { Sualti } from './sualti.js';
import { Kayit } from './kayit.js';
import { huzmeKur, huzmeGuncelle } from './dunya.js';
import { fantastikKur, fantastikGuncelle } from './fantastik.js';
import { BIYOM, agirlik, karisimRenk, karisimSayi, baskin } from './biyom.js';
import { SisDenizi } from './sisdenizi.js';
import { Ses } from './ses.js';
import { Muzik } from './muzik.js';
import { Ortam } from './ortam.js';
import { Canli } from './canli.js';
import { Boss } from './boss.js';
import { METIN, HATIRA } from './metin.js';
import { Manzara } from './manzara.js';
import { Kapi } from './kapi.js';
import { Pusula, savasAc, SAVAS_HAZIR } from './pusula.js';
import { Savas, ALANLAR, ZAYIF } from './savas.js';
import { Dusman } from './dusman.js';
import { Kol, DUGME } from './kol.js';
import { Kalite } from './kalite.js';
import { Son } from './son.js';
import { Vfx } from './vfx.js';
import { Ayar, Foto } from './ayar.js';
import { Halka } from './halka.js';     // JAM v3: Rüzgâr Yolu (renkli halka zinciri, kuş seçimi kararı)
import { Shift } from './shift.js';     // JAM v2: SHIFT eğitimi (Ankara başta, rüzgâr kafesi, batık ışık)

const Q = new URLSearchParams(location.search);
const OTO = Q.get('oto') === '1', TEST = Q.get('test') === '1';
const DOKUN = Q.get('dokun') === '1' || matchMedia('(pointer: coarse)').matches;
let TEL = Kalite.tel, AZ = DOKUN;     // AZ: telefon yoğunluğu (dokunmatik ya da S8 düşük kademe; test kipinde = DOKUN)
//     // telefon (yatay, kısa ekran) bütçesi; S8: düşük kalite kademesinde de (kalite.js). Test kipinde &kalite yoksa innerHeight < 500 ile aynı
let dil = Q.get('dil') || (() => { try { return localStorage.getItem('yk_dil'); } catch (e) { return null; } })()
  || ((navigator.language || 'tr').toLowerCase().startsWith('tr') ? 'tr' : 'en');
if (!METIN[dil]) dil = 'tr';
const $ = id => document.getElementById(id);
// S8 KOLAY KONTROL (sahip eki K): varsayılan şema üç eylem: SALDIR (J / sol tık / büyük düğme, basılı tut), KAÇ (L / sağ tık), GÜÇ (E: gereken kuşa
// kendiliğinden geçer; taşın yanında konar/kalkar). 'Klasik kontrol' ayarlardan seçilir (kayıt ayar.kontrol). ?test=1 iken yalnız &kolay=1 ile (eski testler klasikte)
let KOLAY = !TEST || Q.get('kolay') === '1';
const M = k => ((Kol.bagli && ((KOLAY && METIN[dil][k + '_kolk']) || METIN[dil][k + '_kol'])) || (KOLAY && METIN[dil][k + '_k']) || METIN[dil][k] || '').replace(/\{k_(\w+)\}/g, (_, b) => Kol.ad(b, dil));     // S8: kol bağlıyken ipucu kol düğmesiyle
const KA = k => Kol.ad(k, dil);     // kol düğme adı (Xbox / PlayStation)
const MP = k => M(k).replace('{pu}', Kol.bagli ? (dil === 'tr' ? `${KA('yukari')} yön tuşuna bas` : `Press D-pad up`) : DOKUN ? (dil === 'tr' ? 'Pusulaya dokun' : 'Tap the compass') : (dil === 'tr' ? 'R tuşuna bas' : 'Press R'));
const gucAd = () => Kol.bagli ? (dil === 'tr' ? `${KA(KOLAY ? 'x' : 'y')} düğmesine` : KA(KOLAY ? 'x' : 'y')) : DOKUN ? (dil === 'tr' ? 'GÜÇ düğmesine' : 'POWER') : (dil === 'tr' ? 'E tuşuna' : 'E');
const MD = k => M(k).replaceAll('{guc}', gucAd());
const degisAd = () => Kol.bagli ? (dil === 'tr' ? `${KA('lb')} düğmesine bas` : `Press ${KA('lb')}`) : DOKUN ? (dil === 'tr' ? 'Sol üstteki kuş resmine dokun' : 'Tap the bird portrait') : (dil === 'tr' ? 'Q tuşuna bas' : 'Press Q');
const degisK = () => Kol.bagli ? KA('lb') : DOKUN ? (dil === 'tr' ? 'kuş resmine dokun' : 'tap the portrait') : 'Q';
const MSH = k => MD(k).replaceAll('{degis}', degisAd()).replaceAll('{degisK}', degisK());     // JAM v2 SHIFT ipuçları
const MDs = m => m.replaceAll('{guc}', gucAd());
// S2 savaş ipuçları: düğme adı cihaza göre
const SV_TUS = { kanat: ['KANAT düğmesine', 'WING', 'J tuşuna', 'J'], gaga: ['GAGA düğmesine', 'PECK', 'K tuşuna', 'K'], takla: ['TAKLA düğmesine', 'FLIP', 'L tuşuna', 'L'] };
const SV_TUS_K = { kanat: ['SALDIR düğmesini', 'ATTACK', 'J tuşunu', 'J'], gaga: ['SALDIR düğmesini', 'ATTACK', 'J tuşunu', 'J'], takla: ['KAÇ düğmesine', 'DODGE', 'L tuşuna', 'L'] };     // S8 kolay: '{kanat} basılı tut' (belirtme hali)
const KOL_SV = { kanat: 'a', gaga: 'x', takla: 'b' }, KOL_SV_K = { kanat: 'a', gaga: 'a', takla: 'b' };
const svAd = a => { if (Kol.bagli) { const d = (KOLAY ? KOL_SV_K : KOL_SV)[a], n = KA(d); return dil === 'tr' ? n + (KOLAY && a !== 'takla' ? ' düğmesini' : ' düğmesine') : n; } return (KOLAY ? SV_TUS_K : SV_TUS)[a][(DOKUN ? 0 : 2) + (dil === 'tr' ? 0 : 1)]; };
const MS = k => MDs(M(k).replace(/\{(kanat|gaga|takla)\}/g, (_, a) => svAd(a))).replaceAll('{degisK}', degisK());     // JAM v3f: savaş ipucunda kuş değiştirme tuşu
savasAc(!TEST || Q.get('savas') === '1');     // S2: savaş eğitimi adımları (zincir 2 ve 4) oyunda açık; ?test=1 iken yalnız &savas=1 ile (eski tohumlu testler sabit kalsın)
const S2DUZEN = TEST && Q.get('s2') === '1';
const S4K = !TEST || Q.get('s4') === '1';     // S4 sahip kontrolü (dönüş, geri dönüş, tüy mıknatısı) oyunda açık; ?test=1 iken yalnız &s4=1 ile
if (!S4K) eskiDenge();
const S6K = !TEST || Q.get('s6') === '1'; if (!S6K) DENGE.savas.s6 = false;     // S6: boss kilidi, yakın belgesel çekim, hüner anları, kapı kilitleri ve tek seferlik olaylar (oyunda açık; ?test=1 iken yalnız &s6=1 ile)     // S4: sahip dengesi (cesaret x2, kalkan, sıyrılma, karşı hamle, yön yardımı) oyunda açık; ?test=1 iken yalnız &s4=1 ile     // S3: &s2=1 ile S2 düzeni (iki eğitim alanı da karga; s2_savas testi)
const S8K = !TEST || Q.get('s8') === '1'; DENGE.bekci.s8 = S8K; DENGE.reis1.yuka = S8K && Q.get('yuka') !== '0';     // S8: pırıltı kolaylığı (P), kalite kademesi, VFX, sürü (oyunda açık; ?test=1 iken yalnız &s8=1 ile)
DENGE.savas.kargaYuka = !TEST || Q.get('s9') === '1';
const TAM_VAR = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);     // JAM: itch iframe 'allowfullscreen' ise true
function tamEkran() { try { const e = document.documentElement, f = document.fullscreenElement || document.webkitFullscreenElement;
  if (f) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else (e.requestFullscreen || e.webkitRequestFullscreen).call(e)?.catch?.(() => {}); } catch (e) { /* yok */ } }
const SHK = !TEST || Q.get('s8') === '1' || Q.get('jam2') === '1';     // JAM v2 SHIFT eğitimi: oyunda açık; test kipinde s8 (usta bot, testçi aracı) ya da jam2 ile
const B2K = Q.get('b2') === '1';     // JAM: Bölüm 2 yarım (P0-P2) olduğu için jam sürümünde kapalı; başlıkta kilitli 'Yakında' kartı. Açmak için ?b2=1 (eski: !TEST || b2=1)     // B2-P0: bölüm seçimi (başlıkta Bölüm 2 düğmesi, bitiş kartında 'Bölüm 2'ye geç'); oyunda açık, ?test=1 iken yalnız &b2=1 ile (eski testler 'Bölüm 2 yakında' görür)
if (B2K) document.body.classList.add('b2sec');     // S9 (B): sıradan karga sürüsü yuka ile (oyunda açık; ?test=1 iken yalnız &s9=1 ile)
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const kis = (v, a, b) => Math.min(b, Math.max(a, v));
const sm = (a, b, x) => { const t = kis((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const UST = V3(0, 1, 0);
const ileri = (yaw, o = V3()) => o.set(Math.sin(yaw), 0, Math.cos(yaw));
const sag = (yaw, o = V3()) => o.set(-Math.cos(yaw), 0, Math.sin(yaw));
if (DOKUN) document.body.classList.add('dokun');
// JAM: yükleme ekranı ilerlemesi (GLTF/doku DefaultLoadingManager üstünden; müzik ilk dokunuşta yüklenir)
{ const yk = { n: 0, top: 0 }, yaz = () => { const el = document.getElementById('yk_dolu'); if (el) el.style.width = Math.min(100, Math.round(100 * yk.n / Math.max(1, yk.top))) + '%'; };
  THREE.DefaultLoadingManager.onStart = (u, n, t) => { yk.n = n; yk.top = t; yaz(); };
  THREE.DefaultLoadingManager.onProgress = (u, n, t) => { yk.n = n; yk.top = t; yaz(); };
  THREE.DefaultLoadingManager.onLoad = () => { const y = document.getElementById('yk_y'); if (y && !window.HAZIR) y.textContent = METIN[dil].hazirlaniyor; }; }
if (TEST) document.body.classList.add('test');

// ---------------- Durum ----------------
const O = {
  asama: 'yukleniyor', t: 0, oyunT: 0, olaylar: [], aktif: 0, suru: [], ankaraVar: false, yavas: 1, yavasBit: 0,
  p: { poz: V3(), yaw: 0, vy: 0, hiz: 0, roll: 0, itme: 0, konma: null, kalkT: -9, dalis: null },
  kam: { poz: V3(0, 20, -480), bak: V3(0, 5, -440), hedefPoz: V3(), hedefBak: V3(), k: 3, fov: 58 },
  takla: null, dagit: 0, tuyler: [], bulunan: 0, ziyaret: new Set(), hedefBolge: 1, sazAdim: 0, altyaziBit: 0,
  ipuclari: [], hatiraBit: 0, sonKonma: null, sersemler: [], taklaHazir: 0, karar: null, konulan: new Set(),
};
// Ç2 K2: bölge başına ana yapı örnek noktaları [x, zeminden yükseklik, z] (görüş perdesi ölçümü)
const ANA_YAPI = {
  safak: [[-72, 22, -400], [80, 20, -395], [-112, 26, -425], [118, 26, -418]],
  sogut: [[-130, 12, -170], [-130, 32, -170], [-130, 48, -170]],
  degirmen: [[-356, 10, 52], [-356, 22, 52], [-400, 22, 72], [-360, 18, 135]],
  sazlik: [[-180, 18, 330], [-236, 12, 318], [-340, 14, 250], [-318, 10, 384]],
  selale: [[6, 30, 440], [6, 50, 446], [-96, 8, 420], [76, 8, 420]],
  firtina: [[300, 12, 304], [300, 30, 304], [330, 6, 230]],
  icgol: [[60, 34, 40], [130, 46, 100], [80, 70, 70]],     // yüzen adalar (zemin su: mutlak yükseklik)
};
const YUVA_TASLARI = new Set(['safak', 'sogut', 'degirmen', 'sazlik', 'selale', 'firtina', 'gizli']);
const olay = (ad, ek) => { O.olaylar.push({ ad, t: +O.t.toFixed(2), ...(ek || {}) }); };

// ---------------- Arayüz ----------------
function metinleriYaz() {
  document.documentElement.lang = dil;
  $('b_baslik').textContent = M('baslik'); $('b_alt').textContent = M('altBaslik');
  $('b_basla').textContent = M('basla'); $('b_ses').textContent = Ses.acik ? M('sesAcik') : M('sesKapali');
  if (B2K) { const b1b = !!(Kayit.veri && Kayit.veri.bolum && Kayit.veri.bolum.b1 && Kayit.veri.bolum.b1.bitti);     // B2-P0 bölüm seçimi
    $('b_basla').textContent = M('b1Sec'); $('b_b2').textContent = M('b2Sec'); $('b_not').textContent = M('b2Not');
    $('b_b2').classList.remove('gizli'); $('b_not').classList.toggle('gizli', b1b); }
  $('b_tr').classList.toggle('secili', dil === 'tr'); $('b_en').classList.toggle('secili', dil === 'en');
  $('b_alt').lang = dil === 'tr' ? 'en' : 'tr';     // JAM: büyük harf dönüşümü TR'de 'WİNGS' yazmasın
  $('b_tema').textContent = M('tema'); $('b_kulak').textContent = M('kulaklik'); $('b_kontrol').textContent = M(DOKUN ? 'kontrolD' : 'kontrolM'); $('b_tam').textContent = M('tamEkran'); $('b_tam').classList.toggle('gizli', !TAM_VAR);     // JAM: tema satırı + tam ekran
  if (!B2K) { $('b_b2').innerHTML = `<span class="b2_ad"></span><span class="b2_kilit"></span>`; $('b_b2').querySelector('.b2_ad').textContent = M('b2Sec'); $('b_b2').querySelector('.b2_kilit').textContent = M('yakinda');
    $('b_b2').classList.remove('gizli'); $('b_b2').classList.add('kilitli'); $('b_b2').disabled = true; $('b_b2').setAttribute('aria-disabled', 'true'); }     // JAM: Bölüm 2 kilitli 'Yakında' kartı
  $('suru').dataset.ip = (DOKUN ? '' : 'Q · ') + M('degisKisa');
  $('cevir_y').textContent = M('cevir');
  $('guc').firstChild.textContent = M('guc') + (DOKUN ? '' : ' (E)'); $('degis').textContent = M('degis') + (DOKUN ? '' : ' (Q)');
  const kt = Kol.bagli ? (KOLAY ? { J: KA('a'), K: KA('a'), L: KA('b'), E: KA('x') } : { J: KA('a'), K: KA('x'), L: KA('b'), E: KA('y') }) : null;     // S8: kol bağlıyken düğme üstünde kol adı
  for (const [id, a, t] of [['kanat', KOLAY ? 'sv_saldir' : 'sv_kanat', 'J'], ['gaga', 'sv_gaga', 'K'], ['takla', KOLAY ? 'sv_kac' : 'sv_takla', 'L']]) $(id).innerHTML = M(a) + (kt ? `<span class="tus">${kt[t]}</span>` : DOKUN ? '' : `<span class="tus">${t}</span>`);
  if (kt) $('guc').firstChild.textContent = M('guc') + ` (${kt.E})`;
  document.body.classList.toggle('kol', Kol.bagli);
  document.body.classList.toggle('kolay', KOLAY);
  $('suru').title = M('degis') + (DOKUN ? '' : ' (Q)');
  konYaz(); gucAdiYaz(); izYaz(); Gelisim.ciz(); $('yuva_not').textContent = M('yuvaNot');
  if (Pusula.c) Pusula.metin();
  if (O.asama === 'bitis') bitisYaz();
}
function konYaz() { $('kon').textContent = (O.p.konma ? M('kalk') : M('kon')) + (DOKUN ? '' : ' (F)'); }
function izYaz() { $('iz_y').textContent = `${M('iz')} ${O.bulunan}/7`; }
function isikHud(fark) {
  const w = Gelisim.W; $('isik_y').textContent = w.yuva + (w.cep ? ' +' + w.cep : '');
  if (fark) { const el = $('isik'); el.classList.remove('parla', 'kayip'); void el.offsetWidth; el.classList.add(fark > 0 ? 'parla' : 'kayip'); }
}
function gucAdiYaz() { const a = O.suru[O.aktif]; $('guc_ad').textContent = O.konHazir ? (O.p.konma ? M('kalk') : M('kon')) : a ? M(a.ad === 'adana' ? 'gucAdana' : 'gucAnkara') : ''; }     // S8 kolay: taşın yanında GÜÇ = KON / KALK
export function kontrolSec(k) { KOLAY = k === 'kolay'; Savas.kolay = KOLAY; if (Kayit.veri) { Kayit.veri.ayar.kontrol = KOLAY ? 'kolay' : 'klasik'; Kayit.yaz(); } metinleriYaz(); olay('kontrol', { sema: KOLAY ? 'kolay' : 'klasik' }); }
window.YK_KONTROL = { sec: kontrolSec, kolay: () => KOLAY };
function altyazi(m, sure = 4) { const el = $('altyazi'); el.textContent = m; el.classList.toggle('gorunur', !!m); O.altyaziBit = m ? O.t + sure : 0; }
function kusKarti() { if (O.p && O.p.poz && O.p.poz.y < 0) return;
  if ((O.degisSay || 0) > 3 && (Halka.aktifYol >= 0 || Savas.aktif() || Boss.dovus())) { olay('kus_kart_atla'); return; }     // JAM v3m: halka zincirinde ve kavgada büyük kuş kartı eylemi örtmesin (v3l k0157; testçiler 'büyük kuş kartı halkayı örtüyor'); portre ve HUD adı zaten değişir
  const a = aktifAd(); yaziEkle('kus', M(a), 1.8, { alt: M(a === 'adana' ? 'gucSatirAdana' : 'gucSatirAnkara') }); }
// JAM v2: kuş değişimi anlık ve hissedilir: FOV dalgası, kısa sarsıntı, ırk renginde kenar ışığı ve tüy halkası, ırka özgü ses, portre animasyonu
const IRK_RENK = { adana: [[0.72, 0.8, 0.92], 'rgba(120,165,215,.5)'], ankara: [[0.86, 0.6, 0.42], 'rgba(214,140,86,.5)'] };
function degisEfekt(ad) {
  O.degisFov = O.t; Savas.sars = { A: 0.05, T: 0.22, t: 0 }; Ses.irkSes(ad, 0.7);
  const r = IRK_RENK[ad] || IRK_RENK.adana, f = $('degis_flas'); f.style.setProperty('--df', r[1]); f.classList.remove('ac'); void f.offsetWidth; f.classList.add('ac');
  const s = document.querySelector('#suru .slot.aktif'); if (s) { s.classList.remove('degisti'); void s.offsetWidth; s.classList.add('degisti'); }
  const k = aktifKus(), m = k.grup.position;
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; P.ekle({ x: m.clone(), v: V3(Math.cos(a) * 5.5, (rnd() - 0.4) * 2, Math.sin(a) * 5.5), omur: 0.7, boy: 0.12, alfa: 0.9, renk: r[0], surt: 2.2 }); }
}
// ---------------- Tek yazı kuyruğu: bölüm kartı, hatıra, kuş adı, kontrol ipucu asla aynı anda görünmez ----------------
// Öncelik: hatıra > bölüm > kuş adı > ipucu. Yüksek öncelikli yazı düşüğü keser; kesilen ipucu kalan süresiyle sıraya döner.
// Bir yazı kapanınca, CSS solma süresi kadar (oyun zamanı) beklenir, sonra sıradaki açılır.
const YAZI_ONC = { hatira: 4, bolum: 3, kus: 2, ipucu: 1 }, YAZI_SON = { hatira: 0.95, bolum: 0.95, kus: 0.45, ipucu: 0.65 };
const YZ = { simdi: null, kuyruk: [], bosT: 0, sira: 0 };
function yaziGoster(it, ac) {
  if (it.tur === 'hatira') { if (ac) { $('hatira_b').textContent = it.b; $('hatira_y').textContent = it.m; } kart('hatira', ac); }
  else if (it.tur === 'bolum') { if (ac) { $('bolum_ad').textContent = it.m; $('bolum_hedef').textContent = it.alt || ''; } kart('bolumkart', ac); }
  else { const el = $(it.tur === 'kus' ? 'kus_kart' : 'altyazi'); if (ac) { el.textContent = it.m; if (it.tur === 'kus' && it.alt) { const s = document.createElement('span'); s.className = 'kk_alt'; s.textContent = it.alt; el.appendChild(s); } } el.classList.toggle('gorunur', ac); }
}
const YAZI_EL = { hatira: 'hatira', bolum: 'bolumkart', kus: 'kus_kart', ipucu: 'altyazi' };
function yaziKapat(geriKoy, hemen) {   // hemen: daha önemli bir yazı geldi, eskisi 0,12 sn'de söner (üst üste binme yok)
  const c = YZ.simdi; if (!c) return; $(YAZI_EL[c.tur]).classList.toggle('kes', !!hemen); yaziGoster(c, false); YZ.simdi = null; $('kus_ad').classList.remove('sonuk');
  YZ.bosT = O.t + (hemen ? 0.15 : YAZI_SON[c.tur]);
  if (geriKoy && c.tur === 'ipucu' && c.bit - O.t > 1.5) { c.sure = c.bit - O.t; YZ.kuyruk.push(c); }
}
function yaziEkle(tur, m, sure, ek = {}) {
  if (tur === 'kus') {                                   // kuş kartı: yalnız son seçilen kuş
    YZ.kuyruk = YZ.kuyruk.filter(x => x.tur !== 'kus');
    if (YZ.simdi && YZ.simdi.tur === 'kus') { YZ.simdi.m = m; YZ.simdi.alt = ek.alt; YZ.simdi.bit = O.t + sure; yaziGoster(YZ.simdi, true); return; }
  }
  const it = { tur, m, sure, pri: YAZI_ONC[tur], sira: YZ.sira++, ...ek };
  if (YZ.simdi && it.pri > YZ.simdi.pri) yaziKapat(true, true);
  YZ.kuyruk.push(it);
}
function ipucuSil(k) { YZ.kuyruk = YZ.kuyruk.filter(x => !(x.tur === 'ipucu' && k.includes(x.k))); if (YZ.simdi && YZ.simdi.tur === 'ipucu' && k.includes(YZ.simdi.k)) yaziKapat(false, true); }     // JAM v3l
function yaziKes(tur) { YZ.kuyruk = YZ.kuyruk.filter(x => x.tur !== tur); if (YZ.simdi && YZ.simdi.tur === tur) yaziKapat(false, true); }
function yaziGuncelle() {
  if (YZ.simdi && O.t >= YZ.simdi.bit) yaziKapat(false);
  if (O.asama === 'bitis') { if (YZ.simdi) yaziKapat(true, true); return; }     // S5: bitiş kartı açıkken başka yazı yok (tek yazı)
  if (YZ.simdi || !YZ.kuyruk.length || O.t < YZ.bosT) return;
  YZ.kuyruk.sort((a, b) => b.pri - a.pri || a.sira - b.sira);
  const it = YZ.kuyruk.shift();
  if (it.tur === 'ipucu' && !it.kalici && O.oyunT >= 29) { YZ.kuyruk = YZ.kuyruk.filter(x => x.tur !== 'ipucu' || x.kalici); return; }   // yazılı kontrol ipucu yalnız ilk 30 sn (boss uyarısı kalıcı)
  if (it.tur === 'kus' && O.p.poz.y < 0) return;
  if ((it.tur === 'hatira' || (it.tur === 'ipucu' && !(it.k && String(it.k).startsWith('sh_')))) && (O.p.poz.y < 0.3 || O.p.dalis)) { YZ.kuyruk.unshift(it); YZ.bosT = O.t + 0.4; return; }     // JAM v2: su altı gösterisini hatıra kartı örtmesin
  if (it.tur === 'ipucu' && it.k === 'degis_ip' && O.degisSay > 0) { olay('ipucu_atla', { m: it.k }); return; }     // JAM v2: kuş zaten değiştirildiyse 'Q ile değiştir' tekrar çıkmaz
  if (it.tur === 'ipucu' && it.k && String(it.k).startsWith('sh_') && !Shift.gecerli(it.k)) { olay('ipucu_atla', { m: it.k }); return; }     // JAM v2: engel geçildiyse eski SHIFT ipucu çıkmaz
  if (it.tur === 'ipucu' && ['boss_q_reis', 'boss_q_golge', 'reis_kas'].includes(it.k) && !Boss.dovus()) { olay('ipucu_atla', { m: it.k }); return; }     // JAM v3l: boss bittiyse eski boss ipucu çıkmaz (t37: 'The Boss is airborne' boss bittikten sonra ekranda)
  if (it.tur === 'ipucu' && it.k === 'k3' && O.bulunan > 0) { olay('ipucu_atla', { m: 'k3' }); return; }     // S4: 'Altın işarete uç' tüy zaten alındıysa yanıltır (mıknatıs ve hızlı dönüşle tüy 6. sn'de alınabiliyor)
  if ((Savas.kesit() || (SAVAS_HAZIR && Boss.dovus()) || Boss.bekci.d() === 'kacis') && it.tur !== 'ipucu') { YZ.kuyruk.unshift(it); YZ.bosT = O.t + 0.5; return; }   // S4: boss dövüşünde de büyük kart (bölüm, kuş adı, hatıra) kavganın üstüne binmez   // S2: savaşta ekranı kaplayan kart (hatıra, bölüm, kuş adı) açılmaz; savaş bitince sırayla gelir
  const sure = it.tur === 'ipucu' && !it.kalici ? Math.min(it.sure, 30 - O.oyunT) : it.sure;
  it.bit = O.t + sure; YZ.simdi = it; $(YAZI_EL[it.tur]).classList.remove('kes'); yaziGoster(it, true);
  $('kus_ad').classList.toggle('sonuk', it.tur === 'kus' || it.tur === 'hatira');   // aynı bilgi ya da büyük yazı: HUD kuş adı geri çekilir
  if (it.tur === 'ipucu' && !it.olay) { it.olay = true; olay('ipucu', { m: it.k }); }
  olay('yazi', { tur: it.tur });
}
function suruHud() {
  const el = $('suru'); el.innerHTML = '';
  for (let i = 0; i < 7; i++) {
    const s = document.createElement('div'); s.className = 'slot'; const k = O.suru[i];
    if (k) { s.classList.add('dolu'); if (i === O.aktif) s.classList.add('aktif'); s.style.backgroundImage = `url(assets/ikon_${k.ad}.jpg)`; s.title = M(k.ad); }
    el.appendChild(s);
  }
  $('degis').classList.toggle('gizli', O.suru.length < 2); gucAdiYaz(); document.body.classList.toggle('suru2', O.suru.length >= 2);     // JAM: kuş değiştir etiketi
  const ka = O.suru[O.aktif]; if (ka) $('kus_ad').textContent = M(ka.ad);
}
const kart = (id, g) => $(id).classList.toggle('gorunur', g);

// ---------------- Dünya ----------------
const d = dunyaKur($('sahne'), DOKUN || Kalite.kademe === 'dusuk');     // S8: düşük kademede telefon gölge haritası ve piksel oranı
d.C.far = 2600; d.C.updateProjectionMatrix(); d.S.add(d.C);
addEventListener('resize', () => { d.R.setSize(innerWidth, innerHeight); Son.boyut(innerWidth, innerHeight); d.C.aspect = innerWidth / innerHeight; d.C.updateProjectionMatrix(); });
gokKur(d); suKur(d); d.su.su.position.set(0, 0, 0);
araziKur(d);
const P = new Parcacik(d, 1400, false), PI = new Parcacik(d, 1300, true);
const rnd = rastgele(99);
const GUN_SICAK = new THREE.Color(0xf2d6ae);
const SIS_DENIZ_RENK = new THREE.Color(0xf2eee6);
const BORAN_RENK = new THREE.Color(0x59606b);
const YV_BUTCE = 1.0;     // S5: 60 sn'lik pencerede kesit dışı yavaş çekim tavanı (sn)     // S5: Boran fırtınası gök/sis tonu
const BW = new Float32Array(BIYOM.length), BK = { sis: new THREE.Color(), t: new THREE.Color(), bos: new THREE.Color(), ilk: false };   // Ç1 bölge ışık karışımı
const carpanlar = [];     // {x,z,r,y0,y1} silindir engeller
const konmalar = [];      // {poz, yaw, ad}
const kamEngel = [];      // kamera çarpışması: büyük yapılar (ray hedefi)
const D = {};             // sahne nesneleri

// S3: sprite listesini tek çizimli billboard dörtgen kümesine çevirir (sprite'lar gizlenir, konum/ölçek/renk her karede onlardan okunur)
function bulutBirlestir(L) {
  const n = L.length, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 12), uv = new Float32Array(n * 8), renk = new Float32Array(n * 12), idx = [];
  for (let i = 0; i < n; i++) { uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); L[i].visible = false; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(renk, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
  const m0 = L[0].material, mat = new THREE.MeshBasicMaterial({ map: m0.map, transparent: true, opacity: m0.opacity, depthWrite: false, fog: false, vertexColors: true });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 5; m.name = 'firtina_tek'; d.S.add(m);
  const sag = V3(), ust = V3();
  m.onBeforeRender = (r, s, cam) => { sag.setFromMatrixColumn(cam.matrixWorld, 0); ust.setFromMatrixColumn(cam.matrixWorld, 1);
    for (let i = 0; i < n; i++) { const sp = L[i], c = sp.position, w = sp.scale.x / 2, h = sp.scale.y / 2, k = sp.material.color;
      for (let j = 0; j < 4; j++) { const sx = j === 0 || j === 3 ? -w : w, sy = j < 2 ? -h : h;
        pos[i * 12 + j * 3] = c.x + sag.x * sx + ust.x * sy; pos[i * 12 + j * 3 + 1] = c.y + sag.y * sx + ust.y * sy; pos[i * 12 + j * 3 + 2] = c.z + sag.z * sx + ust.z * sy;
        renk[i * 12 + j * 3] = k.r; renk[i * 12 + j * 3 + 1] = k.g; renk[i * 12 + j * 3 + 2] = k.b; } }
    g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; };
  return m;
}
function yuvaTasi(src, x, z, yaw, ad, boy = 3.4) {
  const h = yukseklik(x, z), g = oturt(src ? src.clone(true) : new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0x8a8578 })), boy);
  const y = Math.max(h, -0.3) - 0.15; g.position.set(x, y, z); g.rotation.y = yaw;  d.S.add(g); kamEngel.push(g); (D.yuvalar = D.yuvalar || []).push(g);
  const ust = new THREE.Box3().setFromObject(g).max.y;
  konmalar.push({ poz: V3(x, ust + 0.12, z), yaw, ad });
  return g;
}

async function kur() {
  if (!TEST && Kalite.secim === 'oto' && Kalite.kaynak !== 'tespit') { const k = await Kalite.tespit(); Kalite.kademe = k; Kalite.kaynak = 'tespit'; }     // S8: detect-gpu (en çok 1,5 sn; ağ yoksa varsayılan)
  else if (!TEST) Kalite.tespit();
  TEL = Kalite.tel; AZ = DOKUN || Kalite.kademe === 'dusuk'; document.body.dataset.kalite = Kalite.kademe;
  await varlikOku();
  const gokP = varMi('model/gokyuzu.jpg') ? new THREE.TextureLoader().loadAsync('model/gokyuzu.jpg').catch(() => null) : Promise.resolve(null);
  const adlar = ['model/kus_ucan.glb', 'model/ankara.glb', 'model/saz.glb', 'model/kaya.glb', 'model/soegut.glb', 'model/kavak.glb', 'model/nilufer.glb', 'model/cicek.glb', 'model/cimen.glb',
    'model/v3/degirmen.glb', 'model/v3/dev_sogut.glb', 'model/v3/tas_kopru.glb', 'model/v3/selale_kaya.glb', 'model/v3/yuva_tasi.glb', 'model/v3/isikli_tuy.glb',
    'model/v3/gol_bekcisi.glb', 'model/v3/karga_reisi.glb', 'model/v3/sis_baykusu.glb', 'model/karga_lod.glb', 'model/kus_lod.glb', TEL ? 'model/saz_lod.glb' : null];
  // P7 telefon bütçesi: çimen, çiçek ve kavak telefonda yerel sloppy LOD (857 / 849 / 1.142 üçgen; asıl 2.476 / 2.672 / 5.526)
  // S3 telefon bütçesi: söğüt de yerel sloppy LOD (9.524 → 2.899 üçgen; Söğüt kıyısında 3 örnek kadrajda)
  if (TEL) for (const [i, a] of [[8, 'cimen'], [7, 'cicek'], [5, 'kavak'], [4, 'soegut'], ...(SHK ? [[1, 'ankara']] : [])]) if (varMi(`model/${a}_lod.glb`)) adlar[i] = `model/${a}_lod.glb`;
  const [kus, ankara, saz0, kaya, soegut, kavak, nilufer, cicek, cimen, degirmen, devSogut, kopru, selale, yuva, tuy, bekci, reis, baykus, kargaLod, kusLod, sazLod, gokDoku] =
    await Promise.all(adlar.map(a => a ? glbYukle(a) : Promise.resolve(null)).concat([gokP]));
  const saz = sazLod || saz0;      // P6: telefonda (innerHeight < 500) saz 162 üçgenlik yerel LOD (meshopt simplify, masaüstü 2.132)
  if (gokDoku) gokGorselEkle(d, gokDoku);
  ortamUret(d);
  for (const m of [degirmen, devSogut, kopru, yuva, bekci, reis, baykus]) if (m) altDolgu(m, 0.4);
  if (selale) altDolgu(selale, 0.9, 0xb8b0a0);

  // --- Bölge modelleri ---
  // Söğüt Adası: dev söğüt (kökleri suya iner)
  const sog = oturt(devSogut || new THREE.Mesh(new THREE.ConeGeometry(1, 2, 8)), 52, 'y'); sog.position.set(-130, -1.2, -170); sog.rotation.y = 0.6; d.S.add(sog); D.sogut = sog;
  carpanlar.push({ x: -130, z: -170, r: 3.4, y0: -5, y1: 22 });
  // Eski Su Değirmeni + dönen çark
  const deg = oturt(degirmen || new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)), 30); deg.position.set(-356, yukseklik(-356, 52) - 0.6, 52); deg.rotation.y = Math.PI / 2; d.S.add(deg); D.degirmen = deg;
  { const b = new THREE.Box3().setFromObject(deg); D.kutuEngel = [{ x0: b.min.x - 0.8, x1: b.max.x + 0.8, z0: b.min.z - 0.8, z1: b.max.z + 0.8, y1: b.max.y + 0.8 }]; }     // JAM v3k: değirmen kutu engeli (28x30 m, 24,7 m boy; eski silindir r 8,5 / tavan 15: kuş ve kamera çatının içine giriyordu, t31 k0111)     // JAM v3k: değirmen engeli modele göre (28x30 m, 24,7 m boy; eskiden r 8,5 / tavan 15: kuş ve kamera çatının içine giriyordu, t31 k0111); rTepe ile kameraKoni de uygular
  // P4: çark 12 m, 4 çap çubuğu (8 kol, 45 derece dilim)
  const ck = cark(12, 2.6, 4); ck.position.set(-336, 4.8, 46); ck.rotation.y = Math.PI / 2; d.S.add(ck); D.cark = ck;
  // Taş köprü gölde yarı batık
  const kp = oturt(kopru || new THREE.Mesh(new THREE.BoxGeometry(1, 0.3, 0.2)), 46); kp.position.set(KOPRU.x, -6.5, KOPRU.z); kp.rotation.y = -0.5; d.S.add(kp); D.kopru = kp;
  // Şelale: kaya kütlesi + akan perde (gölgelendirici) + arkasında gizli mağara gölü
  const sk = oturt(selale || new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)), 46, 'y'); sk.position.set(-34, -2, 446); sk.rotation.y = Math.PI; d.S.add(sk); D.selale = sk;
  const sk2 = sk.clone(true); sk2.position.set(50, -2, 448); sk2.rotation.y = Math.PI + 0.5; sk2.scale.multiplyScalar(0.8); d.S.add(sk2);
  const perde = selalePerde(d, 24, 58); perde.position.set(6, 27, 433); d.S.add(perde); D.perde = perde;
  const perde2 = selalePerde(d, 20, 50); perde2.position.set(6, 25, 435.5); d.S.add(perde2);
  // gizli göl ışığı
  const gizli = new THREE.Sprite(new THREE.SpriteMaterial({ map: sisDokusu(), color: 0x9fe8ff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
  gizli.position.set(6, 1.5, 492); gizli.scale.set(30, 8, 1); d.S.add(gizli);
  // Fırtına Kıyısı: koyu bulut kümesi (Boran)
  // telefon (kısa ekran): daha az ama daha büyük bulut; uzaktan aynı kütle, daha az çizim çağrısı
  D.firtinaBulut = TEL ? sisBulutu(d, V3(380, 95, 380), V3(130, 25, 100), 24, [95, 170], 0.85, 0x3b4048, 21)
    : sisBulutu(d, V3(380, 95, 380), V3(130, 25, 100), AZ ? 40 : 70, [70, 140], 0.85, 0x3b4048, 21);
  for (const s of D.firtinaBulut) s.material.fog = false;
  // S3 telefon bütçesi: 24 fırtına bulutu sprite'ı (24 çağrı) tek billboard çizimine birleşir; görünüm aynı (kameraya dönük dörtgen, aynı doku ve renk)
  if (TEL) D.firtinaTek = bulutBirlestir(D.firtinaBulut);
  // Sisli Sazlık: alçak sis yumakları
  D.sazSis = sisBulutu(d, V3(-270, 5, 300), V3(120, 4, 110), AZ ? 60 : 110, [18, 40], 0.5, 0xd9dde0, 5);

  // --- Bitki örtüsü ---
  const BM = {}; [['soegut', soegut], ['kavak', kavak], ['nilufer', nilufer], ['cicek', cicek], ['cimen', cimen]].forEach(([a, m]) => { if (m) BM[a] = tabanaOturt(tekGeometri(m)); });
  const sazG = saz ? tekGeometri(saz) : yerTutucuSaz(), kayaG = kaya ? tekGeometri(kaya) : yerTutucuKaya();
  const yasak = [{ x: -130, z: -170, r: 26 }, { x: -350, z: 50, r: 20 }, { x: 0, z: -445, r: 16 }, { x: KOPRU.x, z: KOPRU.z, r: 24 }, { x: 6, z: 470, r: 40 }];
  O.sayac = bitkiVeSazKur(d, BM, sazG, kayaG, AZ ? 0.6 : 1, yasak, TEL);
  for (const h of d.hucreler || []) if (h.im.geometry === kayaG.geo || h.im.name === 'B:soegut' || h.im.name === 'B:kavak') { h.kamEngel = true; h.agac = h.im.name !== 'B:kaya' && h.im.geometry !== kayaG.geo; }     // JAM v3f: ağaç tacı da kamera engeli (testçi: 01:14 ekran yeşil yaprak)
  // JAM v3f: kuş büyük dolgu kayasının içine gömülünce kamera ışını içeriden çıkıyor, ekran düz kaya dokusuyla doluyordu (testçi kareleri 07:08).
  // Boyu 3 m üstündeki kayalar silindir engel: kuş dışarı itilir, kamera da (kameraKoni) içine girmez.
  { const kb = kayaG.geo; kb.computeBoundingBox(); const bx = kb.boundingBox, rx = Math.max(bx.max.x - bx.min.x, bx.max.z - bx.min.z) * 0.5, hy = bx.max.y;
    let n = 0; for (const k of d.kayaListe || []) { if (k.s < 3) continue; const r0 = rx * k.s * 0.9; carpanlar.push({ x: k.x, z: k.z, r: r0, rTepe: r0 * 0.7, yb: k.y, h: hy * k.s, y0: -5, y1: k.y + hy * k.s + 0.6 }); n++; } O.kayaEngel = n; }
  const hBas = (d.hucreler || []).length;
  // --- Fantastik ve antik zenginlik (prosedürel + 2 Tripo modeli) ---
  const fYasak = yasak.concat([{ x: 4, z: -372, r: 5 }, { x: -108, z: -150, r: 6 }, { x: -318, z: 30, r: 6 }, { x: -250, z: 285, r: 6 }, { x: -60, z: 392, r: 6 },
    { x: 268, z: 262, r: 6 }, { x: 236, z: 236, r: 6 }, { x: -336, z: 46, r: 10 }, { x: 6, z: 430, r: 14 }]);
  try { D.fan = await fantastikKur(d, { glbYukle, varMi, dokun: DOKUN, yasak: fYasak });
    carpanlar.push(...D.fan.carpan); O.fantastik = D.fan.sayi; }
  catch (e) { console.warn('fantastik katman kurulamadı', e); }
  for (const h of (d.hucreler || []).slice(hBas)) if (h.golge || h.im.name === 'F:kok') { h.kamEngel = true; if (h.im.name === 'F:kok') h.agac = true; }   // kemer, sütun, güvercinlik, heykel, teras, ada     // JAM v3k: söğüt kök kemerleri de (gölgesiz olduğu için atlanıyordu; t31-t36 pafta_2 02:36 kahverengi ekran)
  // Ç2: sis denizi (İç Göl'ü örter) ve kapı kayaları
  try { SisDenizi.kur(d, { tel: TEL, olay, carpan: carpanlar }); if (SisDenizi.kapi) kamEngel.push(SisDenizi.kapi); } catch (e) { console.warn('sis denizi kurulamadı', e); }

  // --- Konma noktaları: yuva taşları + söğüt dalları + köprü sırtı ---
  yuvaTasi(yuva, 0, -445, 0, 'safak');
  yuvaTasi(yuva, -108, -150, 0.8, 'sogut');
  yuvaTasi(yuva, -318, 30, 1.6, 'degirmen');
  yuvaTasi(yuva, -250, 285, 2.2, 'sazlik');
  yuvaTasi(yuva, -60, 392, 0.4, 'selale');
  yuvaTasi(yuva, 268, 262, 3.6, 'firtina');
  yuvaTasi(yuva, 6, 478, 0, 'gizli', 2.6);
  if (D.fan) konmalar.push(...D.fan.konma);
  kamEngel.push(sog, deg, kp, sk, sk2);
  // telefon bütçesi: büyük tekil modeller (şelale kayaları, fırtına heykeli) uzakta çizilmez; yakın planda aynı
  D.telUzak = TEL ? [[sk, 300], [sk2, 300], ...(D.fan?.heykel ? [[D.fan.heykel, 260]] : [])] : [];
  D.kamHucre = (d.hucreler || []).filter(h => h.kamEngel);
  for (const [dx, dz] of [[6, 4], [-5, 7], [4, -8]]) { const n = yuzeyNoktasi(sog, -130 + dx, -170 + dz); if (n && n.y > 8) konmalar.push({ poz: n.add(V3(0, 0.15, 0)), yaw: Math.atan2(dx, dz), ad: 'dal' }); }
  { const n = yuzeyNoktasi(kp, KOPRU.x, KOPRU.z); if (n) konmalar.push({ poz: n.add(V3(0, 0.15, 0)), yaw: -0.5, ad: 'kopru' }); }

  // --- 7 ışıklı tüy (Kanat İzi). gizli: ana rotadan görünmez ---
  const tuyKonum = [
    { ad: 'safak', p: V3(4, 3.5, -372), gizli: false },
    { ad: 'sogut_kok', p: V3(-131, 1.6, -164), gizli: true },     // söğüt köklerinin arası, sarkan dalların altında
    { ad: 'cark', p: V3(-336, 4.8, 46), gizli: true, kosul: 'cark_gecti' },   // dönen çarkın göbeği: uzaklıkla değil, ilk temiz geçişte alınır
    { ad: 'sazlik_derin', p: V3(-300, 2.2, 345), gizli: true },   // labirentin sonu
    { ad: 'selale_arka', p: V3(6, 3.0, 494), gizli: true },       // perdenin arkasındaki mağara gölü
    { ad: 'kopru_alti', p: V3(KOPRU.x, 1.6, KOPRU.z), gizli: true }, // yarı batık kemerin altı
    { ad: 'firtina', p: V3(236, 6, 236), gizli: false },
  ];
  tuyKonum.forEach((t, i) => {
    t.p.y = Math.max(t.p.y, zemin(t.p.x, t.p.z) + 1.9);   // tüy hiçbir zaman zeminin altında kalmasın (uçarak erişilebilir)
    const g = new THREE.Group(); g.position.copy(t.p); d.S.add(g);
    const m = oturt(tuy ? tuy.clone(true) : new THREE.Mesh(new THREE.ConeGeometry(0.1, 1, 6)), 1.5, 'y'); m.position.y = -0.75;
    m.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.emissive = new THREE.Color(0xffc870); o.material.emissiveIntensity = 1.4; o.material.emissiveMap = o.material.map; o.castShadow = false; } });
    const don = new THREE.Group(); don.add(m); g.add(don);
    const isik = new THREE.Sprite(new THREE.SpriteMaterial({ map: sisDokusu(), color: 0xffd98a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    isik.scale.setScalar(3.2); g.add(isik);
    const sutun = null;   // S1: tüy başına sütun yok; yalnız geçerli pusula hedefinde tek ışık sütunu (pusula.js)
    O.tuyler.push({ i, ad: t.ad, gizli: t.gizli, kosul: t.kosul, g, don, isik, sutun, alindi: false });
  });

  // --- Bölgeleri uzaktan çağıran ince ışık sütunları ---
  // Ç2 (K2 görüş perdesi): her yerden görünen 180 m bölge sütunları kaldırıldı; uzak bölgeyi kapılar ve tüy sütunları çağırır
  D.sutunlar = [];

  // --- Boss siluetleri ve canlılar (P3: iskeletsiz kanat ve balık shader'ları, sürüler) ---
  D.canliArg = { reis, baykus, bekci, kargaLod, kusLod };

  // --- Kuşlar ---
  const adana = new Kus(kus || yerTutucuKus(0x8d97a8), { donus: 0, boy: 2.4 });
  const ank = new Kus(ankara || yerTutucuKus(0xb08a6a), { donus: -Math.PI / 2, boy: 2.4 });
  d.S.add(adana.grup); d.S.add(ank.grup);
  O.suru = [{ ad: 'adana', kus: adana }]; O.ankara = ank;
  ank.grup.position.set(...(SHK ? [-10, 6, -414] : [-262, 6, 302]));     // JAM v2: Ankara ilk 30 sn içinde (Şafak batı kayalığı); eski testlerde Sisli Sazlık
  // başlangıç: Şafak Kıyısı'ndaki yuva taşında
  konKur(konmalar[0], true);

  hizCizgileriKur();
  // P1: huzme, gölge lekesi, pırıltı, cüzdan
  huzmeKur(d, AZ ? 10 : 18);
  for (const h of d.huzme) { const a = rnd() * 6.283, r = 60 + rnd() * 340; h.position.x = Math.cos(a) * r; h.position.z = Math.sin(a) * r; }
  D.golge = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: sisDokusu(), color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false }));
  D.golge.rotation.x = -Math.PI / 2; D.golge.renderOrder = 6; d.S.add(D.golge);
  const ctx = { O, d, D, P, PI, Ses, olay, rnd, V3, sm, kis, zemin, yukseklik, sicrama, sisDokusu, sersemle, konmalar, DOKUN, AZ, isikHud, M, satinSonra };
  ctx.Shift = Shift; Pirilti.kur(ctx); Gelisim.kur(ctx); Sualti.kur(ctx);
  ctx.oturt = oturt; Canli.kur(ctx, D.canliArg); D.canliArg = null;
  if (D.telUzak.length) { if (D.sogut) D.telUzak.push([D.sogut, 300]); D.telUzak.push([D.degirmen, 300], [D.cark, 300], [D.kopru, 300]); if (Canli.reis) D.telUzak.push([Canli.reis.g, 300, true]);
    // S3: değirmen, çark (27 parça), köprü, Reis: 300 m ötesi sisle örtülü
    // S3: yuva taşları (5,8 bin üçgen) ve dev söğüt 280 m ötesinde PERDE sisiyle tamamen örtülü
    for (const y of D.yuvalar || []) D.telUzak.push([y, 280]); for (const t of D.telUzak) if (t[0] === D.sogut) t[1] = 280;
    for (const c of [Canli.bekci, Canli.baykus]) if (c) D.telUzak.push([c.g, 300, true]); }
  ctx.bitis = () => bitis(false);     // S5: Göl Bekçisi kaçınca bölüm sonu kartı
  Object.assign(ctx, { yuvayaDon, uyari: k => yaziEkle('ipucu', MSH(k), 6.5, { k, kalici: true }),
    yuzeyNoktasi, Kayit, isikSutunu: null, muzikGeri: () => Muzik.ses(muzikDuzey()), pilotAktif: () => PILOT.aktif, carkTuy: () => { const t = O.tuyler.find(x => x.kosul === 'cark_gecti'); if (t && !t.alindi) tuyAl(t); } });
  Boss.kur(ctx);
  Object.assign(ctx, { Boss, Canli, Ses, d, yuvaAcik: () => !!Gelisim.acik, yaziAcik: () => !!YZ.simdi, dokun: DOKUN,
    ipucu: k => { yaziEkle('ipucu', MP(k), 5.5, { k, kalici: true, olay: true }); olay('pusula_ipucu', { m: k }); } });
  // S2 savaş çekirdeği: eğitim düşmanı mevcut karga modeli (karga_lod)
  Object.assign(ctx, { Savas, Pusula, Gelisim, Muzik, girdiDon: () => girdi.don, alanTemiz: id => Savas.temiz(id), TEL, varMi, glbYukle, S2: S2DUZEN,
    alanMerkez: id => { const a = ALANLAR.find(x => x.id === id); return a ? V3(...a.merkez) : null; },
    svIpucu: k => { yaziEkle('ipucu', MSH(k).replace(/\{(kanat|gaga|takla)\}/g, (_, a) => svAd(a)), 6, { k, kalici: true }); olay('sv_ipucu', { m: k }); },
    yaziKus: (a, b) => yaziEkle('kus', M(a), 1.8, { alt: M(b) }),     // JAM v3i: güç bitirişi kartı
    // S4: atmaca alanında kuyruktaki ya da açık savaş ipuçları (kanat/gaga vuruşu) silinir; yalnız 'tut' kalır
    svIpucuKes: tut => { const sil = x => x.tur === 'ipucu' && x.k && String(x.k).startsWith('sv_') && x.k !== tut; YZ.kuyruk = YZ.kuyruk.filter(x => !sil(x)); if (YZ.simdi && sil(YZ.simdi)) yaziKapat(false, true); },
    yaziSavas: () => { YZ.kuyruk = YZ.kuyruk.filter(x => !(x.k || '').startsWith('hk_')); if (YZ.simdi && (YZ.simdi.k || '').startsWith('hk_')) yaziKapat(false, true); const c = YZ.simdi; if (c && c.tur !== 'ipucu') { const kalan = c.bit - O.t; yaziKapat(false, true); if (c.tur === 'hatira' && kalan > 1.5) { c.sure = Math.max(3, kalan); YZ.kuyruk.push(c); } olay('yazi_ertele', { tur: c.tur }); } } });
  Savas.kur(ctx, { karga: kargaLod, kus: kusLod });     // S3: martı ve atmaca alanlarına yaklaşınca yüklenir (dusman.js)
  kayitYukle(ctx);
  Savas.kolay = KOLAY;
  Ayar.kur({ O, d, olay, Pusula, Muzik, Ses, Kayit, Kalite, Kol, AYAR, DOKUN, tus, zemin, Vfx, ciz: () => ciz(), dil: () => dil, muzikDuzey: () => muzikDuzey(), kontrolSec, kolayMi: () => KOLAY });     // S8 adım 6
  if (S8K) { Vfx.kur(ctx, { carpan: Kalite.kademe === 'dusuk' ? Kalite.parcacik : DOKUN ? 0.6 : 1 }); ctx.Vfx = Vfx; Savas.vfx = Vfx; }     // S8 adım 4: three.quarks savaş VFX (düşük kademe x0,4; dokunmatikte x0,6)
  if (Kalite.son) await Son.kur(d, Kalite.kademe);     // S8 adım 3: son işleme yalnız orta / yüksek kademede
  d.R.compile(d.S, d.C);
  metinleriYaz(); suruHud();
  O.asama = 'baslik'; olay('hazir');
  window.HAZIR = true; document.body.classList.add('hazir');
  { const y = $('yukleme'); if (y) { y.classList.add('bitti'); setTimeout(() => y.remove(), 900); } }     // JAM: yükleme ekranı söner
  if (OTO) basla(true);
}

// ---------------- Kayıt: yükleme ve kaynak ----------------
function kayitYukle(ctx) {
  const v = Kayit.yukle(); Gelisim.yukle(v);
  if (!TEST || Q.get('kayit') === '1') { if (!(TEST && Q.get('kolay'))) KOLAY = (v.ayar.kontrol || 'kolay') !== 'klasik'; }     // S8: kontrol şeması kayıtta (varsayılan kolay)
  const b = v.bolum.b1, sure0 = b.sure | 0; O.sure0 = sure0; O.bitisSure = b.bitisSure || 0; Boss.yukle(b.boss);
  for (const k of b.konma || []) O.konulan.add(k);
  O.ilkOyun = Kayit.yeni; Savas.yukle(b.savas, b.svTip); Pusula.kur(ctx, b);
  if (S4K && (b.suru || []).includes('ankara') && !O.ankaraVar) { O.ankaraVar = true; O.suru.push({ ad: 'ankara', kus: O.ankara }); O.ankara.grup.position.copy(O.p.poz); olay('ankara_kayit'); }     // S5: kayıtta sürüdeki Ankara yenileyince sürüde kalır (eskiden sazlıkta yeniden beklerdi)
  // Ç3 manzara anları ve tek seferlik olaylar: oyunda açık; ?test=1 iken yalnız &manzara=1 ile (eski kare testleri sabit kalsın)
  Manzara.kur({ olay, Kayit, Ses, Canli, durakAdi: a => yaziEkle('ipucu', M('mz_' + a), 2, { k: 'manzara', kalici: true }) },
    { acik: !TEST || Q.get('manzara') === '1', gorulen: b.manzara, tekOlay: b.tekOlay });
  b.iz.forEach((a, i) => { const t = O.tuyler[i]; if (a && t) { t.alindi = true; t.g.visible = false; if (t.sutun) t.sutun.visible = false; O.bulunan++; } });
  for (const z of b.ziyaret) O.ziyaret.add(z);
  const ty = konmalar.find(n => n.ad === b.sonYuva); if (ty && ty !== konmalar[0]) konKur(ty, true);
  SisDenizi.yukle(Boss.durumlar());
  Kapi.kur(Object.assign({}, ctx, { tek: Manzara.tek, SisDenizi, O, d, P, PI, rnd, olay, Ses, Kayit, Boss, yukseklik, ipucu: k => yaziEkle('ipucu', MD(k), 6, { k, kalici: true }) }), S6K);     // S6: Ç3 kapı kilitleri ve tek seferlik olaylar (tek kümesi Manzara ile ortak: kayıt tekOlay)
  if (SHK && !O.ankaraVar && ((b.gorev | 0) >= 2 || O.bulunan > 0)) { O.ankaraVar = true; O.suru.push({ ad: 'ankara', kus: O.ankara }); O.ankara.grup.position.copy(O.p.poz); olay('ankara_kayit', { goc: 1 }); }     // JAM v2: eski kayıt (Ankara sazlıkta beklerken bırakılmış) yeni akışta takılmasın
  Shift.kur(Object.assign({}, ctx, { tek: Manzara.tek, Kayit, Gelisim, Muzik, P, PI, Ses, olay, AZ, sisDokusu, aktifAd: () => aktifAd(),
    ipucu: (k, s) => { yaziEkle('ipucu', MSH(k), s || 6.5, { k, kalici: true }); O.ipuclari = []; YZ.kuyruk = YZ.kuyruk.filter(x => x.tur !== 'ipucu' || x.kalici); if (YZ.simdi && YZ.simdi.tur === 'ipucu' && !YZ.simdi.kalici) yaziKapat(false, true); },
    kolay: () => KOLAY, basari: (k, kus) => { yaziEkle('kus', M(kus), 2.6, { alt: M(k) }); O.yavas = 0.4; O.yavasBit = O.t + 0.45; Savas.sars = { A: 0.07, T: 0.35, t: 0 }; } }), SHK);
  O.shk = SHK;
  // JAM v3 Rüzgâr Yolu: iki uzun uçuş bacağında renkli halka zinciri (mavi = Adana, amber = Ankara). İkinci yol daha sıkı süreli (zorluk eğrisi).
  O.yildiz = new Set();
  Halka.kur({ O, d, P, PI, Ses, Muzik, Gelisim, olay, M, aktifAd: () => aktifAd(),
    ipucu: (k, s) => yaziEkle('ipucu', MSH(k), s || 6.5, { k, kalici: true }),
    basari: (k, b) => { yaziEkle('kus', M(b), 2.6, { alt: M(k) }); Savas.sars = { A: 0.05, T: 0.3, t: 0 }; },
    yildiz: ad => { if (!O.yildiz.has(ad)) { O.yildiz.add(ad); olay('yildiz', { yildiz: ad, n: O.yildiz.size }); } } }, true, [
    { id: 'sogut', sure: 12, n: [[-128, 19, -140, 'adana'], [-154, 21, -117, 'ankara'], [-180, 17, -95, 'adana'], [-206, 22, -72, 'ankara'], [-232, 18, -49, 'adana'], [-258, 20, -27, 'ankara']] },
    // JAM v3f: ikinci yol Kapı E rüzgâr boğazının hemen iç tarafında başlar ve Fırtına yuva taşına uzanır (kapı açılınca oyuncunun zaten uçtuğu hat; önceki konum kapı açıldıktan sonra arkada kalıyordu)
    { id: 'firtina', sure: 9, kosul: () => Kapi.durum().E !== false, n: [[0.10, 6, 'ankara'], [0.24, 10, 'adana'], [0.38, 7, 'ankara'], [0.52, 11, 'adana'], [0.66, 8, 'adana'], [0.80, 10, 'ankara']].map(([t, h, kus]) => { const x = 150 + 118 * t, z = 368 - 106 * t; return [x, Math.max(14, zemin(x, z) + h), z, kus]; }) },
    // JAM v3l: üçüncü yol değirmen → şelale transitinde (v3k2 kaydında Reis sonrası 55 sn olaysız uçuş; t37 05:00-06:19). Yalnız Reis perde 2 bittikten sonra görünür
    { id: 'selale', sure: 10, kosul: () => (Boss.kayit({}).reis | 0) >= 2, n: [[-300, 126, 'adana'], [-265, 166, 'ankara'], [-231, 210, 'ankara'], [-197, 243, 'adana'], [-161, 282, 'ankara'], [-127, 312, 'adana']].map(([x, z, kus]) => [x, Math.max(13, zemin(x, z) + 9), z, kus]) },
  ]);
  Kayit.baglan(k => { const w = Gelisim.W, G2 = Gelisim.durum().gelisim, kb = k.bolum.b1;
    k.isik = w.yuva; k.cep = w.cep; k.toplam = w.toplam; k.gelisim = G2;
    kb.iz = O.tuyler.map(t => t.alindi ? 1 : 0); kb.ziyaret = [...O.ziyaret].filter(z => BOLGELER.some(b2 => b2.ad === z));
    kb.boss = Boss.kayit(kb.boss); kb.sonYuva = O.sonYuva || kb.sonYuva; kb.suru = O.suru.map(s => s.ad); kb.sure = Math.round(sure0 + O.oyunT);
    kb.manzara = Manzara.liste(); kb.tekOlay = Manzara.tekListe();
    if (!kb.konma.includes(O.sonYuva) && O.sonYuva) kb.konma.push(O.sonYuva);
    for (const k2 of O.konulan) if (!kb.konma.includes(k2)) kb.konma.push(k2);
    kb.gorev = Pusula.kayitAdim(); kb.savas = Savas.liste(); kb.svTip = Savas.tipListe(); kb.bitti = O.bitti || O.bittiKayit ? 1 : 0; kb.gizliSon = O.gizliSon ? 1 : 0;
    if (O.bitti && !kb.bitisSure) kb.bitisSure = O.bitisSure; });
  O.bittiKayit = !!b.bitti; O.gizliSon = !!b.gizliSon;     // S5: bölüm bittiyse yenileyince bitiş durumu korunur (fırtına dağılmış, kart yeniden)
  if (O.bittiKayit) { O.durulBas = -99; O.gunKademe = Math.max(O.gunKademe || 0, 2); }
  if (Kayit.bozuktu) olay('kayit_bozuk');
  if (Kayit.gocDolan) olay('kayit_goc', { dal: Kayit.gocDolan });
  if (Kayit.gocAyar) olay('kayit_goc_ayar', { alan: Kayit.gocAyar });
  if (Kayit.gocB2) olay('kayit_goc_b2', Kayit.gocB2);     // B2-P0: Bursa/Edremit dalları ve bolum.b2 eklendi (B1 ilerlemesi aynen)
  { const a = v.ayar; AYAR.has = +a.has || 1; AYAR.yTers = !!a.yTers; Ses.duzeyAyar(a); }     // S8: ayarlar kayıttan
  olay('kayit_yuklendi', { yeni: Kayit.yeni, isik: v.isik });
}
function satinSonra(k) {
  const a = aktifKus(); a.hedef(5, 1.1, 0); setTimeout(() => { if (O.p.konma) a.hedef(0, 0, 1); }, 450);
  Ses.cal('irk_degis', 0.6); Kayit.yaz();
}

// ---------------- Hız çizgileri (kameraya bağlı çizgi parçaları) ----------------
function hizCizgileriKur() {
  const N = 70, pos = new Float32Array(N * 6), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  m.frustumCulled = false; m.renderOrder = 20; d.C.add(m);
  D.hiz = { m, pos, N, s: Array.from({ length: N }, () => ({ a: rnd() * 6.283, r: 0.9 + rnd() * 2.6, z: -2 - rnd() * 14 })) };
}
function hizCizgileriGuncelle(dt, h) {
  const H = D.hiz; if (!H) return;
  const hh = 0.5 * sm(0.5, 1, h);
  H.m.material.opacity = 0.32 * hh; H.m.visible = hh > 0.02;
  $('hizkat').style.opacity = (hh * 0.9).toFixed(3);
  if (!H.m.visible) return;
  const v = 30 + 50 * h;
  H.s.forEach((q, i) => {
    q.z += v * dt; if (q.z > 0) { q.z = -14 - rnd() * 4; q.a = rnd() * 6.283; q.r = 0.9 + rnd() * 2.6; }
    const x = Math.cos(q.a) * q.r, y = Math.sin(q.a) * q.r * 0.6, L = 0.8 + 2.2 * h;
    H.pos.set([x, y, q.z, x, y, q.z - L], i * 6);
  });
  H.m.geometry.attributes.position.needsUpdate = true;
}

// ---------------- Akış ----------------
function basla(otomatik = false) {
  if (O.asama !== 'baslik') return;
  document.activeElement?.blur?.();
  Ses.baslat(); Ses.ruzgarBaslat();
  if (DOKUN && !otomatik) {
    try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch (e) { /* yok */ }
    try { screen.orientation?.lock?.('landscape').catch(() => {}); } catch (e) { /* yok */ }
  }
  kart('baslik', false); kart('hud', true); olay('basla'); aktifKus().grup.visible = true;
  Muzik.kur(Ses.ctx, Ses.muzikBus || Ses.ana); Muzik.ses(muzikDuzey()); Muzik.durum('kesif_sakin'); MZ.i = O.olaylar.length;   // uyarlanır müzik (eski tek döngü kapalı)
  Ortam.kur(Ses.ctx, Ses.ana, Muzik.cikis);     // S7: bölge ortam sesleri (prosedürel, müzikten ~10 dB alçak)
  if (Ortam.bus && Ses.ortamBus) { try { Ortam.bus.disconnect(Ses.ana); Ortam.bus.connect(Ses.ortamBus); } catch (e) { /* eski yol kalır */ } }     // S8: ortam düzeyi ayarı (ortam.js'e dokunulmadı; varsayılan 1)     // S7: bölge ortam sesleri (prosedürel, müzikten ~10 dB alçak)
  O.asama = 'ucus'; O.oyunT = 0;
  if (O.bittiKayit) { O.bitisGoster = 1.2; olay('bitis_kayit'); }     // S5: bölüm bitmiş kayıt: kart 1,2 sn sonra yeniden açılır
  yaziEkle('bolum', M('bolum'), 3.2, { alt: M('bolumTema') });     // JAM v2: 4,5 → 3,2 sn kusKarti();
  // yalnız ilk 30 sn: kısa kontrol ipuçları
  // S1: 5. sn 'Altın işarete uç' (yalnız ilk oyunda; pusula 2. sn'de açılır)
  // kuyrukta bölüm kartı (4 sn) ve kuş adından hemen sonra, kontrol ipucundan önce açılır (yaklaşık 5-7. sn)
  O.ipuclari = [...(O.ilkOyun ? [[0.5, 'k3', 6]] : []), [1.0, DOKUN ? 'k1d' : 'k1', 6.5], [8, DOKUN ? 'k2d' : 'k2', 6.5], [15, DOKUN ? 'k_don_d' : 'k_don', 6.5]];     // S4: arkana bak / geri dön
  O.kam.k = 2;
}

// ---------------- Girdi ----------------
const tus = {};
const girdi = { ileri: 0, don: 0, dikey: 0, guc: false, degis: false, kon: false };
addEventListener('keydown', e => {
  if (e.repeat) return; tus[e.code] = true;
  if (e.code === 'Space') e.preventDefault();
  if (e.code === 'KeyE') girdi.guc = true;
  if (e.code === 'KeyQ') girdi.degis = true;
  if (e.code === 'KeyP') fotoTus();     // S8 fotoğraf modu (adım 6)
  if (e.code === 'KeyF') girdi.kon = true;
  if (e.code === 'KeyR' && !Pusula.harita) Pusula.ruzgar();
  if (e.code === 'KeyJ') { if (KOLAY) Savas.saldirBas(); else Savas.girdi('kanat'); }
  if (e.code === 'KeyK') Savas.girdi('gaga');
  if (e.code === 'KeyL') Savas.girdi('takla');
  if (e.code === 'Tab') { e.preventDefault(); Savas.kilitDegis(); }
  if (e.code === 'KeyM' || (e.code === 'Escape' && Pusula.harita)) Pusula.haritaAc(e.code === 'Escape' ? false : undefined);
  if (e.code === 'Enter' && O.asama === 'baslik') basla();
  if ((e.code === 'Enter' || e.code === 'Escape') && O.asama === 'bitis') { e.preventDefault(); bitisKapat(); }
});
addEventListener('keyup', e => { tus[e.code] = false; if (e.code === 'KeyJ') { if (KOLAY) Savas.saldirBirak(); else Savas.kanatBirak(); } });
// S3: bitirme kesiti herhangi bir tuşla kesilir (girdi kaybolmaz)
addEventListener('keydown', e => { if (Savas.kesitAktif && Savas.kesitAktif() && !e.repeat && e.code !== 'KeyJ' && e.code !== 'KeyK' && e.code !== 'KeyL') Savas.kesitAtla('tus'); }, true);
// S6: hüner anı hareket ve saldırı dışındaki her tuşla atlanır (kontrol zaten kilitli değil)
const HAREKET = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyC', 'KeyJ', 'KeyK', 'KeyL', 'KeyE']);
addEventListener('keydown', e => { if (Savas.hn && !e.repeat && !HAREKET.has(e.code)) Savas.hunerAtla('tus'); }, true);
const cubuk = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, dikeyD = { y: 0, a: 0 };
function cubukKur() {
  const alan = $('cubuk'), top = $('cubuk_top');
  alan.addEventListener('pointerdown', e => { cubuk.id = e.pointerId; cubuk.ox = e.clientX; cubuk.oy = e.clientY; alan.setPointerCapture(e.pointerId); e.preventDefault(); });
  alan.addEventListener('pointermove', e => {
    if (e.pointerId !== cubuk.id) return;
    const r = 52; let dx = (e.clientX - cubuk.ox) / r, dy = (e.clientY - cubuk.oy) / r; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    cubuk.x = -dx; cubuk.y = -dy; top.style.transform = `translate(${dx * r}px,${dy * r}px)`;
  });
  const bit = e => { if (e.pointerId !== cubuk.id) return; cubuk.id = null; cubuk.x = cubuk.y = 0; top.style.transform = ''; };
  alan.addEventListener('pointerup', bit); alan.addEventListener('pointercancel', bit);
  const basili = (id, v) => { const el = $(id);
    el.addEventListener('pointerdown', e => { dikeyD.y = v; e.preventDefault(); e.stopPropagation(); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, () => { if (dikeyD.y === v) dikeyD.y = 0; }); };
  basili('yuksel', 1); basili('alcal', -1);
  $('guc').addEventListener('pointerdown', e => { girdi.guc = true; e.preventDefault(); e.stopPropagation(); });
  $('degis').addEventListener('pointerdown', e => { girdi.degis = true; e.preventDefault(); e.stopPropagation(); });
  // S2: kuş değiş sol üstteki portreye dokunarak (DEĞİŞ düğmesi kalktı); savaş düğmeleri sağ alt yayda
  $('suru').addEventListener('pointerdown', e => { girdi.degis = true; e.preventDefault(); e.stopPropagation(); });     // JAM: tek kuşta da dokunuş geri bildirim verir (kusDegis)
  for (const id of ['kanat', 'gaga', 'takla']) $(id).addEventListener('pointerdown', e => { if (id === 'kanat' && KOLAY) Savas.saldirBas(); else Savas.girdi(id); e.preventDefault(); e.stopPropagation(); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('kanat').addEventListener(ev, () => { if (KOLAY) Savas.saldirBirak(); else Savas.kanatBirak(); });     // S3: KANAT basılı tutma = gösteri; S8 kolay: basılı SALDIR kombo akışı
  for (const id of ['yuksel', 'alcal', 'kon', 'guc', 'cubuk']) $(id).addEventListener('pointerdown', () => { if (Savas.kesitAktif()) Savas.kesitAtla('dokun'); }, true);
  // masaüstü: sol tık kanat, sağ tık gaga; dokunmatik: düşmana dokun = hedef değiş
  const sahne = $('sahne');
  // S4 sahip: sahnede sürükleme = kamera yörüngesi (masaüstü fare, telefonda boş alanda tek parmak). Kısa dokunuş/tık eskisi gibi.
  const SR = { id: null, x: 0, y: 0, y0: 0, p0: 0, oldu: false };
  // yörünge: belge düzeyinde (yazı kartları, bölüm kartı gibi düğme olmayan HUD öğeleri üstünde de kaydırma çalışsın); düğme, çubuk, menü hariç
  const ETKILESIM = '#dugmeler, #cubuk, #pusula, #harita_dug, #harita, #yuva, #suru, button, #baslik';
  document.addEventListener('pointerdown', e => { if (O.asama !== 'ucus' || Gelisim.acik || Pusula.harita || (e.target.closest && e.target.closest(ETKILESIM))) return;
    if (SR.id === null) { SR.id = e.pointerId; SR.x = e.clientX; SR.y = e.clientY; SR.y0 = ORB.yaw; SR.p0 = ORB.pitch; SR.oldu = false; } }, true);
  document.addEventListener('pointermove', e => { if (e.pointerId !== SR.id) return; const dx = e.clientX - SR.x, dy = e.clientY - SR.y;
    if (!SR.oldu && Math.hypot(dx, dy) > 10) { SR.oldu = true; ORB.surukle = true; olay('yorunge', { kaynak: e.pointerType }); }
    if (SR.oldu) { ORB.yaw = SR.y0 - dx * 0.009 * AYAR.has; ORB.pitch = kis(SR.p0 + dy * 0.004 * AYAR.has * (AYAR.yTers ? -1 : 1), -0.35, 0.9); } }, true);
  const srBit = e => { if (e.pointerId !== SR.id) return; SR.id = null; if (SR.oldu) { ORB.surukle = false; ORB.yaw = Math.atan2(Math.sin(ORB.yaw), Math.cos(ORB.yaw)); olay('yorunge_birak'); } };
  document.addEventListener('pointerup', srBit, true); document.addEventListener('pointercancel', srBit, true);
  sahne.addEventListener('pointerdown', e => { if (O.asama !== 'ucus') return;
    if (e.pointerType === 'touch' || DOKUN) { Savas.dokun(e.clientX, e.clientY); return; }
    if (e.button === 0) { if (KOLAY) Savas.saldirBas(); else Savas.girdi('kanat'); } else if (e.button === 2) Savas.girdi(KOLAY ? 'takla' : 'gaga'); });     // S8 kolay: sağ tık KAÇ
  sahne.addEventListener('pointerup', e => { if (e.button === 0 && !(e.pointerType === 'touch' || DOKUN)) { if (KOLAY) Savas.saldirBirak(); else Savas.kanatBirak(); } });
  sahne.addEventListener('contextmenu', e => e.preventDefault());
  $('kon').addEventListener('pointerdown', e => { girdi.kon = true; e.preventDefault(); e.stopPropagation(); });
  $('pusula').addEventListener('pointerdown', e => { Pusula.ruzgar(); e.preventDefault(); e.stopPropagation(); });
  $('harita_dug').addEventListener('pointerdown', e => { Pusula.haritaAc(true); e.preventDefault(); e.stopPropagation(); });
  $('harita').addEventListener('pointerdown', e => { Pusula.haritaAc(false); e.preventDefault(); e.stopPropagation(); });
}
function okuGirdi() {
  const ilr = (tus.KeyW || tus.ArrowUp ? 1 : 0) - (tus.KeyS || tus.ArrowDown ? 1 : 0);
  const don = (tus.KeyA || tus.ArrowLeft ? 1 : 0) - (tus.KeyD || tus.ArrowRight ? 1 : 0);
  const dk = (tus.Space ? 1 : 0) - (tus.ShiftLeft || tus.ShiftRight || tus.KeyC ? 1 : 0);
  girdi.ileri = kis(ilr + cubuk.y + Kol.ileri, -1, 1); girdi.don = kis(don + cubuk.x + Kol.don, -1, 1); girdi.dikey = kis(dk + dikeyD.y + Kol.dikey, -1, 1);     // S8: oyun kolu (sol çubuk, RT/LT)
}

// ---------------- S8 oyun kolu: düğme → mevcut eylem ----------------
function kolBas(i, bas) {
  if (!bas) { if (i === DUGME.a) { if (KOLAY) Savas.saldirBirak(); else Savas.kanatBirak(); } return; }
  olay('kol', { d: i });
  if (window.YK_FOTO && window.YK_FOTO.acik) { window.YK_FOTO.kol(i); return; }
  if (window.YK_AYAR && window.YK_AYAR.acik) { window.YK_AYAR.kol(i); return; }
  if (i === DUGME.start) { if (O.asama === 'baslik') basla(); else if (O.asama === 'bitis') bitisKapat(); else if (window.YK_AYAR) window.YK_AYAR.ac(); else Pusula.haritaAc(); return; }
  if (O.asama === 'baslik' && i === DUGME.a) { basla(); return; }
  if (O.asama === 'bitis' && i === DUGME.a) { bitisKapat(); return; }
  if (Pusula.harita) { if (i === DUGME.b || i === DUGME.back) Pusula.haritaAc(false); return; }
  if (Savas.kesitAktif && Savas.kesitAktif() && i !== DUGME.a && i !== DUGME.b && i !== DUGME.x) Savas.kesitAtla('kol');
  if (Savas.hn && (i === DUGME.start || i === DUGME.back)) Savas.hunerAtla('kol');
  if (i === DUGME.back) { Pusula.haritaAc(); return; }
  if (i === DUGME.yukari) { Pusula.ruzgar(); return; }
  if (i === DUGME.rb) { Savas.kilitDegis(); return; }
  if (i === DUGME.lb) { girdi.degis = true; return; }
  if (KOLAY) {
    if (i === DUGME.a) Savas.saldirBas(); else if (i === DUGME.b) Savas.girdi('takla'); else if (i === DUGME.x || i === DUGME.y) girdi.guc = true;
    else if (i === DUGME.asagi) girdi.guc = true;
  } else {
    if (i === DUGME.a) Savas.girdi('kanat'); else if (i === DUGME.x) Savas.girdi('gaga'); else if (i === DUGME.b) Savas.girdi('takla'); else if (i === DUGME.y) girdi.guc = true;
    else if (i === DUGME.asagi) girdi.kon = true;
  }
}
Kol.kur({ kolBas: (i, b) => { if (window.HAZIR) kolBas(i, b); }, kolDegisti: b => { if (!window.HAZIR) return; olay('kol_bagli', { b, tur: Kol.tur }); metinleriYaz(); } });
// ---------------- Oto pilot (test ve ?oto=1) ----------------
const PILOT = { hedefler: [], aktif: false };
function tuyRotasi(i) {
  const t = O.tuyler[i].g.position, L = [];
  if (O.tuyler[i].ad === 'selale_arka') L.push(V3(6, 10, 395), V3(6, 6, 425), V3(6, 4, 452));
  if (O.tuyler[i].ad === 'sazlik_derin') { L.push(V3(SAZ_YOL[0].x, 4, SAZ_YOL[0].z)); for (const p of SAZ_YOL.slice(1)) L.push(V3(p.x, 3.5, p.z)); }
  if (O.tuyler[i].ad === 'cark') L.push(V3(-318, 7, 44), V3(-354, 7, 44));   // kolların arasından geç (çarpışırsa yeniden dener)
  if (O.tuyler[i].ad === 'sogut_kok') L.push(V3(-112, 3, -150));
  if (O.tuyler[i].ad === 'kopru_alti') L.push(V3(KOPRU.x + 16, 3, KOPRU.z + 9));
  L.push(t.clone()); return L;
}
function pilot() {
  const p = O.p, h = PILOT.hedefler[0];
  if (!h) { girdi.ileri = -0.6; girdi.don = 0; girdi.dikey = 0; return; }
  const dx = h.x - p.poz.x, dz = h.z - p.poz.z, yat = Math.hypot(dx, dz);
  if (yat < (PILOT.hedefler.length > 1 ? 5 : 1.6) && Math.abs(h.y - p.poz.y) < 3.5) { PILOT.hedefler.shift(); return; }
  let fark = Math.atan2(dx, dz) - p.yaw; fark = Math.atan2(Math.sin(fark), Math.cos(fark));
  girdi.don = kis(fark * 2.5, -1, 1);
  const tirman = yat > 60 ? Math.max(h.y, 22) : h.y;  // uzun yolda yüksekte uç
  girdi.dikey = kis((tirman - p.poz.y) * 0.5, -1, 1);
  girdi.ileri = Math.abs(fark) > 1.2 ? -0.3 : (yat > 40 ? 1 : yat > 10 ? 0.5 : 0.15);
}

// ---------------- Uçuş ----------------
const HIZ = { suzul: 9, ileri: 15, max: 30 };
// S4 sahip (kontrol): dönüş kazançları (rad/sn), çift geri basış aralığı, yarım takla süresi
const DONUS = { taban: 3.1, hizKes: 0.6, asili: 3.6, ciftAra: 0.35, geriSure: 0.42 };
const GD = { t: -9, son: false };
function geriDonBas() {
  const p = O.p; p.geriDon = { t: 0, y0: p.yaw, yon: (girdi.don || 1) > 0 ? 1 : -1 }; olay('geri_don', { yaw: +p.yaw.toFixed(2) }); Ses.cal('kanat', 0.8); Ses.cal('kanat', 0.6, 0.12);
}
function geriDonGuncelle(dt, k) {     // yarım takla (immelmann benzeri): yaw 180° döner, kuş yan yatar, hız korunur
  const p = O.p, G = p.geriDon; G.t += dt; const u = Math.min(1, G.t / DONUS.geriSure), e = u * u * (3 - 2 * u);
  p.yaw = G.y0 + G.yon * Math.PI * e; p.roll = -G.yon * Math.sin(u * Math.PI) * 1.1; p.vy = Math.max(p.vy, 2.5 * Math.sin(u * Math.PI));
  k.takla.rotation.z = G.yon * Math.sin(u * Math.PI) * 0.5;
  if (u >= 1) { k.takla.rotation.z = 0; p.geriDon = null; olay('geri_don_bitti', { yaw: +p.yaw.toFixed(2) }); }
}
const ONCEKI = V3();
function ucusGuncelle(dt) {
  const p = O.p, k = aktifKus();
  HIZ.ileri = DG('seyir', 'or_hiz'); HIZ.max = DG('azami', 'or_hiz');
  if (PILOT.aktif) pilot(); else okuGirdi();
  const sersem = p.sersem > O.t;
  // S4 sahip: hızlı geri dönüş: geri (S / ↓ / çubuk geri) 0,35 sn içinde iki kez: kuş yarım taklayla 180° döner
  if (S4K && !PILOT.aktif) { const g = girdi.ileri < -0.6; if (g && !GD.son) { if (O.t - GD.t < DONUS.ciftAra && !sersem && !p.konma && !p.dalis && !Savas.kilitli() && !p.geriDon) geriDonBas(); GD.t = O.t; } GD.son = g; }
  if (sersem) { girdi.ileri = 0; girdi.don = 0; girdi.dikey = 0; girdi.guc = girdi.degis = girdi.kon = false; }
  if ((girdi.guc || girdi.degis || girdi.kon) && Manzara.atla()) girdi.guc = girdi.kon = false;     // JAM v2: Q manzarayı atlar ama kuş değişimi yutulmaz (öğretim anında Q kaybolmasın)   // Ç3: manzara anı herhangi bir düğmeyle atlanır
  if (girdi.degis) { girdi.degis = false; kusDegis(); }
  if (girdi.guc) { girdi.guc = false; if (KOLAY) gucAkilli(); else gucKullan(); }
  if (girdi.kon) { girdi.kon = false; if (p.konma) kalk(); else { const n = yakinKonma(); if (n) konBasla(n); } }
  if (p.konma) { konmaGuncelle(dt); return; }
  if (p.dalis) { dalisGuncelle(dt); return; }
  // S2: savaş hamleleri (tampon, kombo, gaga atılımı, takla kaçışı); kilitliyken dönüş girdisi hedef çevresinde çember uçuşu
  Savas.oyuncuGuncelle(dt);
  if (!sersem) { ONCEKI.copy(p.poz);
    if (Savas.kilitHareket(dt, girdi, k)) { carpisma(p); Boss.carpisma(p, ONCEKI); Savas.animasyon(k); Savas.kamera(O.kam, p);
      Manzara.guncelle(dt, p, true); Manzara.kamera(O.kam, p); ortak(dt); return; } }

  // hız: ileri basılı tutulunca kademeli hızlanma; bırakınca süzülme; geri: yavaşla ve havada asılı kal
  if (girdi.ileri > 0.05) { p.basili = (p.basili || 0) + dt; } else p.basili = 0;
  // nefes: seyir hızının üstü nefes harcar; boşalınca seyre iner, dolana dek hızlanamaz
  const nMax = DG('nefes', 'or_kanat'); if (p.nefes === undefined) p.nefes = nMax;
  if (p.hiz > HIZ.ileri + 0.5) p.nefes -= dt; else p.nefes += dt * nMax / DENGE.nefesDol;
  p.nefes = kis(p.nefes, 0, nMax);
  if (p.nefes <= 0 && !p.yorgun) { p.yorgun = true; olay('nefes_bitti'); }
  if (p.yorgun && p.nefes >= nMax) p.yorgun = false;
  const tavan = p.yorgun ? HIZ.ileri : HIZ.max;
  let hedefHiz = girdi.ileri > 0.05 ? HIZ.ileri * girdi.ileri + Math.min(1, p.basili / 2.2) * (tavan - HIZ.ileri) * girdi.ileri
    : girdi.ileri < -0.05 ? HIZ.suzul * (1 + girdi.ileri) * 0.5 : Math.max(HIZ.suzul, p.hiz * 0.985);
  if (p.yorgun) hedefHiz = Math.min(hedefHiz, HIZ.ileri);
  if (sersem) hedefHiz = DENGE.sersemHiz;
  p.hiz += (hedefHiz - p.hiz) * (1 - Math.exp(-dt * (hedefHiz > p.hiz ? 1.1 : 1.6)));
  if (girdi.dikey < -0.1) p.hiz += 4 * dt * -girdi.dikey;        // alçalınca hız kazan
  const asili = p.hiz < 3.5;
  // dönüş: yavaşken yerinde dönebilir
  // S4 sahip (kontrol): oyuncunun dönüşü belirgin hızlı (180° seyirde < 1,2 sn), yavaşken yerinde dönüş. Oto pilot eski kazançla döner (test rotaları ona göre ayarlı)
  const donHiz = PILOT.aktif || !S4K ? (asili ? 1.9 : 1.45 - Math.min(0.5, p.hiz / 60)) : (asili ? DONUS.asili : DONUS.taban - Math.min(DONUS.hizKes, p.hiz / 50));
  if (p.geriDon) geriDonGuncelle(dt, k); else p.yaw += girdi.don * donHiz * dt + (sersem ? dt * 2.2 : 0);
  if (!sersem && !PILOT.aktif && !p.geriDon) Savas.yonYardim(dt, p, girdi.don);
  if (S8K && !sersem && !PILOT.aktif) Boss.bekci.yardim(p, dt, girdi);     // S8 P: Bekçi pırıltısında yumuşak mıknatıs + irtifa tutma     // S4 sahip: savaşta kilitsizken kuş rakibe doğru hafifçe döner
  if (S4K && !PILOT.aktif && Math.abs(girdi.don) > 0.5 && p.hiz > 12 && girdi.ileri < 0.5) p.hiz -= dt * 3 * Math.abs(girdi.don);     // keskin dönüşte hafif fren: dar U dönüşü
  p.roll += ((-girdi.don * (asili ? 0.15 : 0.6) * Math.min(1, p.hiz / 10 + 0.2)) - p.roll) * (1 - Math.exp(-dt * 4));
  // dikey
  const suzusDus = asili ? 0 : (girdi.ileri > 0.05 ? -0.2 : -DG('batis', 'or_kanat'));
  const hedefVy = girdi.dikey > 0 ? 6 * girdi.dikey : girdi.dikey < 0 ? 8 * girdi.dikey : suzusDus;
  p.vy += (hedefVy - p.vy) * (1 - Math.exp(-dt * 2.2));
  const f = ileri(p.yaw);
  ONCEKI.copy(p.poz);
  p.poz.addScaledVector(f, p.hiz * Savas.hizCarpan() * dt); p.poz.y += p.vy * dt;     // S3: martı kuyruktan çekince 1 sn hız -%60
  carpisma(p); Boss.carpisma(p, ONCEKI);
  // P7 Göl Bekçisi fırtına tavanı: dövüşte arenada 10 m (aşama 2'de 24 m) üstünde sert rüzgâr kuşu aşağı bastırır
  { const tv = Boss.bekci.tavan(p.poz); if (tv !== null && p.poz.y > tv) { const BK2 = DENGE.bekci;
    p.vy += (BK2.tavanVy - p.vy) * (1 - Math.exp(-dt * 6)); if (p.poz.y > tv + BK2.tavanSert) { p.poz.y = tv + BK2.tavanSert; p.vy = Math.min(p.vy, 0); }
    if (rnd() < 0.5) P.ekle({ x: p.poz.clone().add(V3((rnd() - 0.5) * 8, 3 + rnd() * 3, (rnd() - 0.5) * 8)), v: V3(0, -14, 0), omur: 0.5, boy: 0.05, boy2: 1.6, alfa: 0.45, renk: [0.85, 0.88, 0.95] });
    if (!O.tavanT || O.t - O.tavanT > 6) { O.tavanT = O.t; olay('firtina_tavan', { y: +p.poz.y.toFixed(1), tavan: tv }); Ses.ruzgar(1); } } }
  // yumuşak sınır: dışarı çıkınca vadinin ortasına döndür
  const r = Math.hypot(p.poz.x, p.poz.z);
  if (r > SINIR) {
    const ic = Math.atan2(-p.poz.x, -p.poz.z); let fk = ic - p.yaw; fk = Math.atan2(Math.sin(fk), Math.cos(fk));
    p.yaw += fk * dt * 1.4 * sm(SINIR, SINIR + 50, r); if (r > SINIR + 70) p.poz.multiplyScalar((SINIR + 70) / r);
    if (!O.sinirOlay) { O.sinirOlay = true; olay('sinir'); }
  }
  // kuş görünümü
  const cirp = girdi.dikey > 0.2 || asili || girdi.ileri > 0.5;
  k.hedef(asili ? 4.2 : cirp ? 2.8 + p.hiz * 0.03 : 0.5, asili ? 1.05 : cirp ? 0.95 : 0.14, 0);
  k.grup.position.copy(p.poz);
  k.grup.rotation.set(-Math.atan2(p.vy, Math.max(p.hiz, 4)) * 0.8 + (asili ? -0.35 : 0), p.yaw, p.roll);
  Savas.animasyon(k);
  const kanatAra = p.yorgun || p.nefes < nMax * 0.3 ? 0.3 : 0.6;   // nefes azalınca kanat sesi sıklaşır
  if (cirp && O.t - (O.kanatT || 0) > kanatAra) { O.kanatT = O.t; Ses.cal('kanat', 0.25 + 0.2 * (asili ? 1 : 0), 0.15); }

  // kamera: yakın, arkada ve biraz üstte
  // asılıyken kamera yükselir ve aşağı bakar: kuşun altındaki su (pırıltı, gölge) kadraja girer
  const ak = sm(8, 2, p.hiz) * 0.7;
  const dar = innerHeight < 500 ? 0.72 : 1, sg = sag(p.yaw), uz = (2.6 + p.hiz * 0.02 + 2.2 * ak) * dar;
  O.kam.hedefPoz.copy(p.poz).addScaledVector(f, -uz).addScaledVector(UST, (0.75 + p.hiz * 0.006 + 2.6 * ak) * dar).addScaledVector(sg, p.roll * 0.5);
  O.kam.hedefBak.copy(p.poz).addScaledVector(f, 5 - 2 * ak).addScaledVector(UST, 0.35 - 1.6 * ak);
  O.kam.k = 12; O.kam.fov = 50 + Math.max(0, p.hiz - HIZ.ileri) * 0.35;
  const kb = Boss.kamBak(); if (kb) O.kam.hedefBak.lerp(kb.poz, kb.w);     // Reis fark edince kamera kısa süre ona döner
  yorungeUygula(dt);     // S4 sahip: arkana bak (V basılı / fare sürükle / telefonda boş alanda kaydır); bırakınca 0,6 sn'de arkaya döner
  Savas.kadrajYardim(O.kam);     // S4 sahip: savaş sürerken rakip kameranın görüşünde kalır
  if (Savas.kameraVar()) Savas.kamera(O.kam, p);     // S3: belgesel kamera (kilit) ve bitirme kesiti
  Manzara.guncelle(dt, p, Boss.dovus() || sersem || !!O.karar || Savas.aktif()); Manzara.kamera(O.kam, p); Manzara.tekOlayGuncelle(p);   // Ç3: kontrol kilitlenmez, yalnız kamera
  ortak(dt);
}
// ---------------- S4 sahip: serbest kamera yörüngesi (kuşun çevresinde 360°) ----------------
const ORB = { yaw: 0, pitch: 0, surukle: false, test: null };
const AYAR = { has: 1, yTers: false };     // S8 adım 6: kamera hassasiyeti, Y ters (ayarlar ekranı ve kayıt)
const KAM_HAS = () => AYAR.has;
function yorungeGuncelle(dt) {     // gerçek zamanda (yavaş çekimden bağımsız)
  if (ORB.test !== null) { ORB.yaw = ORB.test; return; }
  if (Kol.kamX || Kol.kamY) { ORB.yaw -= Kol.kamX * dt * 3.2 * KAM_HAS(); ORB.pitch = kis(ORB.pitch + Kol.kamY * dt * 1.6 * KAM_HAS() * (AYAR.yTers ? -1 : 1), -0.35, 0.9); ORB.kol = true; return; }     // S8: sağ çubuk kamera yörüngesi
  if (ORB.kol) { ORB.kol = false; ORB.yaw = Math.atan2(Math.sin(ORB.yaw), Math.cos(ORB.yaw)); }
  if (tus.KeyV) { ORB.yaw += (Math.PI - ORB.yaw) * (1 - Math.exp(-dt * 12)); ORB.pitch *= Math.exp(-dt * 8); }
  else if (!ORB.surukle) { const k = 1 - Math.exp(-dt * 5.5); ORB.yaw -= ORB.yaw * k; ORB.pitch -= ORB.pitch * k; if (Math.abs(ORB.yaw) < 1e-3) ORB.yaw = 0; }   // 0,6 sn'de %96 geri
}
function yorungeUygula(dt) {
  const a = ORB.yaw, b = ORB.pitch; if (Math.abs(a) < 1e-3 && Math.abs(b) < 1e-3) return;
  const p = O.p, K = O.kam, w = Math.min(1, Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) / 0.6);
  const r = V3().subVectors(K.hedefPoz, p.poz).multiplyScalar(1 + 0.45 * w).applyAxisAngle(UST, a), br = V3().subVectors(K.hedefBak, p.poz).applyAxisAngle(UST, a);
  const L = r.length(); r.y += Math.sin(b) * L; K.hedefPoz.copy(p.poz).add(r); K.hedefBak.copy(p.poz).add(br.multiplyScalar(1 - 0.5 * w)); K.k = 14;
}
// JAM v2: koni çarpanı (rTepe varsa yarıçap yükseklikle daralır; görsel kayanın dış yüzünü izler)
function koniR(c, y) { return c.rTepe === undefined ? c.r : c.r + (c.rTepe - c.r) * Math.min(1, Math.max(0, (y - c.yb) / c.h)); }
// kamera da koninin içine girmez (kuş yüzeye yakınken takip kamerası kayanın içinde kalıyordu: testçi kareleri)
function kameraKoni() { const c0 = d.C.position; if (kutuIt(c0, 0.5)) { O.kam.poz.copy(c0); d.C.lookAt(O.kam.bak); O.kamKoni = (O.kamKoni || 0) + 1; } for (const c of carpanlar) { if (c.rTepe === undefined || c0.y < c.y0 || c0.y > c.y1) continue;
  const dx = c0.x - c.x, dz = c0.z - c.z, l = Math.hypot(dx, dz), R = koniR(c, c0.y) + 0.4; if (l < R) { c0.x = c.x + dx / (l || 1) * R; c0.z = c.z + dz / (l || 1) * R; O.kam.poz.copy(c0); d.C.lookAt(O.kam.bak); O.kamKoni = (O.kamKoni || 0) + 1; } } }
function kutuIt(v, pay) {     // JAM v3k: eksene hizalı kutu engeli: içerideki nokta en yakın yüzden dışarı (üst yüz dahil)
  let it = false; for (const k of D.kutuEngel || []) { if (v.x < k.x0 - pay || v.x > k.x1 + pay || v.z < k.z0 - pay || v.z > k.z1 + pay || v.y > k.y1 + pay) continue;
    const a = [[v.x - (k.x0 - pay), 'x', k.x0 - pay], [(k.x1 + pay) - v.x, 'x', k.x1 + pay], [v.z - (k.z0 - pay), 'z', k.z0 - pay], [(k.z1 + pay) - v.z, 'z', k.z1 + pay], [(k.y1 + pay) - v.y, 'y', k.y1 + pay]].sort((m, n) => m[0] - n[0])[0];
    v[a[1]] = a[2]; it = true; } return it;
}
function carpisma(p) {
  if (kutuIt(p.poz, 0)) p.hiz *= 0.9;
  const taban = zemin(p.poz.x, p.poz.z) + 1.0;
  let tb = taban;
  // sazlıkta yol dışı saz duvarı: sazların üstünden geçilir
  if (sazlikF(p.poz.x, p.poz.z) > 0.6 && yolUzakJS(p.poz.x, p.poz.z) > 8) tb = Math.max(tb, 7.2);
  if (p.poz.y < tb) { p.poz.y += (tb - p.poz.y) * 0.35; p.vy = Math.max(p.vy, 0.6); }
  if (p.poz.y > 140) { p.poz.y = 140; p.vy = Math.min(p.vy, 0); }
  for (const c of carpanlar) {
    if (p.poz.y < c.y0 || p.poz.y > c.y1) continue;
    const dx = p.poz.x - c.x, dz = p.poz.z - c.z, l = Math.hypot(dx, dz), R = koniR(c, p.poz.y);
    if (l < R) { p.poz.x = c.x + dx / (l || 1) * R; p.poz.z = c.z + dz / (l || 1) * R; p.hiz *= 0.9; }
  }
}
function yolUzakJS(x, z) {
  let en = 1e9;
  for (let i = 0; i < SAZ_YOL.length - 1; i++) {
    const a = SAZ_YOL[i], b = SAZ_YOL[i + 1], abx = b.x - a.x, abz = b.z - a.z;
    const t = kis(((x - a.x) * abx + (z - a.z) * abz) / (abx * abx + abz * abz), 0, 1);
    en = Math.min(en, Math.hypot(x - a.x - abx * t, z - a.z - abz * t));
  }
  return en;
}

// ---------------- Konma ----------------
function yakinKonma() {
  let en = null, ed = 7.5;
  for (const n of konmalar) { const dd = n.poz.distanceTo(O.p.poz); if (dd < ed) { ed = dd; en = n; } }
  return en;
}
function konKur(n, hemen) {
  const p = O.p; p.konma = { n, t: hemen ? 9 : 0, p0: p.poz.clone(), yaw0: p.yaw }; p.hiz = 0; p.vy = 0;
  if (hemen) { p.poz.copy(n.poz); p.yaw = n.yaw; }
  O.sonKonma = n; konYaz();
}
function konBasla(n) { const dv = Boss.dovus(); konKur(n, false); O.p.konma.menu = !dv; olay('kon', { yer: n.ad, dovus: dv }); Ses.cal('kanat', 0.6);
  if (dv && YUVA_TASLARI.has(n.ad)) Boss.konma(n.ad); }
function kalk() { const p = O.p; if (Gelisim.acik) Gelisim.ac(false); if (p.konma && YUVA_TASLARI.has(p.konma.n.ad)) Savas.yuvaKalk(); p.konma = null; p.vy = 4.5; p.hiz = 5; p.kalkT = O.t; olay('kalk'); Ses.cal('kanat', 0.7); konYaz(); }
function konmaGuncelle(dt) {
  const p = O.p, K = p.konma, k = aktifKus(); K.t += dt;
  const u = sm(0, 0.9, K.t);
  if (u < 1) { p.poz.lerpVectors(K.p0, K.n.poz, u); p.poz.y += Math.sin(u * Math.PI) * 1.2; let fk = K.n.yaw - K.yaw0; fk = Math.atan2(Math.sin(fk), Math.cos(fk)); p.yaw = K.yaw0 + fk * u; }
  else { p.poz.copy(K.n.poz); p.yaw += girdi.don * 1.5 * dt; }
  k.hedef(u < 1 ? 4.5 : 0, u < 1 ? 1.05 : 0, u < 1 ? 0 : 1);
  if (u >= 1) { k.kapa = 1;
    if (!K.yatti && YUVA_TASLARI.has(K.n.ad)) { K.yatti = true; O.sonYuva = K.n.ad; O.konulan.add(K.n.ad); const n = Gelisim.yatir(); if (n) Ses.cal('bolge_bitti', 0.5); Kayit.yaz(); }
    if (K.menu && !K.menuAcik && K.t > 1.5 && YUVA_TASLARI.has(K.n.ad) && !Boss.dovus()) { K.menuAcik = true; Gelisim.ac(true); } }
  k.grup.position.copy(p.poz); k.grup.rotation.set(u < 1 ? -0.5 : 0, p.yaw, 0);
  // ileri ya da yüksel basınca kalkar
  if (u >= 1 && (girdi.ileri > 0.3 || girdi.dikey > 0.3)) kalk();
  const f = ileri(p.yaw), a = O.t * 0.12;
  O.kam.hedefPoz.copy(p.poz).addScaledVector(f, -3.2).add(V3(Math.sin(a) * 0.8, 1.3, 0));
  O.kam.hedefBak.copy(p.poz).addScaledVector(f, 4).add(V3(0, 0.6, 0)); O.kam.k = 2.5; O.kam.fov = 56;
  Kapi.kamera(O.kam, p);     // S6: sis denizi çekilirken 3 sn İç Göl'e bakış
  ortak(dt);
}

// ---------------- Her karede ortak oyun mantığı ----------------
function ortak(dt) {
  const p = O.p;
  const h = sm(HIZ.ileri + 1, HIZ.max, p.hiz);
  const suda = p.dalis && p.dalis.faz === 'su';
  hizCizgileriGuncelle(dt, suda ? 0 : p.dalis ? 1 : h); Ses.ruzgar(suda ? 0.05 : p.dalis ? 1 : Math.max(h, p.hiz / HIZ.max * 0.5));
  const n = !p.konma && yakinKonma(); $('kon').classList.toggle('gizli', KOLAY || (!n && !p.konma)); $('kon').classList.toggle('nabiz', !!n);
  { const kh = KOLAY && ((!!n && !Boss.dovus() && !Savas.atmacaTakip()) || !!p.konma); if (kh !== !!O.konHazir) { O.konHazir = kh; $('guc').classList.toggle('konhazir', kh); gucAdiYaz(); } }     // S8 kolay: taşın yanında GÜÇ = kon
  if (Manzara.aktif && (p.dalis || p.konma)) Manzara.bitir('engel');
  tuyKontrol(dt); bolgeKontrol(); Pusula.guncelle(dt); isikIzi(dt); golgeLeke(); Kapi.carpisma(p); Kapi.guncelle(dt, p);     // S6: kilitli kapı perdesinde yumuşak geri itme (dalış dahil)
  if (!O.ankaraVar && p.poz.distanceTo(O.ankara.grup.position) < 14) ankaraKatil();
  Shift.guncelle(dt, p);     // JAM v2: rüzgâr kafesi ve batık ışık
  bossKusIste();
  Halka.guncelle(dt, p, Savas.aktif() || Boss.dovus() || !!O.karar);     // JAM v3: Rüzgâr Yolu
  takipci(dt);
}
const aktifKus = () => O.suru[O.aktif].kus;
const aktifAd = () => O.suru[O.aktif].ad;
function takipci(dt) {
  const p = O.p;
  O.suru.forEach((s, i) => {
    if (i === O.aktif) return;
    const k = s.kus, fw = ileri(p.yaw), sg = sag(p.yaw);
    const h = V3().copy(p.poz).addScaledVector(fw, O.shk ? -0.8 : -2.2).addScaledVector(sg, O.shk ? 2.3 : 1.7).addScaledVector(UST, (O.shk ? 0.9 : 0.35) + 0.25 * Math.sin(O.t * 1.3));     // JAM v2: takipçi düğmelerin arkasında kalmasın
    if (p.konma) h.copy(p.poz).addScaledVector(sg, 1.0).add(V3(0, 0.02, 0));
    k.grup.position.lerp(h, 1 - Math.exp(-dt * 2.6));
    if (!O.takla || O.takla.k !== k) k.grup.rotation.set(p.konma ? 0 : -Math.atan2(p.vy, Math.max(p.hiz, 4)) * 0.6, p.yaw, p.roll * 0.8);
    const kond = p.konma && p.konma.t > 1.2;
    k.hedef(kond ? 0 : 2.6, kond ? 0 : 0.85, kond ? 1 : 0);
  });
}
function kusDegis(oto = false) {
  if (S4K && O.suru.length >= 2 && O.takla && O.takla.oyuncu && !O.p.dalis) { O.degisTampon = O.t + 1.6; olay('degis_tampon'); return; }     // S5: kasırga taklası sürerken DEĞİŞ kaybolmaz: takla bitince geçer (son pırıltıda Q hemen basılabilir)
  if (O.suru.length < 2 && O.asama === 'ucus' && !O.ankaraVar && O.t - (O.tekKusT || -99) > 3) {     // JAM: tek kuşken kuş değiştir sessiz kalmasın (3 testçinin ortak bulgusu)
    O.tekKusT = O.t; yaziEkle('ipucu', M('tekKus'), 4.5, { k: 'tek_kus', kalici: true }); { const tn = $('tek_ip'); tn.textContent = M('tekKusKisa'); tn.classList.remove('acik'); void tn.offsetWidth; tn.classList.add('acik'); } const s = $('suru').children[1]; if (s) { s.classList.remove('bekle_nabiz'); void s.offsetWidth; s.classList.add('bekle_nabiz'); } olay('tek_kus'); }
  if (O.suru.length < 2 || O.p.dalis || (O.takla && O.takla.oyuncu)) return;
  O.aktif = (O.aktif + 1) % O.suru.length;
  const yeni = aktifKus(), eski = O.suru[(O.aktif + 1) % O.suru.length].kus;
  const t = yeni.grup.position.clone(); yeni.grup.position.copy(eski.grup.position); eski.grup.position.copy(t);
  if (!oto) O.elDegisT = O.t;     // JAM v3: oyuncunun kendi geçişi (usta geçiş için)
  O.degisSay = (O.degisSay || 0) + 1; Ses.cal('irk_degis', 0.8); olay('degis', { kus: aktifAd() }); suruHud(); kusKarti(); degisEfekt(aktifAd());
}

// ---------------- Rüzgâr izi (S1): yön Yuva Pusulası'ndan gelir; zerre akımı yalnız istenince 3 sn ----------------
// Sis Gölgesi kuralı korunur: yutmada iz baykuşa akar, yanıltmada sahte iz çizer (ikisi de sürekli, boss mekaniği).
function izHedefi() {
  const gi = Boss.golgeIz(); if (gi) { O.izTur = gi.yut ? 'yut' : 'sahte'; return gi.hedef; }
  O.izTur = null;
  return Pusula.son ? Pusula.son.isaret.clone() : null;
}
const rndIz = rastgele(4242);     // rüzgâr izinin kendi akışı: ortak tohumlu rnd (boss, sürü) izin açık/kapalı olmasından etkilenmez
function isikIzi(dt) {
  const p = O.p, h = izHedefi(); if (!h) return;
  O.izFaz = (O.izFaz || 0) + dt;
  const yon = V3().subVectors(h, p.poz); const L = yon.length(); if (L < 4) return; yon.normalize();
  // eski sürekli iz her karede ortak rnd'den 3 x (1|2) sayı çekiyordu; boss/sürü testlerinin tohumlu dizileri buna göre ayarlı: aynı tüketim korunur
  if (!O.izTur) { for (let i = 0, n = 3 * (AZ ? 1 : 2); i < n; i++) rnd(); if (!Pusula.izAktif()) return; }
  const R = O.izTur ? rnd : rndIz;
  const yan = V3(-yon.z, 0, yon.x);
  const say = O.izTur ? (AZ ? 1 : 2) : (AZ ? 6 : 10);     // JAM v2: rüzgâr izi testçilere zayıf geldi (4/6 → 6/10 zerre, daha iri)
  const sisli = sazlikF(p.poz.x, p.poz.z) > 0.25 || (O.sisIc || 0) > 0.3;
  for (let i = 0; i < say; i++) {
    const k = 3 + R() * Math.min(O.izTur ? 40 : 55, L), dal = Math.sin(k * 0.35 - O.izFaz * 2.2) * (O.izTur ? 1.2 : 0.6);
    const x = p.poz.clone().addScaledVector(yon, k).addScaledVector(yan, dal).add(V3(0, -0.6 + Math.sin(k * 0.2) * 0.4, 0));
    if (O.izTur === 'sahte') {     // sahte iz: soğuk yeşilimsi, 7 Hz titrer
      const v = yon.clone().multiplyScalar(2.5), f0 = R() * 6.283;
      P.ekle({ x, v, omur: 1.4 + R() * 0.8, boy: 0.34 + R() * 0.16, alfa: 1, renk: [0.5, 0.74, 0.46], don: (q, dt2) => { q.x.addScaledVector(v, dt2); q.alfa = 0.55 + 0.45 * Math.sin(O.t * 44 + f0); } });
      continue;
    }
    if (O.izTur === 'yut') {       // yutma: zerreler baykuşa akar ve söner
      P.ekle({ x, v: yon.clone().multiplyScalar(9), omur: 0.9 + R() * 0.5, boy: 0.3, alfa: 0.8, renk: [0.42, 0.5, 0.58], surt: 0 }); continue;
    }
    // rüzgâr izi: altın şerit (ödül patlamasından soluk ve küçük). Pastel gökte toplamsal zerre beyaza boğulur: normal karışım, koyu altın çekirdek + soluk hale
    const vv = yon.clone().multiplyScalar(7);
    P.ekle({ x, v: vv, omur: 1.4 + R() * 0.6, boy: 0.42 + R() * 0.16, boy2: 0.16, alfa: 0.95, renk: sisli ? [0.74, 0.56, 0.22] : [0.93, 0.72, 0.3], surt: 0.2, iz: 1 });
    if (i % 2 === 0) PI.ekle({ x: x.clone(), v: vv.clone(), omur: 1.0 + R() * 0.4, boy: 0.8 + R() * 0.25, alfa: 0.3, renk: [1, 0.93, 0.72], surt: 0.2, iz: 1 });
  }
}
function bolgeKontrol() {
  const p = O.p;
  for (const b of BOLGELER) if (!O.ziyaret.has(b.ad) && Math.hypot(p.poz.x - b.x, p.poz.z - b.z) < (b.ad === 'sazlik' ? 60 : 45)) { O.ziyaret.add(b.ad); olay('bolge', { ad: b.ad }); if (O.asama === 'ucus' && b.ad !== 'safak') Gelisim.kazan(DENGE.odul.bolge); }
  // bölge adı (oyun içi metin istemiyoruz; yalnız olay kaydı)
  let ad = 'acik'; for (const b of BOLGELER) if (Math.hypot(p.poz.x - b.x, p.poz.z - b.z) < b.r) ad = b.ad;
  O.bolge = ad;
}

// ---------------- Kanat İzi (ışıklı tüy) ----------------
// S4 sahip (tüy toplama): yakına gelen tüy kuşa doğru süzülür (mıknatıs) ve alma bölgesi büyük, dikeyde de geniş (elips).
// Gizli tüylerde mıknatıs kısa (keşif bozulmasın). Alınmayan tüy yuvasına yavaşça döner. Koşullu tüy (çark) yalnız koşulla.
const TUY_AL = { yatay: 3.6, dikey: 3.4, mik: 12, mikGizli: 6.5, mikHiz: 16, donHiz: 3 };
function tuyKontrol(dt = 0) {
  const p = O.p.poz;
  for (const t of O.tuyler) {
    if (t.alindi || t.kosul || (t.i === 0 && Shift.kafesKapali())) continue;     // JAM v2: rüzgâr kafesindeki tüy
    const g = t.g.position; if (!t.ev) t.ev = g.clone();
    const R = t.gizli ? TUY_AL.mikGizli : TUY_AL.mik, uz = g.distanceTo(p);
    if (!S4K) { if (uz < 2.4) tuyAl(t); continue; }     // eski alma kuralı (S3 testleri)
    if (dt > 0 && uz < R && !O.p.konma) { const ad = Math.min(uz, TUY_AL.mikHiz * dt * (1.4 - uz / R)); g.addScaledVector(V3().subVectors(p, g).normalize(), ad); if (!t.mik) { t.mik = true; olay('tuy_miknatis', { ad: t.ad }); } }
    else if (dt > 0 && g.distanceToSquared(t.ev) > 1e-4) { const l = g.distanceTo(t.ev); g.addScaledVector(V3().subVectors(t.ev, g).normalize(), Math.min(l, TUY_AL.donHiz * dt)); }
    const dx = g.x - p.x, dy = g.y - p.y, dz = g.z - p.z, ky = t.gizli ? 0.8 : 1;
    if ((dx * dx + dz * dz) / (TUY_AL.yatay * TUY_AL.yatay * ky) + dy * dy / (TUY_AL.dikey * TUY_AL.dikey * ky) < 1 || uz < 2.4) tuyAl(t);
  }
}
function tuyAl(t) {
  t.alindi = true; O.bulunan++; Gelisim.kazan(DENGE.odul.iz); Kayit.yaz(); olay('tuy', { i: t.i, ad: t.ad, gizli: t.gizli, n: O.bulunan }); olay('tuy_' + t.ad);
  O.yavas = 0.25; O.yavasBit = O.t + (S4K ? 0.7 : 1.4);     // S5: oyunda tüy yavaş çekimi 0,9 sn (yavaş çekim payı)
  Ses.cal('bolge_bitti', 0.5); Ses.cal('irk_degis', 0.5);
  Muzik.stinger('tuy_bulundu'); Muzik.ses(muzikDuzey());   // her iz müziği bir kat yükseltir
  for (let i = 0; i < 90; i++) { const a = rnd() * 6.283, b = rnd() * 3.14;
    PI.ekle({ x: t.g.position.clone(), v: V3(Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)).multiplyScalar(2 + rnd() * 4), omur: 1.2 + rnd(), boy: 0.2 + rnd() * 0.2, alfa: 1, renk: [1, 0.88, 0.55], surt: 1.5 }); }
  t.cik = 0;
  const H = HATIRA[t.i] || HATIRA[0];
  yaziEkle('hatira', H[dil], t.i === 0 && O.shk ? 4 : 7, { b: `${M('iz')} ${O.bulunan}/7` });     // JAM v2: SHIFT eğitimindeki ilk hatıra kısa (sıradaki ipucu beklemesin)
  izYaz(); const iz = $('iz'); iz.classList.remove('parla'); void iz.offsetWidth; iz.classList.add('parla');
}
function tuyGuncelle(dt) {
  for (const t of O.tuyler) {
    if (t.alindi) {
      if (t.cik !== undefined && t.g.visible) { t.cik += dt; t.g.position.y += dt * 3; t.g.scale.setScalar(Math.max(0.01, 1 - t.cik)); if (t.cik > 1) { t.g.visible = false; if (t.sutun) t.sutun.visible = false; } }
      continue;
    }
    t.don.rotation.y += dt * 1.2; t.don.position.y = Math.sin(O.t * 1.6 + t.i) * 0.25;
    const nb = 0.5 + 0.5 * Math.sin(O.t * 2.4 + t.i); t.isik.material.opacity = 0.55 + 0.35 * nb; t.isik.scale.setScalar(2.6 + nb * 1.2);
    if (rnd() < 0.15) PI.ekle({ x: t.g.position.clone().add(V3((rnd() - 0.5) * 1.5, (rnd() - 0.5) * 1.5, (rnd() - 0.5) * 1.5)), v: V3(0, 0.4, 0), omur: 1, boy: 0.1, alfa: 0.9, renk: [1, 0.9, 0.6] });
  }
}

// ---------------- Ankara katılımı (Sisli Sazlık) ----------------
function ankaraKatil() {
  O.ankaraVar = true; O.ankaraT = O.t; O.suru.push({ ad: 'ankara', kus: O.ankara }); suruHud();
  taklaBaslat(O.ankara, false); Ses.cal('irk_degis', 0.9); olay('katildi'); Muzik.stinger('tuy_bulundu'); Ses.irkSes('ankara', 0.8); { const s = $('suru').children[1]; if (s) { s.classList.remove('degisti'); void s.offsetWidth; s.classList.add('degisti'); } }
  for (const id of ['degis', 'suru']) { $(id).classList.add('nabiz'); setTimeout(() => $(id).classList.remove('nabiz'), 7000); }
  yaziEkle('ipucu', M('degisIp').replace('{degis}', Kol.bagli ? (dil === 'tr' ? `${KA('lb')} ile kuş değiştir` : `Press ${KA('lb')} to shift birds`) : DOKUN ? M('degisD') : M('degisM')), 6.5, { k: 'degis_ip', kalici: true });     // JAM tema SHIFT: kuş değiştirme merkezde
}
function ankaraBekle(dt) {
  if (O.ankaraVar) return;
  const a = O.ankara; a.hedef(2.6, 0.85, 0);
  a.takla.rotation.x -= dt * 5.2; a.grup.position.y = 6 + Math.sin(O.t * 1.1) * 0.4;     // bekleyen taklacı yerinde takla atar (ırkın kimliği) a.grup.rotation.y += dt * 0.3;
  a.guncelle(dt);
}

// ---------------- Güçler ----------------
// S6: zamanlamalı boss anında (Reis perde 2 pikesi, Gölge, Bekçi) ırk hüner kamerası açılmaz: telgraf ve dalga kadrajdan çıkmasın
function hunerKritik() { if (!Boss.dovus()) return false; const r = Boss.durumlar().reis; return !(r === 'kovalama' || r === 'fark_etti') || Boss.golgeDovus() || Boss.bekci.dovus(); }
function gucKullan() {
  if (O.p.dalis || O.takla || O.p.konma || O.p.sersem > O.t || (Savas.hamle && !Savas.hamle.bitti && Savas.hamle.tur === 'takla')) return;
  // JAM v3 USTA GEÇİŞ: engel bir kuşu istiyor, oyuncu son 10 sn içinde O kuşa KENDİ geçti (Q / portre): güç büyür (kasırga x1,5 çap, dalış +ışık), ödül ve sayaç
  { const ist = gerekenKus(); O.usta = !!(ist && ist === aktifAd() && O.t - (O.elDegisT ?? -99) < 10);
    if (O.usta && O.t - (O.ustaT || -99) > 2.5) { O.ustaT = O.t; O.ustaSay = (O.ustaSay || 0) + 1; O.elDegisT = -99; olay('usta_gecis', { kus: aktifAd(), n: O.ustaSay }); Gelisim.kazan(8);
      yaziEkle('kus', M('usta_ad'), 1.8, { alt: M(aktifAd() === 'adana' ? 'usta_adana' : 'usta_ankara') }); Ses.yildiz && Ses.yildiz(1); if (O.ustaSay === 3 && O.yildiz) { O.yildiz.add('usta3'); olay('yildiz', { yildiz: 'usta3', n: O.yildiz.size }); } } else O.usta = false; }
  if (bossQ()) { const ist = gerekenKus(); if (ist && ist !== aktifAd()) { Ses.cal('kanat', 0.4); olay('boss_yanlis', { kus: aktifAd(), ist }); return; } }     // JAM v3j: yanlış kuşla boss gücü boşa gider
  if (Shift.yanlisGuc(aktifAd())) {     // JAM v3e: kolayda da SHIFT engeli kuşu oyuncu seçer (Q)
    Ses.cal('kanat', 0.4); olay('shift_yanlis', { kus: aktifAd() }); return; }     // JAM v2: engel başka kuşu istiyor
  if (aktifAd() === 'adana') { dalisBaslat(); if (O.p.dalis && !hunerKritik()) Savas.huner(aktifAd()); }     // S6: ırk hüner anı (dalış)
  else {
    if (O.t < O.taklaHazir) { Ses.cal('kanat', 0.4); olay('takla_bekle', { kalan: +(O.taklaHazir - O.t).toFixed(2) }); return; }
    O.taklaHazir = O.t + DG('taklaBekle', 'an_zincir'); taklaBaslat(aktifKus(), true); if (!hunerKritik()) Savas.huner(aktifAd());     // ırk hüneri: aktif kuşun adıyla (Bölüm 2 ırkları da aynı yoldan: misiri, bursa, edremit, sebap, ankut)     // S6: ırk hüner anı (takla-kasırga)
  }
}
function fotoTus() { if (window.YK_FOTO) window.YK_FOTO.tus(); }     // S8 adım 6: fotoğraf modu (foto.js kurulunca)
// S8 KOLAY: GÜÇ tek tuş. Taşın yanında (savaş dışı) kon / konmuşken kalk; önündeki engel hangi kuşu istiyorsa sürüde varsa ona kendiliğinden geçip gücü kullanır
const KOLAY_ADANA = new Set(['gezin', 'parla', 'pencere', 'irkildi', 'kacirdi', 'son_pirilti', 'son_pencere']), KOLAY_ANKARA = new Set(['kuyruk', 'dalga', 'yarik', 'carpti3']);
const REIS_P2 = new Set(['cagir', 'suru', 'yuksel', 'katla', 'pike', 'savruldu', 'vurdu']);
function gerekenKus() {
  const bd = Boss.durumlar();
  { const sg = Shift.gereken(); if (sg) return sg; }     // JAM v2: SHIFT eğitimi engelleri
  if (KOLAY_ADANA.has(bd.bekci)) return 'adana';
  if (KOLAY_ANKARA.has(bd.bekci) || Boss.golgeDovus() || REIS_P2.has(bd.reis) || bd.reis === 'kovalama' || Savas.atmacaTakip() || Kapi.gucNabiz) return 'ankara';
  { const e = Savas.kilit; if (e && !e.boss && ZAYIF[e.tip] && Savas.aktif()) return ZAYIF[e.tip]; }     // JAM v3: rakip zayıflığı
  if (Pirilti.bilgi().some(n => n.durum !== 'kapali' && Math.hypot(n.x - O.p.poz.x, n.z - O.p.poz.z) < 30)) return 'adana';
  return null;
}
function bossQ() { return KOLAY && SAVAS_HAZIR && O.suru.length >= 2 && (Boss.golgeDovus() || REIS_P2.has(Boss.durumlar().reis)); }     // JAM v3j: Gölge ve Reis perde 2'de kolayda da kuşu oyuncu seçer (Q)
function bossOtoDegil() { const r = Boss.durumlar().reis; return (Savas.aktif() && !Boss.dovus() && !Savas.atmacaTakip()) || r === 'kovalama' || r === 'fark_etti' || bossQ(); }
function bossKusIste() {     // JAM v3j: boss anında yanlış kuş: portre nabzı + tek ipucu (boss başına)
  const svE = SAVAS_HAZIR && O.suru.length >= 2 && Savas.aktif() && !Boss.dovus() && Savas.kilit && !Savas.kilit.boss ? ZAYIF[Savas.kilit.tip] : null;     // JAM v3m: sıradan rakipte de yanlış kuş görünür (testçiler 3/3: kolayda Q baskısı yok)
  const ist = bossQ() ? gerekenKus() : svE, iste = !!ist && ist !== aktifAd();
  if (iste !== !!O.kusIste) { O.kusIste = iste; $('suru').classList.toggle('iste', iste); document.body.classList.toggle('kus_iste', iste); }
  if (iste && svE && !bossQ()) { if (!O.svYanlisIp) { O.svYanlisIp = 1; yaziEkle('ipucu', MSH('sv_yanlis').replace('{kus}', M(svE)), 5, { k: 'sv_yanlis', kalici: true }); olay('sv_yanlis_ipucu', { kus: svE }); } return; }
  if (iste) { const k = Boss.golgeDovus() ? 'boss_q_golge' : 'boss_q_reis'; O.bossQIp = O.bossQIp || {}; if (!O.bossQIp[k]) { O.bossQIp[k] = 1; yaziEkle('ipucu', MSH(k), 5.5, { k, kalici: true }); olay('boss_q_ipucu', { m: k }); } }
}
function gucAkilli() {
  const p = O.p;
  if (p.konma) { kalk(); olay('kolay_kalk'); return; }
  const n = yakinKonma(); if (n && !Boss.dovus() && !Savas.atmacaTakip() && !p.dalis) { konBasla(n); olay('kolay_kon', { yer: n.ad }); return; }     // klasikte F her an konar; kolayda boss dövüşü ve atmaca dışında
  const ist = Shift.gereken() || bossOtoDegil() ? null : gerekenKus();     // JAM v3e: SHIFT engellerinde otomatik geçiş yok; v3f: sıradan rakipte ve Reis sürüsünde de kuşu oyuncu seçer (Q)
  if (ist && ist !== aktifAd() && O.suru.some(s2 => s2.ad === ist)) { for (let i = 0; i < 7 && aktifAd() !== ist; i++) { const a0 = O.aktif; kusDegis(true); if (O.aktif === a0) break; } olay('kolay_degis', { kus: ist, oldu: aktifAd() === ist }); }
  gucKullan();
}
// ---------------- Sersemleme ve yuvaya dönüş (ölüm yok, bedel var) ----------------
function sersemle(sure, kayip, itme) {
  const p = O.p; p.sersem = O.t + sure * DG('toparlan', 'ad_toparlan') / DENGE.toparlan[0];
  const k = Gelisim.cepKaybet(kayip); if (itme) p.poz.add(itme);
  O.sersemler = O.sersemler.filter(t => O.t - t < DENGE.sersemPencere); O.sersemler.push(O.t);
  olay('sersem', { n: O.sersemler.length, kayip: k }); Ses.cal('carpma', 0.6);
  tuySavur(p.poz, 14);
  if (O.sersemler.length >= DENGE.sersemSinir) yuvayaDon();
}
function tuySavur(poz, n) {
  for (let i = 0; i < n; i++) { const a = rnd() * 6.283;
    P.ekle({ x: poz.clone().add(V3(0, 0.3, 0)), v: V3(Math.cos(a) * (1 + rnd() * 2), 1 + rnd() * 2, Math.sin(a) * (1 + rnd() * 2)), yer: 1.2, surt: 1.2, omur: 1.6 + rnd(), boy: 0.14 + rnd() * 0.1, alfa: 0.9, renk: [0.78, 0.8, 0.84] }); }
}
// ---------------- S5: bölüm sonu (Göl Bekçisi kaçtı): kart TR/EN, bulunan izler, süre, kaçırılan rakipler, "Bölüm 2 yakında" ----------------
function bitis(kayittan) {
  if (O.asama === 'bitis') return;
  if (!kayittan && !O.bitti) {
    O.bitti = true; O.bitisSure = Math.round(O.sure0 + O.oyunT);
    if (O.bulunan >= 7) { O.gizliSon = true; olay('gizli_son'); for (let i = 0; i < 160; i++) { const a = rnd() * 6.283; PI.ekle({ x: O.p.poz.clone().add(V3(0, 1, 0)), v: V3(Math.cos(a) * 4, 2 + rnd() * 8, Math.sin(a) * 4), yer: 2, omur: 2 + rnd() * 2, boy: 0.25, alfa: 1, renk: [1, 0.88, 0.55], surt: 0.8 }); } }
    if (O.bitisSure <= 720 && O.yildiz) O.yildiz.add('sure');     // JAM v3: 12 dk altında bitiş yıldızı
    olay('bitis', { sure: O.bitisSure, oyunT: +O.oyunT.toFixed(1), iz: O.bulunan, rakip: rakipSay(), isik: Gelisim.W.toplam });
    Kayit.yaz(true);
  }
  for (const k of Object.keys(tus)) tus[k] = false; girdi.ileri = girdi.don = girdi.dikey = 0;
  yaziKes('ipucu'); yaziKes('kus'); O.asama = 'bitis'; O.p.hiz = Math.min(O.p.hiz, 6);
  bitisYaz(); kart('bitiskart', true); document.body.classList.add('bitis'); Muzik.durum('zafer'); olay('bitis_kart', { kayittan: !!kayittan, dil });
  setTimeout(() => { try { $('bt_devam').focus({ preventScroll: true }); } catch (e) { /* yok */ } }, 50);
}
const YILDIZ_N = () => 2 + 2 * (Halka.yollar.length || 2);     // JAM v3l: her Rüzgâr Yolu 2 yıldız + usta3 + süre
function rakipSay() { let n = 3; for (const id of Savas.liste()) { const a = ALANLAR.find(x => x.id === id); n += a ? a.n : 1; } return n; }     // 3 boss + temizlenen karşılaşmalardaki rakipler
function bitisYaz() {
  const sn = O.bitisSure || Math.round(O.sure0 + O.oyunT), dk = Math.floor(sn / 60), s2 = sn % 60;
  $('bt_baslik').textContent = M('bt_baslik'); $('bt_alt').textContent = M('bt_alt');
  const satir = [[M('bt_tuy'), `${O.bulunan}/7`], [M('bt_sure'), `${dk} ${M('bt_dk')} ${s2} ${M('bt_sn')}`], [M('bt_rakip'), String(rakipSay())], [M('bt_isik'), String(Gelisim.W.toplam)], [M('bt_kanat'), `2/7 · ${M('bt_kanatB2')}`], [M('bt_usta'), String(O.ustaSay || 0)], [M('bt_guc'), String(Savas.gucSay || 0)], [M('bt_yildiz'), `${'★'.repeat(O.yildiz ? O.yildiz.size : 0)}${'☆'.repeat(Math.max(0, YILDIZ_N() - (O.yildiz ? O.yildiz.size : 0)))} ${O.yildiz ? O.yildiz.size : 0}/${YILDIZ_N()}`]];
  $('bt_tablo').innerHTML = satir.map(([a, b]) => `<span>${a}</span><b>${b}</b>`).join('');
  $('bt_gizli').textContent = O.gizliSon ? M('bt_gizli') : ''; $('bt_yakinda').textContent = M('bt_yakinda');
  $('bt_devam').textContent = M('bt_devam'); $('bt_bastan').textContent = M('bt_bastan');
  $('bt_jenerik').innerHTML = ''; for (const k of ['jenerik', 'aiBeyan']) { const s = document.createElement('div'); s.textContent = M(k); $('bt_jenerik').append(s); }     // JAM: kısa jenerik + AI beyanı
  if (B2K) { $('bt_yakinda').textContent = M('bt_b2acik'); $('bt_b2').textContent = M('bt_b2'); $('bt_b2').classList.remove('gizli'); document.body.classList.add('b2acik'); }     // B2-P0
}
// B2-P0: Bölüm 2'ye geç (kayıt yazılır; aynı sayfa ?bolum=2 ile açılır, test bayrakları korunur)
function bolum2() { olay('bolum_sec', { b: 2 }); try { Kayit.yaz(true); } catch (e) { /* yok */ } const u = new URL(location.href); u.searchParams.set('bolum', '2'); u.searchParams.delete('sifirla'); location.href = u.href; }
function bitisKapat() { if (O.asama !== 'bitis') return; kart('bitiskart', false); document.body.classList.remove('bitis'); O.asama = 'ucus'; olay('bitis_kapa'); document.activeElement?.blur?.(); }
function yuvayaDon() {
  O.sersemler = []; olay('yuvaya_don', { yer: O.sonKonma?.ad });
  O.karar = { t: 0, don: false };       // 0,5 sn kararma, taşta uyanma
}
function kararGuncelle(dt) {
  const K = O.karar; if (!K) return; K.t += dt;
  if (!K.don && K.t >= 0.5) { K.don = true; const p = O.p; p.dalis = null; p.sersem = 0; O.takla = null; konKur(O.sonKonma || konmalar[0], true); Boss.konma(p.konma.n.ad); p.konma.menu = true; }
  const a = K.t < 0.5 ? K.t / 0.5 : Math.max(0, 1 - (K.t - 0.5) / 0.6);
  $('karar').style.opacity = a.toFixed(3); if (K.t > 1.1) { O.karar = null; $('karar').style.opacity = 0; }
}
// Dik Dalış: kanatları kapat, yere neredeyse dik in, son anda aç ve frenle
function dalisBaslat() {
  const p = O.p, yer = zemin(p.poz.x, p.poz.z);
  if (p.poz.y - yer < 5) { Ses.cal('kanat', 0.4); Shift.alcak(); return; }
  if (O.usta) { O.usta = false; Gelisim.kazan(12); }     // JAM v3: usta geçişte dalış fazladan ışık
  p.dalis = { t: 0, faz: 'dalis', suUstu: yukseklik(p.poz.x, p.poz.z) < 0, h0: Math.min(10, p.hiz) }; Ses.cal('guc_dalis', 1); olay('dalis', { y: +p.poz.y.toFixed(1) });
}
function dalisGuncelle(dt) {
  const p = O.p, D2 = p.dalis, k = aktifKus(), f = ileri(p.yaw); D2.t += dt;
  if (D2.faz === 'dalis') {
    p.vy += (-DG('ad_hiz', 'ad_hiz') - p.vy) * (1 - Math.exp(-dt * 3)); p.hiz += (D2.h0 - p.hiz) * (1 - Math.exp(-dt * 2));
    p.poz.addScaledVector(f, p.hiz * dt); p.poz.y += p.vy * dt;
    { const bp = (S8K && Boss.bekci.piriltiNokta()) || Shift.dalisNokta(), DP = DENGE.bekci.s8p; if (bp) { const u = Math.hypot(bp.x - p.poz.x, bp.z - p.poz.z); if (u < DP.dalisR && u > 0.05) { const a = Math.min(u, DP.dalisHiz * dt) / u; p.poz.x += (bp.x - p.poz.x) * a; p.poz.z += (bp.z - p.poz.z) * a; } } }     // S8 P: dalış halkaya yönelir
    k.hedef(0, 0, 1); k.grup.position.copy(p.poz); k.grup.rotation.set(1.25, p.yaw, 0);
    if (rnd() < 0.8) P.ekle({ x: p.poz.clone().add(V3((rnd() - 0.5), 0.6, (rnd() - 0.5))), v: V3(0, 14, 0), omur: 0.3, boy: 0.06, alfa: 0.5, renk: [0.95, 0.97, 1] });
    const yer = zemin(p.poz.x, p.poz.z);
    if (p.poz.y < yer + 2.4) {
      D2.faz = 'fren'; D2.t = 0; olay('dalis_fren');
      if (yukseklik(p.poz.x, p.poz.z) < 0) { sicrama(V3(p.poz.x, 0.05, p.poz.z), 1); if (S8K) Vfx.suSicra(V3(p.poz.x, 0.1, p.poz.z)); }     // S8: quarks su sıçraması (eskinin yanında)
      Savas.pike(p.poz); Shift.dalis(p.poz);                      // S2: Pike Darbesi (yüksekten dalışla düşmana)     // JAM v2: batık ışık
      const bk = Boss.bekci.dalis(p.poz, O.t);                    // P7: Göl Bekçisi sırtı (null: değerlendirilmedi)
      if (bk === null) isabetIsle(Pirilti.degerlendir(p.poz, O.t)); else { D2.bekci = true; if (bk) { p.vy = 6; sicrama(V3(p.poz.x, 0.05, p.poz.z), 1.2); } }
      // derin suya dalış: kuş suyun içine girer, kısa süre su altında süzülür, sonra çıkar (Bekçi sırtına dalışta girmez)
      if (yukseklik(p.poz.x, p.poz.z) < -2.2 && !O.karar && !D2.bekci) { D2.faz = 'su'; D2.t = 0; D2.girdi = false; Sualti.yerles(p.poz.x, p.poz.z); }
    }
    O.kam.hedefPoz.copy(p.poz).add(V3(0, 3.2, 0)).addScaledVector(f, -2.5); O.kam.hedefBak.copy(p.poz).add(V3(0, -3, 0)).addScaledVector(f, 2); O.kam.k = 8; O.kam.fov = 70;
    if (Savas.hunerAktif()) Savas.hunerKamera(O.kam, p);     // S6: Adana dalış hüneri (yandan, alçaktan)
  } else if (D2.faz === 'su') {
    suAltiGuncelle(dt, D2, k, f);
  } else {
    const u = Math.min(1, D2.t / 0.7);
    p.vy = 6 * u; p.hiz = 9; p.poz.addScaledVector(f, p.hiz * dt); p.poz.y = Math.max(p.poz.y + p.vy * dt, zemin(p.poz.x, p.poz.z) + 1.2);
    k.hedef(4.2, 1.05, 0); k.grup.position.copy(p.poz); k.grup.rotation.set(-0.5 * (1 - u), p.yaw, 0);
    O.kam.hedefPoz.copy(p.poz).addScaledVector(sag(p.yaw), 3).add(V3(0, 1, 0)).addScaledVector(f, -3); O.kam.hedefBak.copy(p.poz); O.kam.k = 4; O.kam.fov = 60;
    if (u >= 1) { p.dalis = null; }
  }
  ortak(dt);
}
// Su altı süzülüşü: giriş (0,35 sn), süzülme (yaklaşık 2 sn, yönlendirilebilir), çıkış
function suAltiGuncelle(dt, D2, k, f) {
  const p = O.p, dip = yukseklik(p.poz.x, p.poz.z), hedefY = Math.min(-1.7, Math.max(dip + 1.1, -2.2));
  if (!D2.girdi && p.poz.y < 0.1) { D2.girdi = true; olay('su_gir'); yaziKes('kus'); Sualti.kabarcikPatla(p.poz, 40); Ses.cal('carpma', 0.25); }
  if (D2.t < 0.35) { p.vy += (-12 - p.vy) * (1 - Math.exp(-dt * 6)); p.hiz += (7 - p.hiz) * (1 - Math.exp(-dt * 3)); k.hedef(0, 0, 1); }
  else if (D2.t < 2.5 && dip < -1.6) {
    p.yaw += girdi.don * 1.2 * dt;
    p.vy += ((hedefY - p.poz.y) * 3 - p.vy) * (1 - Math.exp(-dt * 4)); p.hiz += (8 - p.hiz) * (1 - Math.exp(-dt * 2));
    k.hedef(1.1, 0.55, 0.45);                                  // yarı kapalı kanatla süzülür
  } else {
    if (!D2.cikis) { D2.cikis = true; olay('su_cik_bas'); }
    p.vy += (9 - p.vy) * (1 - Math.exp(-dt * 5)); k.hedef(3.6, 1.0, 0);
  }
  p.poz.addScaledVector(f, p.hiz * dt); p.poz.y += p.vy * dt;
  if (p.poz.y < dip + 0.5) { p.poz.y = dip + 0.5; p.vy = Math.max(p.vy, 0); }
  k.grup.position.copy(p.poz); k.grup.rotation.set(-Math.atan2(p.vy, Math.max(p.hiz, 3)) * 0.8, p.yaw, Math.sin(O.t * 2) * 0.08);
  if (D2.cikis && p.poz.y > 0.05) {
    olay('su_cik'); sicrama(V3(p.poz.x, 0.05, p.poz.z), 1.2); Ses.cal('kanat', 0.8);
    D2.faz = 'fren'; D2.t = 0.15; p.hiz = 9; return;
  }
  const kY = Math.min(-0.22, p.poz.y + 0.55);
  O.kam.hedefPoz.copy(p.poz).addScaledVector(f, -3.4).setY(D2.cikis ? p.poz.y + 0.8 : kY);
  O.kam.hedefBak.copy(p.poz).addScaledVector(f, 4).add(V3(0, D2.cikis ? 1.5 : -0.2, 0)); O.kam.k = 6; O.kam.fov = 62;
  O.suKam = !D2.cikis;
  ortak(dt);
}
function isabetIsle(r) {
  olay('isabet', r);
  if (r.sonuc === 'bos') return;
  const p = O.p, yer = V3(p.poz.x, 0.1, p.poz.z);
  if (r.sonuc === 'tam') {
    O.yavas = 0.35; O.yavasBit = O.t + 0.6;                    // yavaş çekim yalnız tam isabette
    Gelisim.kazan(r.tekrar ? DENGE.odul.tekrar : DENGE.odul.tam);
    Ses.cal('bolge_bitti', 0.7); sicrama(yer, 1.6); balikSicra(yer);
    for (let i = 0; i < 60; i++) { const a = rnd() * 6.283; PI.ekle({ x: yer.clone(), v: V3(Math.cos(a) * 3, 3 + rnd() * 5, Math.sin(a) * 3), yer: 4, omur: 1 + rnd(), boy: 0.2, alfa: 1, renk: [1, 0.86, 0.45], surt: 1 }); }
  } else if (r.sonuc === 'kenar') { Gelisim.kazan(r.tekrar ? DENGE.odul.tekrar : DENGE.odul.kenar); Ses.cal('irk_degis', 0.5); }
  else sersemle(DENGE.ceza.pirilti[0], DENGE.ceza.pirilti[1]);
}
function balikSicra(yer) {   // pırıltının altındaki balık sıçrayıp kaçar (kısa yay)
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 6).scale(0.6, 0.7, 2.2), new THREE.MeshStandardMaterial({ color: 0xc9c2a0, metalness: 0.4, roughness: 0.35, emissive: 0x332a10 }));
  d.S.add(m); D.baliklar = D.baliklar || []; const a = rnd() * 6.283; D.baliklar.push({ m, x0: yer.clone(), v: V3(Math.cos(a) * 3.2, 0, Math.sin(a) * 3.2), t: 0 });
}
const halkalar = [];
function sicrama(yer, guc) {
  for (let i = 0; i < 80 * guc; i++) {
    const a = rnd() * 6.283, r = 0.5 + rnd() * 2.2 * guc;
    P.ekle({ x: yer.clone().add(V3(Math.cos(a) * 0.4, 0.1, Math.sin(a) * 0.4)), v: V3(Math.cos(a) * r, 3 + rnd() * 6 * guc, Math.sin(a) * r), yer: 9.8, omur: 1.1 + rnd() * 0.5, boy: 0.12 + rnd() * 0.16, alfa: 0.85, renk: [0.86, 0.93, 1] });
  }
  const h = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.05, 64), new THREE.MeshBasicMaterial({ color: 0xdfe9f0, transparent: true, opacity: 0.22, depthWrite: false }));
  h.rotation.x = -Math.PI / 2; h.position.copy(yer).setY(0.07); h.renderOrder = 7; d.S.add(h); halkalar.push({ m: h, t: 0 });
}
// Takla Kasırgası: sisi yakın çevrede açar
function taklaBaslat(k, oyuncu) {   // bekleme gucKullan içinde (yalnız oyuncu taklası)
  O.takla = { k, t: 0, sure: 1.35, oyuncu };
  Ses.cal('guc_kasirga', 1); olay('takla', { oyuncu }); if (S8K && oyuncu) Vfx.izBaslat(k);     // S8: taklada rüzgâr izi
  const fw = ileri(O.p.yaw), merkez = k.grup.position.clone().addScaledVector(fw, 3);
  girdap(merkez, fw); O.dagit = 1;
  const capK = DG('an_cap', 'an_cap') / DENGE.an_cap[0];          // geliştirme: kasırga çapı (taban 1)
  for (const s of D.sazSis || []) {
    const dv = s.position.clone().sub(merkez); const l = dv.length();
    if (l < 50 * capK) { dv.y *= 0.2; dv.normalize().multiplyScalar(22 * (1 - l / (70 * capK))); s.userData.itme = dv; s.userData.hedef = 0.04; s.userData.donus = O.t + DG('an_sis', 'an_sis'); }
  }
  if (oyuncu) { const RK = DG('an_cap', 'an_cap') * (O.usta ? 1.5 : 1); O.usta = false; Boss.guc('takla', { merkez, R: RK, t: O.t, fw }); Savas.kasirga(merkez, RK); Kapi.kasirga(merkez); Shift.kasirga(merkez); }     // JAM v3: usta geçişte kasırga 1,5 kat
}
function girdap(merkez, fw) {
  const sg = V3().crossVectors(fw, UST).normalize(), up = V3().crossVectors(sg, fw).normalize();
  for (let i = 0; i < 200; i++) {
    const th0 = rnd() * 6.283, r0 = 0.3 + rnd() * 0.6, hz = 5 + rnd() * 5, al = (rnd() - 0.2) * 4;
    P.ekle({ x: merkez.clone(), v: V3(), omur: 1.3 + rnd() * 0.9, boy: 0.18 + rnd() * 0.35, boy2: 0.8 + rnd() * 1.4, alfa: 0.45, renk: [0.97, 0.96, 0.93],
      don: (q, dt) => { q.th = (q.th ?? th0) + dt * hz; q.r = (q.r ?? r0) + dt * (2.6 + q.yas * 4); q.a = (q.a ?? 0) + dt * al;
        q.x.copy(merkez).addScaledVector(sg, Math.cos(q.th) * q.r).addScaledVector(up, Math.sin(q.th) * q.r).addScaledVector(fw, q.a); } });
  }
}
function taklaGuncelle(dt) {
  const T = O.takla; if (!T) return; T.t += dt;
  const u = Math.min(1, T.t / T.sure), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  T.k.takla.rotation.x = -e * Math.PI * 4; T.k.takla.position.y = Math.sin(u * Math.PI) * 0.5; T.k.hedef(3.4, 0.9, 0);
  if (u >= 1) { T.k.takla.rotation.x = 0; T.k.takla.position.y = 0; O.takla = null; if (O.degisTampon > O.t) { O.degisTampon = 0; kusDegis(); } }
}

// ---------------- Çevre: sis, fırtına, şelale, çark, siluetler ----------------
function cevreGuncelle(dt) {
  const c = d.C.position, p = O.asama === 'ucus' ? O.p.poz : c;
  const sz = sazlikF(p.x, p.z), fr = firtinaF(p.x, p.z), r = Math.hypot(p.x, p.z);
  O.dagit = Math.max(0, O.dagit - dt * 0.08);
  const sinir = sm(SINIR - 30, SINIR + 60, r);
  // Ç1: bölge ışık/gök kümesi (biyom.js), oyuncunun konumundan ağırlıklı karışım; yalnız bölge kenarında 60-80 m'lik bantta karışır
  const W = agirlik(p.x, p.z, BW), k1 = 1 - Math.exp(-dt * 1.5);
  const yog = SIS_TABAN * 0.55 * karisimSayi(W, 'sisK') + sz * 0.034 * Boss.sisK() * (1 - 0.7 * O.dagit) + fr * 0.004 + sinir * 0.02;   // P6: Sis Gölgesi dövüşte koyulaştırır, kaçınca kalıcı inceltir
  // S4 (Burns QC): savaş anında sis yerel olarak incelir (-%55), kontrast CSS ile artar (0 çağrı); PERDE (180-280 m) aynı kaldığı için bölge ayrışması bozulmaz
  d.S.fog.density += (yog * (1 - DENGE.savas.kamera.netlik * (Savas.belgeselF || 0)) - d.S.fog.density) * k1;
  karisimRenk(W, 'G', 'sis', BK.t); BK.ilk ? BK.sis.lerp(BK.t, k1) : BK.sis.copy(BK.t); d.S.fog.color.copy(BK.sis);   // yumuşatılmış ayrı durum: su altı ve gün kademesi üstüne yazar, birikmez
  for (const [a, h] of [['tepe', d.gok.kubbe.material.uniforms.uTepe.value], ['gunesR', d.gok.kubbe.material.uniforms.uGunesR.value], ['hemiU', d.hemi.color], ['hemiA', d.hemi.groundColor],
    ['gunes', d.gunes.color], ['su', d.su.su.material.color], ['sil', d.gok.sil ? d.gok.sil.material.color : BK.bos]]) { karisimRenk(W, 'G', a, BK.t); BK.ilk ? h.lerp(BK.t, k1) : h.copy(BK.t); }
  BK.ilk = true; O.biyom = baskin(p.x, p.z);
  // Ç2 sis denizi: içinde alçakta uçan oyuncu süt beyazı sise girer (sis rengi ve yoğunluğu)
  SisDenizi.guncelle(dt, Boss.durumlar(), O.p.konma?.n.ad || null, c);
  { const ic = SisDenizi.icinde(p); O.sisIc = ic; if (ic > 0) { d.S.fog.color.lerp(SIS_DENIZ_RENK, ic * 0.8); d.S.fog.density += (ic * 0.03) * k1; } }
  // uzak tepeler bölge tonuna boyanır (uzaklığa göre sisle karışır)
  if (!D.tepeler) D.tepeler = d.gok.grup.children.filter(c => c.material?.uniforms?.uSis).map(c => ({ c, k: 0.25 + 0.45 * Math.min(1, Math.max(0, (Math.hypot(c.position.x, c.position.z) - 820) / 380)) }));
  karisimRenk(W, 'G', 'tepeler', BK.t);
  for (const { c, k } of D.tepeler) { c.material.uniforms.uSis.value.copy(BK.sis); c.material.uniforms.uTepe.value.copy(BK.t).lerp(BK.sis, k); }
  if (O.gunKademe) { O.gunIsik = (O.gunIsik || 0) + (Math.min(1, O.gunKademe * 0.5) - (O.gunIsik || 0)) * (1 - Math.exp(-dt * 0.4)); d.S.fog.color.lerp(GUN_SICAK, 0.14 * O.gunIsik); }   // gökyüzü bir kademe ilerler (Reis kaçınca)
  d.S.background.copy(d.S.fog.color);
  if (d.gok.sil) d.gok.sil.material.opacity = karisimSayi(W, 'silOp') * (1 - Math.min(0.85, sz * 0.85 + fr * 0.6 + sinir * 0.7));   // sis gökyüzü görselini de örter; bölge görselin payını belirler
  d.gok.kubbe.material.uniforms.uUfuk.value.copy(d.S.fog.color);
  // fırtına: uzak şimşek
  O.simsek = Math.max(0, (O.simsek || 0) - dt * 3);
  // S5: aşama 3'te Boran kapanır (gök kararır, şimşek sıklaşır, yağmur); Bekçi kaçınca 8 sn'de dağılır, sis altına döner
  const durul = O.durulBas !== undefined && O.durulBas !== null ? sm(0, 8, O.t - O.durulBas) : 0, golF = sm(260, 120, Math.hypot(p.x - 150, p.z - 150));
  O.boranF = (O.boranF || 0) + (((O.boran && !durul) ? 1 : 0) - (O.boranF || 0)) * (1 - Math.exp(-dt * 0.8));
  if (O.t > (O.simsekT || 4)) { O.simsekT = O.t + (O.boranF > 0.5 ? 1.6 + rnd() * 2.6 : 5 + rnd() * 7); O.simsek = 1; }
  if (O.boranF > 0.02) { d.S.fog.color.lerp(BORAN_RENK, 0.4 * O.boranF * golF); d.S.background.copy(d.S.fog.color);
    if (O.asama === 'ucus' && rnd() < 0.6 * O.boranF) for (let i = 0; i < 2; i++) P.ekle({ x: c.clone().add(V3((rnd() - 0.5) * 30, 8 + rnd() * 6, (rnd() - 0.5) * 30)), v: V3(-2, -22, -1.5), omur: 0.6, boy: 0.04, boy2: 1.3, alfa: 0.35, renk: [0.8, 0.84, 0.9] }); }
  if (durul > 0) { d.S.fog.color.lerp(GUN_SICAK, 0.3 * durul * golF); d.S.background.copy(d.S.fog.color); }
  const yakinF = sm(600, 150, Math.hypot(p.x - 300, p.z - 300)) * (1 - durul) + O.boranF * golF * 0.8;
  $('flas').style.opacity = (O.simsek * 0.22 * yakinF * (O.simsek > 0.6 || O.simsek < 0.3 ? 1 : 0.3)).toFixed(3);
  d.hemi.intensity = 1.2 * karisimSayi(W, 'hK') + O.simsek * 0.8 * yakinF;
  d.gunes.intensity = 2.9 * karisimSayi(W, 'gK') * (1 + 0.1 * (O.gunIsik || 0));
  for (const s of D.firtinaBulut || []) { s.position.x += Math.sin(O.t * 0.1 + s.id) * dt * 2; s.material.color.setScalar(0.23 + O.simsek * 0.5 * (s.id % 3 === 0 ? 1 : 0.2));
    if (s.userData.op0 === undefined) s.userData.op0 = s.material.opacity; s.material.opacity = s.userData.op0 * (1 - durul); }
  if (D.firtinaTek) { const mt = D.firtinaTek.material; if (mt.userData.op0 === undefined) mt.userData.op0 = mt.opacity; mt.opacity = mt.userData.op0 * (1 - durul); D.firtinaTek.visible = durul < 0.99; }
  // sazlık sisi: kasırga iter, zamanla geri gelir
  for (const s of D.sazSis || []) {
    const u = s.userData;
    if (u.itme) { s.position.addScaledVector(u.itme, dt); u.itme.multiplyScalar(Math.exp(-dt * 0.9)); }
    if (u.donus && O.t > u.donus) { u.hedef = u.opak; u.donus = 0; s.position.lerp(u.ev, 0.5); }
    const hedef = u.hedef ?? u.opak; u.gor = (u.gor ?? u.opak) + (hedef - (u.gor ?? u.opak)) * (1 - Math.exp(-dt * 1.2));
    const uz = s.position.distanceTo(c) - s.scale.x * 0.4; s.material.opacity = u.gor * sm(2, 14, uz);
    if (TEL) s.visible = uz < 300;     // S3 telefon bütçesi: 280 m ötesi PERDE sisiyle tamamen örtülü; sprite başına 1 çağrı
    s.position.x += u.hiz.x * dt; s.position.z += u.hiz.z * dt;
  }
  // çark döner: boss.js (dövüşte hızlanır)
  // şelale serpintisi
  if (rnd() < (AZ ? 0.4 : 0.8) && c.distanceTo(V3(6, 5, 420)) < 260) for (let i = 0; i < 2; i++)
    P.ekle({ x: V3(6 + (rnd() - 0.5) * 22, 0.5, 428 + rnd() * 6), v: V3((rnd() - 0.5) * 3, 2 + rnd() * 4, -1 - rnd() * 3), yer: 2, omur: 1.6, boy: 0.8 + rnd(), boy2: 2.5, alfa: 0.25, renk: [0.92, 0.96, 1] });
  // siluetler ve canlılar: kanat çırpan Reis ve baykuş, rastgele sıçrayan Göl Bekçisi, güvercin ve karga sürüleri
  Canli.guncelle(dt, O.asama === 'ucus' ? O.p.poz : c);
  for (let i = halkalar.length - 1; i >= 0; i--) {
    const h = halkalar[i]; h.t += dt; h.m.scale.setScalar(1 + h.t * 4.5); h.m.material.opacity = 0.22 * (1 - h.t / 1.6);
    if (h.t > 1.6) { d.S.remove(h.m); h.m.geometry.dispose(); h.m.material.dispose(); halkalar.splice(i, 1); }
  }
}

// ---------------- Kuş gölgesi: zemin ya da su yüzeyinde koyu yumuşak daire (dalış nişangâhı) ----------------
function golgeLeke() {
  const p = O.p, g = D.golge; if (!g) return;
  const yer = zemin(p.poz.x, p.poz.z), h = Math.max(0, p.poz.y - yer);
  g.visible = O.asama === 'ucus' && !p.konma && h > 0.8 && p.poz.y > 0;
  g.position.set(p.poz.x, yer + 0.06, p.poz.z); g.scale.setScalar(0.8 + h * 0.05);
  g.material.opacity = 0.45 * sm(60, 5, h);
}
// ---------------- Kamera çarpışması: kuştan kameraya ışın; engel varsa kamerayı kuşa doğru çek, hafif kaldır ----------------
const KRC = new THREE.Raycaster(), KAM_ODAK = V3(), KAM_YON = V3();
function kameraCarpisma(dt) {
  if (O.asama !== 'ucus' || O.kamKapali) { O.kamCek = 1; return; }
  const kp = d.C.position, ksA = Savas.ks && Savas.ks.kesildi && Savas.ks.e; KAM_ODAK.copy(ksA ? Savas.ks.e.poz : O.p.poz).add(V3(0, 0.45, 0));     // JAM v3f: kesitte ışın hedeften (Reis kaçış kesitinde kamera değirmenin içinde kalıyordu)
  KAM_YON.subVectors(kp, KAM_ODAK); const L = KAM_YON.length(); if (L < 0.3) return; KAM_YON.divideScalar(L);
  let en = L;
  // arazi: ışın boyunca yükseklik örnekle
  for (let i = 1; i <= 8; i++) { const s = L * i / 8, x = KAM_ODAK.x + KAM_YON.x * s, z = KAM_ODAK.z + KAM_YON.z * s;
    if (KAM_ODAK.y + KAM_YON.y * s < (O.suKam ? yukseklik(x, z) : zemin(x, z)) + 0.35) { en = Math.min(en, L * (i - 1) / 8); break; } }
  KRC.set(KAM_ODAK, KAM_YON); KRC.near = 0; KRC.far = L + 0.4;
  const hedef = [];
  for (const o of kamEngel) if (o && o.visible !== false) hedef.push(o);
  for (const h of D.kamHucre || []) if (h.im.visible && Math.hypot(h.x - KAM_ODAK.x, h.z - KAM_ODAK.z) < (h.agac ? 110 : 200)) hedef.push(h.im);     // JAM v3f: ağaç hücreleri yalnız yakında (ışın maliyeti)
  // JAM v3k: ışın yalnız ön yüzü görür; kuş kök/dal kütlesinin içindeyken arka yüzler kaçıyordu (söğüt k0070). Işın süresince büyük engeller çift yüzlü (render'dan önce geri alınır)
  if (!D.kamMat) { const S2 = new Set(); for (const o of kamEngel) o && o.traverse && o.traverse(m => { if (m.isMesh && m.material && !Array.isArray(m.material) && m.material.side === THREE.FrontSide) S2.add(m.material); });
    for (const h of D.kamHucre || []) { const m = h.im.material; if (m && !Array.isArray(m) && m.side === THREE.FrontSide) S2.add(m); } D.kamMat = [...S2]; }
  for (const m of D.kamMat) m.side = THREE.DoubleSide;
  const vur = KRC.intersectObjects(hedef, true);
  if (vur.length) en = Math.min(en, vur[0].distance - 0.4);
  // JAM v3k: yakın düzlemin dört köşesine paralel ışınlar (tek ışın ince kiriş ve kütük kenarını kaçırıyordu: t31 k0070, k0111)
  { const sg = V3().crossVectors(KAM_YON, V3(0, 1, 0)); if (sg.lengthSq() < 1e-4) sg.set(1, 0, 0); sg.normalize(); const ust = V3().crossVectors(sg, KAM_YON).normalize();
    for (const [a, b] of [[0.45, 0.3], [-0.45, 0.3], [0.45, -0.3], [-0.45, -0.3]]) { const o = KAM_ODAK.clone().addScaledVector(sg, a).addScaledVector(ust, b); KRC.set(o, KAM_YON); KRC.far = L + 0.4;
      const v2 = KRC.intersectObjects(hedef, true); if (v2.length) en = Math.min(en, v2[0].distance - 0.5); } }
  for (const m of D.kamMat) m.side = THREE.FrontSide;
  const oran = kis(en / L, 0.12, 1);
  O.kamCek = oran < (O.kamCek ?? 1) ? oran : (O.kamCek ?? 1) + (oran - (O.kamCek ?? 1)) * (1 - Math.exp(-dt * 3));
  if (O.kamCek < 0.999) {
    kp.copy(KAM_ODAK).addScaledVector(KAM_YON, L * O.kamCek); kp.y += (1 - O.kamCek) * 0.9;
    O.kam.poz.copy(kp); d.C.lookAt(O.kam.bak); O.kamCekOlay = (O.kamCekOlay || 0) + 1;
  }
}

// ---------------- Başlık kamerası ----------------
function baslikKamera() {
  const t = O.t * 0.05;
  O.kam.hedefPoz.set(Math.sin(t) * 14, 6 + Math.sin(O.t * 0.13), -462 + Math.cos(t) * 4);
  O.kam.hedefBak.set(-20, 14, -200); O.kam.k = 1; O.kam.fov = 55;
  const a = aktifKus(); a.grup.position.copy(O.p.poz); a.grup.rotation.set(0, O.p.yaw, 0); a.hedef(0, 0, 1); a.grup.visible = false;     // JAM v2: başlıkta kuş silueti yazıya binmesin (3/3 testçi)
}

// ---------------- Ana adım ----------------
function adim(dtGercek) {
  Kol.guncelle(dtGercek);     // S8: oyun kolu (harita ve menüde de okunur: Start/B ile kapatılır)
  if (window.YK_FOTO && window.YK_FOTO.acik) { window.YK_FOTO.adim(dtGercek); return; }     // S8 adım 6: fotoğraf modunda oyun durur
  if (window.YK_AYAR && window.YK_AYAR.acik) return;
  if (Pusula.harita) return;            // S1: harita açıkken oyun durur (dünya zamanı, girdi, müzik durumu)
  O.t += dtGercek;
  if (O.yavasBit && O.t > O.yavasBit) { O.yavasBit = 0; }
  O.yavas += ((O.yavasBit ? O.yavas : 1) - O.yavas) * (1 - Math.exp(-dtGercek * (S4K ? 6 : 3)));     // S5: oyunda yavaş çekimden dönüş iki kat hızlı (yavaş çekim payı)
  // S2 belgesel sertliği: hitstop dünyayı ve oyuncuyu dondurur (girdi tamponlanır); yavaş çekim yalnız dünyaya, oyuncu en az x0,75
  const svz = Savas.hazir ? Savas.zaman(dtGercek) : null; Savas.sonZaman = svz;
  const dt = dtGercek * O.yavas * (svz ? svz.dunya : 1), dtP = dtGercek * O.yavas * (svz ? svz.oyuncu : 1);
  if (S4K && O.asama === 'ucus') {     // S5: yavaş çekim bütçesi: kayan 60 sn pencerede kesit ve hitstop dışı yavaş çekim en çok YV_BUTCE sn; aşınca süren yavaş çekim kısalır (etkisini yitirmesin, oyun akışı kesilmesin)
    const c0 = O.yavas * (svz ? svz.dunya : 1), say = c0 < 0.9 && !(svz && (svz.kesit || svz.hs)); O.yvAcc = (O.yvAcc || 0) * Math.exp(-dtGercek / 60) + (say ? dtGercek : 0);
    if (O.yvAcc > YV_BUTCE) { let k = false; if (O.yavasBit > O.t) { O.yavasBit = O.t; k = true; } if (Savas.yv && Savas.yv.bit > O.t && !Savas.ks) { Savas.yv.bit = O.t; k = true; } if (k) olay('yavas_kisaldi', { acc: +O.yvAcc.toFixed(2) }); } }
  if (O.asama === 'ucus') { const c = O.yavas * (svz ? svz.dunya : 1); if (svz && svz.hs) O.hsT = (O.hsT || 0) + dtGercek; else if (c < 0.9) { O.yavasT = (O.yavasT || 0) + dtGercek; const k = svz && svz.kesit ? 'kesit' : svz && svz.yavas && O.yavas > 0.95 ? 'savas' : 'genel'; O.yavasK = O.yavasK || {}; O.yavasK[k] = (O.yavasK[k] || 0) + dtGercek; } }     // S5: yavaş çekim ve hitstop payı (oyun süresine oran)
  d.U.uZaman.value += dt;
  if (O.asama === 'baslik') baslikKamera();
  else if (O.asama === 'bitis') { O.kam.k = 0.6; O.kam.hedefBak.copy(O.p.poz).add(V3(0, 6, 0)); }     // S5: kart arkasında kamera yavaşça göle doğru
  else if (O.asama === 'ucus') { if (O.bitisGoster > 0 && (O.bitisGoster -= dtGercek) <= 0) bitis(true); O.oyunT += dtGercek; ucusGuncelle(dtP); ipucuGuncelle(); Savas.guncelle(dt, dtP); }
  girdi.guc = girdi.degis = girdi.kon = false;
  ankaraBekle(dt); taklaGuncelle(dt); tuyGuncelle(dt); cevreGuncelle(dt);
  if (O.asama === 'ucus') Pirilti.guncelle(dt);
  Boss.guncelle(dt);
  { const bd = SAVAS_HAZIR && Boss.dovus(); if (bd && !O.bossDovus && Savas.hazir && Savas.yaziSavasCtx) Savas.yaziSavasCtx(); O.bossDovus = bd; }     // S4: boss dövüşü başlayınca açık büyük kart kapanır (sonra sırayla gelir)
  { const kal = O.taklaHazir - O.t, bek = kal > 0 && (O.suru[O.aktif]?.ad === 'ankara' || (KOLAY && O.asama === 'ucus' && gerekenKus() === 'ankara')), g = $('guc');     // S8 kolay: GÜÇ Ankara'ya geçecekse onun beklemesi görünür
    if (bek !== !!O.gucBek) { O.gucBek = bek; g.classList.toggle('bekle', bek); }
    if (bek) g.style.setProperty('--dol', (100 * (1 - kal / DG('taklaBekle', 'an_zincir'))).toFixed(0) + '%'); }
  kararGuncelle(dtGercek); huzmeGuncelle(d, O.t, d.C.position); yorungeGuncelle(dtGercek);
  for (let i = (D.baliklar || []).length - 1; i >= 0; i--) { const b = D.baliklar[i]; b.t += dt; const u = b.t / 0.9;
    b.m.position.copy(b.x0).addScaledVector(b.v, b.t); b.m.position.y = 3.2 * Math.sin(Math.min(1, u) * Math.PI) - 0.3;
    b.m.lookAt(b.m.position.clone().add(V3(b.v.x, 3.2 * Math.PI / 0.9 * Math.cos(u * Math.PI), b.v.z)));
    if (u >= 1) { sicrama(V3(b.m.position.x, 0.05, b.m.position.z), 0.6); d.S.remove(b.m); D.baliklar.splice(i, 1); } }
  for (const s of O.suru) s.kus.guncelle(dt);
  P.guncelle(dt, d.C, d.R.domElement.height); PI.guncelle(dt, d.C, d.R.domElement.height); if (S8K) Vfx.guncelle(dt);
  // havada süzülen ışık zerreleri
  if (rnd() < (AZ ? 0.3 : 0.6)) { const c = O.kam.poz, f = V3().subVectors(O.kam.bak, c).setY(0).normalize();
    PI.ekle({ x: c.clone().addScaledVector(f, 16 + rnd() * 34).add(V3((rnd() - 0.5) * 40, (rnd() - 0.3) * 9, (rnd() - 0.5) * 10)), v: V3((rnd() - 0.5) * 0.4, 0.15 + rnd() * 0.3, (rnd() - 0.5) * 0.4),
      omur: 3 + rnd() * 3, boy: 0.08 + rnd() * 0.1, alfa: 0.35, renk: [0.8, 1, 0.75], surt: 0.2 }); }   // süs zerresi yeşilimsi, yarı yoğun
  yaziGuncelle();
  // kamera
  const K = O.kam, k = 1 - Math.exp(-dtGercek * K.k);
  K.poz.lerp(K.hedefPoz, k); K.bak.lerp(K.hedefBak, k);
  const zm = O.suKam ? yukseklik(K.poz.x, K.poz.z) + 0.4 : zemin(K.poz.x, K.poz.z) + 0.5; if (K.poz.y < zm) K.poz.y = zm;
  if (O.suKam && K.poz.y > -0.2) K.poz.y = -0.2;
  if (!(O.p.dalis && O.p.dalis.faz === 'su')) O.suKam = false;
  d.C.position.copy(K.poz); d.C.lookAt(K.bak);
  kameraCarpisma(dtGercek); if (O.asama === 'ucus') kameraKoni();
  Savas.sarsinti(dtGercek, d.C);
  Sualti.guncelle(dtGercek, O.asama === 'ucus' && O.p.poz.y < 0 ? O.p.poz : null);
  muzikGuncelle();
  d.C.fov += (K.fov - d.C.fov) * k; if (O.degisFov !== undefined) { const u = (O.t - O.degisFov) / 0.4; if (u >= 0 && u < 1) d.C.fov += 9 * Math.sin(u * Math.PI) * (1 - u) * Math.min(1, k * 3); } d.C.updateProjectionMatrix();
  d.gok.grup.position.set(d.C.position.x, 0, d.C.position.z);
  gunesTakip(d, O.asama === 'ucus' ? O.p.poz : K.bak);
  hucreGuncelle(d, d.C.position);
  if (TEL && O.ankara) O.ankara.grup.visible = O.ankaraVar || O.ankara.grup.position.distanceTo(d.C.position) < 300;     // S5: sürüye katılan Ankara her zaman görünür (önceden uzakta gizlenip katılınca gizli kalabiliyordu)     // S3: sazlıkta bekleyen Ankara (39 bin üçgen) uzakta çizilmez
  // S7: takipçi kuş kalkışta kameranın 1-2 m önünden geçince ekranın altında biçimsiz leke oluyordu (telefon insan testi karesi): kameraya 2,4 m'den yakınsa gizlenir, uzaklaşınca yalnız bizim gizlediğimiz geri açılır
  O.suru.forEach((s2, i2) => { const g = s2.kus.grup; if (i2 === O.aktif) { if (g.userData.yakinGizli) { g.visible = true; g.userData.yakinGizli = false; } return; }
    const yak = O.asama === 'ucus' && (g.position.distanceTo(d.C.position) < (Savas.ks ? 9 : 2.4) ||     /* JAM v3n: kesitte (fov 30) takipçi 3-8 m'de ekranı kaplıyordu (v3l k0138-k0140, testçiler 3/3 '04:51 tek renk kare') */ (O.p.dalis && O.p.poz.y < 0.5)); /* JAM v2: su altında takipçi gizli */ if (yak && g.visible) { g.visible = false; g.userData.yakinGizli = true; } else if (!yak && g.userData.yakinGizli) { g.visible = true; g.userData.yakinGizli = false; } });
  for (const [o, r, canli] of D.telUzak || []) { const v = Math.hypot(o.position.x - d.C.position.x, o.position.z - d.C.position.z) < r; if (canli) o.traverse(m => { if (m.isMesh) m.visible = v; }); else o.visible = v; }
  fantastikGuncelle(D.fan, d.C, d.R.domElement.height);
  if (Pusula.c) Pusula.hud(O.asama === 'ucus');      // S1: DOM şerit, görev satırı, kenar oku (kamera güncellendikten sonra)
  Savas.hud(O.asama === 'ucus');                    // S2: dayanıklılık, hedef cesareti, kilit halkası, düğme beklemeleri
}
// ---------------- Uyarlanır müzik: oyun durumundan katman seçimi ----------------
const MZ = { i: 0, son: null, esik: 60 };
function muzikDuzey() { return O.bitti || Boss.durumlar().bekci === 'kacis' ? 1 : Math.min(0.95, 0.8 + O.bulunan * 0.025); }     // JAM v2: müzik +4 dB (kayıtta efektin 7 LU altındaydı)     // S5: kaçışta müzik tam açılır
function muzikSec() {
  const p = O.p, bd = Boss.durumlar(), cR = Canli.reis, cB = Canli.baykus;
  const uzR = cR && cR.g.visible !== false ? cR.g.position.distanceTo(p.poz) : 1e9;
  const uzB = cB ? cB.g.position.distanceTo(p.poz) : 1e9;
  // perde/kaçış sonu tehdit değil; perde 1 sonrası çatıdaki Reis yalnız Ankara sürüdeyken (perde 2 yakın) gerilim verir
  const bitti = d => d === 'kacis' || d === 'bitti' || (d === 'cekil' && !O.ankaraVar);
  if (Sualti.aktif || p.poz.y < 0) return 'sualti';                       // su altı her şeyin önünde
  if (bd.bekci === 'kacis' || O.asama === 'bitis') return 'zafer';           // S5: Bekçi kaçtı: zafer (müzik tam açık)
  if (Boss.dovus() || Savas.aktif()) return 'savas';                       // Reis ya da Gölge dövüşü; S2/S3 karşılaşma
  if (Savas.gerilim()) return 'gerilim';                                    // S3: karşılaşma alanı 60 m içinde, savaş başlamadı
  if ((!bitti(bd.reis) && uzR < MZ.esik) || (!bitti(bd.golge) && uzB < MZ.esik)) return 'gerilim';   // boss 60 m içinde, dövüş yok
  if (Boss.bekci.hazir() && (bd.bekci === 'uyku' || bd.bekci === 'bekle') && Math.hypot(p.poz.x - DENGE.bekci.merkez[0], p.poz.z - DENGE.bekci.merkez[1]) < DENGE.bekci.arena + MZ.esik) return 'gerilim';
  return p.hiz > 20 ? 'kesif_hareket' : 'kesif_sakin';
}
function muzikGuncelle() {
  if (O.asama !== 'ucus' && O.asama !== 'bitis') return;
  const d = muzikSec(); MZ.son = d; Muzik.durum(d);
  { const p = O.p.poz; Ortam.guncelle(0, { x: p.x, z: p.z, w: BW, sualti: d === 'sualti', savas: d === 'savas', sessiz: !!Ses.sessiz, muzik: Muzik.cikis ? Muzik.cikis.gain.value : 0.5 }); }     // S7: ortam katmanı biyom ağırlığıyla
  if (d.startsWith('kesif')) Muzik.yogunluk(Math.max(0, Math.min(1, (O.p.hiz - 16) / 10)));   // 16 altı sakin, 26 üstü tam hareket
  { const p = O.p, su = d === 'sualti' || p.poz.y < 0, yer = Math.max(0, yukseklik(p.poz.x, p.poz.z) < 0 ? 0 : 99);     // JAM v3: kuş katmanı, hız yoğunluğu, su altı süzgeci, alçak su sesi, SHIFT çağrısı
    Muzik.oyun && Muzik.oyun({ kus: aktifAd(), hiz: Math.max(0, Math.min(1, (p.hiz - 8) / 18)), su, dalis: p.dalis ? p.dalis.faz : null, gerek: O.suru.length >= 2 ? (gerekenKus() || (Halka.acik && Halka.bilgi().uzak !== null && Halka.bilgi().uzak < 120 ? Halka.bilgi().ister : null)) : null });
    Ses.konum && Ses.konum({ su, alcak: yer ? 0 : Math.max(0, Math.min(1, (9 - p.poz.y) / 7)), don: girdi.don || 0 }); }
  // perde/kaçış sonu zafer: olay kaydından (kayıttan yükleme olayları sayılmaz)
  for (let i = MZ.i; i < O.olaylar.length; i++) { const o = O.olaylar[i];
    if (o.ad === 'savas_basla' && Muzik.vurgu) Muzik.vurgu('dolgu');     // JAM v3: karşılaşma girişinde bendir dolgusu
    if (o.ad === 'savas_basla' && !o.yuklendi && O.ankaraVar && (O.svSecIp || 0) < 1) { O.svSecIp = (O.svSecIp || 0) + 1; O.svSecT = O.t; yaziEkle('ipucu', MSH('sv_sec'), 6.5, { k: 'sv_sec', kalici: true }); }     // JAM v3: karşılaşmada kuş kararı
    if (o.ad === 'boss' && o.b === 'reis' && o.d === 'kovalama' && !o.yuklendi && O.ankaraVar && !O.reisIpT) { O.reisIpT = O.t; yaziEkle('ipucu', MSH('reis_kas'), 6, { k: 'reis_kas', kalici: true }); }     // JAM v3: sürüye karşı kuş kararı
    if (O.oyunT > 1.5 && !o.yuklendi && (o.ad === 'reis_perde1' || o.ad === 'golge_kacti' || o.ad === 'bekci_derin' || o.ad === 'bekci_kacti' || (o.ad === 'boss' && o.b === 'reis' && o.d === 'kacis' && !o.yuklendi))) { Muzik.stinger('zafer'); olay('muzik_zafer', { kaynak: o.ad }); ipucuSil(['boss_q_reis', 'boss_q_golge', 'reis_kas', 'sv_sec']); } }
  MZ.i = O.olaylar.length;
}
function ipucuGuncelle() {
  // yalnız ilk 30 sn kısa kontrol ipucu; sonra yazı yok
  if (O.oyunT > 30) { if (O.ipuclari.length) O.ipuclari = []; return; }
  if (O.ipuclari.length && O.oyunT >= O.ipuclari[0][0]) { const [, a, s] = O.ipuclari.shift(); yaziEkle('ipucu', M(a), s, { k: a }); }
}
function ciz() { if (Son.composer) Son.ciz(); else d.R.render(d.S, d.C); }     // S8: son işleme açıksa composer (bütçe sayımı son.js'te geçişlerin toplamı)

let onceki = performance.now(), fpsSay = 0, fpsT = performance.now(); O.fps = 0;
function dongu() {
  requestAnimationFrame(dongu);
  const simdi = performance.now(), dt = Math.min(0.05, (simdi - onceki) / 1000); onceki = simdi;
  if (O.asama !== 'yukleniyor') adim(dt);
  ciz();
  fpsSay++; if (simdi - fpsT > 1000) { O.fps = fpsSay * 1000 / (simdi - fpsT); fpsSay = 0; fpsT = simdi; }
}

$('b_basla').addEventListener('click', () => basla());
$('bt_devam').addEventListener('click', () => bitisKapat());
$('b_b2').addEventListener('click', () => { if (B2K) bolum2(); });
$('bt_b2').addEventListener('click', () => { if (B2K) bolum2(); });
$('bt_bastan').addEventListener('click', () => { Kayit.sifirla(); location.reload(); });
$('b_tr').addEventListener('click', () => { dil = 'tr'; try { localStorage.setItem('yk_dil', dil); } catch (e) { /* yok */ } metinleriYaz(); suruHud(); });
$('b_en').addEventListener('click', () => { dil = 'en'; try { localStorage.setItem('yk_dil', dil); } catch (e) { /* yok */ } metinleriYaz(); suruHud(); });
$('b_ses').addEventListener('click', () => { Ses.ayarla(!Ses.acik); metinleriYaz(); });
$('b_tam').addEventListener('click', () => tamEkran());
cubukKur();

// ---------------- Test kancaları ----------------
const SABIT = 1 / 30;
window.OYUN = {
  bolum: 1,
  durum: () => ({ asama: O.asama, t: +O.t.toFixed(2), poz: O.p.poz.toArray().map(x => +x.toFixed(1)), hiz: +O.p.hiz.toFixed(1), bolge: O.bolge, kus: O.suru[O.aktif]?.ad,
    suru: O.suru.map(s => s.ad), bulunan: O.bulunan, konma: O.p.konma?.n.ad || null, fps: +O.fps.toFixed(1), sayac: O.sayac, sis: +d.S.fog.density.toFixed(4),
    ziyaret: [...O.ziyaret], fantastik: O.fantastik, altyazi: $('altyazi').classList.contains('gorunur') ? $('altyazi').textContent : '' }),
  olaylar: () => O.olaylar,
  ilerle(sn) { const n = Math.round(sn / SABIT); for (let i = 0; i < n; i++) adim(SABIT); },
  // S2: ince adımla ilerle (hitstop ölçümü için 1/240 sn); her adımda Savas.zaman çarpanları kaydedilir
  ilerleInce(sn, dt = 1 / 240) { const n = Math.round(sn / dt), z = []; for (let i = 0; i < n; i++) { adim(dt); const s = Savas.sonZaman; z.push(s ? [+O.t.toFixed(4), s.dunya, s.oyuncu] : [+O.t.toFixed(4), 1, 1]); } return z; },
  ilerleKadarInce(ad, maxSn = 5, dt = 1 / 240) { const bas = O.olaylar.length; let n = 0; while (!O.olaylar.slice(bas).some(o => o.ad === ad) && n < maxSn / dt) { adim(dt); n++; } return O.olaylar.slice(bas).some(o => o.ad === ad); },
  ilerleKadar(ad, maxSn = 300, sonra = 0) {
    const bas = O.olaylar.length; let n = 0;
    while (!O.olaylar.slice(bas).some(o => o.ad === ad) && n < maxSn / SABIT) { adim(SABIT); n++; }
    const ok = O.olaylar.slice(bas).some(o => o.ad === ad); this.ilerle(sonra); return ok;
  },
  // oto pilotla bir tüye uç (yalnız uçuş fiziği; ışınlama yok)
  tuyeUc(i) { if (O.p.konma) kalk(); PILOT.aktif = true; PILOT.hedefler = tuyRotasi(i); },
  pilotDur() { PILOT.aktif = false; PILOT.hedefler = []; },
  noktayaUc(x, y, z) { if (O.p.konma) kalk(); PILOT.aktif = true; PILOT.hedefler = [V3(x, y, z)]; },
  pilotKalan: () => PILOT.hedefler.length,
  // oto pilotla hedefe yaklaş: yatay uzaklık 'uzak'tan az olana dek sabit adım
  ucKadar(x, y, z, uzak = 30, maxSn = 120) { this.noktayaUc(x, y, z); let n = 0;
    while (Math.hypot(O.p.poz.x - x, O.p.poz.z - z) > uzak && n < maxSn / SABIT) { adim(SABIT); n++; }
    return +Math.hypot(O.p.poz.x - x, O.p.poz.z - z).toFixed(1); },
  tuyKadar(i, maxSn = 200) { this.tuyeUc(i); let n = 0; while (!O.tuyler[i].alindi && n < maxSn / SABIT) { adim(SABIT); n++; } return { alindi: O.tuyler[i].alindi, sn: +(n * SABIT).toFixed(1) }; },
  // kamera kareleri için: bir noktadan bir noktaya bak (test görüntüsü)
  bak(px, py, pz, bx, by, bz, fov = 55) { O.kam.poz.set(px, py, pz); O.kam.hedefPoz.set(px, py, pz); O.kam.bak.set(bx, by, bz); O.kam.hedefBak.set(bx, by, bz); O.kam.fov = fov; d.C.fov = fov; O.asama = 'serbestKam'; this.ilerle(0.1); },
  ucusaDon() { O.asama = 'ucus'; },
  izBilgi: () => { const h = izHedefi(); return { hedef: h && h.toArray().map(x => +x.toFixed(1)), sazAdim: O.sazAdim, yaw: +O.p.yaw.toFixed(2), turuncu: P.p.filter(q => q.renk[2] === 0.72).length, P: P.p.length }; },
  tuyler: () => O.tuyler.map(t => ({ i: t.i, ad: t.ad, gizli: t.gizli, alindi: t.alindi, poz: t.g.position.toArray().map(x => +x.toFixed(1)) })),
  konmalar: () => konmalar.map(n => ({ ad: n.ad, poz: n.poz.toArray().map(x => +x.toFixed(1)) })),
  tus(kod, bas) { tus[kod] = bas; if (bas && kod === 'KeyF') girdi.kon = true; if (bas && kod === 'KeyE') girdi.guc = true; if (bas && kod === 'KeyQ') girdi.degis = true; },
  ciz, basla, cizBilgi: () => { ciz(); const r = d.R.info.render; return { cagri: r.calls, ucgen: r.triangles }; },
  dil: x => { dil = x; metinleriYaz(); suruHud(); },
  // P1 kancaları
  git(x, y, z, yaw = 0) { if (Gelisim.acik) Gelisim.ac(false); O.p.konma = null; O.p.dalis = null; O.p.poz.set(x, y, z); O.p.yaw = yaw; O.p.hiz = 0; O.p.vy = 0; konYaz(); },
  isik: () => Gelisim.durum(), isikVer: n => Gelisim.kazan(n), satinAl: k => Gelisim.satinAl(k),
  kayit: { oku: () => Kayit.ham(), sifirla: () => Kayit.sifirla(), yaz: () => Kayit.yaz(true) },
  kol: () => Kol.bilgi(), ayar: () => ({ kamYon: d.C.getWorldDirection(V3()).toArray().map(x => +x.toFixed(3)), acik: Ayar.acik, foto: Foto.acik, fotoSay: Foto.sayi, blob: Foto.sonBlob || 0, ayar: Kayit.veri.ayar, AYAR: { ...AYAR }, kolay: KOLAY, sesDuzey: Ses.duzey || null }), fotoAc: () => Foto.ac(), fotoKapat: () => Foto.kapat(), fotoKaydet: () => Foto.kaydet(), ayarAc: () => Ayar.ac(), ayarKapat: () => Ayar.kapat(), vfx: () => Vfx.bilgi(), kalite: () => ({ ...Kalite.bilgi(), son: Son.bilgi(), tel: TEL, az: AZ }), sonAc: a => Son.ac(a), sonEtki: (ad, v) => Son.etki(ad, v), kolay: () => KOLAY, gerekenKus: () => gerekenKus(), metin: k => MS(k), metinD: k => MD(k), metinP: k => MP(k),
  yuvaAcik: () => !!Gelisim.acik,
  pirilti: { yak: i => Pirilti.yak(i), bilgi: () => Pirilti.bilgi() },
  p1: () => ({ nefes: +(O.p.nefes ?? 0).toFixed(2), yorgun: !!O.p.yorgun, sersem: O.p.sersem > O.t, taklaHazir: +O.taklaHazir.toFixed(2), kamCek: +(O.kamCek ?? 1).toFixed(3), kamCekSay: O.kamCekOlay || 0,
    kam: d.C.position.toArray().map(x => +x.toFixed(2)) }),
  ekip(adlar) { if (adlar.includes('ankara') && !O.ankaraVar) ankaraKatil(); },
  konHemen(i, menu = false) { const n = konmalar[i]; if (n) { konKur(n, true); O.p.konma.menu = menu; olay('kon', { yer: n.ad }); adim(SABIT); O.kam.poz.copy(O.kam.hedefPoz); O.kam.bak.copy(O.kam.hedefBak); } return n?.ad; },
  yawAyar(y) { O.p.yaw = y; },
  sualti: () => Sualti.bilgi(),
  // yazı kuyruğu: şu an açık olan, bekleyenler, DOM'da görünür sınıfı taşıyan yazılar
  yazi: () => ({ simdi: YZ.simdi?.tur || null, kuyruk: YZ.kuyruk.map(x => x.tur),
    gorunur: ['hatira', 'bolumkart', 'kus_kart', 'altyazi'].filter(i => $(i).classList.contains('gorunur')),
    // görünür yazıların (HUD kuş adı dahil) dikdörtgen kesişmeleri
    kesisim: (() => { const L = ['hatira_b', 'hatira_y', 'bolum_ad', 'kus_kart', 'altyazi', 'kus_ad', 'gorev_y', 'pu_uzak'].map(i => { const e = $(i), k = e.closest('.kat') || e; let op = 1;
        for (let x = e; x && x !== document.body; x = x.parentElement) op *= +getComputedStyle(x).opacity; return { i, op, r: e.getBoundingClientRect(), bos: !e.textContent.trim() }; })
        .filter(x => x.op > 0.04 && !x.bos && x.r.width > 0);
      const o = []; for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) { const p = L[a].r, q = L[b].r;
        if ((L[a].i.startsWith('hatira') && L[b].i.startsWith('hatira'))) continue;
        if (p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom) o.push([L[a].i, L[b].i]); } return o; })(),
    opak: ['hatira', 'bolumkart', 'kus_kart', 'altyazi'].map(i => [i, +getComputedStyle($(i)).opacity]).filter(x => x[1] > 0.04) }),
  boss: { yukaOlc: () => Boss.yukaOlc(), yukaSifirla: () => Boss.yukaSifirla(), reisCes: v => Boss.reisCes(v), kargaPoz: () => Boss.kargaPoz(), cubuk: () => Boss.cubuk(), baslat: (ad, dd) => Boss.zorla(ad, dd), durum: () => Boss.ozet(), bilgi: ad => Boss.telgraf(ad), carkDur: b => Boss.carkDur(b), dovus: () => Boss.dovus(), kolNoktasi: (i, r, ara) => Boss.kolNoktasi(i, r, ara), ekran: () => Boss.ekran() },
  gun: () => O.gunKademe || 0,
  yavasPay: () => ({ yavas: +(O.yavasT || 0).toFixed(2), hitstop: +(O.hsT || 0).toFixed(2), oyunT: +O.oyunT.toFixed(1), kaynak: Object.fromEntries(Object.entries(O.yavasK || {}).map(([k, v]) => [k, +v.toFixed(2)])) }),
  bitis: () => ({ asama: O.asama, bitti: !!O.bitti, kayit: !!O.bittiKayit, kart: $('bitiskart').classList.contains('gorunur'), metin: $('bitiskart').innerText, sure: O.bitisSure, oyunT: +O.oyunT.toFixed(1), gizli: !!O.gizliSon, boranF: +(O.boranF || 0).toFixed(2) }), bitisKapat: () => bitisKapat(), bitisZorla: () => { if (TEST) bitis(false); }, sesDurum: () => (Ses.ctx ? Ses.ctx.state : null),     /* JAM: yalnız test kipinde bitiş kartı karesi */
  biyom: () => ({ bolge: O.biyom, w: [...BW].map(x => +x.toFixed(3)), sis: '#' + d.S.fog.color.getHexString() }),
  takimHaritasi: () => D.fan?.takim || null,
  sisDenizi: () => ({ ...SisDenizi.bilgi(), ic: +(O.sisIc || 0).toFixed(3) }),
  sirt: () => sirtOlcu(),
  manzara: () => Manzara.bilgi(), kapi: () => Kapi.bilgi(), kapiYan: (k, x, z) => Kapi.perdeYan(k, x, z), guvercin: () => Canli.bilgi().guvercin,
  // S1 Yuva Pusulası
  pusula: () => Pusula.bilgi(), shift: () => Shift.bilgi(), halka: () => Halka.bilgi(), yildiz: () => [...(O.yildiz || [])], gorevZorla: i => { Pusula.zorla = i ? i - 1 : null; Pusula.guncelle(0); Pusula.hud(O.asama === 'ucus'); return Pusula.bilgi(); },
  ruzgar: () => Pusula.ruzgar(), pusulaSutun: v => { Pusula.sutun.visible = v; }, harita: a => Pusula.haritaAc(a), izSay: () => PI.p.concat(P.p).filter(q => q.iz).length,
  sutunSay: () => { let n = 0; d.S.traverseVisible(m => { if (m.isMesh && m.geometry.type === 'PlaneGeometry' && m.geometry.parameters.height === 70 && m.material.blending === THREE.AdditiveBlending) n++; }); return n; },
  zincir: () => import('./pusula.js').then(m => m.ZINCIR.map(z => ({ id: z.id, yer: z.yer, savas: !!z.savas }))),
  sisDeniziAc() { SisDenizi.acik = SisDenizi.hedef = 1; SisDenizi.cekildi = true; },   // test karesi: bölüm sonu görünümü (olay yazmaz)
  ortam: () => Ortam.bilgi(), ortamOrnek: () => Ortam.ornekle(), ortamOrtalama: () => Ortam.ortalama(),     // S7: aktif ortam katmanı, kazançlar, analyser RMS
  muzik: () => ({ ...(Muzik.bilgi ? Muzik.bilgi() : {}), sec: MZ.son, hazir: Muzik.hazir, stinger: Muzik.kayit.filter(k => k.tur === 'stinger').map(k => k.ad), gecis: Muzik.kayit.filter(k => k.tur === 'gecis').length, eski: !!Ses.muzik, anaKazanc: Ses.ana ? Ses.ana.gain.value : null, ayniCtx: !!Muzik.ctx && Muzik.ctx === Ses.ctx, cikis: Muzik.cikis ? +Muzik.cikis.gain.value.toFixed(3) : null, durumlar: Boss.durumlar() }),
  // Ç2 görüş perdesi (K2): a yuva taşından (taş + 3 m) b bölgesinin ana yapısı görünür mü. Yön serbest (oyuncu dönebilir: en kötü durum).
  // Bir nokta görünür = sis katsayısı (FogExp2, taştaki gerçek yoğunluk) 0,9 altında ve görüş çizgisi araziye, sis denizine,
  // sis duvarına ya da büyük yapılara (kamera engelleri) takılmıyor. Dönüş: görünen nokta listesi.
  gorunur(a, b) { const n = konmalar.find(k => k.ad === a), Y = ANA_YAPI[b]; if (!n || !Y) return null;
    const goz = n.poz.clone().add(V3(0, 3, 0)); this.git(goz.x, goz.y, goz.z, 0); O.p.konma = null; this.ilerle(3);
    const yog = d.S.fog.density, gor = [];
    const hedef = []; for (const o of kamEngel) if (o && o.visible !== false) hedef.push(o); for (const h of D.kamHucre || []) if (h.im.visible) hedef.push(h.im);
    for (const [x, yh, z] of Y) { const y = zemin(x, z) + yh, P2 = V3(x, y, z), L = P2.distanceTo(goz), sis = Math.max(1 - Math.exp(-yog * yog * L * L), sm(PERDE[0], PERDE[1], L));
      if (sis >= 0.9) continue;
      let ortu = null; for (let i = 1; i < 60; i++) { const u = i / 60, q = V3().lerpVectors(goz, P2, u);
        if (q.y < zemin(q.x, q.z) - 0.5) { ortu = 'arazi'; break; }
        if (SisDenizi.ortuyor && SisDenizi.ortuyor(q)) { ortu = 'sis'; break; } }
      if (!ortu) { KRC.set(goz, V3().subVectors(P2, goz).normalize()); KRC.near = 0; KRC.far = L - 6; const v = KRC.intersectObjects(hedef, true); if (v.length) ortu = 'yapi'; }
      if (!ortu) gor.push({ p: [x, +y.toFixed(1), z], uz: Math.round(L), sis: +sis.toFixed(2) }); }
    return gor; },
  hizAyar(v) { O.p.hiz = v; },
  yorunge: a => { ORB.test = a === null || a === undefined ? null : a; return { yaw: +ORB.yaw.toFixed(3), pitch: +ORB.pitch.toFixed(3), surukle: ORB.surukle }; },
  geriDon: () => !!O.p.geriDon,
  // S4: ekranda kuşların kapladığı alan (birleşik ekran kutusu / ekran alanı). adlar: 'oyuncu', 'reis', 'baykus', 'd<i>' (savaş düşmanı)
  kutuEkran(adlar) { d.C.updateMatrixWorld(); const K = new THREE.Box3(), v = V3(); let x0 = 9, y0 = 9, x1 = -9, y1 = -9, n = 0;
    const ekle = (b) => { for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(d.C); if (v.z > 1) continue; n++;
      x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } };
    for (const a of adlar) { if (a === 'oyuncu') ekle(K.setFromObject(aktifKus().grup)); else if (a === 'reis' && Canli.reis) ekle(K.setFromObject(Canli.reis.g)); else if (a === 'baykus' && Canli.baykus) ekle(K.setFromObject(Canli.baykus.g));
      else if (a === 'kilit' && Savas.kilit) { const e = Savas.kilit, r = e.boss ? (e.key === 'reis' && Canli.reis ? 0 : e.r) : DENGE.savas.tip[e.tip].acik / 2; if (r) ekle(new THREE.Box3(e.poz.clone().subScalar(r), e.poz.clone().addScalar(r))); else ekle(K.setFromObject(Canli.reis.g)); }
      else if (a[0] === 'd') { const e = Savas.dusman[+a.slice(1)]; if (e) { const r = DENGE.savas.tip[e.tip].acik / 2; ekle(new THREE.Box3(e.poz.clone().subScalar(r), e.poz.clone().addScalar(r))); } } }
    if (!n) return 0; const cx0 = Math.max(-1, x0), cx1 = Math.min(1, x1), cy0 = Math.max(-1, y0), cy1 = Math.min(1, y1);
    return +Math.max(0, (cx1 - cx0) * (cy1 - cy0) / 4).toFixed(3); },
  sisYog: () => +d.S.fog.density.toFixed(5),
  kamIcinde: () => { const c = d.C.position, r = []; d.S.traverse(m => { if (!m.isMesh || m.visible === false) return; if (m.isInstancedMesh) return; const b = new THREE.Box3().setFromObject(m); if (b.containsPoint(c)) r.push([m.name || m.parent?.name || '?', kamEngel.includes(m) || kamEngel.some(o => o && (o === m || (o.getObjectById && o.getObjectById(m.id)))), b.min.toArray().map(x => +x.toFixed(1)), b.max.toArray().map(x => +x.toFixed(1))]); }); return { kam: c.toArray().map(x => +x.toFixed(1)), r }; },     // JAM v3k test
  kamIsin: () => { const a = O.p.poz.clone().add(V3(0, 0.45, 0)), c = d.C.position.clone(), y = c.clone().sub(a), L = y.length(); y.normalize(); const rc = new THREE.Raycaster(a, y, 0, L + 0.4); D.sogut.traverse(m => { if (m.isMesh) m.material.side = THREE.DoubleSide; }); const v = rc.intersectObject(D.sogut, true); D.sogut.traverse(m => { if (m.isMesh) m.material.side = THREE.FrontSide; }); return { L: +L.toFixed(2), vur: v.slice(0, 3).map(x => +x.distance.toFixed(2)), cek: O.kamCek, kapali: !!O.kamKapali, konma: !!O.p.konma, asama: O.asama, sogutGor: D.sogut.visible, kamEngelde: kamEngel.includes(D.sogut) }; },     // JAM v3k test
  kamHucreTest: () => { const a = O.p.poz.clone().add(V3(0, 0.45, 0)), c = d.C.position.clone(), y = c.clone().sub(a), L = y.length(); y.normalize(); const out = []; for (const h of (d.hucreler || [])) { if (!h.im.visible) continue; const u = Math.hypot(h.x - a.x, h.z - a.z); if (u > 150) continue; const s0 = h.im.material.side; h.im.material.side = THREE.DoubleSide; const v = new THREE.Raycaster(a, y, 0, L + 0.4).intersectObject(h.im, false); h.im.material.side = s0; if (v.length) out.push([h.im.name, !!h.kamEngel, !!h.agac, Math.round(u), +v[0].distance.toFixed(2)]); } return { L: +L.toFixed(2), out, p: O.p.poz.toArray().map(x => +x.toFixed(1)) }; },     // JAM v3k test
  degKutu: () => { const b = new THREE.Box3().setFromObject(D.degirmen); return [b.min.toArray().map(x => +x.toFixed(1)), b.max.toArray().map(x => +x.toFixed(1))]; },     // JAM v3k test
  // S5 (Burns QC): kuşların ekran kutusu ile sağ alt düğmelerin (ve sol alt çubuğun) kesişimi. Dönüş: düğme başına kesişen piksel alanı ve kuş kutusuna oranı
  hudKesisim(adlar) { d.C.updateMatrixWorld(); const K = new THREE.Box3(), v = V3(), W = innerWidth, Hh = innerHeight, kutular = [];
    const kutu0 = b => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, n = 0; for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(d.C); if (v.z > 1) continue; n++;
      const px = (v.x + 1) / 2 * W, py = (1 - v.y) / 2 * Hh; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); } return n ? [Math.max(0, x0), Math.max(0, y0), Math.min(W, x1), Math.min(Hh, y1)] : null; };
    // kuş: modelin köşe noktalarının izdüşümü (AABB köşeleri yakın kamerada şişer); rakip (örnekli sürü): ekrana paralel kanat açıklığı dairesi
    const noktalar = g => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, n = 0; g.updateMatrixWorld(true); g.traverse(m => { if (!m.isMesh || !m.geometry.attributes.position) return; const P2 = m.geometry.attributes.position, st = Math.max(1, Math.floor(P2.count / 600));
      for (let i = 0; i < P2.count; i += st) { v.fromBufferAttribute(P2, i).applyMatrix4(m.matrixWorld).project(d.C); if (v.z > 1) continue; n++; const px = (v.x + 1) / 2 * W, py = (1 - v.y) / 2 * Hh; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); } });
      return n ? [Math.max(0, x0), Math.max(0, y0), Math.min(W, x1), Math.min(Hh, y1)] : null; };
    const daire = (c, r) => { const sg = V3().setFromMatrixColumn(d.C.matrixWorld, 0), up = V3().setFromMatrixColumn(d.C.matrixWorld, 1), m0 = c.clone().project(d.C); if (m0.z > 1) return null;
      const a = c.clone().addScaledVector(sg, r).project(d.C), b2 = c.clone().addScaledVector(up, r * 0.55).project(d.C), rx = Math.abs(a.x - m0.x) / 2 * W, ry = Math.abs(b2.y - m0.y) / 2 * Hh, cx = (m0.x + 1) / 2 * W, cy = (1 - m0.y) / 2 * Hh;
      return [Math.max(0, cx - rx), Math.max(0, cy - ry), Math.min(W, cx + rx), Math.min(Hh, cy + ry)]; };
    for (const a of adlar) { let k = null; if (a === 'oyuncu') k = noktalar(aktifKus().grup); else if (a === 'kilit' && Savas.kilit) { const e = Savas.kilit; k = e.boss && e.key === 'reis' && Canli.reis ? noktalar(Canli.reis.g) : daire(e.poz, e.boss ? e.r : DENGE.savas.tip[e.tip].acik / 2); } else if (a[0] === 'd') { const e = Savas.dusman[+a.slice(1)]; if (e) k = daire(e.poz, DENGE.savas.tip[e.tip].acik / 2); }
      else if (a === 'reis' && Canli.reis) k = noktalar(Canli.reis.g); if (k) kutular.push([a, k]); }
    const dug = [...document.querySelectorAll('#dugmeler button, #cubuk')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && getComputedStyle(e).display !== 'none' && !e.classList.contains('gizli'); });
    const o = []; let top = 0;
    for (const [a, k] of kutular) for (const e of dug) { const r = e.getBoundingClientRect(), ix = Math.max(0, Math.min(k[2], r.right) - Math.max(k[0], r.left)), iy = Math.max(0, Math.min(k[3], r.bottom) - Math.max(k[1], r.top));
      if (ix * iy > 0) { o.push({ kus: a, dug: e.id, px: Math.round(ix * iy), oran: +(ix * iy / Math.max(1, (k[2] - k[0]) * (k[3] - k[1]))).toFixed(3) }); top += ix * iy; } }
    return { kutular: kutular.map(([a, k]) => [a, k.map(Math.round)]), kesisim: o, toplamPx: Math.round(top) }; },
  // S2 savaş kancaları
  savas: { ipucuMetin: k => MS(k), bilgi: () => Savas.bilgi(), girdi: t => Savas.girdi(t), his: (tur) => Savas.his(tur, O.p.poz.clone().add(V3(0, 0, 3))), kilitDegis: () => Savas.kilitDegis(),
    vurdur: (kayip = 12) => { const e = Savas.dusman.find(x => !['kac', 'gitti'].includes(x.d)) || { id: 'test', poz: O.p.poz.clone().add(V3(0, 0, 2)) }; return Savas.oyuncuyaVurus(e, kayip); },
    dusmanGit: (i, x, y, z) => { const e = Savas.dusman[i]; if (e && !['kac', 'gitti'].includes(e.d)) { e.poz.set(x, y, z); e.v.set(0, 0, 0); } return !!e; },
    durdur: (i, d) => { const e = Savas.dusman[i]; if (e && !['kac', 'gitti'].includes(e.d)) { e.d = d; e.t = 0; e.v.set(0, 0, 0); } },     // kaçan düşman test için geri çağrılmaz
    cesAyar: (i, c) => { const e = Savas.dusman[i]; if (e) e.ces = c; },
    dayanAyar: v => { Savas.dayan = v; }, tuyRenk: () => Savas.tuy.p.map(q => q.renk), kilitSifirla: () => Savas.kilitBirak('test'),
    dusmanAyar: (id, ek) => { const e = Savas.dusman.find(x => x.id === id); if (e) Object.assign(e, ek); return !!e; }, dusmanNo: id => Savas.dusman.findIndex(x => x.id === id), kargaYuka: () => Dusman.kargaYukaOlc(), kargaYukaSifirla: () => Dusman.kargaYukaSifirla(),
    kam: () => ({ poz: d.C.position.toArray().map(x => +x.toFixed(2)), fov: +d.C.fov.toFixed(1), belgesel: document.body.classList.contains('belgesel'), kesit: document.body.classList.contains('kesit') }),
    yonAyar: (i, tur) => { const e = Savas.dusman[i]; if (!e) return; const to = V3().subVectors(O.p.poz, e.poz).setY(0).normalize(); if (tur === 'yan') e.yon.set(-to.z, 0, to.x); else e.yon.copy(to); },
    kilitAyar: i => { const e = Savas.dusman[i]; if (e) Savas.kilitAl(e, 'test'); return !!e; },
    // S6 kancaları: hüner anı tetikle (kilitli ya da ilk rakip hedef), kilitli hedefin ekran konumu (NDC), kamera ölçümü
    huner: (ad) => { Savas.hnSon = {}; Savas.hnGenel = -99; return Savas.huner(ad, { e: Savas.kilit || Savas.dusman.find(x => !['kac', 'gitti'].includes(x.d)) || null }); },
    kilitEkran: () => { const e = Savas.kilit; if (!e) return null; d.C.updateMatrixWorld(); const v = e.poz.clone().project(d.C); return { id: e.id, boss: !!e.boss, poz: e.poz.toArray().map(x => +x.toFixed(2)), L: +e.poz.distanceTo(O.p.poz).toFixed(2), vurulur: e.boss ? !!e.vurulur : true, x: +v.x.toFixed(3), y: +v.y.toFixed(3), z: +v.z.toFixed(3), halka: $('sv_kilit').classList.contains('acik'), ok: $('kenar_ok').classList.contains('rakip') && $('kenar_ok').classList.contains('acik') }; },
    kamOlc: () => Savas.kamOlc || null,
    // S6: çift kuş ekran oranı (model köşe izdüşümü: oyuncu; rakip kanat açıklığı dairesi ya da Reis modeli) birleşik kutusu / ekran
    ciftOran: () => { const r = OYUN.hudKesisim(['oyuncu', 'kilit']).kutular; if (r.length < 2) return null; const W = innerWidth, Hh = innerHeight;
      const x0 = Math.min(...r.map(k => k[1][0])), y0 = Math.min(...r.map(k => k[1][1])), x1 = Math.max(...r.map(k => k[1][2])), y1 = Math.max(...r.map(k => k[1][3]));
      const tek = r.map(([a, k]) => +((k[2] - k[0]) * (k[3] - k[1]) / (W * Hh)).toFixed(3)); return { oran: +((x1 - x0) * (y1 - y0) / (W * Hh)).toFixed(3), tek }; }, kamZorla: (px, py, pz, bx, by, bz) => { O.kam.poz.set(px, py, pz); O.kam.bak.set(bx, by, bz); d.C.position.copy(O.kam.poz); d.C.lookAt(O.kam.bak); d.C.updateMatrixWorld(); Savas.hud(true); return d.C.position.toArray(); }, bossAday: () => (Savas.bossL || []).map(v => ({ id: v.id, vurulur: v.vurulur, uzak: +v.poz.distanceTo(O.p.poz).toFixed(1) })),
    tipAl: () => Savas.tipListe(), kesitAtla: () => Savas.kesitAtla('test'), kanatBirak: () => Savas.kanatBirak(), dusmanYukle: t => Dusman.yukle(t),
    alanGit: id => { const a = ALANLAR.find(x => x.id === id); return a ? a.merkez : null; }, atmacaDonus: v => { Savas.donusBirik = v; },
    ekranPoz: i => { const e = Savas.dusman[i]; if (!e) return null; d.C.updateMatrixWorld(); const v = e.poz.clone().project(d.C); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, v.z]; }, suruGor: v => { for (const s of Object.values(Dusman.gor)) s.im.visible = v; Savas.tuy.m.visible = v; }, alanlar: () => ALANLAR, parcacik: () => P.p.concat(PI.p).concat(Savas.tuy.p).map(q => q.renk), svTuy: () => Savas.tuy.p.length },
  canli: { gozOlcu: () => Canli.gozOlcu, bilgi: () => Canli.bilgi(), dondur: (ad, faz, poz, yaw) => Canli.dondur(ad, faz, poz, yaw), gizle: (ad, g) => Canli.gizle(ad, g) },
  // ekranda koyu piksel oranı (kamera bir yapının içine girdi mi)
  karaOran() { ciz(); const c = d.R.domElement, w = 96, h = Math.round(96 * c.height / c.width), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); g.drawImage(c, 0, 0, w, h); const v = g.getImageData(0, 0, w, h).data; let k = 0;
    for (let i = 0; i < v.length; i += 4) if (v[i] + v[i + 1] + v[i + 2] < 60) k++; return +(k / (w * h)).toFixed(3); },
  kamCarpismaAc(a) { O.kamKapali = !a; },
  // bütçe çözümlemesi: görünür çizimlerin kaynağa göre üçgen ve çağrı dökümü (yaklaşık, kırpma öncesi)
  spriteDokum() { const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(d.C.projectionMatrix, d.C.matrixWorldInverse)); const L = [];
    d.S.traverseVisible(m => { if (m.isSprite && fr.intersectsSprite(m)) L.push([m.parent?.type || '', m.position.toArray().map(Math.round), +m.material.opacity.toFixed(2), m.material.color.getHexString(), Math.round(m.scale.x)]); }); return L; },
  butceDokum() { const o = {}; const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(d.C.projectionMatrix, d.C.matrixWorldInverse));
    d.S.traverseVisible(m => { if (m.isSprite) { if (fr.intersectsSprite(m)) { const k = 'SPR:' + (m.material.opacity > 0.01 ? 'gor' : 'sifir') + '@' + [m.position.x, m.position.z].map(x => Math.round(x / 150) * 150).join(','); o[k] = o[k] || [0, 0]; o[k][0] += 2; o[k][1]++; } return; }
      if (!(m.isMesh || m.isPoints || m.isLine)) return; if (m.frustumCulled !== false && m.geometry.boundingSphere && !fr.intersectsObject(m)) return;
      const g = m.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1);
      const wp = m.isInstancedMesh ? '' : '@' + m.getWorldPosition(new THREE.Vector3()).toArray().map(x => Math.round(x)).join(',');
      const k = (m.isInstancedMesh ? 'I:' : '') + (m.name || m.material?.type || '?').slice(0, 14) + ':' + (g.index ? g.index.count : g.attributes.position.count) + wp + (m.castShadow ? ':G' : '');
      o[k] = o[k] || [0, 0]; o[k][0] += Math.round(n); o[k][1]++; });
    const L = Object.entries(o); return { ucgen: L.sort((a, b) => b[1][0] - a[1][0]).slice(0, 14), cagri: L.slice().sort((a, b) => b[1][1] - a[1][1]).slice(0, 14), toplam: L.reduce((s, x) => s + x[1][1], 0), golgeli: L.filter(x => x[0].endsWith(':G')).reduce((s, x) => s + x[1][1], 0) }; },
  rastgeleOyna(tohum, sn) {
    const r = rastgele(tohum), K = ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space', 'ShiftLeft'];
    for (let n = 0; n < sn / SABIT; n++) {
      if (n % 15 === 0) { for (const k of K) tus[k] = r() < 0.4; if (r() < 0.25) girdi.guc = true; if (r() < 0.1) girdi.degis = true; }
      adim(SABIT);
    }
    for (const k of K) tus[k] = false;
  },
};

kur().catch(e => { console.error('kurulum hatası', e); const y = $('yk_y'); if (y) y.textContent = dil === 'tr' ? 'Yüklenemedi. Sayfayı yenileyin.' : 'Could not load. Please reload the page.'; });
if (!TEST) dongu();
