// Yedi Kanat v3 · S2 Savaş çekirdeği (TASARIM_SAVAS_YON.md bölüm 2, 3 ve 6/S2).
// Kanat Darbesi (3'lü kombo, yardımlı atılım), Gaga Hamlesi (atılım), Takla Kaçışı (dokunulmazlık penceresi, karşı pencere),
// en yakın düşmana kilit (25 m, 140° koni, 35 m'de bırakır; Tab / dokunma ile değişir), düşmanda cesaret, oyuncuda dayanıklılık,
// girdi tamponu (hitstop sırasında ve 150 ms), belgesel sertliği: hitstop 80-140 ms, ağır vuruşta kısa yavaş çekim (oyuncu en az x0,75),
// kamera sarsıntısı, yavaş düşen tüy bulutu, ağır kanat/gaga sesleri, Muzik 'savas'.
// KAN YOK, ÖLÜM YOK: cesareti sıfırlanan düşman dağınık tüyle, düzensiz kanatla kaçar (konumu 80 m öteye gider, silinmez);
// oyuncu dayanıklılık sıfırda sersemler (mevcut sersemle: 20 sn içinde 3 sersem = yuvaya dönüş).
// S3: beş düşman tipi ve dokuz karşılaşma alanı (dusman.js), kenetlenme (havada göğüs göğüse birlikte düşüş), bastırma (yerdeki rakibe gaga),
// oyuncu gösterisi (KANAT basılı), belgesel kamera (yandan, alçak, teleobjektif, el kamerası), atlanabilir bitirme kesiti (dünya x0,3, oyuncu
// en az x0,75: kontrol kilitlenmez), savaş dalları (sv_kanat, sv_kombo, sv_dayan), ışık ödülü (alan, kombo, kenetlenme, geri alınan ışık).
// Kendi tohumlu rastgele akışı vardır: ortak rnd'yi (boss ve sürü testleri) tüketmez; savaş yokken hiçbir şey değiştirmez.
import * as THREE from 'three';
import { DENGE, DG, G as GS } from './denge.js';
import { rastgele } from './dunya.js';
import { SAVAS_HAZIR } from './pusula.js';
import { Dusman, TUY_RENK, alanlarKur } from './dusman.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const sar = a => Math.atan2(Math.sin(a), Math.cos(a));
const $ = id => document.getElementById(id);
const R = rastgele(2026);
const SV = () => DENGE.savas;
const UST = V3(0, 1, 0);
// Karşılaşma alanları (dusman.js): zincir alanları (2 kanyon ağzı, 4 Söğüt dalı) pusula adımıyla, diğer yedisi yakına gelince açılır.
export const ALANLAR = [];
const KARGA_RENK = TUY_RENK.karga;
const OYUNCU_RENK = [[0.78, 0.8, 0.84], [0.62, 0.65, 0.7], [0.9, 0.9, 0.92]];

// Tüy havuzu (nokta boyu kameraya yakınken sınırlı, ekranı kaplamaz): dönen, tüy biçimli (sap + ince bayrak, uçta tırtıklı) noktalar. Tek Points çizimi, yalnız tüy varken görünür (+1 çağrı).
const TV = `attribute float aBoy; attribute float aAlfa; attribute float aAci; attribute vec3 aRenk; uniform float uOlcek; varying float vA; varying float vAci; varying vec3 vR;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = min(aBoy * uOlcek / max(-mv.z, 0.1), 0.06 * uOlcek); gl_Position = projectionMatrix * mv; vA = aAlfa; vAci = aAci; vR = aRenk; }`;
const TF = `varying float vA; varying float vAci; varying vec3 vR;
void main(){ vec2 q = gl_PointCoord - 0.5; float c = cos(vAci), s = sin(vAci); q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  float y = q.y / 0.46; if (abs(y) > 1.0) discard;
  float w = 0.15 * sqrt(max(0.0, 1.0 - y * y)) * (0.75 + 0.25 * smoothstep(-1.0, 0.2, y)) + 0.012 * sin(y * 37.0 + sign(q.x) * 1.7);
  float x = abs(q.x + 0.03 * y * y); float a = (1.0 - smoothstep(w - 0.02, w + 0.02, x)) * vA; if (a < 0.02) discard;
  float sap = (1.0 - smoothstep(0.0, 0.022, abs(q.x))) * step(-0.95, y);
  vec3 r = vR * (0.78 + 0.34 * x / max(w, 0.01)) + vec3(0.35) * sap;
  gl_FragColor = vec4(r, a);
  #include <colorspace_fragment>
}`;
class TuyHavuzu {
  constructor(S, N) {
    this.N = N; this.p = []; const g = new THREE.BufferGeometry(); this.g = g;
    this.pos = new Float32Array(N * 3); this.boy = new Float32Array(N); this.alfa = new Float32Array(N); this.aci = new Float32Array(N); this.renk = new Float32Array(N * 3);
    for (const [a, v, n] of [['position', this.pos, 3], ['aBoy', this.boy, 1], ['aAlfa', this.alfa, 1], ['aAci', this.aci, 1], ['aRenk', this.renk, 3]]) g.setAttribute(a, new THREE.BufferAttribute(v, n).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({ vertexShader: TV, fragmentShader: TF, transparent: true, depthWrite: false, uniforms: { uOlcek: { value: 400 } } });
    this.m = new THREE.Points(g, this.mat); this.m.frustumCulled = false; this.m.renderOrder = 9; this.m.visible = false; this.m.name = 'savas_tuy'; S.add(this.m);
  }
  ekle(o) { if (this.p.length >= this.N) this.p.shift(); this.p.push(o); }
  guncelle(dt, cam, H) {
    this.mat.uniforms.uOlcek.value = H / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
    for (let i = this.p.length - 1; i >= 0; i--) { const q = this.p[i]; q.yas += dt; if (q.yas >= q.omur) this.p.splice(i, 1); }
    let j = 0;
    for (const q of this.p) {
      q.v.y -= q.yer * dt; q.v.multiplyScalar(Math.exp(-q.surt * dt)); q.x.addScaledVector(q.v, dt);
      if (q.yas > 0.25) { q.x.x += Math.sin(q.yas * 4.2 + q.f0) * q.sal * dt; q.x.z += Math.cos(q.yas * 3.1 + q.f0) * q.sal * 0.6 * dt; }   // yaprak gibi sallanarak düşer
      q.a += q.don * dt * (q.yas < 0.3 ? 3 : 1);
      const k = q.yas / q.omur;
      this.pos.set([q.x.x, q.x.y, q.x.z], j * 3); this.boy[j] = q.boy; this.aci[j] = q.a; this.alfa[j] = q.alfa * Math.min(1, (1 - k) * 3); this.renk.set(q.renk, j * 3); j++;
    }
    this.g.setDrawRange(0, j); for (const a of ['position', 'aBoy', 'aAlfa', 'aAci', 'aRenk']) this.g.attributes[a].needsUpdate = true;
    this.m.visible = j > 0;
  }
}

let C = null;
const TP = () => SV().tip;
const MAKS_N = () => GS('sv_kombo') >= 3 ? 4 : 3;     // sv_kombo 3. seviye: 4. vuruş
const CARPAN = () => DG('sv_kanat', 'sv_kanat');
// JAM v3: rakip zayıflığı (kuş değiştirme kararı orta bölümde): doğru kuş x1,5 hasar, öteki x0,8
export const ZAYIF = { karga: 'ankara', saksagan: 'ankara', marti: 'adana', guvercin: 'adana' };
const ZAYIF_K = e => { const z = e && ZAYIF[e.tip]; if (!z || !C.O.suru || C.O.suru.length < 2) return 1; return C.O.suru[C.O.aktif]?.ad === z ? 1.5 : 0.6; };     // JAM v3f: yanlış kuş 0,8 → 0,6 (Q kararı hissedilsin)
export const Savas = {
  hazir: false, dusman: [], alan: {}, kilit: null, hamle: null, tampon: [], kayit: [],
  yaziSavasCtx() { C && C.yaziSavas && C.yaziSavas(); },
  kur(ctx, kaynak) {
    C = ctx;
    const S = this; S.dayanMax = DG('sv_dayan', 'sv_dayan'); S.dayan = S.dayanMax; S.sonVurus = -9; S.kombo = { n: 0, bit: 0, toparlan: 0 };
    S.gagaHazir = 0; S.taklaHazir = 0; S.karsiBit = 0; S.hitBit = 0; S.hitBas = 0; S.yv = { bit: 0, bas: 0, c: 1, son: -9 }; S.sars = { A: 0, T: 1, t: 9 };
    S.temizSet = new Set(); S.tipYenik = new Set(); S.ilkKilit = false; S.ilkVurulma = false; S.olcum = { hitstop: [], yavas: [], kesit: [] };
    S.kenet = null; S.bastir = null; S.ks = null; S.gostOyuncu = 0; S.kanatBasili = false; S.gostBas = -9; S.belgeselF = 0; S.kamYan = 1; S.panGec = 0;
    S.cekBit = 0; S.itmeV = V3(); S.donusBirik = 0; S.donusHazir = 0; S.sonYaw = null; S.suruSikis = 0;
    ALANLAR.length = 0; ALANLAR.push(...alanlarKur(!!ctx.S2));
    for (const a of ALANLAR) S.alan[a.id] = { ...a, d: 'uyku', i: a.zincir ? C.Pusula.zincirIndex(a.id) : -1, dusman: [], t: 0, saldiran: null, sonraki: 0, donus: 0, yari: false };
    Dusman.kur(ctx, kaynak);
    this.tuy = new TuyHavuzu(ctx.d.S, 72);
    this.hazir = true;
  },
  yukle(liste, tipler) {
    for (const id of liste || []) { this.temizSet.add(id); const A = this.alan[id]; if (A) { A.d = 'temiz'; A.donus = SV().donus; } }
    for (const t of tipler || []) this.tipYenik.add(t);
  },
  temiz(id) { return this.temizSet.has(id); },
  liste() { return [...this.temizSet]; },
  tipListe() { return [...this.tipYenik]; },
  aktif() { return Object.values(this.alan).some(a => a.d === 'savas'); },
  kesit() { return this.aktif() || !!this.ks || C.O.t < (this.bitisT || -9) + 2.5; },   // kaçış anı: savaş bitse de 2,5 sn büyük kart açılmaz
  kesitAktif() { return !!this.ks; },
  kilitli() { return !!this.kilit && !this.kilit.boss; },
  kilitVar() { return !!this.kilit; },     // S6: boss kilidi dahil (pusula oku söner)
  bossKilit() { return this.kilit && this.kilit.boss ? this.kilit : null; },
  kameraVar() { return this.hunerAktif() || !!this.kilit || !!this.ks || !!this.kenet || !!this.bastir || !!this.atmacaTakip() || this.bodakAktif(); },
  atmacaTakip() { return this.dusman.find(e => e.tip === 'atmaca' && (e.d === 'takip' || e.d === 'donus')); },
  gerilim() { const p = C.O.p.poz; return Object.values(this.alan).some(a => a.d === 'hazir' && a.dusman.length && Math.hypot(p.x - a.merkez[0], p.z - a.merkez[2]) < 60); },
  hizCarpan() { return C.O.t < this.cekBit ? 1 - TP().marti.cekHiz : 1; },     // martı kuyruktan çekti: 1 sn hız -%60
  // ---------------- girdi (tuş, tık, düğme): tampona girer ----------------
  girdi(tur) {
    if (!this.hazir || C.O.asama !== 'ucus') return;
    if (this.ks) { this.kesitAtla('girdi'); }
    if (this.kenet) { if (tur === 'kanat') { this.kenet.basis++; C.olay('kenet_basis', { n: this.kenet.basis }); C.Ses.cal('kanat', 0.6); } else if (tur === 'takla') this.kenetBitir('takla'); return; }
    if (tur === 'kanat' && this.gosteriFazi()) { this.gostBas = C.O.t; this.kanatBasili = true; C.olay('sv_girdi', { tur, gosteri: true }); return; }   // gösteride basılı tutma: kendi gösterin
    this.tampon.push({ tur, son: C.O.t + SV().tampon }); if (this.tampon.length > 4) this.tampon.shift();
    C.olay('sv_girdi', { tur });
  },
  // S8 KOLAY KONTROL: SALDIR basılı tutulunca kombo kendiliğinden akar (zamanlama penceresi yok), yakın kilitli rakipte gerekince gaga araya girer
  // (yerdeki rakip, çalınan ışık, kanat kalkanı, kombo toparlanması); kenetlenmede basılı tutmak sıyrılma basışı sayılır. Klasik şemada kapalı.
  saldirBas() { this.saldirTut = true; this.girdi('kanat'); },
  saldirBirak() { this.saldirTut = false; this.kanatBirak(); },
  otoSaldir() {
    if (!this.kolay || !this.saldirTut || !this.hazir || C.O.asama !== 'ucus') return;
    const O = C.O, p = O.p, S = SV();
    if (this.kenet) { if (O.t - (this.otoKenetT ?? -9) >= 0.16) { this.otoKenetT = O.t; this.girdi('kanat'); } return; }
    if (this.kanatBasili && !this.gosteriFazi()) { this.kanatBasili = false; this.gostOyuncu = 0; }     // rakibin gösterisi bitti: basılı tutma yeniden saldırıya döner
    if (!this.kanatBasili && this.gosteriFazi()) { this.girdi('kanat'); return; }     // rakip gösteri yapıyor: basılı SALDIR = kendi gösterin
    if (this.kanatBasili || this.tampon.length) return;     // gösteri (basılı tutma kendi gösterin) ya da bekleyen girdi
    const e = this.kilit && !this.kilit.boss ? this.kilit : null, yakin = e && e.poz.distanceTo(p.poz) < S.gaga.atilim + S.kanat.menzil;
    const gaga = yakin && (e.d === 'yerde' || e.calinan > 0 || e.kalkan > O.t || this.kombo.toparlan > O.t);
    if (gaga && this.izinli('gaga')) { this.tampon.push({ tur: 'gaga', son: O.t + S.tampon }); this.otoSay = (this.otoSay || 0) + 1; return; }
    if (this.izinli('kanat')) { this.tampon.push({ tur: 'kanat', son: O.t + S.tampon }); this.otoSay = (this.otoSay || 0) + 1; }
  },
  tehdit() {     // S8: 15 m içinde dalan ya da telgraf veren en yakın rakip (sürü kargası, martı dahil)
    const p = C.O.p.poz; let en = null, ed = 15;
    for (const e of this.dusman) { if (!(e.d === 'dalis' || e.d === 'telgraf')) continue; const dd = e.poz.distanceTo(p); if (dd < ed) { ed = dd; en = e; } }
    return en;
  },
  kanatBirak() {     // KANAT bırakıldı: kısa basış (gösteri eşiğinin altında) vuruş olarak tampona girer
    if (!this.kanatBasili) return; this.kanatBasili = false;
    if (C.O.t - this.gostBas < SV().gosteri.esik) { this.tampon.push({ tur: 'kanat', son: C.O.t + SV().tampon }); }
    else C.olay('oyuncu_gosteri_bit', { sure: +(C.O.t - this.gostBas).toFixed(2) });
    this.gostOyuncu = 0;
  },
  gosteriFazi() { const p = C.O.p.poz; return this.dusman.some(e => e.d === 'gosteri' && e.alan.d === 'savas' && e.poz.distanceTo(p) < 22); },
  // ---------------- zaman: hitstop (dünya ve oyuncu durur), kesit ve yavaş çekim (dünya yavaş, oyuncu en az x0,75) ----------------
  zaman(dtG) {
    const t = C.O.t, K = SV().kesit;
    if (t < this.hitBit) { for (const g of this.tampon) g.son += dtG; return { dunya: 0, oyuncu: 0, hs: true }; }   // hitstop: tampon bekler
    if (this.hitBas && !this.hitOlcBit) { this.hitOlcBit = true; this.olcum.hitstop.push({ bas: +this.hitBas.toFixed(3), bit: +t.toFixed(3), sure: +(t - this.hitBas).toFixed(3), hedef: this.hitHedef }); C.olay('hitstop_bit', { sure: +(t - this.hitBas).toFixed(3) }); }
    if (this.ks) {
      if (t >= this.ks.bit) this.kesitSon();
      else if (t >= this.ks.bas) { const u = SV().s4 ? Math.min(1, Math.max(0, (t - this.ks.bas - K.yavasS5) / 0.25)) : 0, c = K.dunya + (1 - K.dunya) * u;     // S5: oyunda kesitin yalnız ilk 0,5 sn'si yavaş (dünya x0,3), sonra gerçek hız (yavaş çekim payı < %4)
        return { dunya: c, oyuncu: Math.max(c, SV().yavasMin), yavas: c < 0.9, kesit: true }; }
    }
    if (t < this.yv.bit + SV().yavasRampa && this.yv.bit) {
      const u = t < this.yv.bit ? 0 : (t - this.yv.bit) / SV().yavasRampa, c = this.yv.c + (1 - this.yv.c) * u;
      return { dunya: c, oyuncu: Math.max(c, SV().yavasMin), yavas: true };
    }
    if (this.yv.bit && !this.yv.olc) { this.yv.olc = true; this.olcum.yavas.push({ bas: +this.yv.bas.toFixed(3), bit: +this.yv.bit.toFixed(3), sure: +(this.yv.bit - this.yv.bas).toFixed(3), c: this.yv.c }); }
    return null;
  },
  his(tur, poz, renk) {
    const H = SV().his[tur], O = C.O; if (!H) return;
    this.hitBit = O.t + H.hitstop; this.hitBas = O.t; this.hitHedef = H.hitstop; this.hitOlcBit = false;
    C.olay('hitstop', { tur, sure: H.hitstop });
    if (H.yavas && O.t - this.yv.son >= (SV().s4 ? SV().yavasAraS5 : SV().yavasAra)) {     // S5: oyunda ağır yavaş çekim 8 sn içinde en çok bir kez (yavaş çekim payı < %4)     // ağır yavaş çekim 3 sn içinde en çok bir kez; hitstop bitince başlar
      this.yv = { bas: O.t + H.hitstop, bit: O.t + H.hitstop + H.yavas[0], c: H.yavas[1], son: O.t, olc: false }; C.olay('yavas_cekim', { tur, sure: H.yavas[0], c: H.yavas[1] });
    }
    if (H.sars[0] >= this.sars.A * Math.max(0, 1 - this.sars.t / this.sars.T)) this.sars = { A: H.sars[0], T: H.sars[1], t: 0 };
    this.fovDarbe = tur === 'hafif' ? 1.2 : tur === 'oyuncu' ? -2 : 4;      // ağır vuruşta kısa yakınlaşma (kamera darbesi)
    if (tur !== 'hafif' && tur !== 'oyuncu') this.panGec = O.t + SV().kamera.gec;   // belgesel: kamera hedefe 0,15 sn geç yetişir
    if (poz) this.tuyBulut(poz, H.tuy, renk || KARGA_RENK, tur === 'bitir' || tur === 'pike' || tur === 'kenet' ? 1.4 : tur === 'agir' ? 1.15 : 0.9);
  },
  // tüy bulutu: ayrı tüy havuzunda (tek çizim çağrısı), düşük yerçekimi, yüksek sürtünme, sallanarak yavaş düşer. Karşılaşma başına en çok 60 canlı tüy.
  tuyBulut(poz, n, renk, guc = 1) {
    const T = this.tuy, m = Math.min(n, SV().tuyMax - T.p.length);
    for (let i = 0; i < m; i++) {
      const a = R() * 6.283, b = (R() - 0.3) * 2.2, h = (2.2 + R() * 4) * guc, rk = renk[i % renk.length];
      T.ekle({ x: poz.clone().add(V3((R() - 0.5) * 0.5, (R() - 0.5) * 0.4, (R() - 0.5) * 0.5)), v: V3(Math.cos(a) * h, b * h * 0.6 + 1.4, Math.sin(a) * h), yas: 0, omur: 2.5 + R() * 1.5,
        boy: 0.34 + R() * 0.24, alfa: 1, renk: rk, yer: 0.6, surt: 2.4, a: R() * 6.283, don: (R() - 0.5) * 7, f0: R() * 6.283, sal: 0.6 + R() * 0.9 });
    }
    const pf = Math.round(2 + guc * 2), P = C.P;
    for (let i = 0; i < pf; i++) { const a = R() * 6.283;
      P.ekle({ x: poz.clone().add(V3(Math.cos(a) * 0.3, 0.1, Math.sin(a) * 0.3)), v: V3(Math.cos(a) * 1.6, 0.5, Math.sin(a) * 1.6), surt: 3, omur: 0.5 + R() * 0.25, boy: 0.5, boy2: 1.9 * guc, alfa: 0.32, renk: [0.86, 0.86, 0.84], sv: 1 }); }
  },
  // ---------------- karşılaşma alanları ----------------
  dusmanKur(A) {
    A.dusman = [];
    for (let k = 0; k < A.n; k++) { const e = Dusman.yeni(A, k, A.n); this.dusman.push(e); A.dusman.push(e); }
  },
  alanAc(A) { A.d = 'hazir'; this.dusmanKur(A); C.olay('alan_hazir', { id: A.id, tip: A.tip, yari: A.yari }); },
  alanUyut(A) { this.dusman = this.dusman.filter(e => e.alan !== A); A.dusman = []; A.d = 'uyku'; if (this.kilit && this.kilit.alan === A) this.kilitBirak('uyku'); },
  guncelle(dtW, dtP) {
    if (!this.hazir) return;
    const O = C.O, p = O.p, adim = C.Pusula ? C.Pusula.adim : -1;
    this.dayanMax = DG('sv_dayan', 'sv_dayan');
    for (const A of Object.values(this.alan)) {
      const m = V3(...A.merkez), uz = Math.hypot(p.poz.x - m.x, p.poz.z - m.z);
      if (A.d === 'temiz' && !A.zincir && (O.t > A.donus || A.donusIste)) { A.d = 'uyku'; A.yari = true; A.donusIste = false; C.olay('alan_dondu', { id: A.id }); }
      if (!A.zincir && A.d === 'uyku' && SAVAS_HAZIR && uz < 300 && !Dusman.hazir(A.tip)) Dusman.yukle(A.tip);   // martı, atmaca: alan yakınında yüklenir
      const ac = A.zincir ? adim === A.i && C.Pusula.etkin(A.i) && !this.temiz(A.id) : SAVAS_HAZIR && uz < 40;
      // boss dövüşü sürerken (Reis, Sis Gölgesi, Bekçi) sıradan karşılaşma açılmaz: iki kavga üst üste binmez
      if (A.d === 'uyku' && ac && O.asama === 'ucus' && Dusman.hazir(A.tip) && !(C.Boss && C.Boss.dovus())) this.alanAc(A);
      else if (A.d === 'hazir' && (A.zincir ? adim !== A.i && uz > 70 : uz > 90)) this.alanUyut(A);
      const tetik = A.tip === 'atmaca' ? 30 : SV().kilit.menzil;
      if (A.d === 'hazir' && A.tip !== 'atmaca' && SAVAS_HAZIR && C.Boss && C.Boss.dovus()) this.alanUyut(A);     // S5: boss dövüşü başlayınca bekleyen karşılaşma uyur (iki kavga üst üste binmez); atmaca geçişi hariç (S3: sazlıkta Gölge ile birlikte korkutulur)
      if (A.d === 'hazir' && O.t >= (A.atmacaBekle || 0) && A.dusman.some(e => e.poz.distanceTo(p.poz) < tetik) && !p.konma) this.savasBaslat(A);
      if (A.d === 'savas') {
        A.t += dtW;
        // atmaca kuyruğa takılı uçar: yalnız alanından 160 m uzaklaşınca bırakır
        if (uz > (A.tip === 'atmaca' ? 160 : 75)) { A.d = 'hazir'; for (const e of A.dusman) if (e.d !== 'kac' && e.d !== 'gitti') { e.d = 'tunek'; e.t = 0; } if (this.kilit) this.kilitBirak('uzak'); C.olay('savas_ara', { id: A.id }); }
        else if (A.dusman.every(e => e.d === 'kac' || e.d === 'gitti')) this.alanTemizle(A);
      }
    }
    // atmaca: sürüyle sıkı dönüş (son 1 sn'de 75° üstü) korkutur
    if (this.sonYaw !== null) { const dy = Math.abs(sar(p.yaw - this.sonYaw)); this.donusBirik = this.donusBirik * Math.exp(-dtP / 1.0) + dy; }
    this.sonYaw = p.yaw;
    const at = this.dusman.find(e => e.tip === 'atmaca' && e.d === 'takip');
    if (at && O.ankaraVar && this.donusBirik > 1.3 && O.t >= this.donusHazir) {
      this.donusBirik = 0; this.donusHazir = O.t + 1.5; at.ces = Math.max(0, at.ces - 1); at.d = 'donus'; at.t = 0;
      C.olay('sikidonus', { id: at.id, korku: at.ces }); C.Ses.hisirti(0.6);
      if (at.ces <= 0) this.kacir(at, null, 'donus');
    }
    for (const e of this.dusman) Dusman.guncelle(this, e, dtW, p);
    Dusman.kargaSert(this.dusman);     // S9: karga sürüsü sert alt sınır (bayrak kapalıyken hiçbir şey yapmaz)
    this.dusman = this.dusman.filter(e => !(e.d === 'gitti' && e.alan.d === 'temiz' && e.gittiT > 1));
    this.gosteriGuncelle(dtP);
    this.bossTazele();
    this.hunerGuncelle();
    this.kilitGuncelle();
    this.dayanGuncelle(dtW);
    Dusman.ciz(this.dusman, dtW);
  },
  savasBaslat(A) {
    const O = C.O, K = TP()[A.tip];
    A.d = 'savas'; A.t = 0; A.sonraki = O.t + (K.gosteri ? K.gosteri[0] + R() * (K.gosteri[1] - K.gosteri[0]) : 0); C.olay('savas_basla', { id: A.id, tip: A.tip, n: A.dusman.length });
    for (const e of A.dusman) { e.d = A.tip === 'atmaca' ? 'gecis' : 'gosteri'; e.t = 0; e.gostHasar = false; }
    C.yaziSavas && C.yaziSavas();
    if (A.tip === 'karga') C.Ses.gak(0.55, 0.95, 2); else if (A.tip === 'marti') C.Ses.gak(0.5, 1.6, 2); else if (A.tip === 'guvercin') C.Ses.kugur(0.5, 0.95);
    if (A.tip === 'atmaca') { C.svIpucuKes && C.svIpucuKes('sv_ip_atmaca'); this.tipIpucu('atmaca'); }     // atmacaya kanat/gaga ipucu çıkmaz: kuyruktaki eski savaş ipuçları silinir
    else if (A.tip !== 'saksagan' && !this.ilkGosteri) { this.ilkGosteri = true; C.svIpucu('sv_k4'); }
    if ((A.tip === 'karga' || A.tip === 'marti') && A.dusman.length >= 2 && C.O.suru.length >= 2) { this.gucIp = this.gucIp || new Set(); if (!this.gucIp.has(A.tip)) { this.gucIp.add(A.tip); C.svIpucu('sv_guc_' + A.tip); } }     // JAM v3i: sürüye karşı Q + GÜÇ kararı
  },
  alanTemizle(A) {
    if (A.d === 'temiz') return;
    A.d = 'temiz'; A.donus = C.O.t + SV().donus; this.bitisT = C.O.t; this.temizSet.add(A.id);
    const n = A.yari ? SV().odul.yari : SV().odul.alan; C.olay('alan_temiz', { id: A.id, tip: A.tip, isik: n }); C.Gelisim.kazan(n);
    if (!this.ks) C.Muzik.stinger('zafer'); C.Ses.cal('bolge_bitti', 0.6); C.Kayit.yaz();
  },
  yuvaKalk() { const p = C.O.p.poz; for (const A of Object.values(this.alan)) if (A.d === 'temiz' && !A.zincir && Math.hypot(p.x - A.merkez[0], p.z - A.merkez[2]) > 150) A.donusIste = true; },   // S5: kalkılan taşın 150 m içindeki alan hemen geri dönmez (değirmen taşı → Reis yolunda ikinci kavga)   // temizlenen alan yuvaya konup kalkınca yarı ödülle döner
  saldiriSec(A) {
    const O = C.O, K = TP()[A.tip];
    if (A.saldiran && ['telgraf', 'dalis', 'kacis_kisa'].includes(A.saldiran.d)) return;
    if (O.t < A.sonraki || O.p.konma || O.p.sersem > O.t || C.O.karar || this.kenet || this.bastir) return;
    const aday = A.dusman.filter(e => e.d === 'cember' && e.flinch <= 0); if (!aday.length) return;
    const kh = aday.find(x => x.karsiT && O.t >= x.karsiT - 0.05); const e = kh || aday[Math.floor(R() * aday.length)]; if (kh) kh.karsiT = 0; e.d = 'telgraf'; e.t = 0; A.saldiran = e;
    const ara = A.egitim ? SV().karga.egitimAra : K.ara; A.sonraki = O.t + K.telgraf + K.saldiriSure + ara[0] + R() * (ara[1] - ara[0]);
    C.olay('telgraf', { id: e.id, tip: e.tip, saldiri: e.tip === 'marti' ? e.saldiri : null });
    if (e.tip === 'guvercin') C.Ses.kugur(0.45, 1.15); else C.Ses.gak(0.6, e.tip === 'marti' ? 1.5 : e.tip === 'saksagan' ? 1.7 : 1.15, 1);
    C.Ses.islik(K.telgraf, 0.18);
  },
  // ---------------- gösteri (oyuncu): KANAT basılı tutulunca kabarır, kuğurdar; 1 sn'de rakiplerin cesareti -5, saksağan kaçar ----------------
  gosteriGuncelle(dt) {
    const G = SV().gosteri, O = C.O;
    if (!this.kanatBasili || !this.gosteriFazi()) { if (this.gostOyuncu > 0 && !this.kanatBasili) this.gostOyuncu = 0; return; }
    const once = this.gostOyuncu; this.gostOyuncu += dt;
    if (once < G.esik && this.gostOyuncu >= G.esik) { C.olay('oyuncu_gosteri', { bas: +O.t.toFixed(2) }); C.Ses.kugur(0.55, 0.9); }
    if (once < G.tam && this.gostOyuncu >= G.tam) {
      let n = 0; for (const e of this.dusman) if (e.d === 'gosteri' && e.alan.d === 'savas' && !e.gostHasar) { e.gostHasar = true; e.ces = Math.max(0.5, e.ces - G.hasar); n++; }
      C.olay('gosteri_kazandi', { n }); C.Ses.kugur(0.65, 0.85);
    }
  },
  // ---------------- oyuncu vurulur ----------------
  oyuncuyaVurus(e, kayip, ek) {
    const O = C.O, p = O.p, S = SV();
    if (this.dokunulmaz()) {     // Takla Kaçışı penceresinde: değmez, karşı pencere açılır
      this.karsiBit = O.t + S.takla.karsiSure; C.olay('kil_payi', { id: e.id, dayan: this.dayan }); C.Ses.hisirti(0.5); C.Gelisim.kazan(1); return false;
    }
    if (p.konma || p.sersem > O.t || this.kenet) return false;
    this.dayan = Math.max(0, this.dayan - kayip); this.sonVurus = O.t;
    C.olay('oyuncu_vuruldu', { id: e.id, tip: e.tip, kayip, dayan: this.dayan, itme: ek?.itme || 0, cek: !!ek?.cek });
    this.his('oyuncu', p.poz.clone().add(V3(0, 0.3, 0)), OYUNCU_RENK);
    C.Ses.darbe(0.8); C.Ses.nefes(0.6); C.Ses.cal('carpma', 0.45);
    const it = V3().subVectors(p.poz, e.poz).setY(0).normalize();
    if (ek?.itme) { this.itmeV.copy(it).multiplyScalar(ek.itme * 7); this.itmeBit = O.t + 1.0; } else if (!ek?.cek) p.poz.addScaledVector(it, 1.6);   // martı iri gövdeyle 6 m iter
    const el = $('sv_dayan'); if (el) { el.classList.remove('vur'); void el.offsetWidth; el.classList.add('vur'); }
    if (!this.ilkVurulma) { this.ilkVurulma = true; C.svIpucu('sv_k2'); }
    if (this.dayan <= 0) {
      C.olay('dayan_bitti');
      C.sersemle(S.sersem[0], S.sersem[1]);
      this.dayan = S.dayan.sersemDonus; this.hamle = null;
    }
    return true;
  },
  dokunulmaz() { const h = this.hamle, T = SV().takla; return !!h && h.tur === 'takla' && h.t >= T.dokunulmaz[0] && h.t <= T.dokunulmaz[1]; },
  dayanGuncelle(dt) {
    const S = SV().dayan;
    if (C.O.t - this.sonVurus > S.dolBekle && this.dayan < this.dayanMax) this.dayan = Math.min(this.dayanMax, this.dayan + S.dol * dt);
  },
  // ---------------- kilit (atmaca kilitlenmez: vurulmaz) ----------------
  adaylar() { return this.dusman.filter(e => !['kac', 'gitti'].includes(e.d) && e.alan.d !== 'uyku' && e.tip !== 'atmaca'); },
  // ---------------- S6: boss kilidi (Reis ve kargaları, açıktaki Sis Gölgesi, Bekçi'nin vurulabilir penceresi) ----------------
  // Kök neden (S5'e dek): adaylar() yalnız sıradan karşılaşma listesini (this.dusman) döndürüyordu; boss hedefleri yalnız vuruş anında bossHedef() ile aranıyordu.
  // Şimdi her karede Boss.kilitHedefler() kalıcı vekillere (ayni nesne, kilit karşılaştırması bozulmaz) çevrilir; kilit, HUD halkası, kenar oku, yön yardımı, atılım ve kamera bunları da kullanır.
  bossTazele() {
    this.bv = this.bv || {}; this.bossL = [];
    if (!SV().s6 || !C.Boss || !C.Boss.kilitHedefler) return;
    const L = C.Boss.kilitHedefler(), canli = new Set();
    for (const h of L) { let v = this.bv[h.key]; if (!v) v = this.bv[h.key] = { boss: true, key: h.key, id: 'boss_' + h.key, alan: { d: 'boss' }, d: 'boss' };
      v.h = h; v.poz = h.poz; v.tip = h.tur; v.ces = h.ces; v.cesMax = h.cesMax; v.vurulur = h.vurulur !== false; v.yedek = !!h.yedek; v.r = h.r || 1.5; v.telgraf = !!h.telgraf; v.uzakSabit = !!h.uzakSabit; v.menzil = h.menzil || 0; canli.add(h.key); this.bossL.push(v); }
    for (const k of Object.keys(this.bv)) if (!canli.has(k)) delete this.bv[k];
  },
  bossAday() { return this.bossL || []; },
  kilitGuncelle() {
    const O = C.O, p = O.p, K = SV().kilit;
    if (this.kilit && this.kilit.boss) {     // S6: boss vekili listeden düştüyse (karga dağıldı, pencere kapandı) ya da 110 m ötedeyse bırak
      const e = this.kilit, BK = SV().s6kilit;
      if (!this.bossL.includes(e) || e.poz.distanceTo(p.poz) > BK.bossBirak || p.konma) this.kilitBirak(this.bossL.includes(e) ? 'uzak' : 'boss_bitti');
      else if (e.yedek && O.t > (this.tabT || -9) + 3) { const v = this.bossL.filter(x => x.vurulur && !x.yedek && x.poz.distanceTo(p.poz) < BK.gecR).sort((a, b) => a.poz.distanceTo(p.poz) - b.poz.distanceTo(p.poz))[0]; if (v) this.kilitAl(v, 'oto_gec'); }
    }
    if (this.kilit && !this.kilit.boss) {
      const e = this.kilit;
      if (['kac', 'gitti'].includes(e.d) || (e.poz.distanceTo(p.poz) > (e.alan.d === 'savas' ? K.birakSavas : K.birak) && !this.kenet) || !this.dusman.includes(e) || p.konma) this.kilitBirak(e.d === 'kac' ? 'kacti' : 'uzak');
    }
    if (!this.kilit && !p.konma && O.asama === 'ucus' && !p.dalis && this.bossL && this.bossL.length) {     // S6: boss dövüşünde otomatik kilit: önce vurulabilir hedef (45 m), yoksa yedek (Reis, Bekçi penceresi) 90 m
      const BK = SV().s6kilit; let en = null, ed = 1e9;
      for (const v of this.bossL) { const dd = v.poz.distanceTo(p.poz), puan = dd + (v.vurulur && !v.yedek ? 0 : 60); if (dd > (v.menzil || (v.vurulur && !v.yedek ? K.yardimR : BK.bossR))) continue; if (puan < ed) { ed = puan; en = v; } }
      if (en) { this.kilitAl(en, 'oto'); return; }
    }
    if (!this.kilit && !p.konma && O.asama === 'ucus' && !p.dalis) {
      let en = null, ed = K.yardimR;
      for (const e of this.adaylar()) { const dd = e.poz.distanceTo(p.poz); if (dd >= ed || (dd >= K.menzil && e.alan.d !== 'savas')) continue;     // S4 sahip: savaş sürerken 45 m içindeki rakibe her yönden kilitlenir
        const b = sar(Math.atan2(e.poz.x - p.poz.x, e.poz.z - p.poz.z) - p.yaw); if (Math.abs(b) * 180 / Math.PI > K.koni / 2 && e.alan.d !== 'savas') continue;
        ed = dd; en = e; }
      if (en) this.kilitAl(en, 'oto');
    }
  },
  kilitAl(e, neden) {
    if (this.kilit !== e) this.kamYan = this.yanSec(e);
    this.kilit = e; C.olay('kilit', { id: e.id, tip: e.tip, neden, uzak: +e.poz.distanceTo(C.O.p.poz).toFixed(1), boss: !!e.boss });
    if (neden === 'tab' || neden === 'dokun') this.tabT = C.O.t;
    this.kilitT = C.O.t;     // S6: yeni hedefe kamera 0,4 sn hızlı döner
    if (!e.boss) this.tipIpucu(e.tip);     // S4: ipucu rakip tipine göre (eskiden her tipte 'Rakip meydan okuyor... vur')
  },
  tipIpucu(tip) { this.ipTip = this.ipTip || new Set(); if (this.ipTip.has(tip)) return; this.ipTip.add(tip); this.ilkKilit = true; C.svIpucu('sv_ip_' + tip); },
  kilitBirak(neden) { if (!this.kilit) return; C.olay('kilit_birak', { id: this.kilit.id, neden }); this.kilit = null; },
  kilitDegis() {     // Tab: sıradaki en yakın aday
    const L = this.adaylar().filter(e => e.poz.distanceTo(C.O.p.poz) < SV().kilit.birak).concat(this.bossAday().filter(v => v.poz.distanceTo(C.O.p.poz) < SV().s6kilit.bossBirak)).sort((a, b) => a.poz.distanceTo(C.O.p.poz) - b.poz.distanceTo(C.O.p.poz));
    if (!L.length) return; const i = L.indexOf(this.kilit); this.kilitAl(L[(i + 1) % L.length], 'tab');
  },
  dokun(x, y) {      // telefon: düşmana dokun (ekranda 70 px içinde en yakın)
    if (this.ks) { this.kesitAtla('dokun'); return true; }
    if (this.hn && this.hunerAtla('dokun')) return true;
    const cam = C.d.C; let en = null, ed = 70;
    for (const e of this.adaylar().concat(this.bossAday())) { const v = e.poz.clone().project(cam); if (v.z > 1) continue;
      const sx = (v.x + 1) / 2 * innerWidth, sy = (1 - v.y) / 2 * innerHeight, dd = Math.hypot(sx - x, sy - y); if (dd < ed) { ed = dd; en = e; } }
    if (en) { this.kilitAl(en, 'dokun'); return true; } return false;
  },
  // ---------------- oyuncu hamleleri ----------------
  hedefBul(menzil) {
    if (this.kilit && this.kilit.boss) { const k = this.kilit; if (k.vurulur && k.poz.distanceTo(C.O.p.poz) < menzil + 6) return k; return this.bossHedef(menzil) || (k.vurulur ? k : null); }     // S6: atılım kilitli boss hedefine yönelir
    if (this.kilit) return this.kilit;
    const p = C.O.p; let en = null, ed = menzil;
    for (const e of this.adaylar()) { const dd = e.poz.distanceTo(p.poz), b = sar(Math.atan2(e.poz.x - p.poz.x, e.poz.z - p.poz.z) - p.yaw);
      if (dd < ed && Math.abs(b) < 1.2) { ed = dd; en = e; } }
    return en;
  },
  bossHedef(menzil) { if (!C.Boss || !C.Boss.savasHedef) return null; const p = C.O.p, h = C.Boss.savasHedef(p.poz, menzil, p.yaw); return h ? { boss: true, h, poz: h.poz, id: 'boss_' + h.tur, tip: h.tur, d: 'boss', alan: { d: 'boss' } } : null; },
  // S4: boss bitirme kesiti (S3 kesit sistemi): her bossta tam kesit, atlanabilir, kontrol kilitlenmez. Tip yenilgi listesine yazılmaz.
  bossKesit(b) {
    const O = C.O, K = SV().kesit, p = O.p, e = { id: b.id, tip: b.tip, poz: b.poz, boss: true };
    if (this.ks) this.kesitSon();
    const bas = O.t + SV().his.bitir.hitstop; this.his('bitir', b.poz.clone(), b.tip === 'golge' ? [[0.7, 0.72, 0.76], [0.55, 0.57, 0.6]] : b.tip === 'bekci' ? [[0.86, 0.93, 1], [0.7, 0.82, 0.92]] : KARGA_RENK);     // S5: Bekçi kaçışında su köpüğü
    const to = V3().subVectors(b.poz, p.poz).setY(0); if (to.lengthSq() < 1e-4) to.set(0, 0, 1); to.normalize();
    if (b.tip === 'bekci') { const kp = V3().copy(b.poz).setY(0).addScaledVector(V3(-to.z, 0, to.x), 17).addScaledVector(to, -9); kp.y = 4.2; this.ks = { e, bas, bit: bas + K.tam, sure: K.tam, tur: 'boss', kp, kesildi: false, atlandi: null, uz: 21, yuk: 4.2 };     // S5: Bekçi kaçışı: yandan, sudan 4 m yukarıda, 21 m (balık yayı bütünüyle kadrajda)
      C.olay('kesit', { id: b.id, tip: b.tip, tur: 'boss', sure: K.tam }); document.body.classList.add('kesit'); const n = $('kesit_not'); if (n) n.textContent = C.M(C.DOKUN ? 'kesit_atla_d' : 'kesit_atla'); return; }
    const L0 = Math.max(4, b.poz.distanceTo(p.poz)), kp = V3().copy(b.poz).addScaledVector(V3(-to.z, 0, to.x), Math.min(10, 5 + L0 * 0.15)).addScaledVector(to, -Math.min(9, 3 + L0 * 0.2)); kp.y = Math.max(this.yerY(kp) + 0.7, b.poz.y - 1.5);     // kamera kaçan bossa yakın, alçak yan açı
    this.ks = { e, bas, bit: bas + K.tam, sure: K.tam, tur: 'boss', kp, kesildi: false, atlandi: null };
    C.olay('kesit', { id: b.id, tip: b.tip, tur: 'boss', sure: K.tam });
    document.body.classList.add('kesit'); const n = $('kesit_not'); if (n) n.textContent = C.M(C.DOKUN ? 'kesit_atla_d' : 'kesit_atla');
  },
  // S4: boss vuruşunda kısa belgesel odak: alçak, yakın kamera (yakin: çift kuş ekranın %25'i), sis incelir
  bossOdakAc(poz, sure, yakin) { this.bodak = { poz, bit: C.O.t + sure, yakin: !!yakin }; C.olay('boss_odak', { sure, yakin: !!yakin }); },
  bodakAktif() { return !!this.bodak && C.O.t < this.bodak.bit; },
  izinli(tur) {
    const O = C.O, h = this.hamle;
    if (O.p.konma || O.p.sersem > O.t || O.p.dalis || (O.takla && !(O.takla.oyuncu && O.takla.t >= 0.6)) || O.karar || this.kenet) return false;     // S4: kendi kasırga taklasının 0,6. sn'sinden sonra hamle taklayı keser (boss açık penceresi kısa)
    if (this.bastir) return tur === 'takla';
    if (tur === 'takla') return O.t >= this.taklaHazir && (!h || h.tur !== 'takla');
    if (h && h.tur === 'takla') return false;
    if (tur === 'gaga') return O.t >= this.gagaHazir && (!h || h.bitti || (h.tur === 'kanat' && h.temasOldu));
    if (tur === 'kanat') {
      if (O.t < this.kombo.toparlan) return false;
      if (!h || h.bitti) return true;
      return h.tur === 'kanat' && h.temasOldu && h.t >= h.bitis;
    }
    return false;
  },
  hamleBaslat(tur) {
    const O = C.O, p = O.p, S = SV();
    const hamleKes = this.hamle && !this.hamle.bitti;
    if (O.takla && O.takla.oyuncu && tur !== 'takla' && O.takla.t < O.takla.sure) { O.takla.t = O.takla.sure; C.olay('kasirga_kes'); }
    if (this.bastir && tur === 'takla') this.bastirBitir('takla');
    if (tur === 'kanat') {
      const n = O.t <= this.kombo.bit && this.kombo.n < MAKS_N() ? this.kombo.n + 1 : 1;
      const e = this.hedefBul(S.kanat.atilim) || this.bossHedef(S.kanat.atilim); const L = e ? e.poz.distanceTo(p.poz) : 0;
      const atil = e && (L > S.kanat.menzil * 0.8 || (e.boss && L > 1.8)) ? Math.min(S.kanat.atilim, Math.max(0.6, L - S.kanat.menzil * 0.7)) : 0;     // S4: boss hedefinde (geri savrulan baykuş, Reis) kısa atılım hep açık
      this.hamle = { tur, n, t: 0, bas: O.t, e, atil, sure: atil > 0 ? S.kanat.atilimSure : 0, temas: atil > 0 ? S.kanat.atilimSure : S.kanat.temas, bitis: 0, temasOldu: false, yan: n % 2 ? 1 : -1 };
      this.hamle.bitis = this.hamle.temas + S.kanat.bitis; this.kombo.n = n; this.kombo.bit = 9e9;
      C.olay('kanat', { n, hedef: e?.id || null, atilim: +atil.toFixed(2) });
      C.Ses.cal('kanat', 0.8);
    } else if (tur === 'gaga') {
      C.Boss && C.Boss.svHamle('gaga');     // S4: Reis pikesine GAGA ile karşılık (kenetlenme isabeti) zamanlaması basış anında
      const e = this.hedefBul(S.gaga.atilim + S.kanat.menzil) || this.bossHedef(S.gaga.atilim + S.kanat.menzil); const L = e ? e.poz.distanceTo(p.poz) : 0;
      const atil = e ? Math.max(0, Math.min(S.gaga.atilim, L - 1.6)) : S.gaga.ileri;
      this.hamle = { tur, t: 0, bas: O.t, e, atil, sure: S.gaga.sure, temas: S.gaga.sure, bitis: S.gaga.sure + 0.12, temasOldu: false };
      this.gagaHazir = O.t + S.gaga.bekle; this.kombo.n = 0;
      C.olay('gaga', { hedef: e?.id || null, atilim: +atil.toFixed(2) }); C.Ses.cal('kanat', 0.5);
      if (e) this.huner('gaga', { e });     // S6: gaga hamlesinde hedefe kısa zoom
    } else if (tur === 'takla') {
      const e = this.kilit, tk = this.kolay ? this.tehdit() : null, kaynak = tk || e;     // S8 kolay: KAÇ yönü gelen saldırıdan uzağa (kilitten bağımsız)
      const geri = kaynak ? V3().subVectors(p.poz, kaynak.poz).setY(0).normalize() : V3(-Math.sin(p.yaw), 0, -Math.cos(p.yaw));
      const yanS = (C.girdiDon() || (R() < 0.5 ? 1 : -1)) > 0 ? 1 : -1, yan = V3(-geri.z, 0, geri.x).multiplyScalar(yanS * 0.55);
      this.hamle = { tur, t: 0, yon: geri.add(yan).normalize(), sure: S.takla.sure, bitis: S.takla.sure, temasOldu: true };
      this.taklaHazir = O.t + S.takla.bekle; this.kombo.n = 0;
      if (this.vfx) this.vfx.izBaslat(C.O.suru[C.O.aktif].kus);     // S8: takla kaçışında rüzgâr izi
      C.olay('takla_kacis', { kilit: e?.id || null }); C.Ses.hisirti(0.7); C.Ses.cal('kanat', 0.7);
      if (e) this.huner('takla', { e });     // S6: takla kaçışında kamera kuşla birlikte döner
      C.Boss && C.Boss.svHamle('takla');     // S4: Sis Gölgesi pususuna Takla Kaçışı da karşı hamle
    }
    if (hamleKes) C.olay('hamle_kes');
    const h = this.hamle; if (h && (tur === 'kanat' || tur === 'gaga') && h.e && !h.e.boss && h.atil > 0 && h.e.d === 'dalis' && O.t - (h.e.dalisT || -9) <= SV().kenet.pencere) this.kenetDene(h.e, 'oyuncu');
  },
  // ---------------- kenetlenme: iki taraf 0,25 sn içinde birbirine atılırsa havada göğüs göğüse, birlikte dönerek düşüş ----------------
  kenetDene(e, kim) {
    const O = C.O, h = this.hamle, K = SV().kenet;
    if (this.kenet || !TP()[e.tip].kenet || !SAVAS_HAZIR) return false;
    if (kim === 'dusman' && !(h && !h.bitti && (h.tur === 'kanat' || h.tur === 'gaga') && h.e === e && h.atil > 0 && O.t - h.bas <= K.pencere)) return false;
    const p = O.p, mrk = V3().lerpVectors(p.poz, e.poz, 0.5);
    this.kenet = { e, t: 0, sure: K.sure, basis: 0, y0: mrk.y, dusus: K.dusus[0] + R() * (K.dusus[1] - K.dusus[0]), mrk, a: Math.atan2(p.poz.x - mrk.x, p.poz.z - mrk.z), kim };
    e.d = 'kenet'; e.t = 0; e.v.set(0, 0, 0); this.hamle = null; this.tampon = []; if (e.alan.saldiran === e) e.alan.saldiran = null;
    if (this.kilit !== e) this.kilitAl(e, 'kenet');
    C.olay('kenet', { id: e.id, tip: e.tip, kim, dusus: +this.kenet.dusus.toFixed(1) });
    this.his('kenet', mrk.clone(), TUY_RENK[e.tip]); C.Ses.darbe(1.1); C.Ses.cal('kanat', 0.9); C.Ses.cal('kanat', 0.7, 0.1); C.Ses.nefes(0.7); C.Ses.hisirti(0.8);
    if (!this.ilkKenet) { this.ilkKenet = true; C.svIpucu('sv_k3'); }
    this.huner('kenet', { e });     // S6: göğüs göğüse alçak açı
    return true;
  },
  kenetGuncelle(dt, k) {
    const KN = this.kenet, O = C.O, p = O.p, e = KN.e; KN.t += dt;
    const u = Math.min(1, KN.t / KN.sure); KN.a += dt * 7.5;
    const zemin = Math.max(C.zemin(KN.mrk.x, KN.mrk.z), C.yukseklik(KN.mrk.x, KN.mrk.z) < 0 ? 0 : -99) + 1.1;
    const y = Math.max(zemin, KN.y0 - KN.dusus * u * u);
    const r = 0.75, ox = Math.sin(KN.a) * r, oz = Math.cos(KN.a) * r;
    p.poz.set(KN.mrk.x + ox, y + 0.1, KN.mrk.z + oz); e.poz.set(KN.mrk.x - ox, y, KN.mrk.z - oz);
    p.yaw = Math.atan2(-ox, -oz); e.yon.set(ox, 0, oz); e.yat = Math.sin(KN.t * 11) * 0.7; e.kapa = 0.3 + 0.4 * Math.abs(Math.sin(KN.t * 15)); p.vy = 0; p.hiz = 0;
    k.hedef(10, 1.35, 0); k.grup.position.copy(p.poz); k.grup.rotation.set(-0.35, p.yaw, Math.sin(KN.t * 11 + 1.6) * 0.7);
    if (Math.floor(KN.t / 0.2) !== Math.floor((KN.t - dt) / 0.2)) { this.tuyBulut(V3().lerpVectors(p.poz, e.poz, 0.5), 3, TUY_RENK[e.tip], 0.6); C.Ses.cal('kanat', 0.35, 0.2); }
    if (this.sars.t >= this.sars.T) this.sars = { A: 0.06, T: 0.3, t: 0 };     // düşüş boyunca hafif sarsıntı
    if (KN.t >= KN.sure) this.kenetBitir(KN.basis >= SV().kenet.basis ? 'kazandi' : 'kaybetti');
  },
  kenetBitir(sonuc) {
    const KN = this.kenet; if (!KN) return; this.kenet = null; const e = KN.e, O = C.O, p = O.p, K = SV().kenet;
    const yer = V3().lerpVectors(p.poz, e.poz, 0.5), su = C.yukseklik(yer.x, yer.z) < 0 && yer.y < 2.5;
    if (su) C.sicrama(V3(yer.x, 0.05, yer.z), 0.9); else this.tuyBulut(yer, 10, [[0.72, 0.66, 0.56], [0.6, 0.55, 0.47]], 0.8);
    C.olay('kenet_bitti', { id: e.id, sonuc, basis: KN.basis, sure: +KN.t.toFixed(2), dusus: +(KN.y0 - p.poz.y).toFixed(1), su });
    if (sonuc === 'kazandi') {
      const n = K.hasar * CARPAN(); e.ces = Math.max(0, e.ces - n); C.Gelisim.kazan(SV().odul.kenet);
      C.olay('vurus', { tur: 'kenet', n: 0, isabet: true, hedef: e.id, hasar: +n.toFixed(2), karsi: false });
      if (e.ces <= 0) { e.d = 'cember'; this.kacir(e, yer); }
      else { e.d = 'yerde'; e.t = 0; e.v.set(0, 0, 0); if (!this.ilkYerde) { this.ilkYerde = true; C.svIpucu('sv_k7'); } }
      p.vy = 3; p.poz.y += 1.4;
    } else {
      e.d = 'geri'; e.t = 0; e.v.set(0, 5, 0);
      if (sonuc === 'kaybetti') { this.dayan = Math.max(1, this.dayan - K.kayip); this.sonVurus = O.t; C.olay('oyuncu_vuruldu', { id: e.id, tip: e.tip, kayip: K.kayip, dayan: this.dayan, kenet: true }); p.vy = -1; }
    }
    C.Ses.darbe(0.9); C.Ses.hisirti(0.6);
  },
  // ---------------- bastırma: yerdeki (ya da su yüzündeki) rakibe gaga: 1 sn pin, cesaret -6 / 0,25 sn, tüy koparma ----------------
  bastirBaslat(e) {
    this.bastir = { e, t: 0, n: 0 }; e.d = 'bastir'; e.t = 0; C.olay('bastir', { id: e.id, tip: e.tip }); C.Ses.tik(0.9); C.Ses.nefes(0.5);
  },
  bastirGuncelle(dt, k) {
    const B = this.bastir, e = B.e, p = C.O.p, K = SV().bastir; B.t += dt;
    p.poz.lerp(V3().copy(e.poz).add(V3(0, 0.6, 0)), 1 - Math.exp(-dt * 12)); p.vy = 0; p.hiz = 0;
    e.kapa = 0.5 + 0.5 * Math.abs(Math.sin(B.t * 14)); e.yat = Math.sin(B.t * 10) * 0.5;
    k.hedef(7, 1.2, 0.4); k.grup.position.copy(p.poz); k.grup.rotation.set(0.6, p.yaw, Math.sin(B.t * 9) * 0.2);
    while (B.n < Math.floor(B.t / K.adim) && B.n < K.sure / K.adim) {
      B.n++; const n = K.hasar * CARPAN(); e.ces = Math.max(0, e.ces - n); C.olay('vurus', { tur: 'bastir', n: B.n, isabet: true, hedef: e.id, hasar: +n.toFixed(2), karsi: false });
      this.tuyBulut(e.poz.clone().add(V3(0, 0.3, 0)), 4, TUY_RENK[e.tip], 0.5); C.Ses.tik(0.6); this.sars = { A: 0.05, T: 0.12, t: 0 };
      if (e.ces <= 0) { this.bastirBitir('kacti'); return; }
    }
    if (B.t >= K.sure) this.bastirBitir('sure');
  },
  bastirBitir(neden) {
    const B = this.bastir; if (!B) return; this.bastir = null; const e = B.e;
    C.olay('bastir_bitti', { id: e.id, neden });
    if (e.ces <= 0) { e.d = 'cember'; this.kacir(e, e.poz.clone()); } else { e.d = 'geri'; e.t = 0; e.v.set(0, 6, 0); }
  },
  // her karede (oyuncu zamanında): tampon işlenir, hamle ilerler
  oyuncuGuncelle(dt) {
    const O = C.O, p = O.p, S = SV();
    if (!this.hazir || O.t < this.hitBit) return;
    if (this.itmeV.lengthSq() > 0.01) { p.poz.addScaledVector(this.itmeV, dt); this.itmeV.multiplyScalar(Math.exp(-dt * 7)); }
    if (this.kenet && this.kolay && this.saldirTut) this.otoSaldir();
    if (this.kenet || this.bastir) { this.tampon = this.tampon.filter(g => g.tur === 'takla' && g.son >= O.t); if (this.bastir && this.tampon.length) { this.tampon = []; this.bastirBitir('takla'); } return; }
    this.otoSaldir();     // S8 kolay: basılı SALDIR
    if (this.hamle && !this.hamle.bitti) for (const g of this.tampon) g.son += dt;
    this.tampon = this.tampon.filter(g => g.son >= O.t);
    if (this.tampon.length && this.izinli(this.tampon[0].tur)) { const g = this.tampon.shift(); this.hamleBaslat(g.tur); }
    else if (this.tampon.length > 1 && this.izinli(this.tampon[1].tur) && this.tampon[1].tur === 'takla') { const g = this.tampon.splice(1, 1)[0]; this.hamleBaslat(g.tur); }
    const h = this.hamle; if (!h || h.bitti) { if (O.t > this.kombo.bit) this.kombo.n = 0; return; }
    h.t += dt;
    if (h.tur === 'kanat' || h.tur === 'gaga') {
      if (h.e && h.atil > 0 && h.t <= h.sure + 1e-6) {
        const yon = V3().subVectors(h.e.poz, p.poz); const l = yon.length(); yon.normalize();
        const adim = Math.min(h.atil / h.sure * dt, Math.max(0, l - 1.4)); p.poz.addScaledVector(yon, adim);
        p.yaw += sar(Math.atan2(yon.x, yon.z) - p.yaw) * (1 - Math.exp(-dt * 14));
      } else if (!h.e && h.tur === 'gaga' && h.t <= h.sure) p.poz.addScaledVector(V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)), h.atil / h.sure * dt);
      if (!h.temasOldu && h.t >= h.temas) { h.temasOldu = true; this.temas(h); if (this.kenet || this.bastir) return; }
      if (h.temasOldu && h.t >= h.bitis) {
        if (h.tur === 'kanat') { if (h.n >= MAKS_N()) { this.kombo.toparlan = O.t + S.kanat.toparlan; this.kombo.n = 0; this.kombo.bit = 0; } else this.kombo.bit = O.t + DG('sv_kombo', 'sv_kombo'); }
        h.bitti = true;
      }
    } else if (h.tur === 'takla') {
      const u = Math.min(1, h.t / h.sure), e1 = u * u * (3 - 2 * u), eOnce = h.e1 || 0; h.e1 = e1;
      p.poz.addScaledVector(h.yon, (e1 - eOnce) * S.takla.mesafe); p.poz.y += Math.cos(u * Math.PI) * 4.4 * dt;
      if (u >= 1) { h.bitti = true; C.olay('takla_bitti'); }
    }
  },
  temas(h) {
    const O = C.O, p = O.p, S = SV(), e = h.e;
    if (e && e.boss) {     // S4: boss hedefi (Reis kargası, savruldu penceresindeki Reis, açıktaki Sis Gölgesi)
      const ok = e.poz.distanceTo(p.poz) <= (h.tur === 'gaga' ? S.kanat.menzil + 0.8 : S.kanat.menzil + 0.6) + 1.6;     // boss gövdesi büyük (Reis, baykuş): temas yarıçapı +1,6 m
      let hasar = (h.tur === 'gaga' ? S.gaga.hasar : h.n <= 3 ? S.kanat.hasar[h.n - 1] : S.kanat4) * CARPAN(); const agir = h.tur === 'gaga' || h.n >= 3;
      const r = ok && e.h.vurulur !== false ? C.Boss.savasVurus(e.h, h.tur, hasar, agir) : { ok: false };     // S6: kilit vekili vurulamaz penceredeyse ıska
      C.olay('vurus', { tur: h.tur, n: h.n || 0, isabet: !!r.ok, hedef: 'boss_' + e.h.tur, hasar: r.ok ? +r.hasar.toFixed(2) : 0, karsi: false, boss: e.h.tur });
      if (r.ok) { this.ilkVurus = true; C.Ses.darbe(agir ? 1 : 0.7); if (h.tur === 'gaga') C.Ses.tik(0.9); if (h.tur === 'kanat' && h.n >= 3) C.Gelisim.kazan(SV().odul.kombo); if (h.tur === 'kanat' && h.n === 3 && !r.kacti) this.huner('kombo3', { e }); } else C.Ses.cal('kanat', 0.35);
      return;
    }
    const yerde = e && e.d === 'yerde' && h.tur === 'gaga' && Math.hypot(e.poz.x - p.poz.x, e.poz.z - p.poz.z) <= S.bastir.r && p.poz.y - e.poz.y < 10;     // yerdeki rakip: yukarıdan gagayla bastırılır (kuş üstüne iner)
    const ok = e && !['kac', 'gitti', 'kenet'].includes(e.d) && e.tip !== 'atmaca' && (yerde || e.poz.distanceTo(p.poz) <= (h.tur === 'gaga' ? S.kanat.menzil + 0.8 : S.kanat.menzil + 0.6));
    let hasar = h.tur === 'gaga' ? S.gaga.hasar : h.n <= 3 ? S.kanat.hasar[h.n - 1] : S.kanat4;
    hasar *= CARPAN();                                                       // sv_kanat: x1,0 / 1,15 / 1,3 / 1,5
    { const zk = ZAYIF_K(e); hasar *= zk; if (zk > 1 && ok && !this._zT?.[e.id]) { (this._zT = this._zT || {})[e.id] = 1; C.olay('zayif_vurus', { id: e.id, tip: e.tip }); } }     // JAM v3
    const karsi = O.t < this.karsiBit; if (karsi && ok) { hasar *= S.takla.karsiCarpan; this.karsiBit = 0; }
    // S4 sahip (savaş uzar, tasarım bölüm 4 'kanat kalkanı; gaga kalkanı kırar'): ağır vuruş alan rakip kanatlarını kalkan gibi kapatır; kalkandayken kanat x0,3, gaga kalkanı kırar
    // S4 sahip: çember uçuşundaki, sendelemeyen rakip kombonun ilk tokadından %30 sıyrılır (yana kayar): vuruş zamanlaması önem kazanır
    if (SV().s4 && ok && h.tur === 'kanat' && h.n === 1 && !['kenet', 'yerde', 'bastir', 'savrul', 'dalis'].includes(e.d) && e.flinch <= 0 && !(e.kalkan > O.t) && !this.ks && R() < SV().siyril) {
      const yan = V3().subVectors(e.poz, p.poz).setY(0).normalize(); e.v.add(V3(-yan.z, 0.3, yan.x).multiplyScalar((R() < 0.5 ? -1 : 1) * 7)); e.yat = 0.8;
      C.olay('vurus', { tur: h.tur, n: h.n, isabet: false, hedef: e.id, hasar: 0, siyrildi: true }); C.olay('siyrildi', { id: e.id }); C.Ses.cal('kanat', 0.5); return; }
    let kalkan = false; if (ok && e.kalkan > O.t) { if (h.tur === 'gaga') { e.kalkan = 0; e.kirildi = true; hasar *= 0.5; C.olay('kalkan_kirildi', { id: e.id }); C.Ses.tik(1); } else { kalkan = true; hasar *= SV().kalkan.carpan; } }
    let yan = false;
    if (ok && e.tip === 'marti') { const d = V3().subVectors(p.poz, e.poz).setY(0).normalize(), f = e.yon.clone().setY(0).normalize(); if (Math.abs(d.dot(f)) < 0.55) { yan = true; hasar *= TP().marti.yan; } }   // martıya yandan vuruş
    hasar = +hasar.toFixed(2);
    const agir = h.tur === 'gaga' || h.n >= 3;
    C.olay('vurus', { tur: h.tur, n: h.n || 0, isabet: !!ok, hedef: e?.id || null, hasar: ok ? hasar : 0, karsi: !!(karsi && ok), yan, kalkan });
    if (!ok) { C.Ses.cal('kanat', 0.35); return; }
    if (this.vfx && (h.tur === 'kanat' || h.tur === 'gaga')) this.vfx.tuyPatla(e.poz.clone().add(V3(0, 0.3, 0)));     // S8: quarks tüy patlaması (eski tüy bulutunun yanında)
    this.ilkVurus = true;
    if (h.tur === 'gaga' && (e.d === 'yerde')) { this.bastirBaslat(e); return; }       // yerdeki rakibe gaga: bastırma
    if (h.tur === 'gaga' && e.calinan > 0) { const n = e.calinan; e.calinan = 0; C.Gelisim.kazan(n); C.olay('isik_geri', { id: e.id, n }); }   // saksağandan çalınan ışığı geri al
    e.ces = Math.max(0, e.ces - hasar); e.flinch = agir && SV().s4 ? SV().sendele : 0.35; e.sonHasar = O.t;     // S4 sahip: ağır vuruşta 0,5 sn sendeleme
    const it = V3().subVectors(e.poz, p.poz).setY(0.15).normalize();
    if (['telgraf', 'dalis', 'kacis_kisa'].includes(e.d)) { e.d = 'geri'; e.t = 0; if (e.alan.saldiran === e) e.alan.saldiran = null; C.olay('saldiri_kesildi', { id: e.id }); }
    const temasP = V3().lerpVectors(p.poz, e.poz, 0.6), renk = TUY_RENK[e.tip];
    if (e.ces <= 0) { this.kacir(e, temasP); if (h.tur === 'kanat' && h.n >= 3) C.Gelisim.kazan(SV().odul.kombo); return; }
    if (h.tur === 'kanat' && h.n === 3) this.huner('kombo3', { e });     // S6: kombo 3. vuruş: yandan yavaş kanat çırpışı + tüy bulutu
    if (h.tur === 'kanat' && h.n >= 3) { e.v.copy(it).multiplyScalar(S.kanat.savur / 0.32 / (e.tip === 'marti' ? 1.6 : 1)); if (e.d !== 'yerde') { e.d = 'savrul'; e.t = 0; } if (e.alan.saldiran === e) e.alan.saldiran = null; C.Gelisim.kazan(SV().odul.kombo); }
    else if (e.d !== 'yerde') e.v.addScaledVector(it, (SV().s4 ? (agir ? 5 : 3) : (agir ? 9 : 5)) / (e.tip === 'marti' ? 1.6 : 1));     // S4 sahip: geri savrulma kısa (9/5 → 5/3)
    e.yat = (h.yan || 1) * (agir ? 0.9 : 0.5);
    if (agir && SV().s4) C.olay('sendele', { id: e.id, sure: SV().sendele });
    if (agir && SV().s4 && !kalkan && !e.kirildi && !(e.kalkanSay >= 1) && !(ZAYIF_K(e) > 1)) {     // JAM v3i: doğru kuş kalkanı deler (kalkan/kır döngüsü yalnız yanlış kuşla)
     e.kalkanSay = (e.kalkanSay || 0) + 1; e.kalkan = O.t + SV().sendele + SV().kalkan.sure; C.olay('kalkan', { id: e.id }); }     // JAM v3g: rakip başına tek kalkan (testçiler: kalkan/kır döngüsü tekrarı)     // her ağır vuruştan sonra kanat kalkanı; gagayla kırılan kalkan o vuruşta yenilenmez
    e.kirildi = false;
    // S4 sahip: rakip karşı hamle yapar (dalış telgrafı vuruştan kısa süre sonra; oyuncu takla ile kaçabilir, vurulursa dayanıklılık düşer, ölüm yok)
    { const KS = SV().karsi; if (SV().s4 && e.alan.d === 'savas' && !e.alan.saldiran && R() < KS.sans) { e.alan.sonraki = Math.min(e.alan.sonraki, O.t + e.flinch + KS.gecikme); e.karsiT = O.t + e.flinch + KS.gecikme; C.olay('karsi_hamle', { id: e.id }); } }
    this.his(agir ? 'agir' : 'hafif', temasP, renk);
    C.Ses.darbe(agir ? 1 : 0.7); if (h.tur === 'gaga') C.Ses.tik(0.9); else if (agir) C.Ses.tik(0.5);
    if (e.tip === 'guvercin') C.Ses.kugur(0.3, 1.3); else C.Ses.gak(0.45, e.tip === 'marti' ? 1.5 : 1.3, 1);
  },
  kacir(e, poz, neden = 'cesaret') {
    const O = C.O; e.d = 'kac'; e.t = 0; e.kacBas = e.poz.clone(); e.flinch = 0; if (e.alan.saldiran === e) e.alan.saldiran = null;
    C.olay('dusman_kacar', { id: e.id, tip: e.tip, cesaret: 0, neden });
    if (e.tip === 'atmaca') { this.his('agir', null); C.Ses.islik(0.6, 0.25); }
    else { this.his('bitir', poz || e.poz.clone(), TUY_RENK[e.tip]); C.Ses.darbe(1.1); C.Ses.hisirti(0.9); if (e.tip === 'guvercin') C.Ses.kugur(0.4, 1.45); else C.Ses.gak(0.6, 1.4, 3); }
    C.Gelisim.kazan(TP()[e.tip].isik + (e.calinan || 0)); if (e.calinan) C.olay('isik_geri', { id: e.id, n: e.calinan }); e.calinan = 0;
    if (this.kilit === e) this.kilitBirak('kacti');
    this.kesitBaslat(e);
  },
  // ---------------- bitirme kesiti (bölüm 3.4): 140 ms hitstop, sonra alçak belgesel açı, dünya x0,3; herhangi bir tuş ya da dokunuş keser ----------------
  kesitBaslat(e) {
    const O = C.O, K = SV().kesit, p = O.p;
    const baska = this.dusman.some(x => x !== e && !['kac', 'gitti'].includes(x.d) && x.alan.d !== 'uyku' && x.poz.distanceTo(p.poz) < K.yakin);
    if (baska) { C.olay('kesit_yok', { id: e.id, neden: 'yakin_dusman' }); return; }
    const tam = !this.tipYenik.has(e.tip); this.tipYenik.add(e.tip);     // tam kesit: tipin ilk gösterilen yenilgisi
    if (!tam && SV().s4) { C.olay('kesit_yok', { id: e.id, neden: 'kisa' }); return; }     // JAM v3k: kısa (0,6 sn) kesit kalktı: her rakipte letterbox + kamera sıçraması (t33/t34 'siyah bant, ani kesme')
    if (this.ks) this.kesitSon();
    const sure = tam ? (SV().s4 ? K.tamS5 : K.tam) : K.kisa, bas = O.t + SV().his.bitir.hitstop;     // S5: oyunda sıradan rakibin tam kesiti 2,0 sn (boss 2,5 sn)
    const to = V3().subVectors(e.poz, p.poz).setY(0); if (to.lengthSq() < 1e-4) to.set(0, 0, 1); to.normalize();
    const yan = V3(-to.z, 0, to.x).multiplyScalar(this.kamYan || 1);
    const kp = V3().copy(e.poz).addScaledVector(yan, 7.5).addScaledVector(to, -2.5); kp.y = Math.max(this.yerY(kp) + 0.7, e.poz.y - 1.4);
    this.ks = { e, bas, bit: bas + sure, sure, tur: tam ? 'tam' : 'kisa', kp, kesildi: false, atlandi: null };
    C.olay('kesit', { id: e.id, tip: e.tip, tur: this.ks.tur, sure });
    C.Muzik.stinger('zafer');
    document.body.classList.add('kesit'); const n = $('kesit_not'); if (n) n.textContent = C.M(C.DOKUN ? 'kesit_atla_d' : 'kesit_atla');
  },
  // vuruşu bitiren basış (tampondaki) kesiti hemen kesmesin: ilk 0,25 sn atlanmaz
  kesitAtla(neden) { const k = this.ks; if (!k || k.atlandi || (C.O.t < k.bas + 0.25 && neden !== 'test')) return false; k.atlandi = neden || 'tus'; k.bit = Math.max(C.O.t, Math.min(k.bit, C.O.t)); C.olay('kesit_atla', { neden: k.atlandi, gecen: +Math.max(0, C.O.t - k.bas).toFixed(2) }); this.kesitSon(); return true; },
  kesitSon() {
    const k = this.ks; if (!k) return; this.ks = null;
    const sure = +Math.max(0, Math.min(C.O.t, k.bit) - k.bas).toFixed(3);
    this.olcum.kesit.push({ tur: k.tur, tip: k.e.tip, hedef: k.sure, sure, atlandi: k.atlandi }); C.olay('kesit_bit', { tur: k.tur, sure, atlandi: k.atlandi });
    document.body.classList.remove('kesit'); C.Kayit.yaz();
  },
  yerY(v) { return Math.max(C.zemin(v.x, v.z), C.yukseklik(v.x, v.z) < 0 ? 0.2 : -99); },
  // güçler (savaş karşılığı): kasırga 10 m içindekileri savurur (-20), atmacayı korkutup kaçıran tek hamle; pike darbesi (-30) yerde bastırmayı açar
  kasirga(merkez, r) {
    for (const e of this.dusman) { if (e.tip !== 'atmaca' || ['kac', 'gitti'].includes(e.d) || e.alan.d === 'uyku') continue;
      if (e.poz.distanceTo(merkez) > r * TP().atmaca.kasirgaR) continue;
      e.ces = 0; C.olay('vurus', { tur: 'kasirga', hedef: e.id, hasar: 0, korku: TP().atmaca.korku, isabet: true }); C.olay('atmaca_korktu', { id: e.id }); this.kacir(e, null, 'kasirga'); }
    for (const e of this.adaylar()) { if (e.poz.distanceTo(merkez) > r) continue;
      const zk = ZAYIF_K(e) > 1 && e.alan.d === 'savas', kh = SV().kasirga * (zk ? 2.25 : 1); if (zk) this.gucBitir(e, 'kasirga');     // JAM v3i: güç bitirişi (doğru kuşun gücü sürüyü toptan sarsar)
      e.ces = Math.max(0, e.ces - kh); C.olay('vurus', { tur: 'kasirga', hedef: e.id, hasar: kh, isabet: true });
      if (e.ces <= 0) this.kacir(e, null, 'kasirga'); else { if (e.d === 'kenet') this.kenetBitir('kasirga'); e.d = 'savrul'; e.t = 0; e.v.copy(V3().subVectors(e.poz, merkez).setY(0.3).normalize().multiplyScalar(18)); this.tuyBulut(e.poz, 8, TUY_RENK[e.tip], 1); } }
  },
  gucBitir(e, tur) {     // JAM v3i: doğru kuşun gücüyle bitiriş (karşılaşma başına saniyede bir sayılır; bitiş kartı ve olay çizelgesi)
    const A = e.alan; if (A.gucT && C.O.t - A.gucT < 1) return; A.gucT = C.O.t; this.gucSay = (this.gucSay || 0) + 1;
    C.olay('guc_bitiris', { id: A.id, tip: e.tip, tur, n: this.gucSay }); C.Gelisim.kazan(6); C.Ses.yildiz && C.Ses.yildiz(2); C.Ses.darbe(1.2);
    C.yaziKus && C.yaziKus('guc_bitir_ad', tur === 'pike' ? 'guc_bitir_adana' : 'guc_bitir_ankara');
  },
  pike(poz) {
    let vur = false;
    for (const e of this.adaylar()) { const zk = ZAYIF_K(e) > 1 && e.alan.d === 'savas';     // JAM v3i: Adana dalışı zayıf rakip sürüsünü geniş alanda sarsar
      if (zk ? Math.hypot(e.poz.x - poz.x, e.poz.z - poz.z) > 10 || e.poz.y - poz.y > 16 : e.poz.distanceTo(poz) > SV().pike.r) continue; vur = true; if (zk) this.gucBitir(e, 'pike');
      const n = SV().pike.hasar * CARPAN() * (zk ? 1.8 : 1); e.ces = Math.max(0, e.ces - n); C.olay('vurus', { tur: 'pike', hedef: e.id, hasar: +n.toFixed(2), isabet: true });
      if (e.ces <= 0) this.kacir(e, null, 'pike'); else { e.d = 'yerde'; e.t = 0; e.v.set(0, 0, 0); this.his('pike', e.poz.clone(), TUY_RENK[e.tip]); C.Ses.darbe(1.2); C.olay('yere_indi', { id: e.id }); } }
    return vur;
  },
  // ---------------- kilitli hareket: dönüş girdisi hedef çevresinde çember uçuşu (ileri yaklaş, geri açıl) ----------------
  kilitHareket(dt, g, k) {
    const O = C.O, p = O.p;
    if (this.kenet && !p.dalis) { this.kenetGuncelle(dt, k); return true; }
    if (this.bastir && !p.dalis) { this.bastirGuncelle(dt, k); return true; }
    const e = this.kilit; if (!e || e.boss || p.konma || p.dalis) return false;     // S6: boss kilidinde serbest uçuş + yön yardımı
    const to = V3().subVectors(e.poz, p.poz); const L = Math.hypot(to.x, to.z) || 1; const yon = V3(to.x / L, 0, to.z / L), sol = V3(yon.z, 0, -yon.x);
    const h = this.hamle && !this.hamle.bitti ? this.hamle : null, hc = this.hizCarpan();
    if (!h || h.tur === 'takla') p.yaw += sar(Math.atan2(yon.x, yon.z) - p.yaw) * (1 - Math.exp(-dt * 7));
    let vr = g.ileri * 11; if (g.ileri < 0.05 && g.ileri > -0.05) vr = L > 14 && SV().s4 ? 10 : L > SV().kilit.tut[1] ? 4 : L < SV().kilit.tut[0] ? -3 : 0;     // S4 sahip: uzaktaki kilitli rakibe kendiliğinden hızlı yaklaş
    if (L < 2.6 && vr > 0) vr = 0;
    if (O.t < (this.itmeBit || 0)) vr = Math.min(vr, 0);     // martı itmesinden sonra 1 sn kendiliğinden yaklaşma yok (savrulan kuş toparlanır)
    const vt = g.don * 8;
    if (!h) { p.poz.addScaledVector(yon, vr * hc * dt); p.poz.addScaledVector(sol, vt * hc * dt); }
    const hedefVy = g.dikey > 0.1 ? 6 * g.dikey : g.dikey < -0.1 ? 7 * g.dikey : Math.max(-4, Math.min(4, (e.poz.y - 0.6 - p.poz.y) * 1.2));
    p.vy += (hedefVy - p.vy) * (1 - Math.exp(-dt * 4)); if (!h || h.tur !== 'takla') p.poz.y += p.vy * dt;
    p.hiz = Math.hypot(vr, vt) * hc; p.roll += ((-g.don * 0.45) - p.roll) * (1 - Math.exp(-dt * 5));
    k.hedef(4.2, 1.05, 0); k.grup.position.copy(p.poz); k.grup.rotation.set(-0.25, p.yaw, p.roll);
    return true;
  },
  // hamlenin kuş üstündeki görünümü (uçuş/kilit hareketinden sonra); gösteride kabarma
  animasyon(k) {
    const G = SV().gosteri;
    if (this.gostOyuncu >= G.esik && this.kanatBasili) { const s = 1 + 0.09 * Math.max(0, Math.sin(C.O.t * 8)); k.takla.scale.setScalar(s); k.hedef(1.5, 1.25, 0.15); k.grup.rotation.x -= 0.3; this.kabar = true; }
    else if (this.kabar) { k.takla.scale.setScalar(1); this.kabar = false; }
    if (this.hn && this.hn.ad === 'kombo3' && this.hunerAktif()) { k.hedef(2.4, 1.35, 0); k.grup.rotation.x -= 0.25; }     // S6: kombo 3 hüneri: geniş, yavaş kanat çırpışı
    const h = this.hamle; if (!h) return;
    if (h.bitti) { if (h.tur === 'takla') { k.takla.rotation.x = 0; k.takla.position.y = 0; } this.hamle = null; return; }
    const S = SV();
    if (h.tur === 'kanat') {
      const u = Math.min(1, h.t / (h.bitis + 0.08)), s = Math.sin(u * Math.PI);
      k.hedef(this.hn && this.hn.ad === 'kombo3' ? 2.6 : 9 + h.n * 1.5, 1.3, 0);     // S6: kombo 3 hünerinde geniş, yavaş kanat çırpışı k.grup.rotation.z += h.yan * 0.75 * s; k.grup.rotation.y += h.yan * 0.45 * s; k.grup.rotation.x -= (h.n >= 3 ? 0.5 : 0.2) * s;
    } else if (h.tur === 'gaga') {
      const u = Math.min(1, h.t / h.bitis), s = Math.sin(u * Math.PI);
      k.hedef(5, 0.6, 0.55 * s); k.grup.rotation.x += 0.55 * s;
    } else if (h.tur === 'takla') {
      const u = Math.min(1, h.t / S.takla.sure), e1 = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      k.takla.rotation.x = e1 * Math.PI * 2; k.takla.position.y = Math.sin(u * Math.PI) * 0.6; k.hedef(6, 1.1, 0.3);
    }
  },
  // belgesel kamera (bölüm 3.3): kilitli çatışmada yandan ve alçaktan (hedefin 1-2 m altı), 9-14 m, FOV 34; bitirme kesitinde sabit alçak açı, FOV 30
  yanSec(e) {
    const p = C.O.p.poz, to = V3().subVectors(e.poz, p).setY(0); if (to.lengthSq() < 1e-4) return this.kamYan || 1; to.normalize();
    const m = V3().lerpVectors(p, e.poz, 0.5), yan = V3(-to.z, 0, to.x);
    const a = this.yerY(V3().copy(m).addScaledVector(yan, 11)), b = this.yerY(V3().copy(m).addScaledVector(yan, -11));
    return a <= b ? 1 : -1;
  },
  kamera(K, p) {
    const KM = SV().kamera, O = C.O, dar = innerHeight < 500 ? 0.85 : 1;
    if (this.ks && O.t >= this.ks.bas) {        // kesit: tripod, hedef kaçarken pan
      const ks = this.ks, e = ks.e;
      if (!ks.kesildi) { ks.kesildi = true; K.poz.copy(ks.kp); K.bak.copy(e.poz); C.olay('kesit_kamera', { uzak: +ks.kp.distanceTo(e.poz).toFixed(1), alt: +(e.poz.y - ks.kp.y).toFixed(2) }); }
      if (e.boss) { if (!ks.ofs) ks.ofs = V3().subVectors(ks.kp, e.poz).setLength(ks.uz || 12); K.hedefPoz.copy(e.poz).add(ks.ofs); K.hedefPoz.y = Math.max(K.hedefPoz.y, this.yerY(K.hedefPoz) + 0.7, ks.yuk || -99); K.k = ks.uz ? 4 : 14; }     // S4: boss kaçış kesiti: kamera kaçan bossu alçak yan açıdan izler
      else K.hedefPoz.copy(ks.kp);
      K.hedefBak.copy(e.poz); if (!e.boss) K.k = 9; K.fov = 30; return;
    }
    if (this.hunerKamera(K, p)) return;     // S6: hüner anı
    const at = !this.kilit && this.atmacaTakip();
    if (at) {     // atmaca kuyrukta: kamera geri ve yukarı çekilir, yırtıcı ile kuş birlikte kadrajda (av sahnesi)
      const fw = V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)), yan = V3(fw.z, 0, -fw.x);
      if (SV().s6) { const S6 = SV().s6kam; K.hedefPoz.copy(p.poz).addScaledVector(fw, -S6.atmacaArka * dar).addScaledVector(yan, 2.4 * dar).add(V3(0, 0.6, 0)); K.hedefBak.lerpVectors(p.poz, at.poz, 0.4); K.k = 6; K.fov = S6.atmacaFov; return; }     // S6: av sahnesi daha yakın ve alçak
      K.hedefPoz.copy(p.poz).addScaledVector(fw, -8 * dar).addScaledVector(yan, 3 * dar).add(V3(0, 1.2, 0)); K.hedefBak.lerpVectors(p.poz, at.poz, 0.45); K.k = 5; K.fov = 46; return;
    }
    if (this.bodakAktif() && (!this.kilit || (this.kilit.boss && (this.bodak.yakin || this.bodak.poz === this.kilit.poz))) && !this.kenet && !this.bastir) {     // S6: boss kilidinde odak yalnız kilitli hedefteyse (ya da kenetlenmede); dağılan kargaya bakmaz     // S4: boss vuruş odağı (alçak yan açı, yakın); S6: boss kilidinde de önce gelir
      const b = this.bodak, m = V3().lerpVectors(p.poz, b.poz, 0.5), to = V3().subVectors(b.poz, p.poz).setY(0); const L = to.length() || 1; to.divideScalar(L);
      const yan = V3(-to.z, 0, to.x), uz = (b.yakin ? KM.yakin + L * 0.5 : Math.max(8, L * 0.9 + 3)) * dar;
      K.hedefPoz.copy(m).addScaledVector(yan, uz).addScaledVector(to, -1.2); K.hedefPoz.y = Math.max(this.yerY(K.hedefPoz) + 0.7, Math.min(p.poz.y, b.poz.y) - (b.yakin ? 0.8 : KM.alt));
      K.hedefBak.copy(m); K.k = 9; K.fov = b.yakin ? KM.fovYakin : KM.fov; if (b.yakin) this.telKadraj(K); return;
    }
    const e = this.kilit || this.kenet?.e || this.bastir?.e; if (!e) return;
    if (e.boss && e.uzakSabit) return;     // S6: Bekçi penceresinde takip kamerası kalır (asılıyken aşağı bakar, pırıltı halkası görünür); kilit halkası ve kenar oku yine çalışır
    if (SV().s6 && !this.kenet && !this.bastir) { this.yakinKamera(K, p, e); return; }     // S6: kilitli çatışmada yakın, alçak belgesel çekim (sıradan rakip ve boss)
    const m = V3().lerpVectors(p.poz, e.poz, 0.5), to = V3().subVectors(e.poz, p.poz).setY(0); const L = to.length() || 1; to.divideScalar(L);
    if (this.kenet) { /* düşüş boyunca yan sabit */ } else if (!this.kamYanT || O.t > this.kamYanT) { this.kamYanT = O.t + 2; const y2 = this.yanSec(e); if (y2 !== this.kamYan) { const c = V3().copy(m).addScaledVector(V3(-to.z, 0, to.x), this.kamYan * 11); if (this.yerY(c) > m.y - 0.5) this.kamYan = y2; } }
    // S4: yakın dövüşte kamera yakın (çift kuş büyük), rakip uzaklaşınca ikisini de kadrajda tutacak kadar açılır (rakip ekrandan kaybolmaz)
    const yakin = this.kenet || this.bastir, uz = yakin ? KM.yakin * dar : Math.max(Math.min(KM.uzak[1], Math.max(KM.uzak[0], 8 + L * 0.6)), Math.min(34, L * 0.95 + 3)) * dar;
    const yan = V3(-to.z, 0, to.x).multiplyScalar(this.kamYan);
    K.hedefPoz.copy(m).addScaledVector(yan, uz).addScaledVector(to, -1.5);
    K.hedefPoz.y = Math.max(this.yerY(K.hedefPoz) + 0.7, Math.min(p.poz.y, e.poz.y) - (yakin ? KM.alt * 0.5 : KM.alt));
    if (O.t >= this.panGec) K.hedefBak.copy(m).add(V3(0, 0.25, 0));
    K.k = yakin ? 9 : 4; K.fov = yakin ? KM.fovYakin : KM.fov; if (this.kenet) this.telKadraj(K);     // S5 Burns QC: yalnız kenetlenme (bastırma S4 kadrajında kalır: iki kuş yerde, düğmelerden uzak)
    // S4 sahip: rakip kamera görüşünden çıktıysa (kilit geçişi, kenet sonrası) kamera hızlı yetişir ve bakış rakibe kayar: rakip ekrandan kaybolmaz
    { const cam = C.d.C; cam.updateMatrixWorld(); const v = e.poz.clone().project(cam); if (v.z > 1 || Math.abs(v.x) > 0.85 || Math.abs(v.y) > 0.85) { K.k = 11; K.hedefBak.lerp(e.poz, 0.35); } }     // kenetlenme düşüşü ve bastırmada kamera geride kalmaz
  },
  // S6: yakın belgesel çekim (saksağan dövüşü referansı: yan, alçak, teleobjektif, kuşlar büyük). Kamera oyuncu kuşun 3/4 arkasında ve yanında,
  // hedefe göre döner; oyuncu kuşu ön planda büyük, rakip arka planda. Uzaklık, yan açı ve yükseklik rakip uzaklığına göre (yakında daha yandan ve alçak).
  // Boss hedefinde (Reis 35 m önde/üstte) açı daha arkadan; rakip görüşten çıkarsa kamera hızlanır ve bakış ona kayar (S4 kadraj kuralı).
  yakinKamera(K, p, e) {
    const S6 = SV().s6kam, O = C.O, dar = innerHeight < 500 ? 0.79 : 1, tel = innerHeight < 500;
    const to = V3().subVectors(e.poz, p.poz), Lh = Math.hypot(to.x, to.z), L = to.length();
    const yon = Lh > 0.5 ? V3(to.x / Lh, 0, to.z / Lh) : V3(Math.sin(p.yaw), 0, Math.cos(p.yaw));
    const boss = !!e.boss, yakin = L < S6.esik && !(boss && e.key === 'reis');     // Reis (38 m/sn pike) hep 3/4 arka çekimde: yakın yan açıya ani geçiş onu kadrajdan atmasın (kenetlenme hüneri ayrı)
    if (!this.kamYanT || O.t > this.kamYanT) { this.kamYanT = O.t + 2; const y2 = this.yanSec(e); if (y2 !== this.kamYan) { const c = V3().lerpVectors(p.poz, e.poz, 0.5).addScaledVector(V3(-yon.z, 0, yon.x), this.kamYan * 8); if (this.yerY(c) > Math.min(p.poz.y, e.poz.y) - 0.5) this.kamYan = y2; } }
    const yan = V3(-yon.z, 0, yon.x).multiplyScalar(this.kamYan);
    let fovT;
    if (yakin) {     // saksağan referansı: iki kuşun orta noktasından yan, alçak, teleobjektif; uzaklık rakip uzaklığıyla biraz açılır
      const m = V3().lerpVectors(p.poz, e.poz, tel ? 0.5 : S6.oran), uz = (S6.yakin + S6.carp * Lh + 1.1 * Math.abs(e.poz.y - p.poz.y)) * dar;     // kamera kahramana yakın (oran 0,35): güvercin ön planda büyük, rakip arkada (saksağan referansı)     // dikey ayrılık da açar (sürü kargası üstte)
      K.hedefPoz.copy(m).addScaledVector(yan, uz).addScaledVector(yon, -S6.ek); K.hedefPoz.y = Math.max(this.yerY(K.hedefPoz) + 0.7, Math.min(p.poz.y, e.poz.y) - S6.alt);
      if (O.t >= this.panGec) K.hedefBak.lerpVectors(p.poz, e.poz, 0.5).add(V3(0, 0.15, 0)); fovT = S6.fovYakin + (tel ? 4 : 0);
    } else {     // uzak hedef (Reis 30 m önde ve üstte, kaçan karga): oyuncunun 3/4 arkasından, ikisi birlikte kadrajda
      const aci = (boss ? 24 : 34) * Math.PI / 180, arka = (boss ? S6.bossArka : 7) * dar;
      K.hedefPoz.copy(p.poz).addScaledVector(yon, -Math.cos(aci) * arka).addScaledVector(yan, Math.sin(aci) * arka); K.hedefPoz.y = Math.max(this.yerY(K.hedefPoz) + 0.7, p.poz.y + 0.6 - Math.max(0, Math.min(5, (e.poz.y - p.poz.y) * 0.25)));     // hedef yukarıdaysa kamera alçalır, aşağıdan bakar
      const yo = V3().subVectors(p.poz, K.hedefPoz).normalize(), yh = V3().subVectors(e.poz, K.hedefPoz).normalize(), ayr = Math.acos(Math.max(-1, Math.min(1, yo.dot(yh)))) * 180 / Math.PI;
      const w = ayr * 1.3 > 66 ? Math.max(0.15, 0.5 * 66 / (ayr * 1.3)) : 0.5, ort = V3().copy(yo).multiplyScalar(1 - w).addScaledVector(yh, w).normalize();     // açı fov'a sığmıyorsa bakış oyuncuya yakın kalır (oyuncu hep kadrajda, hedef kenar okuyla)
      if (O.t >= this.panGec) K.hedefBak.copy(K.hedefPoz).addScaledVector(ort, 10);
      fovT = Math.min(66, Math.max(boss ? S6.bossFov : 42, ayr * 1.3));
    }
    K.k = O.t - (this.kilitT || -9) < 0.4 ? 12 : S6.k; K.fov = fovT;
    if (yakin) this.telKadrajS6(K, tel ? 1 : 0.55);     // çift kuş ekranın üst-ortasında (sağ alt düğmeler, sol alt çubuk dışında)
    { const cam = C.d.C; cam.updateMatrixWorld(); const v = e.poz.clone().project(cam); if (v.z > 1 || Math.abs(v.x) > 0.85 || Math.abs(v.y) > 0.85) { K.k = 11; K.hedefBak.lerp(e.poz, yakin ? 0.35 : 0.25); } }
    { const cam = C.d.C, v = p.poz.clone().project(cam); if (v.z > 1 || Math.abs(v.x) > 0.8 || Math.abs(v.y) > 0.8) { K.k = 11; K.hedefBak.lerp(p.poz, 0.5); } }     // kahraman kuş her zaman kadrajda
    this.kamOlc = { uz: +K.hedefPoz.distanceTo(p.poz).toFixed(2), yakin, boss, L: +L.toFixed(1), fov: +fovT.toFixed(1) };
  },
  // S6: telefonda yakın kilit çekimi: çift kuş üst-ortada (sağ alt düğmeler ve sol alt çubuk dışında), S5 telKadraj ile aynı ilke
  // telefon: iki kuşun şimdiki ekran konumuna göre yatay kaydırma (sağdaki kuş düğme yayına, soldaki çubuğa yaklaşınca kadraj ters yöne kayar); yumuşak, birikimli
  telKayX(K) {
    const cam = C.d.C, e = this.kilit || this.hn?.e; if (!e || !e.poz) return this.tkx || 0; cam.updateMatrixWorld();
    const a = C.O.p.poz.clone().project(cam), b = e.poz.clone().project(cam); if (a.z > 1 || b.z > 1) return this.tkx || 0;
    const rx = Math.abs(e.poz.clone().addScaledVector(V3().setFromMatrixColumn(cam.matrixWorld, 0), 1.3).project(cam).x - b.x);     // rakibin kanat yarı açıklığı (ekranda)
    const sag = Math.max(a.x + 0.12, b.x + rx), sol = Math.min(a.x - 0.12, b.x - rx), hedef = Math.max(-0.35, Math.min(0.35, (sag > 0.38 ? (sag - 0.38) * 1.2 : 0) + (sol < -0.5 ? (sol + 0.5) * 1.2 : 0)));
    this.tkx = (this.tkx || 0) * 0.97 + hedef * 0.3; this.tkx = Math.max(-0.4, Math.min(0.4, this.tkx));
    const alt = Math.min(a.y - 0.2, b.y - rx * 0.6), hy = alt < -0.3 ? Math.min(0.25, (-0.3 - alt) * 0.8) : 0; this.tky = Math.max(0, Math.min(0.3, (this.tky || 0) * 0.97 + hy * 0.3));     // alttaki kuş çubuk/düğme hizasına inince kadraj aşağı bakar (kuşlar yukarı çıkar)
    return this.tkx;
  },
  telKadrajS6(K, w = 1) {
    const KM = SV().kamera, d = V3().subVectors(K.hedefBak, K.hedefPoz), L = d.length(); if (L < 0.1) return; d.divideScalar(L);
    const sag = V3().crossVectors(d, V3(0, 1, 0)).normalize(), ust = V3().crossVectors(sag, d).normalize(), yh = L * Math.tan(K.fov * Math.PI / 360);
    const yw = yh * innerWidth / innerHeight, sx = innerHeight < 500 ? this.telKayX(K) : 0, uk = innerHeight < 500 ? 0.4 + (this.tky || 0) : KM.telKay[1];     // telefonda çift kuş yukarıda: sol alt çubuk ve sağ alt düğmelerden uzak     // telefonda çift kuş biraz sola (sağ alt düğme yayından uzak)
    K.hedefBak.addScaledVector(ust, -uk * yh * w).addScaledVector(sag, sx * yw); K.hedefPoz.addScaledVector(ust, -uk * yh * 0.5 * w).addScaledVector(sag, sx * yw);
  },
  // S5 (Burns QC): telefonda kenetlenme/bastırma yakın kamerası çift kuşu sağ alt düğme alanından ve sol alt çubuktan uzak, üst-orta bölgede kadrajlar:
  // kamera biraz geri çekilir (yakinTel), bakış noktası aşağı kayar (kuşlar ekranda yukarı)
  telKadraj(K) {
    if (innerHeight >= 500) return; const KM = SV().kamera, d = V3().subVectors(K.hedefBak, K.hedefPoz), L = d.length(); if (L < 0.1) return; d.divideScalar(L);
    const L2 = Math.max(L, KM.yakinTel); K.hedefPoz.copy(K.hedefBak).addScaledVector(d, -L2);
    const sag = V3().crossVectors(d, V3(0, 1, 0)).normalize(), ust = V3().crossVectors(sag, d).normalize();
    const yh = L2 * Math.tan(K.fov * Math.PI / 360), yw = yh * innerWidth / innerHeight;
    K.hedefBak.addScaledVector(sag, KM.telKay[0] * yw).addScaledVector(ust, -KM.telKay[1] * yh); K.hedefPoz.addScaledVector(sag, KM.telKay[0] * yw).addScaledVector(ust, -KM.telKay[1] * yh * 0.5);
  },
  // S4 sahip: savaş sürerken kilitsizken en yakın rakip: kuş ona doğru yumuşakça döner (dönüş girdisi yokken), kamera onu kadraja alır
  yardimHedef() { if (this.kilit && this.kilit.boss && SV().s6) return this.kilit;     // S6: boss kilidinde kuş kilitli hedefe yumuşakça döner (dönüş girdisi yokken)
    if (this.kilit || !this.aktif() || !SV().s4) return null; const p = C.O.p.poz; let en = null, ed = SV().kilit.yardimR;
    for (const e of this.adaylar()) { if (e.alan.d !== 'savas') continue; const dd = e.poz.distanceTo(p); if (dd < ed) { ed = dd; en = e; } } return en; },
  yonYardim(dt, p, don) { const e = this.yardimHedef(); if (!e || Math.abs(don) > 0.2) return;
    if (e.boss && Math.hypot(e.poz.x - p.poz.x, e.poz.z - p.poz.z) < 4) return;     // S6: hedefin tam üstünde (Bekçi pırıltısı) dönüş titremesin
    const b = sar(Math.atan2(e.poz.x - p.poz.x, e.poz.z - p.poz.z) - p.yaw); if (e.boss && Math.abs(b) > 1.75) return;     // S6: arkadaki sürü kargası (V düzeninde hep arkaya geçer) kuşu durmadan döndürmesin: kamera ve kenar oku gösterir, atılım yine ona gider
    p.yaw += b * (1 - Math.exp(-dt * (e.boss ? SV().s6kilit.yardim : SV().kilit.yardim))); },
  kadrajYardim(K) { const e = this.yardimHedef() || (this.kilit && !this.kameraVar() ? this.kilit : null); if (!e) return; if (e.uzakSabit) { K.hedefBak.lerp(e.poz, 0.7); return; } K.hedefBak.lerp(e.poz, 0.45); },     // S6: Bekçi penceresi: bakış pırıltıya eğilir
  // sarsıntı ve el kamerası: gerçek zamanda söner (hitstop sırasında da sürer); ortak rnd tüketmez
  sarsinti(dtG, cam) {
    if (this.tuy) this.tuy.guncelle(this.sonZaman ? dtG * this.sonZaman.dunya * C.O.yavas : dtG * C.O.yavas, cam, C.d.R.domElement.height);
    const hedefF = (this.kilit && (this.aktif() || (this.kilit.boss && !this.kilit.uzakSabit))) || this.hunerAktif() || this.ks || this.kenet || this.bastir || this.bodakAktif() ? 1 : 0; this.belgeselF += (hedefF - this.belgeselF) * (1 - Math.exp(-dtG * 4));
    document.body.classList.toggle('belgesel', this.belgeselF > 0.5);
    if (this.belgeselF > 0.01) {          // el kamerası: 0,04 m, 0,6 Hz (üst üste iki yavaş sinüs)
      const KM = SV().kamera, a = KM.el[0] * this.belgeselF, w = KM.el[1] * 6.283, t = C.O.t;
      cam.position.x += (Math.sin(t * w) + 0.5 * Math.sin(t * w * 2.3 + 1.1)) * a; cam.position.y += (Math.sin(t * w * 0.8 + 2) + 0.4 * Math.sin(t * w * 1.9)) * a * 0.8; cam.position.z += Math.sin(t * w * 1.2 + 0.7) * a;
    }
    if (this.fovDarbe) { cam.fov -= this.fovDarbe; cam.updateProjectionMatrix(); this.fovDarbe = 0; }
    if (this.hn && this.kamRoll) cam.rotateZ(this.kamRoll); else this.kamRoll = 0;     // S6: takla hünerinde kamera kuşla birlikte döner
    const s = this.sars; if (s.t >= s.T) return; s.t += dtG;
    const a = s.A * Math.max(0, 1 - s.t / s.T), t = C.O.t * 47;
    cam.position.x += Math.sin(t * 1.13) * a; cam.position.y += Math.sin(t * 1.71 + 1.3) * a * 0.8; cam.position.z += Math.sin(t * 0.87 + 2.1) * a;
  },
  // ---------------- S6: hüner anları (kuşun gerçek davranışından kısa sinematik vurgu) ----------------
  // 0,6-1,2 sn; yalnız kamera, kuş animasyonu ve mevcut parçacıklar (yeni model yok). Kontrol kilitlenmez, dünya yavaşlamaz (yavaş çekim payına eklenmez),
  // herhangi bir tuş/dokunuş atlar (ilk 0,25 sn hariç), aynı hüner 20 sn içinde tekrar oynamaz, kesit sırasında başlamaz.
  huner(ad, ek = {}) {
    if (!this.hazir || !SV().s6 || this.ks || C.O.asama !== 'ucus') return false;
    const H = SV().huner, O = C.O; this.hnSon = this.hnSon || {};
    if (O.t - (this.hnSon[ad] ?? -99) < H.tekrar) { C.olay('huner_yok', { h: ad, neden: 'tekrar' }); return false; }
    const irk = !['kombo3', 'takla', 'gaga', 'kenet'].includes(ad); if (!irk && O.t - (this.hnGenel ?? -99) < H.ara) { C.olay('huner_yok', { h: ad, neden: 'ara' }); return false; }     // savaş hünerleri arasında en az 4 sn (kamera sık değişmesin)
    if (!irk) this.hnGenel = O.t;
    if (this.hn) this.hunerBitir('yeni');
    this.hnSon[ad] = O.t; const p = O.p;
    this.hn = { ad, t0: O.t, sure: H.sure[ad] || 0.8, e: ek.e || null, yan: this.kamYan || 1, yaw0: p.yaw, poz0: p.poz.clone() };
    C.olay('huner', { h: ad, sure: this.hn.sure }); document.body.classList.add('huner', 'huner_' + ad);
    this.hunerEfekt(ad, true);
    return true;
  },
  hunerAktif() { return !!this.hn && C.O.t < this.hn.t0 + this.hn.sure; },
  hunerAtla(neden) { if (!this.hn || C.O.t < this.hn.t0 + SV().huner.atlaMin) return false; this.hunerBitir(neden || 'atla'); return true; },
  hunerBitir(neden) { const h = this.hn; if (!h) return; this.hn = null; document.body.classList.remove('huner', 'huner_' + h.ad);
    this.olcum.huner = this.olcum.huner || []; this.olcum.huner.push({ ad: h.ad, sure: +(C.O.t - h.t0).toFixed(2), neden }); C.olay('huner_bit', { h: h.ad, sure: +(C.O.t - h.t0).toFixed(2), neden }); },
  hunerGuncelle() { const h = this.hn; if (!h) return; if (C.O.t >= h.t0 + h.sure) { this.hunerBitir('sure'); return; } if (this.ks) { this.hunerBitir('kesit'); return; }
    if (h.e && this.kilit && h.e !== this.kilit && h.e.poz !== this.kilit.poz) { this.hunerBitir('hedef'); return; }     // S6: kilit başka hedefe geçti (rakip dağıldı): hüner kamerası eski hedefe bakmasın
    this.hunerEfekt(h.ad, false); },
  // ırka özgü parçacık (mevcut P / PI havuzları; kırmızı yok)
  hunerEfekt(ad, ilk) {
    const O = C.O, p = O.p, P = C.P, PI = C.PI, h = this.hn, u = h ? (O.t - h.t0) / h.sure : 0, bas = p.poz.clone().add(V3(Math.sin(p.yaw) * 0.5, 0.35, Math.cos(p.yaw) * 0.5));
    if (ad === 'kombo3' && ilk && h.e) this.tuyBulut(V3().lerpVectors(p.poz, h.e.poz, 0.55), 14, TUY_RENK[h.e.tip] || KARGA_RENK, 1.1);
    else if (ad === 'misiri' && Math.floor(u * 6) !== Math.floor((u - 0.016) * 6)) {     // hipnoz bakışı: başın önünden genişleyen lavanta-altın halkalar
      for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283, fw = V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)), sg = V3(fw.z, 0, -fw.x);
        PI.ekle({ x: bas.clone(), v: sg.clone().multiplyScalar(Math.cos(a) * 3.2).add(V3(0, Math.sin(a) * 3.2, 0)).addScaledVector(fw, 2.2), omur: 0.9, boy: 0.16, alfa: 0.8, renk: i % 2 ? [0.82, 0.7, 1] : [1, 0.86, 0.5], surt: 1.2 }); } }
    else if (ad === 'bursa') { for (let i = 0; i < 3; i++) P.ekle({ x: p.poz.clone().add(V3((R() - 0.5) * 0.6, (R() - 0.5) * 0.3, (R() - 0.5) * 0.6)), v: V3(-Math.sin(p.yaw) * 8, 0, -Math.cos(p.yaw) * 8), omur: 0.45, boy: 0.08, boy2: 0.5, alfa: 0.55, renk: [0.78, 0.9, 1], surt: 2 }); }     // hız izi
    else if (ad === 'edremit' && ilk) {     // zihin: sıradaki hedefe doğru ışık zerresi çizgisi (yuva hafızası)
      const hd = C.Pusula && C.Pusula.adim >= 0 ? C.Pusula.hedefPoz(C.Pusula.adim) : null, yon = hd ? V3(hd.x - p.poz.x, 0, hd.z - p.poz.z).normalize() : V3(Math.sin(p.yaw), 0, Math.cos(p.yaw));
      for (let i = 0; i < 40; i++) PI.ekle({ x: p.poz.clone().addScaledVector(yon, 2 + i * 0.9).add(V3(0, 0.3 + Math.sin(i * 0.5) * 0.3, 0)), v: V3(0, 0.4, 0), omur: 1.2 + i * 0.01, boy: 0.14, alfa: 0.85, renk: [0.62, 0.82, 1], surt: 0.5 }); }
    else if (ad === 'sebap' && Math.floor(u * 8) !== Math.floor((u - 0.016) * 8)) { for (let i = 0; i < 12; i++) { const a = R() * 6.283; PI.ekle({ x: p.poz.clone().add(V3(Math.cos(a) * (0.6 + R()), R() * 1.2 - 0.3, Math.sin(a) * (0.6 + R()))), v: V3(0, 0.6, 0), omur: 0.6, boy: 0.12, alfa: 0.9, renk: [0.92, 0.93, 0.96], surt: 1 }); } }     // taşa çevirme ışıltısı
    else if (ad === 'ankut' && Math.floor(u * 4) !== Math.floor((u - 0.016) * 4)) { for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283; P.ekle({ x: p.poz.clone().add(V3(0, -0.2, 0)), v: V3(Math.cos(a) * 5, 0.2, Math.sin(a) * 5), omur: 1.0, boy: 0.16, boy2: 0.6, alfa: 0.4, renk: [1, 0.93, 0.76], surt: 0.8 }); } }     // ninni dalgası
  },
  // hüner kamerası: true dönerse uygulandı (kesitten sonra, her şeyden önce)
  hunerKamera(K, p) {
    const h = this.hn; if (!h || !this.hunerAktif()) return false;
    const O = C.O, u = Math.min(1, (O.t - h.t0) / h.sure), tel = innerHeight < 500, dar = tel ? 1.15 : 1, fw = V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)), sg = V3(fw.z, 0, -fw.x).multiplyScalar(h.yan);
    const e = h.e && h.e.poz && h.e.poz.distanceTo(p.poz) < 9 ? h.e : null, gir = Math.min(1, u / 0.15) * Math.min(1, (1 - u) / 0.15);     // hedef 9 m'den uzaksa (kaçtı, savruldu) kamera kuşa odaklı kalır
    this.kamRoll = 0;
    if (h.ad === 'kombo3' && e) {     // yandan, alçak, yakın: kanat çırpışı ve tüy bulutu
      const m = V3().lerpVectors(p.poz, e.poz, 0.5), to = V3().subVectors(e.poz, p.poz).setY(0).normalize(), yan = V3(-to.z, 0, to.x).multiplyScalar(h.yan);
      K.hedefPoz.copy(m).addScaledVector(yan, 4.6 * dar).addScaledVector(to, -0.8); K.hedefPoz.y = Math.max(this.yerY(K.hedefPoz) + 0.6, m.y - 0.6); K.hedefBak.copy(m).add(V3(0, 0.15, 0)); K.fov = 32; K.k = 9;
    } else if (h.ad === 'gaga' && e) {     // omuz üstünden hedefe kısa zoom
      K.hedefPoz.copy(p.poz).addScaledVector(V3().subVectors(p.poz, e.poz).setY(0).normalize(), 3.2 * dar).addScaledVector(sg, 0.9).add(V3(0, 0.7, 0)); K.hedefBak.copy(e.poz); K.fov = 34 - 12 * Math.sin(u * Math.PI); K.k = 10;
    } else if ((h.ad === 'kombo3' || h.ad === 'gaga' || h.ad === 'kenet') && !e) {     // hedefsiz: kuşun yanından alçak, yavaş kanat
      K.hedefPoz.copy(p.poz).addScaledVector(sg, 4.2 * dar).addScaledVector(fw, -1.2).add(V3(0, -0.3, 0)); K.hedefPoz.y = Math.max(this.yerY(K.hedefPoz) + 0.6, K.hedefPoz.y); K.hedefBak.copy(p.poz).addScaledVector(fw, 1); K.fov = 36; K.k = 9;
    } else if (h.ad === 'kenet' && e) {     // göğüs göğüse: alçak açı, çifte aşağıdan bakış
      const m = V3().lerpVectors(p.poz, e.poz, 0.5), to = V3().subVectors(e.poz, p.poz).setY(0); if (to.lengthSq() < 1e-4) to.copy(fw); to.normalize(); const yan = V3(-to.z, 0, to.x).multiplyScalar(h.yan);
      K.hedefPoz.copy(m).addScaledVector(yan, 4.4).addScaledVector(to, -0.6); K.hedefPoz.y = Math.max(this.yerY(K.hedefPoz) + 0.6, m.y - 1.7); K.hedefBak.copy(m).add(V3(0, 0.2, 0)); K.fov = 34; K.k = 9;
      if (tel) this.telKadraj(K);
    } else if (h.ad === 'takla') {     // kamera kuşla birlikte döner
      K.hedefPoz.copy(p.poz).addScaledVector(fw, -4.4 * dar).addScaledVector(sg, 1.6).add(V3(0, 0.8, 0)); K.hedefBak.copy(p.poz); K.fov = 44; K.k = 10; this.kamRoll = Math.sin(u * Math.PI * 2) * (SV().huner.taklaRoll ?? 0.35) * h.yan * gir;     // S7: 0,55 → 0,35 rad (baş dönmesi riski)
    } else if (h.ad === 'ankara') {     // takla-kasırga: kamera kuşun çevresinde yay çizer
      const a = h.yaw0 + Math.PI + h.yan * u * 1.9, r = 5.2 * dar; K.hedefPoz.set(p.poz.x + Math.sin(a) * r, p.poz.y + 0.9, p.poz.z + Math.cos(a) * r); K.hedefBak.copy(p.poz).add(V3(0, 0.2, 0)); K.fov = 46; K.k = 8; this.kamRoll = Math.sin(u * Math.PI) * 0.25 * h.yan;
    } else if (h.ad === 'adana') {     // dalış: yandan, kuşun altından, dikey çizgi
      K.hedefPoz.copy(p.poz).addScaledVector(sg, 6.5 * dar).addScaledVector(fw, 1.5).add(V3(0, -2.2, 0)); K.hedefPoz.y = Math.max(this.yerY(K.hedefPoz) + 0.6, K.hedefPoz.y); K.hedefBak.copy(p.poz).add(V3(0, -1.2, 0)); K.fov = 52; K.k = 10;
    } else if (h.ad === 'misiri' || h.ad === 'sebap') {     // ön 3/4, yakın: bakış
      const a = 0.65 * h.yan; K.hedefPoz.copy(p.poz).addScaledVector(fw, (h.ad === 'sebap' ? 3.2 : 3.8) * dar * Math.cos(a)).addScaledVector(V3(fw.z, 0, -fw.x), (h.ad === 'sebap' ? 3.2 : 3.8) * dar * Math.sin(a)).add(V3(0, -0.2, 0));
      K.hedefPoz.y = Math.max(this.yerY(K.hedefPoz) + 0.6, K.hedefPoz.y); K.hedefBak.copy(p.poz).add(V3(0, 0.25, 0)); K.fov = h.ad === 'sebap' ? 30 : 34; K.k = 8;
    } else if (h.ad === 'bursa') {     // alçak yan takip: hız izi
      K.hedefPoz.copy(p.poz).addScaledVector(sg, 4.8 * dar).addScaledVector(fw, -2.2).add(V3(0, -0.4, 0)); K.hedefPoz.y = Math.max(this.yerY(K.hedefPoz) + 0.6, K.hedefPoz.y); K.hedefBak.copy(p.poz).addScaledVector(fw, 2); K.fov = 56; K.k = 12;
    } else if (h.ad === 'edremit') {     // zihin: yukarı ve geri çekilir, kuş ile sıradaki yön birlikte
      K.hedefPoz.copy(p.poz).addScaledVector(fw, -4.2 * dar).add(V3(0, 3.0 * dar, 0)); K.hedefBak.copy(p.poz).addScaledVector(fw, 4); K.fov = 48; K.k = 7;
    } else if (h.ad === 'ankut') {     // ninni dalgası: yandan geniş, halka ile kuş birlikte
      K.hedefPoz.copy(p.poz).addScaledVector(sg, 5.2 * dar).addScaledVector(fw, -1.5).add(V3(0, 1.4, 0)); K.hedefBak.copy(p.poz).add(V3(0, -0.5, 0)); K.fov = 50; K.k = 7;
    } else return false;
    if (h.ad === 'kombo3' || h.ad === 'gaga') this.telKadrajS6(K, tel ? 1 : 0.55);
    return true;
  },
  // ---------------- HUD ----------------
  hud(gorunur) {
    if (!this.hazir) return;
    const O = C.O, aktif = gorunur && (this.aktif() || this.dayan < this.dayanMax - 0.5);
    let e = this.kilit; const at = !e && this.dusman.find(x => x.tip === 'atmaca' && ['takip', 'donus', 'gecis'].includes(x.d));
    const d = $('sv_dayan'); d.classList.toggle('acik', aktif); $('sv_dayan_d').style.width = (100 * this.dayan / this.dayanMax).toFixed(1) + '%';
    d.classList.toggle('dusuk', this.dayan < 30);
    const hd = $('sv_hedef'), halka = $('sv_kilit');
    const hedef = e || at, bk = e && e.boss;
    const bc = (!hedef || bk) && gorunur && !this.ks && C.Boss && C.Boss.cubuk ? (SAVAS_HAZIR ? C.Boss.cubuk() : null) : null;     // S4: boss cesaret çubuğu (S6: boss kilidinde de)
    hd.classList.toggle('boss', !!bc);
    if (bc) { hd.classList.add('acik'); hd.classList.remove('korku'); $('sv_hedef_ad').textContent = C.M(bc.ad); $('sv_ces_d').style.width = (100 * Math.max(0, bc.ces) / bc.max).toFixed(1) + '%';
      const v = bk ? e.poz.clone().project(C.d.C) : null;     // S6: boss kilidinde halka kilitli hedefin üstünde
      if (v && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1) { halka.classList.add('acik', 'boss'); halka.style.transform = `translate(${((v.x + 1) / 2 * innerWidth - 30).toFixed(0)}px, ${((1 - v.y) / 2 * innerHeight - 30).toFixed(0)}px)`; halka.classList.toggle('telgraf', !!e.telgraf); }
      else halka.classList.remove('acik'); }
    else if (hedef && gorunur && !this.ks) {
      hd.classList.add('acik'); hd.classList.toggle('korku', !e); $('sv_hedef_ad').textContent = e ? C.M('sv_' + hedef.tip) + (ZAYIF[hedef.tip] && C.O.suru.length >= 2 ? ` · ${C.M('sv_zayif')} ${C.M(ZAYIF[hedef.tip])}` + (C.O.suru[C.O.aktif]?.ad === ZAYIF[hedef.tip] ? ' ✓' : '') : '') : `${C.M('sv_atmaca')} · ${C.M('sv_korku')}`;
      $('sv_ces_d').style.width = (100 * hedef.ces / hedef.cesMax).toFixed(1) + '%';
      const v = hedef.poz.clone().project(C.d.C);
      if (e && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1) { halka.classList.add('acik'); halka.style.transform = `translate(${((v.x + 1) / 2 * innerWidth - 30).toFixed(0)}px, ${((1 - v.y) / 2 * innerHeight - 30).toFixed(0)}px)`; }
      else halka.classList.remove('acik');
      halka.classList.remove('boss'); halka.classList.toggle('telgraf', !!e && e.d === 'telgraf');
    } else { hd.classList.remove('acik'); halka.classList.remove('acik'); }
    if (!bk) halka.classList.remove('boss');
    document.body.classList.toggle('sv_kilit', !!e && gorunur);
    document.body.classList.toggle('sv_atmaca', !e && !!at && gorunur);     // S4: atmacada KANAT/GAGA söner, GÜÇ (kasırga) öne çıkar
    // S4 sahip: savaştaki rakip ekran dışındaysa kenar oku onu gösterir (pusula oku kilitte sönük; aynı öğe)
    { const r = e || this.yardimHedef(), ok = $('kenar_ok'); this.rakipOk = false;
      if (r && gorunur && !this.ks && ok) { C.d.C.updateMatrixWorld(); const v = r.poz.clone().project(C.d.C), arka = v.z > 1;
        if (arka || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) { let x = arka ? -v.x : v.x, y = arka ? -v.y : v.y; const m = Math.max(Math.abs(x), Math.abs(y)) || 1; x /= m; y /= m;
          const sx = (x * 0.5 + 0.5) * innerWidth, sy = (0.5 - y * 0.5) * innerHeight, px = Math.min(innerWidth - 64, Math.max(8, sx - 28)), py = Math.min(innerHeight - 64, Math.max(8, sy - 28));
          ok.style.transform = `translate(${px.toFixed(0)}px, ${py.toFixed(0)}px) rotate(${(Math.atan2(-y, x) * 180 / Math.PI).toFixed(0)}deg)`; ok.classList.add('acik', 'rakip'); this.rakipOk = true; } }
      if (!this.rakipOk && ok && ok.classList.contains('rakip')) { ok.classList.remove('acik', 'rakip'); } }
    for (const [id, tur] of [['kanat', 'kanat'], ['gaga', 'gaga'], ['takla', 'takla']]) {
      const el = $(id); if (!el) continue;
      const kal = tur === 'gaga' ? this.gagaHazir - O.t : tur === 'takla' ? this.taklaHazir - O.t : this.kombo.toparlan - O.t;
      const top = tur === 'gaga' ? SV().gaga.bekle : tur === 'takla' ? SV().takla.bekle : SV().kanat.toparlan;
      el.classList.toggle('bekle', kal > 0); if (kal > 0) el.style.setProperty('--dol', (100 * (1 - kal / top)).toFixed(0) + '%');
    }
    $('kanat')?.classList.toggle('nabiz', (!!e && (!e.boss || e.vurulur) && this.kombo.n === 0 && !this.ilkVurus) || !!this.kenet);
  },
  bilgi() {
    const O = C.O, r = x => +x.toFixed(2);
    return { kilit: this.kilit?.id || null, kilitBoss: !!this.kilit?.boss, bossAday: (this.bossL || []).map(v => v.id), huner: this.hn ? this.hn.ad : null, hunerOlc: this.olcum.huner || [], dayan: r(this.dayan), dayanMax: this.dayanMax, kombo: this.kombo.n, hamle: this.hamle && !this.hamle.bitti ? this.hamle.tur : null,
      dokunulmaz: this.dokunulmaz(), aktif: this.aktif(), hitstop: O.t < this.hitBit, yavas: O.t < this.yv.bit, karsi: O.t < this.karsiBit, tampon: this.tampon.map(g => g.tur),
      alan: Object.fromEntries(Object.values(this.alan).map(a => [a.id, a.d])), temiz: this.liste(), tipYenik: this.tipListe(),
      dusman: this.dusman.map(e => ({ id: e.id, tip: e.tip, d: e.d, ces: r(e.ces), cesMax: e.cesMax, kar: r(e.kar), calinan: e.calinan, poz: e.poz.toArray().map(x => +x.toFixed(1)), uzak: r(e.poz.distanceTo(O.p.poz)) })),
      kenet: this.kenet ? { id: this.kenet.e.id, t: r(this.kenet.t), basis: this.kenet.basis } : null, bastir: this.bastir ? this.bastir.e.id : null,
      kesit: this.ks ? { tur: this.ks.tur, bas: r(this.ks.bas), bit: r(this.ks.bit) } : null, gosteri: r(this.gostOyuncu), belgesel: r(this.belgeselF), kamYan: this.kamYan,
      hizCarpan: this.hizCarpan(), olcum: this.olcum, cizim: Object.values(Dusman.cizimVar()).some(Boolean), cizimTip: Dusman.cizimVar(), yuklu: Object.keys(Dusman.gor) };
  },
};
