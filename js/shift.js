// Yedi Kanat JAM v2 · SHIFT eğitimi (Game Off 2026, tema SHIFT). İlk 90 saniyede iki kuş ve iki ardışık "doğru kuş" engeli:
//  1) Rüzgâr kafesi: Şafak Kıyısı'ndaki ilk Kanat İzi'ni ters rüzgâr sarmıştır. Kuş yaklaşınca yumuşakça geri itilir (sersem yok, ceza yok).
//     Yalnız Ankara Taklacısı'nın Takla Kasırgası kafesi dağıtır (kasırga merkezi kafese 16 m içinde).
//  2) Batık ışık: kanyon ağzının önündeki sığ suda dipte bir ışık parlar. Yalnız Adana Dalıcısı'nın Dik Dalışı alır (dalış suya 12 m içinde vurur,
//     dalış hedefe yumuşakça yönelir); kuş derin suya girer, su altı dünyası ilk kez görünür.
// Yanlış kuşla yaklaşınca ipucu "Q ile <kuş>'a geç" (ilk yaklaşmada ve her çarpmada en çok 8 sn'de bir), kuş portresi ve GÜÇ düğmesi nabız atar.
// Kolay şemada GÜÇ gereken kuşa kendiliğinden geçer (gerekenKus). Kayıt: Manzara.tek kümesinde 'shift_kafes' ve 'batik_isik'.
// Çizim: kafes yalnız ortak parçacık havuzlarından (0 ek çağrı); batık ışık halka + iç daire + ışık (3 çağrı, yalnız alınana dek ve yakındayken).
// Kan ve ölüm yok; ışık soğuk turkuaz-altın, yukarıdan inen huzme yok.
import * as THREE from 'three';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const KAFES = { r: 7.5, ust: 10, acR: 20 };
const BATIK = { x: -28, z: -360, alR: 12, ipR: 34, nabR: 14 };
let C = null;

// rüzgâr kafesi gövdesi: dönen sarmal şeritli açık uçlu silindir (gri-mavi, normal karışım; ışık sütunu gibi okunmasın), 1 çizim
const KV = `varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const KF = `uniform float uT; uniform float uA; varying vec2 vU;
void main(){ float s = 0.5 + 0.5 * sin((vU.x * 7.0 + vU.y * 2.2) * 6.2831 - uT * 5.0);
  float s2 = 0.5 + 0.5 * sin((vU.x * 3.0 - vU.y * 1.3) * 6.2831 + uT * 3.1);
  float a = smoothstep(0.62, 0.95, s) * 0.34 + smoothstep(0.7, 1.0, s2) * 0.14;
  a *= smoothstep(0.0, 0.12, vU.y) * (1.0 - smoothstep(0.82, 1.0, vU.y)) * uA;
  vec3 c = mix(vec3(0.36, 0.46, 0.6), vec3(0.66, 0.74, 0.86), s);
  gl_FragColor = vec4(c, a); }`;
function mat(renk, op) { return new THREE.MeshBasicMaterial({ color: renk, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); }

export const Shift = {
  acik: false, kafesAcik: true, batikAlindi: true, uyari: {}, carpT: -9, nabiz: false, portre: false,
  BATIK,
  kur(ctx, acik) {
    C = ctx; this.acik = !!acik; if (!this.acik) return;
    const tek = ctx.tek, t0 = ctx.O.tuyler[0];
    this.merkez = t0 ? (t0.ev || t0.g.position).clone() : V3(4, 3.5, -372);
    this.kafesAcik = tek.has('shift_kafes') || !!(t0 && t0.alindi);
    this.batikAlindi = tek.has('batik_isik');
    // batık ışık: yüzeyde nabız atan halka + iç parıltı + yumuşak ışık (soğuk turkuaz, altın çekirdek)
    const g = new THREE.Group(); g.position.set(BATIK.x, 0.1, BATIK.z); g.name = 'JAM:batik_isik';
    this.halka = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 48), mat(0x7fe6d8, 0.7)); this.halka.rotation.x = -Math.PI / 2; this.halka.renderOrder = 7;
    this.ic = new THREE.Mesh(new THREE.CircleGeometry(1, 32), mat(0xffd98a, 0.35)); this.ic.rotation.x = -Math.PI / 2; this.ic.renderOrder = 7;
    this.isik = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctx.sisDokusu(), color: 0x9ff0e0, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    this.isik.position.y = 0.4; this.isik.scale.set(5, 2.2, 1);
    g.add(this.halka, this.ic, this.isik); g.visible = !this.batikAlindi && this.kafesAcik; ctx.d.S.add(g); this.g = g;     // batık ışık kafes açılınca görünür (çağrı bütçesi)
    this.kU = { uT: { value: 0 }, uA: { value: 1 } };
    const kg = new THREE.CylinderGeometry(KAFES.r + 0.3, KAFES.r + 2.2, KAFES.ust + 3, 40, 1, true); kg.translate(0, (KAFES.ust + 3) / 2 - 2.5, 0);
    this.kafes = new THREE.Mesh(kg, new THREE.ShaderMaterial({ vertexShader: KV, fragmentShader: KF, uniforms: this.kU, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    this.kafes.position.copy(this.merkez); this.kafes.renderOrder = 6; this.kafes.name = 'JAM:ruzgar_kafesi'; this.kafes.visible = !this.kafesAcik; ctx.d.S.add(this.kafes); this.kafesT = -1;
  },
  // pusula zinciri: batık ışık adımı tamam mı
  tamam() { return !this.acik || this.batikAlindi; },
  kafesKapali() { return this.acik && !this.kafesAcik; },
  // kolay şema: önündeki engel hangi kuşu istiyor
  gereken() {
    if (!this.acik || !C) return null; const p = C.O.p.poz;
    if (!this.kafesAcik && this.yatay(p, this.merkez) < KAFES.acR + 10) return 'ankara';
    if (this.kafesAcik && !this.batikAlindi && Math.hypot(p.x - BATIK.x, p.z - BATIK.z) < BATIK.nabR + 6) return 'adana';
    return null;
  },
  dalisNokta() { return this.acik && this.kafesAcik && !this.batikAlindi ? V3(BATIK.x, 0, BATIK.z) : null; },
  yatay(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); },
  ipucu(k, sure = 6.5) { if (C.O.t - (this.uyari[k] ?? -99) < 8) return; this.uyari[k] = C.O.t; C.ipucu(k, sure); C.olay('shift_ipucu', { k }); },
  // her uçuş karesinde (ortak): kafes itmesi, yakınlık ipuçları, nabız, görsel
  guncelle(dt, p) {
    if (!this.acik || !C) return;
    const O = C.O, ak = C.aktifAd(), suru2 = O.suru.length >= 2;
    let nab = false, portre = false;
    if (this.kafes && this.kafes.visible) { this.kU.uT.value += dt; this.kafes.rotation.y += dt * 1.4;
      if (this.kafesT < 0) { const kc = C.d.C.position, ku = Math.hypot(kc.x - this.merkez.x, kc.z - this.merkez.z); this.kU.uA.value = Math.min(1, Math.max(0.12, (ku - KAFES.r - 1) / 9)); }     // kamera yakınken söner
      if (this.kafesT >= 0) { this.kafesT += dt; const u = Math.min(1, this.kafesT / 0.7); this.kU.uA.value = (1 - u) * Math.min(1, Math.max(0.12, (Math.hypot(C.d.C.position.x - this.merkez.x, C.d.C.position.z - this.merkez.z) - KAFES.r - 1) / 9)); this.kafes.scale.set(1 - u * 0.6, 1 + u * 0.5, 1 - u * 0.6); if (u >= 1) this.kafes.visible = false; } }
    if (!this.kafesAcik) {
      const m = this.merkez, L = this.yatay(p.poz, m);
      // görsel: dönen rüzgâr kafesi (beyaz-gri çizgi zerreleri, yukarı doğru kıvrılan sarmal), uzaktan da okunur
      const kcU = Math.hypot(C.d.C.position.x - m.x, C.d.C.position.z - m.z);
      if (L < 160 && kcU > KAFES.r + 4) { const P = C.P, n = L < 60 ? (C.AZ ? 4 : 6) : 3;
        for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, y = m.y - 2 + Math.random() * (KAFES.ust + 2), r = KAFES.r * (0.75 + Math.random() * 0.35);
          const x = V3(m.x + Math.cos(a) * r, y, m.z + Math.sin(a) * r), tg = V3(-Math.sin(a), 0.25, Math.cos(a)).multiplyScalar(13);
          P.ekle({ x, v: tg, omur: 0.55, boy: 0.06, boy2: 1.9, alfa: 0.6, renk: [0.72, 0.8, 0.92], surt: 0.4 }); }
        if (L > 35 && Math.random() < 0.35) C.PI.ekle({ x: V3(m.x + (Math.random() - 0.5) * 9, m.y + Math.random() * 7, m.z + (Math.random() - 0.5) * 9), v: V3(0, 1.2, 0), omur: 1.2, boy: 0.16, alfa: 0.08, renk: [0.7, 0.8, 0.92], surt: 0.5 }); }     // yakında hale yok (kameraya yakın iri beyaz leke)
      // itme: kafesin içine girilmez (dalış dahil), yumuşak geri itme
      if (L < KAFES.r && p.poz.y < m.y + KAFES.ust) {
        const k = (KAFES.r + 1.5) / (L || 1); p.poz.x = m.x + (p.poz.x - m.x) * k; p.poz.z = m.z + (p.poz.z - m.z) * k; p.hiz = Math.min(p.hiz, 4); p.vy = Math.max(p.vy, 0.6);
        if (O.t - this.carpT > 1.2) { this.carpT = O.t; C.Ses.cal('kanat', 0.5); C.olay('shift_kafes_itti', { kus: ak }); }
        if (ak !== 'ankara') this.ipucu(suru2 ? 'sh_kafes' : 'sh_kafes_tek'); else this.ipucu('sh_kafes_an');
      }
      if (L < 30) { if (!this.uyari.ilk) { this.uyari.ilk = 1; C.olay('shift_kafes_gordu', { kus: ak }); } if (suru2) { nab = true; portre = ak !== 'ankara'; }
        if (ak !== 'ankara') this.ipucu(suru2 ? 'sh_kafes' : 'sh_kafes_tek'); else this.ipucu('sh_kafes_an'); }
    } else if (!this.batikAlindi) {
      const L = Math.hypot(p.poz.x - BATIK.x, p.poz.z - BATIK.z), t = O.t;
      const nb = 0.5 + 0.5 * Math.sin(t * 3.2); this.halka.scale.setScalar(2.2 + nb * 1.4); this.halka.material.opacity = 0.45 + 0.35 * nb;
      this.ic.scale.setScalar(1.6 + nb * 0.4); this.isik.material.opacity = 0.45 + 0.35 * nb;
      if (L < 200 && Math.random() < 0.4) C.PI.ekle({ x: V3(BATIK.x + (Math.random() - 0.5) * 3, 0.15, BATIK.z + (Math.random() - 0.5) * 3), v: V3(0, 0.9 + Math.random(), 0), omur: 1.4, boy: 0.16, alfa: 0.8, renk: [0.62, 0.95, 0.88], surt: 0.3 });
      if (L < BATIK.ipR && !p.dalis) { if (ak !== 'adana') this.ipucu('sh_batik'); else if (p.poz.y < 5) this.ipucu('sh_batik_yuksel'); else this.ipucu('sh_batik_ad'); }
      if (L < BATIK.nabR) { nab = true; portre = ak !== 'adana'; }
    }
    if (this.kart && !p.dalis && p.poz.y > 0.5) { C.basari(this.kart[0], this.kart[1]); this.kart = null; }     // batık ışık kartı: su altı gösterisi bitince (kart gösteriyi örtmesin)
    if (nab !== this.nabiz) { this.nabiz = nab; document.getElementById('guc')?.classList.toggle('nabiz', nab); }
    if (portre !== this.portre) { this.portre = portre; document.getElementById('suru')?.classList.toggle('nabiz', portre); }
  },
  // Takla Kasırgası (oyuncu): kafese yakınsa dağılır
  kasirga(merkez) {
    if (!this.acik || this.kafesAcik || this.yatay(merkez, this.merkez) > KAFES.acR) return false;
    this.kafesAcik = true; this.kafesT = 0; if (this.g) this.g.visible = !this.batikAlindi; C.tek.add('shift_kafes'); C.Kayit.yaz(); C.olay('shift_kafes_acildi', {});
    C.Ses.cal('bolge_bitti', 0.6); C.Ses.cal('guc_kasirga', 0.5);
    const m = this.merkez, kc = C.d.C.position; for (let i = 0; i < 60; i++) { const a = Math.random() * 6.283, r = 2 + Math.random() * 6, x0 = V3(m.x + Math.cos(a) * r, m.y - 1 + Math.random() * 9, m.z + Math.sin(a) * r); if (x0.distanceTo(kc) < 5) continue;
      C.P.ekle({ x: x0, v: V3(Math.cos(a) * 6, 6 + Math.random() * 5, Math.sin(a) * 6), omur: 0.9 + Math.random() * 0.5, boy: 0.06, boy2: 1.6, alfa: 0.8, renk: [0.95, 0.97, 1], surt: 1.2 }); }
    for (let i = 0; i < 30; i++) { const a = Math.random() * 6.283; C.PI.ekle({ x: m.clone(), v: V3(Math.cos(a) * 3, 1 + Math.random() * 3, Math.sin(a) * 5), omur: 1.2 + Math.random(), boy: 0.2, alfa: 0.9, renk: [1, 0.9, 0.62], surt: 1.2 }); }
    C.basari('sh_kafes_ok', 'ankara');
    return true;
  },
  // Dik Dalış suya vurdu (fren anı)
  dalis(poz) {
    if (!this.acik || this.batikAlindi || !this.kafesAcik) return false;
    if (Math.hypot(poz.x - BATIK.x, poz.z - BATIK.z) > BATIK.alR) return false;
    this.batikAlindi = true; C.tek.add('batik_isik'); C.Kayit.yaz(); C.olay('batik_isik', {}); this.g.visible = false;
    C.Gelisim.kazan(30); C.Ses.cal('bolge_bitti', 0.7); C.Muzik.stinger('tuy_bulundu');
    for (let i = 0; i < 70; i++) { const a = Math.random() * 6.283; C.PI.ekle({ x: V3(BATIK.x, 0.2, BATIK.z), v: V3(Math.cos(a) * 3, 3 + Math.random() * 5, Math.sin(a) * 3), yer: 4, omur: 1 + Math.random(), boy: 0.2, alfa: 1, renk: [0.62, 0.95, 0.88], surt: 1 }); }
    this.kart = ['sh_batik_ok', 'adana'];
    return true;
  },
  // dalış alçaktan denendi: batık ışığın yakınındaysa "önce yüksel"
  alcak() { if (!this.acik || this.batikAlindi || !this.kafesAcik) return; const p = C.O.p.poz; if (Math.hypot(p.x - BATIK.x, p.z - BATIK.z) < BATIK.ipR) { this.uyari.sh_batik_yuksel = -99; this.ipucu('sh_batik_yuksel'); } },
  // yanlış kuşla güç: doğru kuşu söyle
  yanlisGuc(ak) { const g = this.gereken(); if (g && g !== ak) { this.uyari[g === 'ankara' ? 'sh_kafes' : 'sh_batik'] = -99; this.ipucu(g === 'ankara' ? 'sh_kafes' : 'sh_batik'); return true; } return false; },
  gecerli(k) {
    if (k.startsWith('sh_kafes')) return !this.kafesAcik && (k !== 'sh_kafes_tek' || C.O.suru.length < 2) && (k !== 'sh_kafes' || C.aktifAd() !== 'ankara') && (k !== 'sh_kafes_an' || C.aktifAd() === 'ankara');
    if (k.startsWith('sh_batik')) return this.kafesAcik && !this.batikAlindi && (k !== 'sh_batik' || C.aktifAd() !== 'adana');
    return true;
  },
  bilgi() { return { acik: this.acik, kafesAcik: this.kafesAcik, batikAlindi: this.batikAlindi, gereken: this.gereken(), nabiz: this.nabiz }; },
};
