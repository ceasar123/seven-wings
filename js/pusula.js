// Yedi Kanat v3 · S1 Yuva Pusulası (TASARIM_SAVAS_YON.md bölüm 1).
// Güneşe göre dönen pusula şeridi + tek altın hedef işareti + uzaklık, tek satır görev, kenar oku, 3 sn altın rüzgâr izi (bekleme 8 sn),
// yalnız geçerli hedefte tek ışık sütunu, harita ekranı (oyun durur), sis kuralı (sazlık ve sis denizi), ara nokta kuralı (sırt kesiyorsa kapıdan),
// 14 adımlık görev zinciri (JAM v2: Ankara + rüzgâr kafesi + batık ışık başta). HUD tamamen DOM (0 çizim çağrısı); dünyada yalnız hedef ışığı sütunu (1 çağrı). Gizli tüyler hiçbir zaman hedef olmaz.
import * as THREE from 'three';
import { sirtH, golSirtH, sazlikF, SAZ_YOL, BOLGELER, SIRTLAR, GOL_SIRT, isikSutunu } from './vadi.js';
import { SisDenizi, SIS_DENIZ } from './sisdenizi.js';
import { GUNES_YON } from './dunya.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const DER = 180 / Math.PI, sar = a => Math.atan2(Math.sin(a), Math.cos(a));
const $ = id => document.getElementById(id);
// S2: savaş eğitimi adımları (2 kanyon ağzı, 4 Söğüt kıyısı) açık. ?test=1 iken eski tohumlu testler için yalnız &savas=1 ile (oyun.js savasAc).
// S3: adım 2 saksağan, adım 4 rakip güvercin (dusman.js); ?test=1&savas=1&s2=1 iken S2 düzeni (iki alan da karga).
export let SAVAS_HAZIR = true;
export const savasAc = a => { SAVAS_HAZIR = !!a; };

// Görev zinciri (Bölüm 1). yer: varsayılan hedef (x, y, z); tas: konma adımında yuva taşı adı; zorunlu: Fırtına ve Bekçi öncesi yeniden işaretlenir.
export const ZINCIR = [
  { id: 'ankara', yer: [-10, 6, -414] },                    // JAM v2 (tema SHIFT): Ankara Taklacısı Şafak Kıyısı'nın batı kayalığında bekler (ilk 30 sn)
  { id: 'tuy_safak', yer: [4, 3.5, -372] },                 // JAM v2: ilk Kanat İzi rüzgâr kafesinde; yalnız Ankara kasırgası açar (shift.js)
  { id: 'batik', yer: [-28, 9, -360] },                     // JAM v2: kanyon ağzı önündeki batık ışık; yalnız Adana dalışı alır (shift.js)
  { id: 'saksagan', yer: [-10, 12, -340], savas: true },     // kanyon ağzı (kapı A), Şafak tüyünden 33 m
  { id: 'kon_sogut', yer: [-108, 3, -150], tas: 'sogut' },
  { id: 'rakip', yer: [-112, 13, -200], savas: true },       // Söğüt kıyısı
  { id: 'kon_degirmen', yer: [-318, 3, 30], tas: 'degirmen' },
  { id: 'reis1', yer: [-316, 9, 40], zorunlu: true },        // çarkın 20 m doğusu (Reis 28 m'de fark eder); çark göbeği gizli tüy, hedef olmaz
  { id: 'golge', yer: [-270, 11, 300], zorunlu: true },
  { id: 'reis2', yer: [-353, 30, 52], zorunlu: true },
  { id: 'kon_selale', yer: [-60, 3, 392], tas: 'selale' },
  { id: 'tuy_firtina', yer: [236, 6, 236] },
  { id: 'sis', yer: [268, 3, 262], tas: 'firtina' },
  { id: 'bekci', yer: [150, 0, 150] },
];
// Ara noktalar: sırt çentikleri (kapılar) ve göl içindeki sırt uçları (çentiksiz sırtların etrafından dolaşma)
const KAPI = [{ ad: 'A', x: -17, z: -336 }, { ad: 'C', x: -311, z: 165 }, { ad: 'D', x: -145, z: 390 }, { ad: 'E', x: 152, z: 370 }];
const UCLAR = SIRTLAR.map(([a, r0]) => { const r = r0 - 75, t = a / DER; return { ad: 'gol', x: Math.sin(t) * r, z: Math.cos(t) * r }; });
const ARA = KAPI.concat(UCLAR);
const GORUS = 60;              // şerit ±60°
const IZ_SURE = 4, IZ_BEKLE = 8;     // JAM v2: iz 4 sn
const HEDEF_SUTUN_RENK = 0xffe0a0;

function engelli(ax, az, bx, bz) {    // düz çizgi bir sırtı (radyal sırt ya da kanyon duvarı) kesiyor mu
  const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 6);
  for (let i = 1; i < n; i++) { const u = i / n, s = u * L; if (s < 10 || L - s < 10) continue;
    const x = ax + (bx - ax) * u, z = az + (bz - az) * u; if (Math.max(sirtH(x, z), golSirtH(x, z)) > 12) return true; }
  return false;
}

export const Pusula = {
  kur(ctx, kayitB) {
    this.c = ctx; this.zorla = null; this.adim = -1; this.via = null; this.gecilen = new Set(); this.viaT = -9; this.izBit = 0; this.izHazir = 0;
    this.harita = false; this.son = null; this.parlaT = -99; this.ipucuVerildi = false; this.bosT = 0; this.tersT = 0; this.acildi = false;
    this.sutun = isikSutunu(HEDEF_SUTUN_RENK, 4, 22);     // JAM v2: 70 → 22 m: yerden yükselen kısa işaret (gökten inen huzme gibi okunmasın) this.sutun.visible = false; this.sutun.name = 'hedef_sutun'; ctx.d.S.add(this.sutun);
    this.domKur();
    if (kayitB && Number.isInteger(kayitB.gorev)) this.kayitliAdim = kayitB.gorev;
  },
  // --------- DOM ---------
  domKur() {
    const ic = $('pu_ic'); ic.innerHTML = ''; this.cent = [];
    for (let i = 0; i < 24; i++) { const e = document.createElement('i'); const harf = i % 3 === 0; e.className = harf ? 'pu_harf' + (i % 6 === 0 ? ' pu_ana' : '') : 'pu_cizgi';
      ic.appendChild(e); this.cent.push({ e, b: -i * Math.PI / 12, harf: harf ? i / 3 : -1 }); }
    const g = document.createElement('i'); g.className = 'pu_gunes'; ic.appendChild(g); this.gunes = { e: g, b: Math.atan2(GUNES_YON.x, GUNES_YON.z) };
    this.metin();
    const cv = $('harita_c'); this.hc = cv.getContext('2d');
  },
  metin() { const M = this.c.M; for (const c of this.cent) if (c.harf >= 0) c.e.textContent = M('pu_yon').split(',')[c.harf];
    $('harita_dug').title = M('pu_harita'); $('harita_dug').setAttribute('aria-label', M('pu_harita')); if (this.harita) this.haritaCiz(); },
  // --------- zincir ---------
  tamam(i) {
    const C = this.c, O = C.O, bk = C.Boss.kayit({});
    switch (ZINCIR[i].id) {
      case 'tuy_safak': return !!O.tuyler[0]?.alindi;
      case 'tuy_firtina': return !!O.tuyler[6]?.alindi;
      case 'saksagan': case 'rakip': return !!(C.alanTemiz && C.alanTemiz(ZINCIR[i].id));
      case 'reis1': return bk.reis >= 1;
      case 'ankara': return !!O.ankaraVar;
      case 'batik': return !C.Shift || C.Shift.tamam();
      case 'golge': return bk.golge >= 1;
      case 'reis2': return bk.reis >= 2;
      case 'sis': return !!SisDenizi.cekildi;
      case 'bekci': return bk.bekci >= 3;     // S5: Bekçi kaçtı (aşama 3 bitti)
      default: return O.konulan.has(ZINCIR[i].tas);
    }
  },
  etkin(i) { return !ZINCIR[i].savas || SAVAS_HAZIR; },
  zincirIndex(id) { return ZINCIR.findIndex(z => z.id === id); },
  sec() {
    if (this.zorla !== null) return this.zorla;
    const T = ZINCIR.map((s, i) => this.tamam(i)); this.T = T;
    let k = -1; T.forEach((v, i) => { if (v) k = i; });
    let a = -1; for (let i = k + 1; i < ZINCIR.length; i++) if (!T[i] && this.etkin(i)) { a = i; break; }
    const z = ZINCIR.findIndex((s, i) => s.zorunlu && !T[i]);
    if (z >= 0 && (a < 0 || a >= 12)) a = z;                  // Fırtına taşı ve Bekçi öncesi eksik zorunlu adım yeniden işaretlenir
    return a;
  },
  hedefPoz(i) {
    const C = this.c, O = C.O, s = ZINCIR[i], v = V3(...s.yer);
    if (s.id === 'tuy_safak' && O.tuyler[0]) return O.tuyler[0].g.position.clone();
    if (s.id === 'tuy_firtina' && O.tuyler[6]) return O.tuyler[6].g.position.clone();
    if (s.tas) { const n = C.konmalar.find(k => k.ad === s.tas); if (n) return n.poz.clone(); }
    if (s.id === 'ankara' && O.ankara) return O.ankara.grup.position.clone();
    if (s.id === 'golge' && C.Canli.baykus && C.Canli.baykus.g.visible !== false) return C.Canli.baykus.g.position.clone();
    if (s.id === 'reis2' && C.Canli.reis && C.Canli.reis.g.visible !== false) return C.Canli.reis.g.position.clone();
    return v;
  },
  // sazlık yolu (mevcut ışık izi kuralı): hedef sazlıktaysa yolun hedefe en yakın noktasına dek sıradaki yol noktası
  sazNokta(p, h) {
    const O = this.c.O;
    if (sazlikF(p.x, p.z) <= 0.2 || sazlikF(h.x, h.z) <= 0.2) return null;
    let en = 0, ed = 1e9; SAZ_YOL.forEach((q, i) => { const dd = Math.hypot(q.x - p.x, q.z - p.z); if (dd < ed) { ed = dd; en = i; } });
    O.sazAdim = Math.max(O.sazAdim, ed < 16 ? Math.min(en + 1, SAZ_YOL.length - 1) : en);
    let j = 0, jd = 1e9; SAZ_YOL.forEach((q, i) => { const dd = Math.hypot(q.x - h.x, q.z - h.z); if (dd < jd) { jd = dd; j = i; } });
    if (O.sazAdim > j || Math.hypot(h.x - p.x, h.z - p.z) < 30) return null;
    const s = SAZ_YOL[O.sazAdim]; return V3(s.x, 3.5, s.z);
  },
  // ara nokta: düz çizgi sırtı kesiyorsa en kısa kapıdan / sırt ucundan (seçilen nokta 22 m'ye dek tutulur)
  araNokta(p, h, t) {
    if (this.via && Math.hypot(this.via.x - p.x, this.via.z - p.z) < 22) { this.gecilen.add(this.via.ad + this.via.x); this.via = null; }
    if (t - this.viaT < 0.5 && this.viaHedef === this.adim && this.viaP && Math.hypot(this.viaP.x - p.x, this.viaP.z - p.z) < 6) return this.via;
    this.viaT = t; this.viaHedef = this.adim; this.viaP = { x: p.x, z: p.z };
    if (!engelli(p.x, p.z, h.x, h.z)) { this.via = null; return null; }
    let en = null, ec = 1e9;
    for (const v of ARA) { if (this.gecilen.has(v.ad + v.x) || engelli(p.x, p.z, v.x, v.z)) continue;
      const c = Math.hypot(v.x - p.x, v.z - p.z) + Math.hypot(h.x - v.x, h.z - v.z) + (engelli(v.x, v.z, h.x, h.z) ? 500 : 0); if (c < ec) { ec = c; en = v; } }
    this.via = en; return en;
  },
  // her karede: hedef, işaret noktası, açı, uzaklık, sis kuralı
  guncelle(dt) {
    const C = this.c, O = C.O, p = O.p.poz, t = O.t;
    const a = this.sec();
    if (a !== this.adim) { const once = this.adim; this.adim = a; this.via = null; this.gecilen.clear(); this.viaT = -9; O.sazAdim = Math.min(O.sazAdim, 0);
      if (a >= 0) C.olay('gorev', { adim: a + 1, id: ZINCIR[a].id, once: once + 1 }); else C.olay('gorev_bitti'); C.Kayit?.yaz(); }
    if (a < 0) { this.son = null; this.sutun.visible = false; return; }
    const h = this.hedefPoz(a);
    const sz = this.sazNokta(p, h), via = sz ? null : this.araNokta(p, h, t);
    const isaret = sz || (via ? V3(via.x, h.y, via.z) : h);
    const b = Math.atan2(isaret.x - p.x, isaret.z - p.z), rel = sar(b - O.p.yaw);
    const sisli = sazlikF(p.x, p.z) > 0.4 || SisDenizi.icinde(p) > 0.3;
    this.sisIz = sisli && !(C.Boss && C.Boss.dovus && C.Boss.dovus());     // JAM v3: siste rüzgâr izi sürekli açık (testçi: sis kareleri boş, yön kaybı)
    const tit = sisli ? 25 * (0.67 * Math.sin(t * 1.3) + 0.33 * Math.sin(t * 3.1)) / DER : 0;
    this.son = { adim: a, id: ZINCIR[a].id, h, isaret, via: sz ? 'saz' : via ? via.ad : null, b, rel, aci: -rel * DER, goster: -(rel + tit) * DER,
      uzak: Math.hypot(isaret.x - p.x, isaret.z - p.z), hUzak: Math.hypot(h.x - p.x, h.z - p.z), sisli };
    this.sutun.position.set(h.x, 0, h.z); this.sutun.visible = Math.hypot(h.x - p.x, h.z - p.z) > 90 && !ZINCIR[a].savas && !['ankara', 'golge', 'reis1', 'reis2'].includes(ZINCIR[a].id);     // JAM v2: kuş hedefinde ışık sütunu yok (beyaz kuş + inen ışık kuralı); kuşun kendisi ve can çubuğu işaret
    this.yardim(dt);
  },
  // kaybolma yardımı: 30 sn hareketsiz ya da 20 sn hedefe ters uçuş: şerit bir kez parlar, ilk seferde "Pusulaya dokun" ipucu
  yardim(dt) {
    const C = this.c, O = C.O, s = this.son, p = O.p;
    // taşta dinlenmek kaybolmak değildir: yalnız havada asılı kalış ya da ters uçuş sayılır; boss dövüşünde ve harita/menüde sayılmaz
    const serbest = !p.konma && !C.Boss.dovus() && !p.dalis && !(p.sersem > O.t) && !(C.Savas && C.Savas.aktif());
    const bos = serbest && p.hiz < 2.5, ters = serbest && p.hiz > 5 && Math.abs(s.rel) > 2.1;
    this.bosT = bos ? this.bosT + dt : 0; this.tersT = ters ? this.tersT + dt : 0;
    if ((this.bosT > 30 || this.tersT > 20) && O.t - this.parlaT > 90) {
      const neden = this.tersT > 20 ? 'ters' : 'bos'; this.parlaT = O.t; this.bosT = this.tersT = 0; const el = $('pusula'); el.classList.remove('parla'); void el.offsetWidth; el.classList.add('parla');
      C.olay('pusula_parla', { neden });
      if (!this.ipucuVerildi) { this.ipucuVerildi = true; C.ipucu('pu_dokun'); }
    }
  },
  // --------- rüzgâr izi ---------
  ruzgar() {
    const C = this.c, O = C.O;
    if (!this.son || O.asama !== 'ucus') return false;
    if (O.t < this.izHazir) { C.olay('ruzgar_bekle', { kalan: +(this.izHazir - O.t).toFixed(2) }); return false; }
    this.izBit = O.t + IZ_SURE; this.izHazir = O.t + IZ_BEKLE; C.olay('ruzgar_izi', { adim: this.son.adim + 1 }); C.Ses.cal('kanat', 0.35, 0.2);
    const el = $('pusula'); el.classList.remove('parla'); void el.offsetWidth; el.classList.add('parla'); return true;
  },
  izAktif() { return this.c.O.t < this.izBit || !!this.sisIz; },
  // --------- HUD ---------
  hud(gorunur) {
    const C = this.c, O = C.O, s = this.son, el = $('pusula');
    const ac = gorunur && O.oyunT >= 2 && !C.yuvaAcik();
    if (ac && !this.acildi) { this.acildi = true; el.classList.add('acilis'); C.olay('pusula_acildi'); }
    el.classList.toggle('acik', ac); $('gorev').classList.toggle('acik', ac && !!s); $('harita_dug').classList.toggle('acik', ac);
    el.classList.toggle('sisli', !!s?.sisli); el.classList.toggle('bekle', O.t < this.izHazir);
    if (!ac) { $('kenar_ok').classList.remove('acik'); return; }
    const W = el.clientWidth || 320, k = W / (2 * GORUS), yaw = O.p.yaw;
    const yer = (e, b, gizle) => { const r = sar(b - yaw) * DER; const x = W / 2 - r * k; const g = Math.abs(r) <= GORUS + 2 && !gizle;
      e.style.transform = `translateX(${x.toFixed(1)}px)`; e.style.opacity = g ? (1 - Math.max(0, (Math.abs(r) - GORUS + 15) / 17) * 0.85).toFixed(2) : 0; };
    for (const c of this.cent) yer(c.e, c.b);
    yer(this.gunes.e, this.gunes.b, !!s?.sisli);                                    // sisli yerde güneş görünmez
    const hd = $('pu_hedef'), uz = $('pu_uzak'), sol = $('pu_sol'), sag = $('pu_sag');
    if (!s) { hd.style.opacity = 0; uz.textContent = ''; sol.style.opacity = sag.style.opacity = 0; $('gorev_y').textContent = ''; return; }
    const g = s.goster, ic = Math.abs(g) <= GORUS;
    const x = W / 2 + Math.max(-GORUS, Math.min(GORUS, g)) * k;
    hd.style.transform = `translateX(${x.toFixed(1)}px) rotate(45deg)`; hd.style.opacity = ic ? 1 : 0;
    const yakin = s.uzak < 15 && !s.via;
    hd.classList.toggle('yakin', yakin);
    uz.style.transform = `translateX(${x.toFixed(1)}px)`; uz.style.opacity = ic ? 1 : 0;
    uz.textContent = s.sisli ? '' : yakin ? C.M('pu_yakin') : `${Math.max(10, Math.round(s.uzak / 10) * 10)} m`;
    sol.style.opacity = !ic && g < 0 ? 1 : 0; sag.style.opacity = !ic && g > 0 ? 1 : 0;
    // görev satırı (yazı kuyruğu dışında, sabit; kuyrukta yazı varken sönük)
    const ad = C.M(s.id === 'sis' ? 'gr_sis_ac' : 'gr_' + s.id), m = Math.max(10, Math.round(s.hUzak / 10) * 10);
    let t = `${C.M('gr_sira')}: ${ad}` + (s.sisli ? '' : `, ${m} m`);
    if (s.via && s.via !== 'saz') t += ' · ' + (s.via === 'gol' ? C.M('gr_gol') : C.M('gr_kapi').replace('{k}', s.via));
    if (s.sisli) t += ' · ' + C.M('gr_sis');
    $('gorev_y').textContent = t; $('gorev').classList.toggle('sonuk', C.yaziAcik());
    // kenar oku: işaret kameranın görüş konisi dışındaysa ekran kenarına yapışır (sisli yerde ve manzarada yok)
    C.d.C.updateMatrixWorld(); const ok = $('kenar_ok'), v = s.isaret.clone(); v.y = Math.max(v.y, O.p.poz.y - 2); v.project(C.d.C);
    let nx = v.x, ny = v.y; const arka = v.z > 1; if (arka) { nx = -nx; ny = -ny; if (Math.abs(nx) < 0.2) nx = s.rel > 0 ? -1 : 1; }
    const disari = arka || Math.abs(nx) > 0.92 || Math.abs(ny) > 0.92;
    const goster = disari && !s.sisli && !document.body.classList.contains('manzara') && !O.p.konma && !(C.Savas && (C.Savas.kilitVar ? C.Savas.kilitVar() : C.Savas.kilitli()));   // S2: savaş kilidinde kenar oku gizlenir
    ok.classList.toggle('acik', goster); this.kenar = goster;
    if (goster) {
      // ok hedefin yanındaki ekran kenarına yapışır (kuşun ve sağ alt düğmelerin üstünde); hedef arkaya kaydıkça aşağı eğilir ("geri dön")
      const th = s.goster, sagda = th > 0, egim = Math.max(-30, Math.min(60, Math.abs(th) - 90));
      const sx = sagda ? innerWidth - 46 : 46; let sy = innerHeight * (innerHeight < 500 ? 0.34 : 0.42) - Math.cos(th / DER) * innerHeight * 0.1;   // S2: telefonda sağ alt savaş yayının üstünde kalır
      let aci = sagda ? egim : 180 - egim; if (aci > 180) aci -= 360;
      if (innerHeight < 500) sy = sagda ? Math.max(92, Math.min(sy, 178)) : Math.max(158, Math.min(sy, 206));     // JAM: telefonda solda kuş adının (top 88-120) altında, çubuğun üstünde; sağda sayaç ile GÜÇ arasında
      ok.style.transform = `translate(${(sx - 28).toFixed(0)}px, ${(sy - 28).toFixed(0)}px) rotate(${aci.toFixed(0)}deg)`; this.kenarAci = aci;
    }
  },
  // --------- harita (oyun durur) ---------
  haritaAc(a = !this.harita) {
    if (a && this.c.O.asama !== 'ucus') return false;
    this.harita = a; $('harita').classList.toggle('gorunur', a); document.body.classList.toggle('harita', a); this.c.olay(a ? 'harita_ac' : 'harita_kapa');
    if (a) this.haritaCiz(); return a;
  },
  haritaCiz() {
    const C = this.c, O = C.O, M = C.M, cv = $('harita_c'), g = this.hc;
    const s = Math.floor(Math.min(innerWidth - 40, innerHeight - 70, 900)); cv.width = cv.height = s; cv.style.width = cv.style.height = s + 'px';
    const sc = s / 1120, cx = s / 2, cy = s / 2, X = x => cx - x * sc, Y = z => cy - z * sc;   // kuzey (+z) yukarı, doğu (-x) sağda
    g.clearRect(0, 0, s, s);
    g.fillStyle = 'rgba(34,38,36,0.96)'; g.beginPath(); g.arc(cx, cy, 548 * sc, 0, 7); g.fill();
    g.fillStyle = '#4f5f47'; g.beginPath(); g.arc(cx, cy, 520 * sc, 0, 7); g.fill();
    g.fillStyle = '#5e8592'; g.beginPath(); g.ellipse(cx, cy, 320 * sc, 380 * sc, 0, 0, 7); g.fill();       // göl (golE < 1)
    g.fillStyle = '#4f5f47'; g.beginPath(); g.arc(X(-130), Y(-170), 34 * sc, 0, 7); g.fill();                 // söğüt adası
    g.strokeStyle = 'rgba(70,55,42,0.95)'; g.lineCap = 'round'; g.lineWidth = Math.max(4, 22 * sc);
    for (const [a, r0] of SIRTLAR) { const t = a / DER; g.beginPath(); g.moveTo(X(Math.sin(t) * (r0 - 20)), Y(Math.cos(t) * (r0 - 20))); g.lineTo(X(Math.sin(t) * 540), Y(Math.cos(t) * 540)); g.stroke(); }
    for (const [ax, az, bx, bz] of GOL_SIRT) { g.beginPath(); g.moveTo(X(ax), Y(az)); g.lineTo(X(bx), Y(bz)); g.stroke(); }
    const sisLeke = (x, z, r) => { const gr = g.createRadialGradient(X(x), Y(z), 0, X(x), Y(z), r * sc); gr.addColorStop(0, 'rgba(236,234,226,0.85)'); gr.addColorStop(1, 'rgba(236,234,226,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(X(x), Y(z), r * sc, 0, 7); g.fill(); };
    const yazi = (m, x, y, boy, renk = '#f4ecdf') => { g.font = `${boy}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.6)'; g.strokeText(m, x, y); g.fillStyle = renk; g.fillText(m, x, y); };
    const fs = Math.max(11, Math.round(s / 42));
    for (const b of BOLGELER) { if (O.ziyaret.has(b.ad)) yazi(M('bl_' + b.ad), X(b.x), Y(b.z), fs); else { sisLeke(b.x, b.z, b.r * 0.9); yazi('?', X(b.x), Y(b.z), fs + 4, '#5a5d60'); } }
    if (SisDenizi.cekildi) yazi(M('bl_icgol'), X(SIS_DENIZ.x), Y(SIS_DENIZ.z), fs); else { sisLeke(SIS_DENIZ.x, SIS_DENIZ.z, SIS_DENIZ.r); yazi('?', X(SIS_DENIZ.x), Y(SIS_DENIZ.z), fs + 4, '#5a5d60'); }
    for (const k of KAPI.concat([{ ad: 'F', x: SIS_DENIZ.x + 70, z: SIS_DENIZ.z + 70 }])) { g.fillStyle = 'rgba(20,18,16,0.7)'; g.beginPath(); g.arc(X(k.x), Y(k.z), fs * 0.75, 0, 7); g.fill(); yazi(k.ad, X(k.x), Y(k.z), fs - 1, '#d9d2c4'); }
    for (const t of O.tuyler) if (t.alindi) { g.fillStyle = '#f1cf8f'; g.beginPath(); g.arc(X(t.g.position.x), Y(t.g.position.z), Math.max(3, 5 * sc * 2), 0, 7); g.fill(); }
    const S2 = this.son, pp = O.p.poz;
    if (S2) {
      g.setLineDash([6, 6]); g.strokeStyle = 'rgba(241,207,143,0.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(pp.x), Y(pp.z));
      if (S2.via && S2.via !== 'saz') g.lineTo(X(S2.isaret.x), Y(S2.isaret.z)); g.lineTo(X(S2.h.x), Y(S2.h.z)); g.stroke(); g.setLineDash([]);
      const hx = X(S2.h.x), hy = Y(S2.h.z), r = fs * 0.7; g.fillStyle = '#f1cf8f'; g.strokeStyle = '#3a2c12'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(hx, hy - r); g.lineTo(hx + r, hy); g.lineTo(hx, hy + r); g.lineTo(hx - r, hy); g.closePath(); g.fill(); g.stroke();
    }
    const yw = O.p.yaw, fx = -Math.sin(yw), fy = -Math.cos(yw), r = fs * 0.9, ox = X(pp.x), oy = Y(pp.z);
    g.fillStyle = '#ffffff'; g.strokeStyle = '#1a1a1a'; g.lineWidth = 2; g.beginPath();
    g.moveTo(ox + fx * r, oy + fy * r); g.lineTo(ox - fx * r * 0.6 - fy * r * 0.55, oy - fy * r * 0.6 + fx * r * 0.55); g.lineTo(ox - fx * r * 0.6 + fy * r * 0.55, oy - fy * r * 0.6 - fx * r * 0.55); g.closePath(); g.fill(); g.stroke();
    yazi(M('pu_k'), cx, Y(520) + fs * 0.2, fs, '#f1cf8f');
    $('harita_y').textContent = (S2 ? $('gorev_y').textContent + '  ·  ' : '') + M(C.dokun ? 'pu_kapat_d' : 'pu_kapat');
  },
  // test ve kayıt
  bilgi() {
    const s = this.son, r = x => +x.toFixed(1);
    return { adim: s ? s.adim + 1 : 0, id: s?.id || null, hedef: s ? [r(s.h.x), r(s.h.y), r(s.h.z)] : null, isaret: s ? [r(s.isaret.x), r(s.isaret.z)] : null, via: s?.via || null,
      aci: s ? r(s.aci) : null, goster: s ? r(s.goster) : null, uzak: s ? r(s.uzak) : null, sisli: !!s?.sisli, uzakYazi: $('pu_uzak').textContent, gorev: $('gorev_y').textContent,
      kenar: !!this.kenar, kenarAci: this.kenar ? Math.round(this.kenarAci) : null, iz: this.izAktif(), izHazir: +Math.max(0, this.izHazir - this.c.O.t).toFixed(2), harita: this.harita,
      sutun: this.sutun.visible ? [r(this.sutun.position.x), r(this.sutun.position.z)] : null, tamam: ZINCIR.map((z, i) => this.tamam(i) ? 1 : 0), acik: $('pusula').classList.contains('acik') };
  },
  kayitAdim() { return this.adim < 0 ? ZINCIR.length + 1 : this.adim + 1; },
};
