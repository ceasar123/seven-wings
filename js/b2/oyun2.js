// Yedi Kanat v3 · Bölüm 2 Şahin Kayalıkları · B2-P0 sahne iskeleti (?bolum=2). B1 sahnesine (js/oyun.js) dokunmaz, onu yüklemez.
// İçerik: yer tutucu kanyon (D1 Yuva Duvarı + yükselen yol), gök, başlangıç taşı, kahraman sürü (Adana + Ankara) uçar, pusula ilk durağı
// (Oyuk Tüyü, yukarıda ▲) gösterir, tüy alınınca G1 yarığına geçer. Kayıt: yalnız bolum.b2 yazılır (B1 alanları olduğu gibi kalır).
// Test: ?bolum=2&test=1 (sabit adım; OYUN.ilerle), &dokun=1, &dil=en. Uçuş sayıları B1 S4 sahip ayarıyla aynı (dönüş 3,1 rad/sn, kamera dar 0,72).
import * as THREE from 'three';
import { dunyaKur, gokKur, ortamUret, glbYukle, varlikOku, varMi, tekGeometri, sisDokusu, tabanaOturt } from '../dunya.js';
import { Kus, yerTutucuKus } from '../kus.js';
import { Kayit } from '../kayit.js';
import { METIN } from '../metin.js';
import { Ses } from '../ses.js';
import { Muzik } from '../muzik.js';
import { Kalite } from '../kalite.js';
import { Kol } from '../kol.js';
import { zemin, yolBilgi, arazi, oyuklar, kayalar, duvarNoktasi, normal, SINIR, DUVAR } from './kanyon.js';
import { yapilarKur, kapilarKur, kapiKilit, kapiAc, gokGuncelle, haritaCiz, KAPILAR, DURAKLAR, yolS, yolNokta } from './dunya2.js';
import { BIYOM2, baskin2 } from './biyom2.js';
import { P2kur } from './p2.js';
import { SV } from '../denge.js';
import { YOL } from './kanyon.js';

const Q = new URLSearchParams(location.search), TEST = Q.get('test') === '1';
const DOKUN = Q.get('dokun') === '1' || matchMedia('(pointer: coarse)').matches;
const TEL = Kalite.tel;
// B2-P2: Bursa Oynarı, Süper Hız, taş yağmuru, şahin korkutma (oyunda açık; ?test=1 iken yalnız &p2=1). P1 kusur düzeltmeleri (duvar ayrıntısı,
// duvara yakın kamera, Meclis okunurluğu) her kipte açık; önce/sonra ölçümü için &p1eski=1 eski davranışı verir. Kontrol: kolay (varsayılan) / klasik (ayar ya da &klasik=1)
const P2 = !TEST || Q.get('p2') === '1', P1ESKI = TEST && Q.get('p1eski') === '1';
let KOLAY = !(TEST && Q.get('klasik') === '1');
let dil = Q.get('dil') || (() => { try { return localStorage.getItem('yk_dil'); } catch (e) { return null; } })() || ((navigator.language || 'tr').toLowerCase().startsWith('tr') ? 'tr' : 'en');
if (!METIN[dil]) dil = 'tr';
const $ = id => document.getElementById(id);
const M = k => (k.startsWith('b2_ip') && DOKUN && METIN[dil][k + 'd']) || METIN[dil][k] || '';
const MG = k => M(k).replace('{guc}', M(DOKUN ? 'b2_gucD' : 'b2_gucM'));     // cihaza göre düğme adı ('E tuşuna' / 'GÜÇ düğmesine')
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const kis = (v, a, b) => Math.min(b, Math.max(a, v));
const sm = (a, b, x) => { const t = kis((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const sar = a => Math.atan2(Math.sin(a), Math.cos(a)), DER = 180 / Math.PI;
const UST = V3(0, 1, 0), ileri = (y, o = V3()) => o.set(Math.sin(y), 0, Math.cos(y)), sag = (y, o = V3()) => o.set(-Math.cos(y), 0, Math.sin(y));
document.body.classList.add('b2', 'b2sec'); if (DOKUN) document.body.classList.add('dokun'); if (TEST) document.body.classList.add('test');

// geç sabah: güneş doğu-güneydoğuda, yumuşak yan ışık (TASARIM §2.3 D1)
const GUNES2 = V3(0.62, 0.5, -0.6).normalize();
const SIS2 = new THREE.Color(0xd8b493);
const O = { asama: 'yukleniyor', t: 0, oyunT: 0, olaylar: [], aktif: 0, suru: [], tuyler: [], konmalar: [], bulunan: 0, tekOlay: [], p2: null,
  ziyaret: new Set(), harita: false, gunes: V3(), durak: 0,
  p: { poz: V3(), yaw: 0, vy: 0, hiz: 0, roll: 0, konma: null, basili: 0 }, kam: { poz: V3(0, 30, -150), bak: V3(0, 20, 0), hedefPoz: V3(), hedefBak: V3(), k: 2, fov: 55 }, adim: 0, kamCek: 1 };
const olay = (ad, ek) => O.olaylar.push({ ad, t: +O.t.toFixed(2), ...(ek || {}) });
const d = dunyaKur($('sahne'), DOKUN || Kalite.kademe === 'dusuk');
d.C.far = 2600; d.C.updateProjectionMatrix(); d.S.add(d.C);
addEventListener('resize', () => { d.R.setSize(innerWidth, innerHeight); d.C.aspect = innerWidth / innerHeight; d.C.updateProjectionMatrix(); });

// ---------------- Yazı kuyruğu (tek yazı: bölüm > kuş > ipucu; hatıra hepsini keser) ----------------
const YZ = { simdi: null, kuyruk: [], bosT: 0 };
const YEL = { hatira: 'hatira', bolum: 'bolumkart', kus: 'kus_kart', ipucu: 'altyazi' };
function yaziEkle(tur, m, sure, b, acil) { const it = { tur, m, sure, b }; if (tur === 'hatira' && YZ.simdi) { yaziKapat(); YZ.kuyruk.unshift(it); }
  else if (acil) { YZ.kuyruk = YZ.kuyruk.filter(x => x.tur !== 'ipucu'); if (YZ.simdi?.tur === 'ipucu') yaziKapat(); const i = YZ.kuyruk.findIndex(x => x.tur === 'ipucu' || x.tur === 'kus'); YZ.kuyruk.splice(i < 0 ? YZ.kuyruk.length : i, 0, it); }     // B2-P2: tehdit ipucu
  else YZ.kuyruk.push(it); }
function yaziAc(it) {
  YZ.simdi = it; it.bit = O.t + it.sure;
  if (it.tur === 'hatira') { $('hatira_b').textContent = it.b || ''; $('hatira_y').textContent = it.m; } else if (it.tur === 'bolum') $('bolum_ad').textContent = it.m; else $(YEL[it.tur]).textContent = it.m;
  $(YEL[it.tur]).classList.add('gorunur'); olay('yazi', { tur: it.tur });
}
function yaziKapat() { if (!YZ.simdi) return; $(YEL[YZ.simdi.tur]).classList.remove('gorunur'); YZ.simdi = null; YZ.bosT = O.t + 0.6; }
function yaziGuncelle() { if (YZ.simdi && O.t >= YZ.simdi.bit) yaziKapat(); if (!YZ.simdi && O.t >= YZ.bosT && YZ.kuyruk.length) yaziAc(YZ.kuyruk.shift()); }

// ---------------- Arayüz ----------------
function metinleriYaz() {
  document.documentElement.lang = dil;
  const b1Bitti = !!Kayit.veri?.bolum?.b1?.bitti;
  $('b_baslik').textContent = M('baslik'); $('b_alt').textContent = M('b2_bolum');
  $('b_basla').textContent = M('basla'); $('b_b2').textContent = M('b1Sec'); $('b_b2').classList.remove('gizli');
  $('b_not').textContent = M('b2Not'); $('b_not').classList.toggle('gizli', b1Bitti);
  $('b_ses').textContent = Ses.acik ? M('sesAcik') : M('sesKapali');
  $('b_tr').classList.toggle('secili', dil === 'tr'); $('b_en').classList.toggle('secili', dil === 'en');
  $('cevir_y').textContent = M('cevir'); $('guc').firstChild.textContent = M('guc') + (DOKUN ? '' : ' (E)');
  $('iz_y').textContent = `${M('iz')} ${O.bulunan}/6`; suruHud(); gucAdi(); pusulaHarf();
}
function suruHud() {
  const el = $('suru'); el.innerHTML = '';
  for (let i = 0; i < 7; i++) { const s = document.createElement('div'); s.className = 'slot'; const k = O.suru[i];
    if (k) { s.classList.add('dolu'); if (i === O.aktif) s.classList.add('aktif'); s.style.backgroundImage = k.ad === 'bursa' && O.p2 ? `url(${O.p2.P.ikon.bursa})` : `url(assets/ikon_${k.ad}.jpg)`; s.title = M(k.ad); }
    el.appendChild(s); }
  const ka = O.suru[O.aktif]; if (ka) $('kus_ad').textContent = M(ka.ad);
}
function gucAdi() { if (O.p2) return; $('guc_ad').textContent = O.p.konma ? M('kalk') : yakinKonma() ? M('kon') : ''; }

// ---------------- Pusula (B1 S1 şeridinin B2 uyarlaması: tek hedef, uzaklık, ▲/▼, görev satırı) ----------------
const PU = { cent: [], acildi: false };
function pusulaKur() {
  const ic = $('pu_ic'); ic.innerHTML = ''; PU.cent = [];
  for (let i = 0; i < 24; i++) { const e = document.createElement('i'), harf = i % 3 === 0; e.className = harf ? 'pu_harf' + (i % 6 === 0 ? ' pu_ana' : '') : 'pu_cizgi'; ic.appendChild(e); PU.cent.push({ e, b: -i * Math.PI / 12, harf: harf ? i / 3 : -1 }); }
  const g = document.createElement('i'); g.className = 'pu_gunes'; ic.appendChild(g); PU.gunes = { e: g, b: Math.atan2(GUNES2.x, GUNES2.z) };
}
function pusulaHarf() { for (const c of PU.cent) if (c.harf >= 0) c.e.textContent = M('pu_yon').split(',')[c.harf]; }
// B2-P1: G1 yarığından Islık Kanyonu'na; G2 (Bursa) kilitli olduğu için zincir P2'ye kadar kanyonda biter
const ZINCIR2 = P2 ? [{ id: 'tuy_oyuk' }, { id: 'sahin_d1', yer: [0, 40, 40] }, { id: 'kapi_g1', yer: [14, 22, 150] }, { id: 'bursa', yer: [57, 42, 317] }, { id: 'kanyon_agzi', yer: [-12, 52, 470] }, { id: 'son', yer: [-60, 70, 560] }]
  : [{ id: 'tuy_oyuk' }, { id: 'kapi_g1', yer: [14, 22, 150] }, { id: 'kanyon', yer: [60, 34, 330] }, { id: 'son', yer: [36, 44, 380] }];     // B2-P2 zinciri (TASARIM §6.3 adım 1, 3, 4, 6); P1 zinciri test kipinde &p2 yokken
function hedef() {
  while (O.adim < ZINCIR2.length - 1 && adimTamam(O.adim)) { O.adim++; olay('gorev', { adim: O.adim, id: ZINCIR2[O.adim].id }); kaydet(); }
  const z = ZINCIR2[O.adim]; let p = z.id === 'tuy_oyuk' ? O.tuyler[0].g.position : V3(...z.yer);
  if (z.id === 'bursa' && O.p2) p = O.p2.hedefBursa() || p; if (z.id === 'sahin_d1' && O.p2 && O.p2.S.durum !== 'yok') p = O.p2.S.poz;
  return { id: z.id, p };
}
// P2: tüy zorunlu değil (yumuşak sıra), yarıktan geçen oyuncuda atlanır
function adimTamam(i) { const z = ZINCIR2[i]; if (z.id === 'tuy_oyuk') return O.tuyler[0].alindi || (P2 && yolS(O.p.poz.x, O.p.poz.z) > 2.05); if (z.id === 'kapi_g1') return yolS(O.p.poz.x, O.p.poz.z) > 2.05; if (z.id === 'kanyon') return O.ziyaret.has('d2');
  if (z.id === 'sahin_d1') return O.tekOlay.includes('sahin_d1') || yolS(O.p.poz.x, O.p.poz.z) > 2.05;     // yumuşak sıra: yarığa girilirse atlanır
  if (z.id === 'bursa') return O.suru.some(s => s.ad === 'bursa'); if (z.id === 'kanyon_agzi') return O.ziyaret.has('d3') || yolS(O.p.poz.x, O.p.poz.z) > 3.6; return false; }
function pusulaHud() {
  const el = $('pusula'), ac = O.asama === 'ucus' && O.oyunT >= 2;
  if (ac && !PU.acildi) { PU.acildi = true; el.classList.add('acilis'); olay('pusula_acildi'); }
  el.classList.toggle('acik', ac); $('gorev').classList.toggle('acik', ac); $('harita_dug').classList.toggle('acik', ac); if (!ac) return;
  const W = el.clientWidth || 320, GORUS = 60, k = W / (2 * GORUS), yaw = O.p.yaw;
  const yer = (e, b) => { const r = sar(b - yaw) * DER, x = W / 2 - r * k, g = Math.abs(r) <= GORUS + 2; e.style.transform = `translateX(${x.toFixed(1)}px)`; e.style.opacity = g ? (1 - Math.max(0, (Math.abs(r) - GORUS + 15) / 17) * 0.85).toFixed(2) : 0; };
  for (const c of PU.cent) yer(c.e, c.b); yer(PU.gunes.e, PU.gunesB ?? PU.gunes.b);     // güneş simgesi duraktan durağa batıya kayar
  const h = hedef(), dx = h.p.x - O.p.poz.x, dz = h.p.z - O.p.poz.z, uz = Math.hypot(dx, dz), dy = h.p.y - O.p.poz.y;
  const r = sar(Math.atan2(dx, dz) - yaw) * DER, ic = Math.abs(r) <= GORUS, x = W / 2 - kis(r, -GORUS, GORUS) * k;
  $('pu_hedef').style.transform = `translateX(${x.toFixed(1)}px) rotate(45deg)`; $('pu_hedef').style.opacity = ic ? 1 : 0;
  const ok = dy > 25 ? ' ▲' : dy < -25 ? ' ▼' : '', mt = h.id === 'son' ? '' : `${Math.max(10, Math.round(Math.hypot(uz, dy) / 10) * 10)} m${ok}`;
  $('pu_uzak').style.transform = `translateX(${x.toFixed(1)}px)`; $('pu_uzak').style.opacity = ic ? 1 : 0; $('pu_uzak').textContent = mt;
  $('pu_sol').style.opacity = !ic && r > 0 ? 1 : 0; $('pu_sag').style.opacity = !ic && r < 0 ? 1 : 0;
  const ad = M('gr2_' + h.id);
  $('gorev_y').textContent = h.id === 'son' ? ad : `${M('gr_sira')}: ${ad}, ${mt}` + (ok ? ` (${M(dy > 0 ? 'pu_yukari' : 'pu_asagi')})` : '');
  $('gorev').classList.toggle('sonuk', !!YZ.simdi);
  PU.son = { id: h.id, rel: +(r / DER).toFixed(3), uzak: Math.round(uz), dy: Math.round(dy), metin: $('gorev_y').textContent, uzakYazi: mt };
}

// ---------------- Harita (M / harita düğmesi): oyun durur ----------------
function haritaAc(a) { O.harita = a; $('harita').classList.toggle('gorunur', a); document.body.classList.toggle('harita', a); olay(a ? 'harita_ac' : 'harita_kapa');
  if (a) { const h = hedef(); haritaCiz($('harita_c'), { ad: M('b2_bolum'), ziyaret: [...O.ziyaret], oyuncu: O.p.poz, yaw: O.p.yaw, hedef: h.p, M }); $('harita_y').textContent = M(DOKUN ? 'pu_kapat_d' : 'pu_kapat'); } }
// ---------------- Girdi (klavye, telefon çubuğu ve ▲▼, oyun kolu sol çubuk) ----------------
const tus = {}, girdi = { ileri: 0, don: 0, dikey: 0, guc: false, degis: false };
const cubuk = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, dikeyD = { y: 0 };
addEventListener('keydown', e => { if (e.repeat) return; tus[e.code] = true; if (e.code === 'Space') e.preventDefault();
  if (e.code === 'KeyE' || e.code === 'KeyF') girdi.guc = true; if (e.code === 'KeyQ') girdi.degis = true;
  if (e.code === 'Enter' && O.asama === 'baslik') basla();
  if ((e.code === 'KeyM' || (e.code === 'Escape' && O.harita)) && O.asama === 'ucus') haritaAc(e.code === 'Escape' ? false : !O.harita); });
addEventListener('keyup', e => { tus[e.code] = false; });
function dokunKur() {
  const alan = $('cubuk'), top = $('cubuk_top');
  alan.addEventListener('pointerdown', e => { cubuk.id = e.pointerId; cubuk.ox = e.clientX; cubuk.oy = e.clientY; alan.setPointerCapture(e.pointerId); e.preventDefault(); });
  alan.addEventListener('pointermove', e => { if (e.pointerId !== cubuk.id) return; const r = 52; let dx = (e.clientX - cubuk.ox) / r, dy = (e.clientY - cubuk.oy) / r; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
    cubuk.x = -dx; cubuk.y = -dy; top.style.transform = `translate(${dx * r}px,${dy * r}px)`; });
  const bit = e => { if (e.pointerId !== cubuk.id) return; cubuk.id = null; cubuk.x = cubuk.y = 0; top.style.transform = ''; };
  alan.addEventListener('pointerup', bit); alan.addEventListener('pointercancel', bit);
  for (const [id, v] of [['yuksel', 1], ['alcal', -1]]) { const el = $(id); el.addEventListener('pointerdown', e => { dikeyD.y = v; e.preventDefault(); e.stopPropagation(); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(ev, () => { if (dikeyD.y === v) dikeyD.y = 0; }); }
  $('guc').addEventListener('pointerdown', e => { girdi.guc = true; e.preventDefault(); e.stopPropagation(); });
  $('suru').addEventListener('pointerdown', e => { girdi.degis = true; e.preventDefault(); e.stopPropagation(); });
  $('harita_dug').addEventListener('pointerdown', e => { if (O.asama === 'ucus') haritaAc(true); e.preventDefault(); e.stopPropagation(); });
  $('harita').addEventListener('pointerdown', e => { haritaAc(false); e.preventDefault(); e.stopPropagation(); });
}
function okuGirdi() {
  const ilr = (tus.KeyW || tus.ArrowUp ? 1 : 0) - (tus.KeyS || tus.ArrowDown ? 1 : 0), don = (tus.KeyA || tus.ArrowLeft ? 1 : 0) - (tus.KeyD || tus.ArrowRight ? 1 : 0);
  const dk = (tus.Space ? 1 : 0) - (tus.ShiftLeft || tus.ShiftRight || tus.KeyC ? 1 : 0);
  girdi.ileri = kis(ilr + cubuk.y + Kol.ileri, -1, 1); girdi.don = kis(don + cubuk.x + Kol.don, -1, 1); girdi.dikey = kis(dk + dikeyD.y + Kol.dikey, -1, 1);
}
Kol.kur({ kolBas: (i, b) => { if (!window.HAZIR || !b) return; if (O.asama === 'baslik' && (i === 0 || i === 9)) basla(); else if (i === 2 || i === 3) girdi.guc = true; else if (i === 4) girdi.degis = true; }, kolDegisti: () => {} });

// ---------------- Kurulum ----------------
function oturt(kok, boy) {
  const b = new THREE.Box3().setFromObject(kok), s = b.getSize(V3()), c = b.getCenter(V3()), g = new THREE.Group();
  kok.position.set(-c.x, -b.min.y, -c.z); g.add(kok); g.scale.setScalar(boy / Math.max(s.x, s.y, s.z));
  kok.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g;
}
async function kur() {
  await varlikOku();
  const adlar = ['model/kus_ucan.glb', 'model/ankara.glb', 'model/v3/yuva_tasi.glb', 'model/v3/isikli_tuy.glb', 'model/kaya.glb', 'model/v3/cesitlilik/ardic.glb'];
  if (P2) adlar.push(TEL ? 'model/kus_lod.glb' : 'model/kus_ucan.glb', TEL ? 'model/v3/savas/atmaca_lod.glb' : 'model/v3/savas/atmaca.glb');     // B2-P2: Bursa yer tutucusu + şahin (atmaca boyaması)
  const [kus, ankara, yuva, tuy, kaya, ardic, kusB, atmaca] = await Promise.all(adlar.map(a => glbYukle(a)));
  const modeller = { kus: kusB && kusB !== kus ? kusB : kus ? kus.clone(true) : null, atmaca };
  // gök ve ışık: geç sabah, sıcak toz perdesi
  gokKur(d); const U = d.gok.kubbe.material.uniforms; U.uUfuk.value.copy(SIS2); U.uTepe.value.set(0x7ea7d2); U.uGunes.value.copy(GUNES2); U.uGunesR.value.set(0xffd9a8);
  d.gok.grup.children.forEach(c => { if (c !== d.gok.kubbe && c.material.uniforms) { c.material.uniforms.uSis.value.copy(SIS2); c.material.uniforms.uTepe.value.set(0x9a6a58).lerp(SIS2, 0.35); } });
  d.S.fog.color.copy(SIS2); d.S.fog.density = 0.0026; d.S.background = SIS2.clone();
  d.hemi.color.set(0xc4d6ec); d.hemi.groundColor.set(0x8a553a); d.hemi.intensity = 1.25; d.gunes.color.set(0xffe0b8); d.gunes.intensity = 3.0;
  ortamUret(d);
  O.arazi = arazi(d, TEL ? 9 : 7, { detay: !P1ESKI, meclis: !P1ESKI });
  O.oyuk = oyuklar(d, TEL ? 220 : 420, TEL);
  O.kaya = kayalar(d, kaya ? tekGeometri(kaya) : null, TEL ? 28 : 60);
  // B2-P1: altı durağın ana yapıları (prosedürel yer tutucu), kapılar G1-G5, durak yuva taşları (konma)
  O.yapi = yapilarKur(d, { tel: TEL, kayaGeo: kaya ? tekGeometri(kaya) : null, ardic: ardic ? tabanaOturt(tekGeometri(ardic)) : null, meclisYeni: !P1ESKI });
  kapilarKur(d);
  O.yuvaSrc = yuva;
  // başlangıç taşı (D1 dibi, kuru dere kenarı) ve oyuk çıkıntısı (tüyün yanında konma)
  const tx = -14, tz = -52, ty = zemin(tx, tz);
  const tas = oturt(yuva ? yuva.clone(true) : new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0x8a8578 })), 3.4);
  tas.position.set(tx, ty - 0.15, tz); tas.rotation.y = 0.5; d.S.add(tas); O.tas = tas;
  const ust = new THREE.Box3().setFromObject(tas).max.y; O.konmalar.push({ ad: 'd1_dip', poz: V3(tx, ust + 0.12, tz), yaw: 0.35 });
  // Oyuk Tüyü: D1 duvarında, başlangıçtan ~70 m, ~36 m yukarıda (▲); önünde kaya çıkıntısı (konma)
  const wp = duvarNoktasi(0, 0, 0.62, 36), n = normal(wp.x, wp.z); n.y = 0; n.normalize();
  const tp = wp.clone().addScaledVector(n, P1ESKI ? 2.6 : 6.5).add(V3(0, 1.2, 0));     // P1 kusuru: tüy duvardan 6,5 m açıkta (kamera duvara sıkışmasın)
  const tg = new THREE.Group(); tg.position.copy(tp); d.S.add(tg);
  const tm = oturt(tuy ? tuy.clone(true) : new THREE.Mesh(new THREE.ConeGeometry(0.1, 1, 6)), 1.5); tm.position.y = -0.75;
  tm.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.emissive = new THREE.Color(0xffc870); o.material.emissiveIntensity = 1.4; o.material.emissiveMap = o.material.map; o.castShadow = false; } });
  const don = new THREE.Group(); don.add(tm); tg.add(don);
  const isik = new THREE.Sprite(new THREE.SpriteMaterial({ map: sisDokusu(), color: 0xffd98a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })); isik.scale.setScalar(3.2); tg.add(isik);
  O.tuyler.push({ i: 0, ad: 'oyuk', g: tg, don, alindi: false });
  const cik = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.9, 2.6), new THREE.MeshStandardMaterial({ color: 0xa65a3c, roughness: 1 }));
  const yan = V3(-n.z, 0, n.x); cik.position.copy(wp).addScaledVector(n, 1.0).addScaledVector(yan, 4.5).add(V3(0, -1.2, 0)); cik.lookAt(cik.position.clone().add(n)); cik.castShadow = cik.receiveShadow = true; d.S.add(cik);
  O.konmalar.push({ ad: 'd1_oyuk', poz: cik.position.clone().add(V3(0, 0.6, 0)), yaw: Math.atan2(n.x, n.z) });
  for (const D of DURAKLAR.slice(1)) { const x = D.x + 8, z = D.z - 10, ys = zemin(x, z), t2 = oturt(yuva ? yuva.clone(true) : new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.3, 8), new THREE.MeshStandardMaterial()), 3.4);
    t2.position.set(x, ys - 0.15, z); d.S.add(t2); const u2 = new THREE.Box3().setFromObject(t2).max.y; O.konmalar.push({ ad: D.ad + '_tas', poz: V3(x, u2 + 0.12, z), yaw: 0 }); }
  // kahraman sürü: Adana + Ankara (B1 ile aynı modeller ve boy 2,4)
  const adana = new Kus(kus || yerTutucuKus(0x8d97a8), { donus: 0, boy: 2.4 }), ank = new Kus(ankara || yerTutucuKus(0xb08a6a), { donus: -Math.PI / 2, boy: 2.4 });
  d.S.add(adana.grup); d.S.add(ank.grup); O.suru = [{ ad: 'adana', kus: adana }, { ad: 'ankara', kus: ank }];
  // kayıt (göç kayit.js'te): yalnız bolum.b2 okunur ve yazılır
  const v = Kayit.yukle(), b2 = v.bolum.b2;
  if (Kayit.bozuktu) olay('kayit_bozuk'); if (Kayit.gocB2) olay('kayit_goc_b2', Kayit.gocB2);
  O.sure0 = b2.sure | 0; O.bulunan = 0; b2.iz.forEach((a, i) => { const t = O.tuyler[i]; if (a && t) { t.alindi = true; t.g.visible = false; } if (a) O.bulunan++; });
  O.adim = Math.min(b2.gorev | 0, ZINCIR2.length - 1);
  for (const z of b2.ziyaret) O.ziyaret.add(z); for (const k of b2.kapi || []) kapiAc(k, true);
  O.tekOlay = [...(b2.tekOlay || [])];
  if (P2) { if (!TEST) KOLAY = (v.ayar.kontrol || 'kolay') !== 'klasik';
    O.p2 = P2kur({ O, d, olay, M, MG, yaziEkle, kaydet, KOLAY, TEL, YOL, Ses, Muzik, $, modeller: { kus: modeller.kus, kusLod: TEL ? kusB : null, atmaca, atmacaLod: TEL ? atmaca : null }, yerTutucuKus,
      suruHud: () => suruHud(), kalk: () => kalk(), konKur: (n, h) => konKur(n, h), yakinKonma: () => yakinKonma(), aktifKus: () => aktif(), girdi, kamSifirla: () => { O.kam.poz.copy(O.kam.hedefPoz); O.kam.bak.copy(O.kam.hedefBak); },
      kesit: (B, sure) => { O.kesit = { B, t: 0, sure }; }, suruDagit: () => { O.dagitT = O.t + 1.2; }, get kanitKus() { return O.kanitKus; }, get P2() { return true; } });
    if ((b2.suru || []).includes('bursa')) O.p2.bursaKat(true); }
  const k0 = O.konmalar.find(k => k.ad === b2.sonYuva) || O.konmalar[0]; konKur(k0, true);
  ank.grup.position.copy(O.p.poz).add(V3(1, 0, 0));
  Kayit.baglan(k => { const b = k.bolum.b2; b.iz = [O.tuyler[0].alindi ? 1 : 0, ...b.iz.slice(1)]; b.sonYuva = O.sonYuva || b.sonYuva; b.sure = Math.round(O.sure0 + O.oyunT);
    b.gorev = O.adim; b.suru = O.suru.map(s => s.ad); b.tekOlay = [...O.tekOlay]; for (const z of O.ziyaret) if (!b.ziyaret.includes(z)) b.ziyaret.push(z); b.kapi = KAPILAR.filter(k => k.acik && k.ad !== 'G1').map(k => k.ad); if (O.sonYuva && !b.konma.includes(O.sonYuva)) b.konma.push(O.sonYuva); });
  olay('kayit_yuklendi', { yeni: Kayit.yeni, b2: { iz: b2.iz, sonYuva: b2.sonYuva } });
  $('b_basla').after($('b_not'));     // B2 sayfasında not 'Başla'nın (Bölüm 2) hemen altında
  pusulaKur(); dokunKur(); metinleriYaz();
  $('b_basla').addEventListener('click', () => basla());
  $('b_b2').addEventListener('click', () => { olay('bolum_sec', { b: 1 }); kaydet(); const u = new URL(location.href); u.searchParams.delete('bolum'); u.searchParams.delete('sifirla'); location.href = u.href; });
  for (const [id, x] of [['b_tr', 'tr'], ['b_en', 'en']]) $(id).addEventListener('click', () => { dil = x; try { localStorage.setItem('yk_dil', dil); } catch (e) { /* yok */ } metinleriYaz(); });
  $('b_ses').addEventListener('click', () => { Ses.ayarla(!Ses.acik); metinleriYaz(); });
  $('bt_yakinda').textContent = '';
  d.R.compile(d.S, d.C);
  O.asama = 'baslik'; olay('hazir', { bolum: 2 }); window.HAZIR = true; document.body.classList.add('hazir');
}

// ---------------- Akış ----------------
function basla() {
  if (O.asama !== 'baslik') return; document.activeElement?.blur?.();
  Ses.baslat(); Ses.ruzgarBaslat();
  if (DOKUN && !TEST) { try { document.documentElement.requestFullscreen?.().catch(() => {}); } catch (e) { /* yok */ } try { screen.orientation?.lock?.('landscape').catch(() => {}); } catch (e) { /* yok */ } }
  $('baslik').classList.remove('gorunur'); $('hud').classList.add('gorunur'); olay('basla', { bolum: 2 });
  Muzik.kur(Ses.ctx, Ses.muzikBus || Ses.ana); Muzik.durum('kesif_sakin');
  O.asama = 'ucus'; O.oyunT = 0; O.kam.k = 2;
  if (!O.ziyaret.has('d1')) O.ziyaret.add('d1');     // başlangıç taşı D1'de: konmuşken durak denetimi koşmaz (P0 kaydı d1'i hep yazıyordu)
  yaziEkle('bolum', M('b2_bolum'), 4); yaziEkle('kus', M(O.suru[O.aktif].ad), 1.8); yaziEkle('ipucu', M('b2_ip1'), 5.5);
}
function yakinKonma() { let en = null, ed = 7.5; for (const n of O.konmalar) { const dd = n.poz.distanceTo(O.p.poz); if (dd < ed) { ed = dd; en = n; } } return en; }
function konKur(n, hemen) { const p = O.p; p.konma = { n, t: hemen ? 9 : 0, p0: p.poz.clone(), yaw0: p.yaw }; p.hiz = 0; p.vy = 0; if (hemen) { p.poz.copy(n.poz); p.yaw = n.yaw; } O.sonYuva = n.ad; }
function kalk() { const p = O.p; p.konma = null; p.vy = 4.5; p.hiz = 5; olay('kalk'); Ses.cal('kanat', 0.7); }
function kusDegis() { if (O.suru.length < 2) return; O.aktif = (O.aktif + 1) % O.suru.length; const a = O.suru[O.aktif].kus; a.grup.position.copy(O.p.poz); olay('kus_degis', { kus: O.suru[O.aktif].ad }); suruHud(); yaziEkle('kus', M(O.suru[O.aktif].ad), 1.8); Ses.cal('irk_degis', 0.6); }
const aktif = () => O.suru[O.aktif].kus;
const HIZ = { suzul: 9, ileri: 15, max: 30 }, DONUS = { taban: 3.1, hizKes: 0.6, asili: 3.6 };

function ucus(dt) {
  const p = O.p, k = aktif(); okuGirdi();
  if (O.p2 && O.p2.sersemMi()) { girdi.ileri = 0.2; girdi.don = 0; girdi.dikey = 0; girdi.guc = false; girdi.degis = false; }     // B2-P2 sersem: kısa kontrol kaybı (ölüm yok)
  if (girdi.degis) { girdi.degis = false; if (O.p2) O.p2.P.tus.add('degis'); kusDegis(); }
  if (girdi.guc) { girdi.guc = false; if (O.p2) O.p2.gucBas(); else if (p.konma) kalk(); else { const n = yakinKonma(); if (n) { konKur(n, false); olay('kon', { yer: n.ad }); Ses.cal('kanat', 0.6); kaydet(); } } }
  if (p.konma) { konma(dt, k); return; }
  if (O.kesit) { kesitAdim(dt, k); return; }
  if (girdi.ileri > 0.05) p.basili += dt; else p.basili = 0;
  const hedefHiz = girdi.ileri > 0.05 ? HIZ.ileri * girdi.ileri + Math.min(1, p.basili / 2.2) * (HIZ.max - HIZ.ileri) * girdi.ileri : girdi.ileri < -0.05 ? HIZ.suzul * (1 + girdi.ileri) * 0.5 : Math.max(HIZ.suzul, p.hiz * 0.985);
  p.hiz += (hedefHiz - p.hiz) * (1 - Math.exp(-dt * (hedefHiz > p.hiz ? 1.1 : 1.6))); if (girdi.dikey < -0.1) p.hiz += 4 * dt * -girdi.dikey;
  const donK = O.p2 ? O.p2.hizAyar(dt) : 1;     // B2-P2: Süper Hız, Bursa akımı, sersem, kasırga, dalış
  const asili = p.hiz < 3.5 && !p.super;
  p.yaw += girdi.don * (asili ? DONUS.asili : DONUS.taban - Math.min(DONUS.hizKes, p.hiz / 50)) * dt * donK;
  p.roll += ((-girdi.don * (asili ? 0.15 : 0.6) * Math.min(1, p.hiz / 10 + 0.2)) - p.roll) * (1 - Math.exp(-dt * 4));
  const hedefVy = girdi.dikey > 0 ? 6 * girdi.dikey : girdi.dikey < 0 ? 8 * girdi.dikey : (asili ? 0 : girdi.ileri > 0.05 ? -0.2 : -0.7);
  p.vy += (hedefVy - p.vy) * (1 - Math.exp(-dt * 2.2));
  const f = ileri(p.yaw), onceki = p.poz.clone(); p.poz.addScaledVector(f, p.hiz * dt); p.poz.y += p.vy * dt;
  // arazi: yumuşak eğimde kuş zeminin 1,2 m üstünde kalır; dik kanyon duvarında yükseltilmez (duvar boyunca tırmanma yok):
  // yatay hareketin duvara giren bileşeni silinir, kuş duvar boyunca kayar, hızı düşer ve yönü yumuşakça duvara paralel döner
  let zy = zemin(p.poz.x, p.poz.z) + 1.2;
  if (p.poz.y < zy) {
    const n = normal(p.poz.x, p.poz.z);
    if (n.y < 0.8) {
      const nh = V3(n.x, 0, n.z).normalize(), ic = (p.poz.x - onceki.x) * nh.x + (p.poz.z - onceki.z) * nh.z;
      if (ic < 0) { p.poz.x -= nh.x * ic; p.poz.z -= nh.z * ic; }
      zy = zemin(p.poz.x, p.poz.z) + 1.2;
      if (zy - p.poz.y > 1.5) { p.poz.x = onceki.x; p.poz.z = onceki.z; zy = zemin(p.poz.x, p.poz.z) + 1.2; }
      if (p.poz.y < zy) { p.poz.y = Math.min(zy, onceki.y + Math.max(0, p.vy) * dt + 0.3); if (p.poz.y < zy) { p.poz.x = onceki.x; p.poz.z = onceki.z; p.poz.y = Math.max(onceki.y, zemin(onceki.x, onceki.z) + 1.2); } }
      const t = V3(f.x, 0, f.z).addScaledVector(nh, -Math.min(0, f.x * nh.x + f.z * nh.z)).addScaledVector(nh, 0.35);
      p.yaw += sar(Math.atan2(t.x, t.z) - p.yaw) * Math.min(1, dt * 3); p.hiz *= 1 - Math.min(0.5, dt * 1.5);
      if (!O.duvarT || O.t - O.duvarT > 1.5) { O.duvarT = O.t; olay('duvar'); }
    } else { p.poz.y = zy; p.vy = Math.max(p.vy, 0); }
  }
  const tavan = yolBilgi(p.poz.x, p.poz.z).y + DUVAR + 70; if (p.poz.y > tavan) { p.poz.y = tavan; p.vy = Math.min(p.vy, 0); }
  if (O.p2) O.p2.tavan(p);
  p.poz.x = kis(p.poz.x, SINIR.x0 + 30, SINIR.x1 - 30); p.poz.z = kis(p.poz.z, SINIR.z0 + 30, SINIR.z1 - 30);
  for (const c of O.yapi?.carpan || []) { const dx = p.poz.x - c.x, dz = p.poz.z - c.z, L = Math.hypot(dx, dz), R = c.r + 0.9; if (L < R && p.poz.y > c.y0 && p.poz.y < c.y1 + 0.8) { const u = L > 1e-3 ? 1 / L : 0; p.poz.x = c.x + dx * u * R; p.poz.z = c.z + dz * u * R; p.hiz *= 0.97; } }     // B2-P1: Islık Kayaları ve Taş Yaprak (silindir)
  { const K = kapiKilit(p, dt); if (K) { if (!O.kapiT || O.t - O.kapiT > 2) { O.kapiT = O.t; olay('kapi_kilit', { k: K.ad }); Ses.ruzgar(1); } if (!O.kapiIp || O.t - O.kapiIp > 12) { O.kapiIp = O.t; yaziEkle('ipucu', M('kapi_kilit'), 4); } } }     // B2-P1: halka kilidi (içeri giriş durur, sersem yok)
  { const D = DURAKLAR[baskin2(p.poz.x, p.poz.z)]; if (Math.hypot(p.poz.x - D.x, p.poz.z - D.z) < D.r && !O.ziyaret.has(D.ad)) { O.ziyaret.add(D.ad); olay('durak', { ad: D.ad }); if (D.i > 0) yaziEkle('ipucu', M('dur_' + D.ad), 3); kaydet(); } }
  const cirp = girdi.dikey > 0.2 || asili || girdi.ileri > 0.5;
  k.hedef(asili ? 4.2 : cirp ? 2.8 + p.hiz * 0.03 : 0.5, asili ? 1.05 : cirp ? 0.95 : 0.14, 0);
  k.grup.position.copy(p.poz); k.grup.rotation.set(-Math.atan2(p.vy, Math.max(p.hiz, 4)) * 0.8 + (asili ? -0.35 : 0), p.yaw, p.roll);
  if (cirp && O.t - (O.kanatT || 0) > 0.6) { O.kanatT = O.t; Ses.cal('kanat', 0.25, 0.15); }
  // Süper Hız / akım (hız > 30): kamera uzaklığı ve FOV seyir hızında sabit, uzaklık x0,85 ve takip katsayısı 20 (42 m/sn'de 12'lik takip 3,5 m geride kalır;
  // B1 kuralı: kuş hızlanınca küçülmez). FOV'a yalnız Süper Hız'ın +6°'si eklenir.
  const hizli = p.hiz > HIZ.max + 0.5, ak = sm(8, 2, p.hiz) * 0.7, dar = innerHeight < 500 ? 0.72 : 1, hk = Math.min(p.hiz, HIZ.max), uz = (2.6 + hk * 0.02 + 2.2 * ak) * dar * (hizli ? 0.85 : 1);
  const dk = P1ESKI ? { yan: 0, ust: 0, geri: 0 } : duvarKacis(p, f);     // P1 kusuru: duvara yakın uçuşta kamera açık tarafa kayar ve hafif yükselir
  O.kam.hedefPoz.copy(p.poz).addScaledVector(f, -uz - (dk.geri || 0) * dar).addScaledVector(UST, (0.75 + hk * 0.006 + 2.6 * ak + dk.ust) * dar).addScaledVector(sag(p.yaw), p.roll * 0.5 + dk.yan * dar);
  O.kam.hedefBak.copy(p.poz).addScaledVector(f, 5 - 2 * ak).addScaledVector(UST, 0.35 - 1.6 * ak).addScaledVector(sag(p.yaw), dk.yan * 0.35); O.kam.k = hizli ? 20 : 12; O.kam.fov = 50 + Math.max(0, hk - HIZ.ileri) * 0.35 + (O.p2?.P.fovEk || 0);
  Ses.ruzgar(Math.max(sm(HIZ.ileri + 1, HIZ.max, p.hiz), p.hiz / HIZ.max * 0.5));
}
// P1 kusuru (tüy alırken kamera duvara yakın): kuşun iki yanını yokla; duvar (zemin kuş yüksekliğine yakın) bir yandaysa kamera öbür yana
// en çok 1,8 m kayar ve 0,9 m yükselir. Yumuşak (duvar uzaklığına göre), iki yan da kapalıysa (dar yarık) yalnız yükselir.
function duvarKacis(p, f) {
  // 8 yönde 2-10 m yoklama: duvar yönü (yatay) ve yakınlık. Kamera duvardan uzağa en çok 3 m kayar ve 0,8 m yükselir; bakış duvardan
  // hafif uzağa döner. Dar yarıkta (iki yan kapalı) yalnız yükselir.
  const w = V3(); let top = 0;
  for (let i = 0; i < 8; i++) { const a = p.yaw + i * Math.PI / 4, dx = Math.sin(a), dz = Math.cos(a);
    for (const m of [2, 4, 6, 8, 10]) { if (zemin(p.poz.x + dx * m, p.poz.z + dz * m) > p.poz.y - 0.5) { const k = 1 - (m - 2) / 10; w.x += dx * k; w.z += dz * k; top += k; break; } } }
  const L = Math.hypot(w.x, w.z), yak = Math.min(1, L / 1.6), tek = top > 0 ? L / top : 0;     // tek: duvar tek yanda mı (1) her yanda mı (0)
  const sg = sag(p.yaw), yan = L > 1e-3 ? -(w.x * sg.x + w.z * sg.z) / L : 0, ile = L > 1e-3 ? (w.x * f.x + w.z * f.z) / L : 0;
  const h = { yan: yan * 3.0 * yak * tek, ust: 0.8 * yak, geri: 0, ile: +ile.toFixed(2), yak: +yak.toFixed(2) }; O.duvarK = h; return h;     // geri çekilme yok: kuş küçülmez (B1 boy ölçütü)
}
// Bursa'nın geri dönüşü (TASARIM §6.2 olay 2): 2,6 sn oyun içi kısa kesit; oyuncu yerinde süzülür, kamera Bursa ile sürüyü birlikte tutar. Basış atlar.
function kesitAdim(dt, k) {
  const p = O.p, K = O.kesit; K.t += dt; p.hiz += (3 - p.hiz) * (1 - Math.exp(-dt * 3)); p.vy *= 0.9; p.poz.addScaledVector(ileri(p.yaw), p.hiz * dt);
  k.hedef(4.2, 1.05, 0); k.grup.position.copy(p.poz); k.grup.rotation.set(-0.2, p.yaw, 0);
  const B = K.B.poz, orta = V3().copy(p.poz).lerp(B, 0.5), yan = sag(p.yaw);
  O.kam.hedefPoz.copy(orta).addScaledVector(yan, 9).add(V3(0, 2.5, 0)).addScaledVector(ileri(p.yaw), -4); O.kam.hedefBak.copy(orta); O.kam.k = 3; O.kam.fov = 52;
  if (K.t > K.sure || (K.t > 0.6 && (girdi.ileri > 0.5 || tus.Space))) { O.kesit = null; olay('kesit_bitti', { kesit: 'bursa_donus' }); }
}
function konma(dt, k) {
  const p = O.p, K = p.konma; K.t += dt; const u = sm(0, 0.9, K.t);
  if (u < 1) { p.poz.lerpVectors(K.p0, K.n.poz, u); p.poz.y += Math.sin(u * Math.PI) * 1.2; p.yaw = K.yaw0 + sar(K.n.yaw - K.yaw0) * u; } else { p.poz.copy(K.n.poz); p.yaw += girdi.don * 1.5 * dt; }
  k.hedef(u < 1 ? 4.5 : 0, u < 1 ? 1.05 : 0, u < 1 ? 0 : 1); if (u >= 1) k.kapa = 1;
  k.grup.position.copy(p.poz); k.grup.rotation.set(u < 1 ? -0.5 : 0, p.yaw, 0);
  if (u >= 1 && (girdi.ileri > 0.3 || girdi.dikey > 0.3)) kalk();
  const f = ileri(p.yaw), a = O.t * 0.12;
  O.kam.hedefPoz.copy(p.poz).addScaledVector(f, -3.2).add(V3(Math.sin(a) * 0.8, 1.3, 0)); O.kam.hedefBak.copy(p.poz).addScaledVector(f, 4).add(V3(0, 0.6, 0)); O.kam.k = 2.5; O.kam.fov = 56;
}
function takipci(dt) {
  const p = O.p; O.suru.forEach((s, i) => { if (i === O.aktif) return; const k = s.kus, fw = ileri(p.yaw), sg = sag(p.yaw);
    const h = V3().copy(p.poz).addScaledVector(fw, -2.2).addScaledVector(sg, 1.7).addScaledVector(UST, 0.35 + 0.25 * Math.sin(O.t * 1.3));
    if (s.ad === 'bursa') h.copy(p.poz).addScaledVector(fw, -3 + 1.5 * Math.sin(O.t * 0.7)).addScaledVector(sg, (i % 2 ? -1 : 1) * (6.5 + 1.2 * Math.sin(O.t * 0.9))).addScaledVector(UST, 1.2 + Math.sin(O.t * 1.1));     // davranış: sürünün 6-8 m dışında, dağınık
    else if (s.ad === 'adana' && i !== 0) h.addScaledVector(sg, -3.4);
    if (O.dagitT > O.t) h.add(V3(Math.sin(i * 2.4) * 6, 3, Math.cos(i * 1.7) * 6));     // şahin kuyruğa takılınca sürü dağılır
    if (p.konma) h.copy(p.poz).addScaledVector(sg, 1.0).add(V3(0, 0.02, 0));
    k.grup.position.lerp(h, 1 - Math.exp(-dt * 2.6)); k.grup.rotation.set(p.konma ? 0 : -Math.atan2(p.vy, Math.max(p.hiz, 4)) * 0.6, p.yaw, p.roll * 0.8);
    const kond = p.konma && p.konma.t > 1.2; k.hedef(kond ? 0 : 2.6, kond ? 0 : 0.85, kond ? 1 : 0);
    k.grup.visible = !O.kanitKare && (k.grup.position.distanceTo(d.C.position) > 2.4 || O.asama !== 'ucus'); });     // B1 S7 dersi: kameraya çok yakın takipçi gizlenir
}
function tuyKontrol(dt) {
  for (const t of O.tuyler) { if (t.alindi) continue; t.don.rotation.y += dt * 1.6; const g = t.g.position, p = O.p.poz, yat = Math.hypot(g.x - p.x, g.z - p.z), dy = Math.abs(g.y - p.y);
    if (yat < 12 && dy < 9) { const a = Math.min(1, dt * 1.5); p.x += (g.x - p.x) * a * 0.35; p.z += (g.z - p.z) * a * 0.35; p.y += (g.y - p.y) * a * 0.35; }     // mıknatıs (B1 S4: geniş alma)
    if (yat < 4.5 && dy < 4) { t.alindi = true; t.g.visible = false; O.bulunan++; olay('tuy', { i: t.i, ad: t.ad }); olay('tuy_' + t.ad); $('iz_y').textContent = `${M('iz')} ${O.bulunan}/6`;
      Ses.cal('bolge_bitti', 0.6); try { Muzik.stinger && Muzik.stinger('tuy_bulundu'); } catch (e) { /* yok */ } yaziEkle('hatira', M('b2_tuy1'), 6, M('b2_tuy1_b')); kaydet(); } }
}
function kaydet() { try { Kayit.yaz(true); } catch (e) { /* kayıtsız sür */ } }
function kameraCarpisma() {
  if (O.asama !== 'ucus') return; const o = V3().copy(O.p.poz).add(V3(0, 0.45, 0)), kp = d.C.position, yon = V3().subVectors(kp, o), L = yon.length(); if (L < 0.3) return; yon.divideScalar(L);
  let en = L; for (let i = 1; i <= 10; i++) { const s = L * i / 10, q = V3().copy(o).addScaledVector(yon, s); let ic = q.y < zemin(q.x, q.z) + 0.5;
    if (!ic) for (const c of O.yapi?.carpan || []) if (Math.hypot(q.x - c.x, q.z - c.z) < c.r + 0.4 && q.y > c.y0 && q.y < c.y1) { ic = true; break; }
    if (ic) { en = L * (i - 1) / 10; break; } }
  const oran = kis(en / L, 0.15, 1); O.kamCek = oran < O.kamCek ? oran : O.kamCek + (oran - O.kamCek) * 0.1;
  if (O.kamCek < 0.999) { kp.copy(o).addScaledVector(yon, L * O.kamCek); kp.y += (1 - O.kamCek) * 0.9; d.C.lookAt(O.kam.bak); }
}
function adim(dt) {
  Kol.guncelle(dt); if (O.harita) return; O.t += dt;
  if (O.asama === 'baslik') { const a = O.t * 0.05; O.kam.hedefPoz.set(-60 + Math.sin(a) * 20, 26, -120 + Math.cos(a) * 10); O.kam.hedefBak.set(20, 40, 20); O.kam.k = 1; O.kam.fov = 55;
    const k = aktif(); k.grup.position.copy(O.p.poz); k.grup.rotation.set(0, O.p.yaw, 0); k.hedef(0, 0, 1); }
  else if (O.asama === 'ucus') { O.oyunT += dt; ucus(dt); tuyKontrol(dt); gucAdi(); }
  if (O.p2 && (O.asama === 'ucus' || O.asama === 'serbestKam')) O.p2.guncelle(dt);
  takipci(dt); for (const s of O.suru) s.kus.guncelle(dt); yaziGuncelle();
  const K = O.kam, k = 1 - Math.exp(-dt * K.k); K.poz.lerp(K.hedefPoz, k); K.bak.lerp(K.hedefBak, k);
  const zm = zemin(K.poz.x, K.poz.z) + 0.5; if (K.poz.y < zm) K.poz.y = zm;
  d.C.position.copy(K.poz); d.C.lookAt(K.bak); kameraCarpisma();
  d.C.fov += (K.fov - d.C.fov) * k; d.C.updateProjectionMatrix();
  d.gok.grup.position.set(d.C.position.x, 0, d.C.position.z);
  gokGuncelle(d, d.C.position.x, d.C.position.z, O.gunes); PU.gunesB = Math.atan2(O.gunes.x, O.gunes.z);     // B2-P1: gün saati duraktan durağa (gök, sis, ışık, güneş yönü)
  const odak = O.asama === 'ucus' ? O.p.poz : K.bak; d.gunes.target.position.copy(odak); d.gunes.position.copy(odak).addScaledVector(O.gunes, 120);
  d.U.uZaman.value = O.t; pusulaHud();
}
function ciz() { d.R.render(d.S, d.C); }
let onceki = performance.now();
function dongu() { requestAnimationFrame(dongu); const s = performance.now(), dt = Math.min(0.05, (s - onceki) / 1000); onceki = s; if (O.asama !== 'yukleniyor') adim(dt); ciz(); }

// ---------------- Test kancaları (B1 ile aynı adlar) ----------------
const SABIT = 1 / 30;
function kusEkranK(k) { d.C.updateMatrixWorld(); const g = k.grup, v = V3(); let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9; g.updateMatrixWorld(true);
  g.traverse(m => { if (!m.isMesh) return; const P = m.geometry.attributes.position, st = Math.max(1, Math.floor(P.count / 600));
    for (let i = 0; i < P.count; i += st) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).project(d.C); if (v.z > 1) continue; x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } });
  return { yuk: +((y1 - y0) / 2).toFixed(3), gen: +((x1 - x0) / 2).toFixed(3), mx: +((x0 + x1) / 2).toFixed(3), my: +((y0 + y1) / 2).toFixed(3) }; }
window.OYUN = {
  bolum: 2,
  durum: () => ({ asama: O.asama, t: +O.t.toFixed(2), poz: O.p.poz.toArray().map(x => +x.toFixed(1)), hiz: +O.p.hiz.toFixed(1), yaw: +O.p.yaw.toFixed(3), kus: O.suru[O.aktif]?.ad, suru: O.suru.map(s => s.ad),
    bulunan: O.bulunan, konma: O.p.konma?.n.ad || null, zemin: +zemin(O.p.poz.x, O.p.poz.z).toFixed(1), yol: (b => ({ d: +b.d.toFixed(1), i: b.i }))(yolBilgi(O.p.poz.x, O.p.poz.z)),
    altyazi: $('altyazi').classList.contains('gorunur') ? $('altyazi').textContent : '', yazi: YZ.simdi?.tur || null, adim: O.adim, adimId: ZINCIR2[O.adim]?.id, yazilar: YZ.kuyruk.length + (YZ.simdi ? 1 : 0) }),
  olaylar: () => O.olaylar,
  ilerle(sn) { const n = Math.round(sn / SABIT); for (let i = 0; i < n; i++) adim(SABIT); },
  ilerleKadar(ad, maxSn = 120) { const b = O.olaylar.length; let n = 0; while (!O.olaylar.slice(b).some(o => o.ad === ad) && n < maxSn / SABIT) { adim(SABIT); n++; } return O.olaylar.slice(b).some(o => o.ad === ad); },
  basla, ciz, tus(kod, bas) { tus[kod] = bas; if (bas && (kod === 'KeyE' || kod === 'KeyF')) girdi.guc = true; if (bas && kod === 'KeyQ') girdi.degis = true; },
  git(x, y, z, yaw = 0) { O.p.konma = null; O.p.poz.set(x, y, z); O.p.yaw = yaw; O.p.hiz = 0; O.p.vy = 0; if (O.p2) O.p2.P.sOnce = null; },     // ışınlama perde geçişi sayılmaz
  // B2-P2: taş yağmurunun ilk perdesinin 'm' metre gerisinde, yol yönünde, yol tabanından 12 m yukarıda
  yagBasla(m = 35) { const s0 = 3.12 - m / 304, q = yolNokta(s0), L = Math.hypot(q.tx, q.tz); this.git(q.x, q.y + 12, q.z, Math.atan2(q.tx / L, q.tz / L)); return [q.x, q.y + 12, q.z].map(x => +x.toFixed(1)); },
  konHemen(i) { const n = O.konmalar[i]; if (n) { konKur(n, true); adim(SABIT); O.kam.poz.copy(O.kam.hedefPoz); O.kam.bak.copy(O.kam.hedefBak); } return n?.ad; },
  konmalar: () => O.konmalar.map(n => ({ ad: n.ad, poz: n.poz.toArray().map(x => +x.toFixed(1)) })),
  tuyler: () => O.tuyler.map(t => ({ i: t.i, ad: t.ad, alindi: t.alindi, poz: t.g.position.toArray().map(x => +x.toFixed(1)) })),
  pusula: () => ({ ...(PU.son || {}), acik: $('pusula').classList.contains('acik'), gorev: $('gorev_y').textContent }),
  kayit: { oku: () => Kayit.ham(), yaz: () => Kayit.yaz(true), sifirla: () => Kayit.sifirla() },
  cizBilgi: () => { ciz(); const r = d.R.info.render; return { cagri: r.calls, ucgen: r.triangles }; },
  kalite: () => ({ ...Kalite.bilgi(), tel: TEL }),
  dil: x => { dil = x; metinleriYaz(); },
  // kuşun ekran yüksekliğine oranı (model köşe izdüşümü; B1 hudKesisim yöntemi)
  bak(px, py, pz, bx, by, bz, fov = 55) { O.asama = 'serbestKam'; O.kam.poz.set(px, py, pz); O.kam.hedefPoz.set(px, py, pz); O.kam.bak.set(bx, by, bz); O.kam.hedefBak.set(bx, by, bz); O.kam.fov = fov; d.C.fov = fov; this.ilerle(0.1); },
  ucusaDon() { O.asama = 'ucus'; },
  // B2-P1 kanıt karesi: i. durağa yolun gerisinden ve yukarıdan bakış (sabit, HUD/kuş gizli olarak test çağırır)
  durakBak(i, fov = 62) { const D = DURAKLAR[i], y0 = zemin(D.x, D.z);
    if (D.ad === 'd3' && O.yapi.kemerPoz) { const k = O.yapi.kemerPoz, n = O.yapi.kemerYon, cx = k.x + n.x * 75, cz = k.z + n.z * 75, cy = zemin(cx, cz) + 18; this.bak(cx, cy, cz, k.x, k.y + 12, k.z, fov); return { kam: [cx, cy, cz].map(x => +x.toFixed(1)), hedef: k.toArray().map(x => +x.toFixed(1)) }; }
    const p = yolNokta(Math.max(0.2, D.s - (D.ad === 'd6' ? 0.3 : D.ad === 'd4' ? 0.35 : 0.45))); const py = Math.max(zemin(p.x, p.z) + (D.ad === 'd6' ? 12 : 22), y0 + (D.ad === 'd6' ? 14 : 26));
    this.bak(p.x, py, p.z, D.x, y0 + 12, D.z, fov); return { kam: [+p.x.toFixed(1), +py.toFixed(1), +p.z.toFixed(1)], hedef: [D.x, +(y0 + 12).toFixed(1), D.z] }; },
  hudGizle(g) { O.kanitKare = g; document.body.classList.toggle('kanitkare', g); for (const s2 of O.suru) s2.kus.grup.visible = !g; },
  kapilar: () => KAPILAR.map(k => ({ ad: k.ad, acik: k.acik, s: k.s, x: +k.x.toFixed(1), z: +k.z.toFixed(1) })), kapiAc: (k, a = true) => kapiAc(k, a),
  duraklar: () => DURAKLAR.map(D => ({ ad: D.ad, x: D.x, z: D.z, r: D.r, y: +zemin(D.x, D.z).toFixed(1) })), ziyaret: () => [...O.ziyaret],
  yapi: () => ({ meclis: O.yapi.meclisOlcu, tunek: O.yapi.tunek && O.yapi.tunek.toArray().map(x => +x.toFixed(1)), kemer: O.yapi.kemerPoz && O.yapi.kemerPoz.toArray().map(x => +x.toFixed(1)), islik: O.yapi.islikDelik.length }),
  yolS: () => +yolS(O.p.poz.x, O.p.poz.z).toFixed(3), harita: a => haritaAc(a), gok: () => ({ sis: '#' + d.S.fog.color.getHexString(), yog: +d.S.fog.density.toFixed(5), gunes: O.gunes.toArray().map(x => +x.toFixed(2)), durak: DURAKLAR[baskin2(d.C.position.x, d.C.position.z)].ad }),
  rastgeleOyna(tohum, sn, dur = null) { let a = tohum >>> 0; const r = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const L = ['KeyW', 'KeyA', 'KeyD', 'Space', 'ShiftLeft', 'KeyS']; let smax = 0;
    const b0 = O.olaylar.length; let durT = null;
    for (let n = 0; n < sn / SABIT; n++) { if (n % 15 === 0) { for (const k of L) tus[k] = r() < (k === 'KeyW' ? 0.7 : 0.35); if (r() < 0.1) girdi.guc = true; } adim(SABIT); smax = Math.max(smax, yolS(O.p.poz.x, O.p.poz.z));
      if (dur && O.olaylar.length > b0 && O.olaylar.slice(b0).some(o => dur.includes(o.ad))) { durT = +(n * SABIT).toFixed(2); break; } }     // B2-P2: ilk deneme (ilk perde teması) sonunda dur
    for (const k of L) tus[k] = false; return { smax: +smax.toFixed(3), poz: O.p.poz.toArray().map(x => +x.toFixed(1)), durT, olay: O.olaylar.slice(b0).filter(o => !dur || dur.includes(o.ad)).map(o => o.ad) }; },
  kam: () => ({ poz: d.C.position.toArray().map(x => +x.toFixed(1)), bak: O.kam.bak.toArray().map(x => +x.toFixed(1)), cek: +O.kamCek.toFixed(2) }),
  kusEkran() { return kusEkranK(aktif()); },
  kusEkranEski() { d.C.updateMatrixWorld(); const g = aktif().grup, v = V3(); let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9; g.updateMatrixWorld(true);
    g.traverse(m => { if (!m.isMesh) return; const P = m.geometry.attributes.position, st = Math.max(1, Math.floor(P.count / 600));
      for (let i = 0; i < P.count; i += st) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).project(d.C); if (v.z > 1) continue; x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } });
    return { yuk: +((y1 - y0) / 2).toFixed(3), gen: +((x1 - x0) / 2).toFixed(3) }; },
  // B2-P2 kancaları
  gelisimAyar: (k, v) => { SV[k] = v; return { ...SV }; }, sahinGolge: () => O.p2 && O.p2.golgeEkran(),
  meclisGizle: g => { O.yapi.meclis.visible = !g; ciz(); }, aracGizle: g => { for (const ad of ['b2_yagmur', 'b2_akim', 'b2_sahin_golge']) d.S.traverse(o => { if (o.name === ad) o.visible = !g; }); },
  p2: () => O.p2 ? O.p2.bilgi() : null, tekOlay: () => [...O.tekOlay], duvarK: () => O.duvarK || null, kesit: () => !!O.kesit,
  bursaKat: () => O.p2 && O.p2.bursaKat(false), kanitKus: g => { O.kanitKus = g; },
  bursaYerlestir(s, durum = 'bekle') { if (!O.p2) return; const B = O.p2.B; B.s = s; B.durum = durum; if (durum === 'fark') B.farkT = O.t - 1; },
  yagT: t => { if (O.p2) O.p2.P.yagT = t; return O.p2 && O.p2.P.yagT; },
  gucHazir: () => { if (O.p2) for (const k in O.p2.P.hazir) O.p2.P.hazir[k] = 0; },
  kusSec: ad => { const i = O.suru.findIndex(s => s.ad === ad); if (i >= 0) { O.aktif = i; suruHud(); } return O.suru[O.aktif]?.ad; },
  sahinBaslat: () => { if (!O.p2) return; const S = O.p2.S; S.durum = 'sur'; S.t = 0; S.sonraki = 1.5; S.k.grup.visible = true; S.poz.copy(O.p.poz).add(V3(20, 20, 0)); },
  kusEkranAd(ad) { const s = O.suru.find(x => x.ad === ad) || (ad === 'bursa' && O.p2 ? { kus: O.p2.B.k } : null); return s ? kusEkranK(s.kus) : null; },
  // P1 kusuru ölçümü: ekranın ne kadarını kameraya 10 m'den yakın arazi kaplıyor (24x14 ışın, 0,5 m adımla arazi yüksekliğine çarpma)
  duvarOran(esik = 10) { d.C.updateMatrixWorld(); const o = d.C.position, v = V3(); let n = 0, t = 0;
    for (let j = 0; j < 14; j++) for (let i = 0; i < 24; i++) { v.set((i + 0.5) / 12 - 1, (j + 0.5) / 7 - 1, 0.5).unproject(d.C).sub(o).normalize(); t++;
      for (let s2 = 0.5; s2 <= esik; s2 += 0.5) { const x = o.x + v.x * s2, y = o.y + v.y * s2, z = o.z + v.z * s2; if (y < zemin(x, z)) { if (v.y > -0.5) n++; break; } } }
    return +(n / t).toFixed(3); },
  // P1 kusuru ölçümü: ekran ortasındaki (yarı genişlik/yükseklik) bölgede parlaklık ayrıntısı = ortalama |Laplace| (128 px'e küçültülmüş)
  dokuOlc() { ciz(); const c = d.R.domElement, w = 128, h = Math.round(128 * c.height / c.width), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); g.drawImage(c, 0, 0, w, h); const px = g.getImageData(0, 0, w, h).data, L = (x, y) => { const i = (y * w + x) * 4; return 0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2]; };
    let s2 = 0, n = 0; for (let y = Math.floor(h / 4); y < Math.floor(3 * h / 4); y++) for (let x = Math.floor(w / 4); x < Math.floor(3 * w / 4); x++) { s2 += Math.abs(4 * L(x, y) - L(x - 1, y) - L(x + 1, y) - L(x, y - 1) - L(x, y + 1)); n++; }
    return +(s2 / n).toFixed(2); },
  piksel(w = 160) { ciz(); const c = d.R.domElement, h = Math.round(w * c.height / c.width), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); g.drawImage(c, 0, 0, w, h); return { w, h, p: Array.from(g.getImageData(0, 0, w, h).data) }; },
  karaOran() { ciz(); const c = d.R.domElement, w = 96, h = Math.round(96 * c.height / c.width), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const g = cv.getContext('2d'); g.drawImage(c, 0, 0, w, h); const px = g.getImageData(0, 0, w, h).data; let k = 0; for (let i = 0; i < px.length; i += 4) if (px[i] + px[i + 1] + px[i + 2] < 60) k++; return +(k / (w * h)).toFixed(3); },
};
kur().then(() => { if (!TEST) dongu(); }).catch(e => { console.error('bölüm 2 kurulum hatası', e); });
