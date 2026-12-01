// Yedi Kanat v3 · S6 Ç3 kalanları (TASARIM_CESITLILIK.md 2.4 ve 2.5): kapı kilitleri ve beş tek seferlik olay.
// Kapılar (sırt çentiklerindeki geçit): C su kemeri perdesi (Karga Reisi perde 1 sonrası açılır), D sis duvarı (Sis Gölgesi kaçınca),
// E rüzgâr boğazı (Ankara Takla Kasırgası ters rüzgârı yarınca). Kilitliyken geçitten giren kuş sersemlemez, yumuşakça geri itilir;
// ilk çarpmada tek satır ipucu (tek yazı kuyruğu). Açılan E kaydedilir (tekOlay 'kapi_E'); C ve D boss kaydından türer.
// Tek seferlik olaylar (kayıtta bir kez; Manzara.tek kümesine yazılır): kokler (Söğüt'te ilk su altı dalışı: kökler ışıyarak aralanır),
// kemer (Reis kaçtı: su kemerinin yıkık aralığından ışıklı su sazlığa akar), fener (Gölge kaçtı: batık limanın dört feneri sırayla yanar, kalıcı),
// teras (Şelale teras şehrine ilk varış: taş kanallardan su basamak basamak dökülür), sis (sis denizi çekilirken kamera 3 sn İç Göl'e döner).
// Yalnız mevcut parçacık havuzları ve tek bir Points çizimi (fener ışıkları, +1 çağrı yalnız sazlıkta görünürken). Kan ve ölüm yok.
// ?test=1 iken yalnız &s6=1 ile açılır (eski kare ve rota testleri bozulmasın).
import * as THREE from 'three';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// Kilit, kilitli bölgeyi çevreleyen rüzgâr/sis perdesidir (halka): sırt çentiğinden (kapı) ya da gölün içinden dolanarak girilemez, içeriden çıkış serbesttir.
// Halka bölgenin yuva taşını, tüyünü ve boss alanını içerir; kapı çentiği halkanın hemen dışında kalır (perde çentikten bakınca görünür).
// Göl ortasında görünmez duvar yoktur (halkalar arasında en az 60 m boşluk).
export const KAPILAR = [
  { k: 'C', x: -270, z: 300, r: 125, centik: [-311, 165] },     // Sisli Sazlık (su kemeri perdesi; Reis perde 1 sonrası açılır)
  { k: 'D', x: 0, z: 430, r: 120, centik: [-145, 390] },        // Şelale Uçurumu (sis duvarı; Sis Gölgesi kaçınca)
  { k: 'E', x: 262, z: 272, r: 120, centik: [150, 368] },       // Fırtına Platosu (rüzgâr boğazı; Ankara kasırgası yarar)
];
const KAL = 2.2;
const KOK = { x: -130, z: -170, r: 80 };
const KEMER = { x: -404.6, y: 23, z: 59.5, yon: V3(0.56, 0, 0.83) };     // yıkık aralık (su kemeri modülleri 7-8) ve sazlığa akış yönü
const FEN = [[-180, 330, 26], [-236, 318, 17], [-340, 250, 19], [-318, 384, 15]];
const TERAS = [[-96, 420, 1.1], [76, 420, 1.1], [-88, 470, 1.0]];
const SIS_BAK = V3(10, 4, 50);

const FV = `attribute float aBoy; attribute float aYan; uniform float uOlcek; varying float vY;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = min(aBoy * uOlcek / max(-mv.z, 0.1), 180.0) * aYan; gl_Position = projectionMatrix * mv; vY = aYan; }`;
const FF = `varying float vY; void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q) * 2.0; if (d > 1.0 || vY < 0.01) discard;
  float hale = (1.0 - d) * (1.0 - d) * 0.55, cek = (1.0 - smoothstep(0.08, 0.22, d)); vec3 r = mix(vec3(1.0, 0.82, 0.5), vec3(1.0, 0.95, 0.82), cek);
  gl_FragColor = vec4(r, max(hale, cek) * vY);
  #include <colorspace_fragment>
}`;

export const Kapi = {
  kur(ctx, acik) {
    this.c = ctx; this.acik = !!acik; this.tek = ctx.tek;  this.uyari = {}; this.carpT = {}; this.anlar = []; this.sisAn = null;
    const g = new THREE.BufferGeometry(), pos = new Float32Array(FEN.length * 3), boy = new Float32Array(FEN.length), yan = new Float32Array(FEN.length);
    FEN.forEach(([x, z, s], i) => { pos.set([x, Math.min(ctx.yukseklik(x, z), 0.3) - 1.6 + s * 0.95, z], i * 3); boy[i] = 7 + s * 0.25; });
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aBoy', new THREE.BufferAttribute(boy, 1)); g.setAttribute('aYan', new THREE.BufferAttribute(yan, 1).setUsage(THREE.DynamicDrawUsage));
    this.fMat = new THREE.ShaderMaterial({ vertexShader: FV, fragmentShader: FF, transparent: true, depthWrite: false, uniforms: { uOlcek: { value: 400 } } });
    this.fener = new THREE.Points(g, this.fMat); this.fener.name = 'S6:fener_isik'; this.fener.renderOrder = 8; this.fener.visible = false; ctx.d.S.add(this.fener);
    this.yan = yan; this.fT = -1;
    // eski kayıt: olayın koşulu kayıtta zaten sağlanmışsa sessizce işaretlenir (yenileyince tekrar oynamaz)
    const bd = ctx.Boss.durumlar(), bit = x => x === 'kacis' || x === 'bitti';
    if (acik && bit(bd.golge)) this.tek.add('fener'); if (acik && bit(bd.reis)) this.tek.add('kemer'); if (acik && ctx.SisDenizi.cekildi) this.tek.add('sis');
    if (acik && this.tek.has('fener')) { yan.fill(1); g.attributes.aYan.needsUpdate = true; this.fener.visible = true; }
  },
  // kapı durumu (true: açık)
  acikMi(k) {
    if (!this.acik) return true; const b = this.c.Boss.kayit({});
    if (k === 'C') return b.reis >= 1;
    if (k === 'D') return b.golge >= 1;
    if (k === 'E') return this.tek.has('kapi_E');
    return true;
  },
  durum() { return Object.fromEntries(KAPILAR.map(q => [q.k, this.acikMi(q.k)])); },
  // uçuş karesinde (oyuncu konumu güncellendikten sonra): kilitli perdeyi kesen kuş geldiği yana yumuşakça geri itilir (sersem yok)
  // her uçuş durumunda (ortak: uçuş, kilitli savaş, dalış, konma) bir kez; önceki kare konumu içeride tutulur, 30 m'den büyük sıçrama ışınlamadır (yuvaya dönüş, test)
  carpisma(p) {
    if (!this.acik) return; const once = this.son || (this.son = p.poz.clone());
    if (once.distanceTo(p.poz) > 30) { once.copy(p.poz); return; }
    for (const q of KAPILAR) {
      if (this.acikMi(q.k)) continue;
      const L = Math.hypot(p.poz.x - q.x, p.poz.z - q.z), L0 = Math.hypot(once.x - q.x, once.z - q.z);
      if (L >= q.r + KAL || L0 < q.r) continue;     // dışarıda ya da zaten içerideydi (içeriden çıkış ve içeride dolaşma serbest)
      const k = (q.r + KAL) / (L || 1); p.poz.x = q.x + (p.poz.x - q.x) * k; p.poz.z = q.z + (p.poz.z - q.z) * k; p.hiz = Math.min(p.hiz, 4); p.vy = Math.max(p.vy, 0.5);
      const O = this.c.O;
      if (O.t - (this.carpT[q.k] ?? -9) > 2.5) { this.carpT[q.k] = O.t; this.c.olay('kapi_kilitli', { k: q.k }); this.c.Ses.cal('kanat', 0.5);
        if (!this.uyari[q.k] || O.t - this.uyari[q.k] > 40) { this.uyari[q.k] = O.t; this.c.ipucu('kapi_' + q.k); this.c.olay('kapi_ipucu', { k: q.k }); } }
      this.puf(q, 10, p.poz);
    }
    once.copy(p.poz);
  },
  puf(q, n, yakin) {     // kilitli perdenin görsel nefesi (halkanın oyuncuya en yakın noktası çevresinde): C su zerresi, D sis, E ters rüzgâr çizgisi
    const P = this.c.P, R = this.c.rnd, a0 = yakin ? Math.atan2(yakin.z - q.z, yakin.x - q.x) : Math.atan2(q.centik[1] - q.z, q.centik[0] - q.x), y0 = yakin ? yakin.y : 10;
    for (let i = 0; i < n; i++) { const a = a0 + (R() - 0.5) * 0.25, r = q.r + (R() - 0.5) * 3, x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r, y = Math.max(2, y0 + (R() - 0.5) * 14);
      if (q.k === 'E') P.ekle({ x: V3(x, y, z), v: V3(Math.cos(a) * 14, 0, Math.sin(a) * 14), omur: 0.5, boy: 0.05, boy2: 1.6, alfa: 0.45, renk: [0.88, 0.9, 0.96], surt: 0.5 });
      else if (q.k === 'C') P.ekle({ x: V3(x, y + 6, z), v: V3(0, -7, 0), omur: 0.9, boy: 0.12, alfa: 0.6, renk: [0.86, 0.93, 1], surt: 0.3 });
      else P.ekle({ x: V3(x, y, z), v: V3((R() - 0.5), 0.3, (R() - 0.5)), omur: 1.4, boy: 0.8, boy2: 2.4, alfa: 0.25, renk: [0.86, 0.9, 0.92], surt: 0.2 }); }
  },
  yakinPerde(q, poz, r) { return Math.abs(Math.hypot(poz.x - q.x, poz.z - q.z) - q.r) < r; },
  // Ankara Takla Kasırgası: E boğazına 40 m içinde kullanılırsa ters rüzgâr yarılır, boğaz açılır (kalıcı)
  kasirga(merkez) {
    if (!this.acik || this.acikMi('E')) return false;
    if (!this.yakinPerde(KAPILAR[2], merkez, 40)) return false;     // kasırga perdenin 40 m içinde: ters rüzgâr yarılır     // kasırga perdenin 40 m içinde: ters rüzgâr yarılır
    this.tek.add('kapi_E'); this.c.Kayit.yaz(); this.c.olay('kapi_acildi', { k: 'E' }); this.c.Ses.cal('guc_kasirga', 0.6); this.c.Ses.cal('bolge_bitti', 0.5);
    const PI = this.c.PI, R = this.c.rnd; for (let i = 0; i < 90; i++) { const a = R() * 6.283; PI.ekle({ x: V3(merkez.x, 4 + R() * 18, merkez.z), v: V3(Math.cos(a) * 9, 1 + R() * 3, Math.sin(a) * 9), omur: 1.6 + R(), boy: 0.18, alfa: 0.9, renk: [1, 0.92, 0.7], surt: 1 }); }
    return true;
  },
  tekOl(ad, ek) { if (this.tek.has(ad)) return false; this.tek.add(ad); this.c.Kayit.yaz(); this.c.olay('tek_olay', { yer: ad, ...(ek || {}) }); this.anlar.push({ ad, t: 0 }); return true; },
  guncelle(dt, p) {
    if (!this.acik) return;
    const C = this.c, O = C.O, bd = C.Boss.durumlar(), bit = x => x === 'kacis' || x === 'bitti', pz = p.poz;
    // kilitli kapı yakındaysa ara sıra görsel nefes (kapı uzaktan kapalı okunur)
    for (const q of KAPILAR) if (!this.acikMi(q.k) && this.yakinPerde(q, pz, 60) && C.rnd() < 0.5) this.puf(q, 2, pz);
    // E: Ankara sürüdeyken perdeye 38 m yaklaşınca GÜÇ düğmesi nabız (yazı yalnız ilk çarpmada)
    { const yak = !this.acikMi('E') && O.ankaraVar && this.yakinPerde(KAPILAR[2], pz, 38); if (yak !== !!this.gucNabiz) { this.gucNabiz = yak; document.getElementById('guc')?.classList.toggle('nabiz', yak); } }
    // tek seferlik olay tetikleri
    if (!this.tek.has('kokler') && p.dalis && p.dalis.faz === 'su' && Math.hypot(pz.x - KOK.x, pz.z - KOK.z) < KOK.r) this.tekOl('kokler');
    if (!this.tek.has('kemer') && bit(bd.reis) && Math.hypot(pz.x - KEMER.x, pz.z - KEMER.z) < 320) this.tekOl('kemer');
    if (!this.tek.has('fener') && bit(bd.golge)) { this.tekOl('fener'); this.fT = 0; this.fener.visible = true; }
    if (!this.tek.has('teras') && Math.hypot(pz.x - 0, pz.z - 440) < 95 && pz.y > 4) this.tekOl('teras');
    if (!this.tek.has('sis') && C.SisDenizi.cekildi) { this.tekOl('sis'); this.sisAn = { t: 0 }; }
    // süren anlar (parçacık)
    const P = C.P, PI = C.PI, R = C.rnd;
    for (const a of this.anlar) { a.t += dt;
      if (a.ad === 'kokler' && a.t < 3) for (let i = 0; i < 6; i++) { const b = i / 6 * 6.283 + 0.4 + R() * 0.15, r = 22 + R() * 6; PI.ekle({ x: V3(KOK.x + Math.cos(b) * r, R() * 2, KOK.z + Math.sin(b) * r), v: V3(0, 3 + R() * 3, 0), omur: 1.8, boy: 0.22, alfa: 0.85, renk: [0.85, 1, 0.6], surt: 0.4 }); }
      // S7: akış seçilmiyordu (0,16 boy soluk beyaz zerre sarı zeminde kayboluyordu): boy x2,5, doygun camgöbeği, ek su şeridi.
      // Ortak tohumlu R() tüketimi aynı kalır (eski testlerin tohumlu dizisi); ek şerit yerel sayaçla (sin tabanlı) dağılır.
      if (a.ad === 'kemer' && a.t < 7) { for (let i = 0; i < 4; i++) { const s = R(); P.ekle({ x: V3(KEMER.x + (R() - 0.5) * 3, KEMER.y, KEMER.z + (R() - 0.5) * 3), v: KEMER.yon.clone().multiplyScalar(6 + s * 4).add(V3(0, 2, 0)), yer: 6, omur: 2.6, boy: 0.4, boy2: 0.75, alfa: 0.95, renk: [0.3, 0.78, 1], surt: 0.2 });
        if (i === 0) PI.ekle({ x: V3(KEMER.x, KEMER.y - R() * 20, KEMER.z), v: KEMER.yon.clone().multiplyScalar(5).add(V3(0, 0.5, 0)), omur: 3, boy: 0.45, alfa: 0.9, renk: [1, 0.9, 0.6], surt: 0.1 }); }
        this.kS = (this.kS || 0) + 1; for (let i = 0; i < 3; i++) { const h = Math.sin((this.kS * 3 + i) * 12.9898) * 43758.5453, u = h - Math.floor(h), w = Math.sin((this.kS * 3 + i) * 78.233) * 43758.5453, v2 = w - Math.floor(w);
          PI.ekle({ x: V3(KEMER.x + (u - 0.5) * 2.4, KEMER.y + 0.4, KEMER.z + (v2 - 0.5) * 2.4), v: KEMER.yon.clone().multiplyScalar(7 + u * 3).add(V3(0, 1.5, 0)), yer: 6, omur: 2.4, boy: 0.55, boy2: 1.0, alfa: 0.55, renk: [0.55, 0.9, 1], surt: 0.2 }); } }
      if (a.ad === 'teras' && a.t < 4.5) TERAS.forEach(([x, z, s], j) => { if (a.t < j * 1.1) return; for (let i = 0; i < 3; i++) P.ekle({ x: V3(x + (R() - 0.5) * 8 * s, 10 * s + C.yukseklik(x, z), z + 2 + R() * 2), v: V3(0, -1, 3 + R()), yer: 9, omur: 1.4, boy: 0.14, alfa: 0.7, renk: [0.8, 0.95, 1], surt: 0.2 }); });
    }
    this.anlar = this.anlar.filter(a => a.t < 8);
    if (this.fT >= 0 && this.fT < 3) { this.fT += dt; for (let i = 0; i < FEN.length; i++) this.yan[i] = Math.max(0, Math.min(1, (this.fT - i * 0.6) / 0.5)); this.fener.geometry.attributes.aYan.needsUpdate = true;
      if (Math.floor((this.fT - dt) / 0.6) !== Math.floor(this.fT / 0.6) && this.fT < 2.5) C.Ses.cal('bolge_bitti', 0.25); }
    this.fMat.uniforms.uOlcek.value = C.d.R.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(C.d.C.fov) / 2));
    if (this.sisAn) { this.sisAn.t += dt; if (this.sisAn.t > 3.2) { C.olay('sis_ani_bitti', { t: +this.sisAn.t.toFixed(2) }); this.sisAn = null; } }
  },
  // sis denizi çekilirken (kuş taşa konmuşken) kamera 3 sn İç Göl'e döner; kalkınca biter (kontrol kilitlenmez)
  kamera(K, p) {
    const a = this.sisAn; if (!a) return; if (!p.konma) { this.sisAn = null; this.c.olay('sis_ani_bitti', { t: -1 }); return; }
    const w = Math.min(1, a.t / 0.6) * Math.min(1, (3.2 - a.t) / 0.6), yon = V3().subVectors(SIS_BAK, p.poz).setY(0).normalize();
    K.hedefPoz.lerp(p.poz.clone().addScaledVector(yon, -5).add(V3(0, 3.4, 0)), w); K.hedefBak.lerp(SIS_BAK, w); K.fov += 8 * w; K.k = Math.min(K.k, 3);
  },
  perdeYan(k, x, z) { const q = KAPILAR.find(a => a.k === k); return { L: +Math.hypot(x - q.x, z - q.z).toFixed(1), r: q.r, ic: Math.hypot(x - q.x, z - q.z) < q.r }; },
  bilgi() { return { acik: this.acik, kapi: this.durum(), tek: [...this.tek], fener: [...this.yan].map(x => +x.toFixed(2)), sisAn: !!this.sisAn }; },
};
