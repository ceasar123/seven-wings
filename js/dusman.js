// Yedi Kanat v3 · S3 Düşmanlar (TASARIM_SAVAS_YON.md bölüm 3 ve 4).
// Beş tip: yabani karga (sürüyle çevirir, telgrafla dalar, kenetlenir), saksağan (cebinden ışık çalar ve kaçar, gösteriyle kaçabilir),
// martı (iri gövdeyle iter, kuyruktan çekip yavaşlatır; yandan vuruş x1,25), rakip güvercin (uzun gösteri, kanat tokadı, kenetlenme),
// atmaca (vurulmaz: kuyruğa takılır, dayanıklılığı emer; yalnız Takla Kasırgası ya da sürüyle sıkı dönüş korkutur).
// Dokuz karşılaşma alanı. KAN YOK, ÖLÜM YOK: cesareti (atmacada korkusu) biten kuş dağınık tüyle, düzensiz kanatla uzaklaşır.
// Çizim: tip başına tek InstancedMesh (Suru), yalnız o tipte etkin düşman varken görünür (+1 çağrı). Martı ve atmaca modeli
// yalnız alanlarına 300 m yaklaşınca yüklenir (telefonda yerel LOD, ≤ 3.000 üçgen). Saksağan: karga modeli siyah-beyaz desenle;
// rakip güvercin: güvercin modeli koyu tonla. Hasar görünümü: örnek başına 'karışık tüy' (aKar, köşe gürültüsü; üçgen eklemez).
import * as THREE from 'three';
import { DENGE } from './denge.js';
import { Suru, suruGeometri } from './canli.js';
import { ZINCIR } from './pusula.js';
import { Vehicle, ArriveBehavior, SeparationBehavior, AlignmentBehavior, CohesionBehavior } from 'yuka';     // S9 (B): sıradan karga sürüsü (Reis sürüsüyle aynı yuka, MIT, yerel lib/yuka)

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const T = () => DENGE.savas.tip;
export const TIPLER = ['karga', 'saksagan', 'marti', 'guvercin', 'atmaca'];

// Karşılaşma alanları (bölüm 4 tablosu). zincir: pusula zincir adımı (yeri ZINCIR'den). Diğerleri serbest: yakına gelince açılır.
const S3_ALAN = [
  { id: 'saksagan', tip: 'saksagan', n: 1, egitim: true, bolge: 'safak' },            // kanyon ağzı (kapı A)
  { id: 'rakip', tip: 'guvercin', n: 1, bolge: 'sogut' },                               // Söğüt dalı
  { id: 'sogut_kiyi', tip: 'saksagan', n: 2, merkez: [-70, 9, -214], bolge: 'sogut' },     // rakip güvercinin dalından 44 m: iki karşılaşma birbirine karışmaz
  { id: 'degirmen_yolu', tip: 'karga', n: 3, merkez: [-290, 14, 0], bolge: 'degirmen' },
  { id: 'sazlik_kiyi', tip: 'marti', n: 2, merkez: [-200, 11, 240], bolge: 'sazlik' },     // JAM v3h: orta bölümde Adana kararı (Reis, Gölge, atmaca hep Ankara istiyordu)
  { id: 'sazlik_ust', tip: 'atmaca', n: 1, merkez: [-280, 25, 260], bolge: 'sazlik' },
  { id: 'selale_havuz', tip: 'marti', n: 2, merkez: [18, 10, 380], bolge: 'selale' },     // S7: büyük şelale kayasından (-34, 446) uzak, havuzun açık ortası (kadraj kalabalığı)
  { id: 'firtina_kiyi', tip: 'marti', n: 3, merkez: [220, 10, 300], bolge: 'firtina' },
  { id: 'kapi_e', tip: 'atmaca', n: 1, merkez: [152, 22, 370], bolge: 'firtina' },
];
// S2 düzeni (yalnız test: &s2=1): iki eğitim alanı, ikisi de karga (S2 çekirdek testi değişmeden koşar)
const S2_ALAN = [{ id: 'saksagan', tip: 'karga', n: 1, egitim: true }, { id: 'rakip', tip: 'karga', n: 2 }];
export function alanlarKur(s2) {
  return (s2 ? S2_ALAN : S3_ALAN).map(a => {
    const z = ZINCIR.find(q => q.id === a.id);
    return { ...a, zincir: !!z, merkez: z ? z.yer.slice() : a.merkez.slice() };
  });
}

// Görünüm: model, yön (başı +z'ye), kanat açıklığı (m), örnek sayısı, çırpma genliği, renk deseni
const GOR = {
  karga: { model: 'karga', donY: -Math.PI / 2, n: 3, aci: 0.85, hz: 3.6, ton: [1, 1, 1], desen: 0, kenar: 0xcfd8ff },
  saksagan: { model: 'karga', donY: -Math.PI / 2, n: 2, aci: 0.85, hz: 4.4, ton: [1, 1, 1], desen: 1, kenar: 0xdfe6ff },
  marti: { model: 'marti', donY: -Math.PI / 2, n: 3, aci: 0.5, hz: 2.4, ton: [1, 1, 1], desen: 0, kenar: 0xfff4e0 },   // yukarı V kanat: genlik kargadan düşük
  guvercin: { model: 'kus', donY: 0, n: 2, aci: 0.8, hz: 4.0, ton: [0.6, 0.58, 0.66], desen: 0, kenar: 0xd8dcff },
  atmaca: { model: 'atmaca', donY: -Math.PI / 2, n: 1, aci: 0.5, hz: 2.6, ton: [1, 1, 1], desen: 0, kenar: 0xffe6c0 },
};
// Tüy renkleri (bölüm 3.2): kırmızı ton yok
export const TUY_RENK = {
  karga: [[0.09, 0.09, 0.11], [0.16, 0.17, 0.2], [0.24, 0.25, 0.29]],
  saksagan: [[0.07, 0.08, 0.11], [0.9, 0.9, 0.92], [0.12, 0.14, 0.2]],
  marti: [[0.95, 0.95, 0.96], [0.72, 0.75, 0.8], [0.86, 0.87, 0.9]],
  guvercin: [[0.5, 0.52, 0.58], [0.38, 0.4, 0.46], [0.66, 0.68, 0.72]],
  atmaca: [[0.46, 0.42, 0.38], [0.36, 0.38, 0.42], [0.8, 0.76, 0.68]],
};

// Köşe ve parça yaması (kanatYama2'nin üstüne): karışık tüy (aKar), saksağan deseni, ton
function yama(U) {
  return sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute float aKar;\nuniform float uKarOlcek;\nvarying vec3 vYkP;\nvarying float vKar;\n' + sh.vertexShader.replace('#include <project_vertex>', `
{ vYkP = position; vKar = aKar;
  float yanK = uEksen < 0.5 ? position.x : position.z;
  float ddK = max(abs(yanK) - uGovde, 0.0);
  float hK = fract(sin(dot(floor(position * 9.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  float kenK = smoothstep(0.0, uGovde * 3.0, ddK) * 0.8 + 0.3 * step(0.0, position.y);
  transformed.y += (hK - 0.5) * aKar * uKarOlcek * kenK;
  transformed.xz += (vec2(fract(hK * 7.13), fract(hK * 3.71)) - 0.5) * aKar * uKarOlcek * 0.7 * kenK; }
#include <project_vertex>`);
    sh.fragmentShader = 'uniform float uDesen, uYari;\nuniform vec3 uTon;\nvarying vec3 vYkP;\nvarying float vKar;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{ float ax = abs(vYkP.x) / uYari;
  float govM = 1.0 - smoothstep(0.15, 0.22, ax);
  float karin = govM * (1.0 - smoothstep(-0.05, 0.03, vYkP.y)) * smoothstep(-0.3 * uYari, -0.12 * uYari, vYkP.z) * (1.0 - smoothstep(0.22 * uYari, 0.3 * uYari, vYkP.z));
  float omuz = smoothstep(0.2, 0.25, ax) * (1.0 - smoothstep(0.36, 0.42, ax)) * smoothstep(-0.12 * uYari, 0.0, vYkP.z);
  float uc = smoothstep(0.6, 0.66, ax) * (1.0 - smoothstep(0.88, 0.94, ax)) * smoothstep(-0.05 * uYari, 0.06 * uYari, vYkP.z);
  float beyaz = clamp(max(karin, max(omuz, uc * 0.9)), 0.0, 1.0);
  vec3 siyah = diffuseColor.rgb * 0.4 + vec3(0.0, 0.012, 0.035);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(siyah, vec3(0.9, 0.91, 0.93), beyaz), uDesen);
  diffuseColor.rgb *= uTon * (1.0 - 0.12 * vKar); }`);
  };
}

// S9 (B): sıradan karga karşılaşmaları yuka sürüsüyle uçar (boss.js Reis sürüsünün aynısı). Yalnız karga; saksağan, martı, rakip güvercin, atmaca değişmez.
// gösteri: oyuncunun önünde V düzeni; çember: oyuncuyu çevreleyen gevşek halka (eşit aralıklı yuvalar, ortak dönüş); geri: eski hedef. Yuvaya Arrive,
// komşularla (8 m) Separation / Alignment / Cohesion; kargalar arası sert alt sınır KY.min (iç içe geçme yok). Telgraf, dalış, kenetlenme, kaçış eski kodla.
// yuka kendi hesabını yapar (Math.random kullanan Wander yok); savaşın tohumlu R akışına ve ortak rnd'ye dokunmaz. Oyunda açık; ?test=1 iken yalnız &s9=1 (DENGE.savas.kargaYuka).
const KY = { min: 1.6, komsu: 8, olc: { min: 1e9, n: 0 } };
const KYA = new WeakMap();
const kyArac = e => { let v = KYA.get(e); if (v) return v;
  v = new Vehicle(); v.maxForce = 28;     // eski 'git' tepkisine yakın: savrulan karga halkaya yavaş döner
  v.mass = 1; v.updateOrientation = true;
  v.ar = new ArriveBehavior(undefined, 1.4, 0.3); v.ay = new SeparationBehavior(); v.hz = new AlignmentBehavior(); v.bt = new CohesionBehavior();
  v.ar.weight = 1; v.ay.weight = 12; v.hz.weight = 0.6; v.bt.weight = 0.2; for (const b of [v.ar, v.ay, v.hz, v.bt]) v.steering.add(b);
  KYA.set(e, v); return v; };
const kySurude = e => e.tip === 'karga' && !['gitti', 'kac', 'kenet', 'bastir', 'yerde', 'dalis'].includes(e.d);
function kyAdim(e, hedef, vmax, dt) {
  if (!(dt > 0)) return;
  const v = kyArac(e); v.maxSpeed = vmax; v.position.set(e.poz.x, e.poz.y, e.poz.z); v.velocity.set(e.v.x, e.v.y, e.v.z); v.ar.target.set(hedef.x, hedef.y, hedef.z);
  v.neighbors.length = 0;
  for (const o of e.alan.dusman) if (o !== e && kySurude(o) && o.poz.distanceTo(e.poz) < KY.komsu) { const w = kyArac(o); w.position.set(o.poz.x, o.poz.y, o.poz.z); v.neighbors.push(w); }
  v.update(dt); e.v.set(v.velocity.x, v.velocity.y, v.velocity.z);     // konumu cevre() ilerletir (tek hareket)
}
// o an dövüşülen (kilitli) karga eski düello hareketinde kalır: vuruş menzili, kalkan ve savaş temposu S4/S8 ile aynı; sürünün geri kalanı yuka ile düzen tutar
const kyAcik = (S, e) => e.tip === 'karga' && DENGE.savas.kargaYuka && S.kilit !== e;
const kyYuva = e => { const L = e.alan.dusman.filter(o => o.tip === 'karga' && !['gitti', 'kac'].includes(o.d)); const i = Math.max(0, L.indexOf(e)); return [i, Math.max(1, L.length)]; };

let C = null;
export const Dusman = {
  gor: {}, yukleniyor: {}, kaynak: {},
  kur(ctx, kaynak) {
    C = ctx; this.kaynak = { ...kaynak }; this.gor = {}; this.yukleniyor = {};
    for (const t of ['karga', 'saksagan', 'guvercin']) this.gorunumKur(t);
  },
  // tip görünümü: tek InstancedMesh; kaynak model yoksa (martı, atmaca) yüklenince kurulur
  gorunumKur(tip) {
    const G = GOR[tip], k = this.kaynak[G.model]; if (!k || this.gor[tip]) return !!this.gor[tip];
    const acik = T()[tip].acik, sg = suruGeometri(k, { donY: G.donY, acik }); if (!sg) return false;
    sg.geo.setAttribute('aKar', new THREE.InstancedBufferAttribute(new Float32Array(G.n), 1).setUsage(THREE.DynamicDrawUsage));
    const U = { uKarOlcek: { value: acik * 0.07 }, uDesen: { value: G.desen }, uYari: { value: acik / 2 }, uTon: { value: new THREE.Vector3(...G.ton) } };
    const s = new Suru(C.d.S, sg.geo, sg.mat, G.n, { hz: G.hz, aci: G.aci, gecik: 0.8, kenar: G.kenar, kenarGuc: 0.3, ek: yama(U), ekAnahtar: 'dus' + tip });
    s.olc = new Float32Array(G.n).fill(1); s.im.visible = false; s.im.name = 'dusman_' + tip; s.aKar = sg.geo.getAttribute('aKar'); s.U2 = U; s.hz0 = G.hz;
    for (let i = 0; i < G.n; i++) s.gor[i] = 0;
    this.gor[tip] = s; C.olay('dusman_gorunum', { tip, ucgen: (sg.geo.index ? sg.geo.index.count : sg.geo.attributes.position.count) / 3 });
    return true;
  },
  hazir(tip) { return !!this.gor[tip]; },
  // martı ve atmaca: yalnız alana yaklaşınca yüklenir (telefonda LOD)
  yukle(tip) {
    const G = GOR[tip]; if (this.gor[tip] || this.yukleniyor[tip]) return this.yukleniyor[tip] || Promise.resolve(true);
    const yol = `model/v3/savas/${G.model}${C.TEL && C.varMi(`model/v3/savas/${G.model}_lod.glb`) ? '_lod' : ''}.glb`;
    C.olay('dusman_yukle', { tip, yol });
    this.yukleniyor[tip] = C.glbYukle(yol).then(m => { if (m) { this.kaynak[G.model] = m; this.gorunumKur(tip); } this.yukleniyor[tip] = null; return !!m; });
    return this.yukleniyor[tip];
  },
  // ---------------- düşman nesnesi ----------------
  yeni(A, k, toplam) {
    const t = T()[A.tip], m = V3(...A.merkez), a = k * 2.4 + 0.5;
    return { id: A.id + '_' + k, tip: A.tip, alan: A, slot: k, poz: m.clone().add(V3(Math.cos(a) * 4, k * 1.2, Math.sin(a) * 4)), v: V3(), yon: V3(0, 0, 1),
      ces: A.tip === 'atmaca' ? t.korku : t.cesaret, cesMax: A.tip === 'atmaca' ? t.korku : t.cesaret,
      d: 'tunek', t: 0, faz: a, yat: 0, kapa: 0, olc: 1, bas: 0, flinch: 0, kacBas: null, egitim: !!A.egitim, calinan: 0, saldiri: 'itme', gostGordu: false, kar: 0, n: toplam };
  },
  // ---------------- yapay zekâ ----------------
  guncelle(S, e, dt, p) {
    const K = T()[e.tip], O = C.O, A = e.alan, m = V3(...A.merkez); e.t += dt; e.flinch = Math.max(0, e.flinch - dt);
    const hedefYon = V3().subVectors(p.poz, e.poz); const L = hedefYon.length(); hedefYon.normalize();
    const git = (hedef, hiz, k = 3) => { const ist = V3().subVectors(hedef, e.poz); const l = ist.length(); ist.setLength(Math.min(hiz, l * 2.2)); e.v.lerp(ist, 1 - Math.exp(-dt * k)); };
    e.kapa = 0; e.olc += (1 - e.olc) * (1 - Math.exp(-dt * 6)); e.bas = 0;
    if (e.tip === 'atmaca') return this.atmaca(S, e, dt, p, K, m, hedefYon, L, git);
    switch (e.d) {
      case 'tunek': {        // alan çevresinde süzülür
        e.faz += dt * 0.5; git(V3(m.x + Math.cos(e.faz + e.slot * 2) * 5, m.y + Math.sin(O.t * 0.8 + e.slot) * 0.8, m.z + Math.sin(e.faz + e.slot * 2) * 5), 5, 2);
        e.yon.copy(e.v).setY(0); break; }
      case 'gosteri': this.gosteri(S, e, dt, p, K, hedefYon, git); break;
      case 'cember': {
        if (e.flinch > 0 || (S.hamle && !S.hamle.bitti && S.hamle.e === e)) { e.v.multiplyScalar(Math.exp(-dt * 9)); e.yon.copy(hedefYon).setY(0); break; }   // tokat yiyen kuş sendeler
        e.faz += dt * (0.55 + e.slot * 0.12) * (e.slot % 2 ? -1 : 1) * (e.tip === 'saksagan' ? 1.5 : 1);
        const r = K.cember + e.slot * 1.5, yalpa = e.tip === 'saksagan' ? Math.sin(e.t * 3.1 + e.slot) * 2.2 : 0;   // saksağan: çevik yön değiştirme
        const hedef = V3(p.poz.x + Math.cos(e.faz) * (r + yalpa), p.poz.y + 1.6 + e.slot * 0.6, p.poz.z + Math.sin(e.faz) * (r + yalpa));
        if (kyAcik(S, e)) kyAdim(e, hedef, K.hiz, dt);     // S9: aynı gevşek halka yuvası (yarıçap, dönüş aynı), yuka ile: komşudan ayrılır, hizalanır, iç içe geçmez
        else git(hedef, K.hiz, 3);
        e.yon.copy(hedefYon).setY(0).lerp(e.v.clone().setY(0).normalize(), 0.3);
        if (A.saldiran === null || !['telgraf', 'dalis'].includes(A.saldiran?.d)) S.saldiriSec(A);
        break; }
      case 'telgraf': {      // durur, yükselir, kanatlar tam açık, baş geri (martı kuyruk çekmesinde oyuncunun arkasına geçer)
        if (e.tip === 'marti' && e.saldiri === 'cek') { const arka = V3().copy(p.poz).addScaledVector(V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)), -5).add(V3(0, 1.2, 0)); git(arka, K.hiz * 1.4, 5); }
        else git(V3().copy(e.poz).add(V3(0, 1.2, 0)).addScaledVector(hedefYon, -0.8), 4, 5);
        e.yon.copy(hedefYon).setY(0); e.bas = -0.35; e.olc = 1.12;
        if (e.t >= K.telgraf) { e.d = 'dalis'; e.t = 0; e.dalisT = O.t; e.hedef = V3().copy(p.poz).addScaledVector(V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)), p.hiz * 0.3); e.vurdu = false; C.Ses.cal('kanat', 0.5);
          S.kenetDene(e, 'dusman'); }
        break; }
      case 'dalis': {
        const ist = V3().subVectors(e.hedef, e.poz); if (ist.length() > 0.5) e.v.copy(ist.normalize().multiplyScalar(K.saldiriHiz)); e.yon.copy(e.v); e.kapa = 0.75; e.bas = 0.3;
        if (!e.vurdu && e.poz.distanceTo(p.poz) < K.vurusR) { e.vurdu = true; this.vurus(S, e, p, K); }
        if ((e.t >= K.saldiriSure || e.vurdu) && e.d === 'dalis') { e.d = e.tip === 'saksagan' && e.caldi ? 'kacis_kisa' : 'geri'; e.t = 0; e.caldi = false; }
        break; }
      case 'kacis_kisa': {   // saksağan çaldığı ışıkla zikzak yaparak 20 m kaçar, sonra döner (kovala, gagayla geri al)
        const kac = V3().subVectors(e.poz, p.poz).setY(0).normalize(), yan = V3(-kac.z, 0, kac.x).multiplyScalar(Math.sin(e.t * 6) * 0.9);
        git(V3().copy(e.poz).add(kac.add(yan).multiplyScalar(8)).add(V3(0, 0.6, 0)), K.hiz * 1.1, 4); e.yon.copy(e.v).setY(0); e.yat = Math.sin(e.t * 6) * 0.5;
        if (e.t >= K.kacSure || L > 26) { e.d = 'cember'; e.t = 0; e.yat = 0; if (A.saldiran === e) A.saldiran = null; }
        break; }
      case 'geri': {
        const gh = V3().copy(e.poz).addScaledVector(hedefYon, -6).add(V3(0, 3, 0));
        if (kyAcik(S, e)) kyAdim(e, gh, K.hiz, dt); else git(gh, K.hiz, 3);
        e.yon.copy(hedefYon).setY(0);
        if (e.t >= 0.8) { e.d = 'cember'; e.t = 0; if (A.saldiran === e) A.saldiran = null; }
        break; }
      case 'savrul': {       // ağır vuruşla savrulma
        e.v.multiplyScalar(Math.exp(-dt * 3.2)); e.yat += dt * 9 * (e.slot % 2 ? -1 : 1); e.kapa = 0.6;
        if (e.t >= 0.45) { e.d = 'cember'; e.t = 0; e.yat = 0; }
        break; }
      case 'yerde': {        // kenetlenme ya da pikeden sonra yerde/su yüzünde çırpınır: gagayla bastırılabilir
        const y0 = Math.max(C.zemin(e.poz.x, e.poz.z), C.yukseklik(e.poz.x, e.poz.z) < 0 ? 0 : -9) + 0.55;
        e.v.set(0, 0, 0); e.poz.y += (y0 - e.poz.y) * (1 - Math.exp(-dt * 8)); e.kapa = 0.2 + 0.4 * Math.abs(Math.sin(e.t * 13)); e.yat = Math.sin(e.t * 9) * 0.5; e.bas = 0.3;
        if (e.t >= DENGE.savas.bastir.yerde && !(S.bastir && S.bastir.e === e)) { e.d = 'geri'; e.t = 0; e.v.set(0, 6, 0); }
        break; }
      case 'kenet': case 'bastir': break;                // savas.js sürer
      case 'kac': this.kac(S, e, dt, p, K); break;
      case 'sabit': e.v.multiplyScalar(Math.exp(-dt * 6)); break;     // test: yerinde asılı (ölçüm için)
      case 'gitti': e.gittiT = (e.gittiT || 0) + dt; e.v.set(0, 0, 0); break;
    }
    this.cevre(e, dt, L, hedefYon);
  },
  cevre(e, dt, L, hedefYon) {
    const yer = C.zemin(e.poz.x, e.poz.z) + (e.d === 'yerde' || e.d === 'bastir' ? 0.4 : 1.4);
    if (e.poz.y < yer && e.d !== 'gitti') { e.poz.y = yer; e.v.y = Math.max(0, e.v.y); }
    if (e.d !== 'gitti' && e.d !== 'kenet' && e.d !== 'bastir') e.poz.addScaledVector(e.v, dt);
    if (e.kalkan > C.O.t && e.d === 'cember') { e.kapa = Math.max(e.kapa, 0.85); e.bas = -0.25; }     // S4: kanat kalkanı (kanatlar göğsün önünde kapalı)
    if (!['dalis', 'kac', 'kenet', 'bastir', 'yerde', 'takip', 'gitti'].includes(e.d) && L < 2.2) e.poz.addScaledVector(hedefYon, -(2.2 - L));
    e.kar += ((e.d === 'kac' ? 1 : Math.min(1, Math.max(0, 1 - e.ces / e.cesMax))) - e.kar) * (1 - Math.exp(-dt * 4));       // karışık tüy: cesaret düştükçe
  },
  // gösteri fazı: tipine özgü (bölüm 3.1). Oyuncu KANAT'ı basılı tutarsa kendi gösterisi (savas.js gosteriOyuncu)
  gosteri(S, e, dt, p, K, hedefYon, git) {
    const O = C.O, A = e.alan, ritim = (a) => Math.floor(e.t / a) !== Math.floor((e.t - dt) / a);
    const hedef = V3().copy(p.poz).addScaledVector(hedefYon, -(e.tip === 'marti' ? 10 : 8.5)).add(V3(Math.cos(e.faz) * 2, 1.5, Math.sin(e.faz) * 2));
    if (kyAcik(S, e)) {     // S9: V düzeni oyuncunun önünde (uç karga en yakın, kanatlar geride ve yanda)
      const [i, n] = kyYuva(e), sat = (i + 1) >> 1, yanY = V3(-hedefYon.z, 0, hedefYon.x).normalize();
      hedef.copy(p.poz).addScaledVector(hedefYon, -(8.5 + sat * 2.6)).addScaledVector(yanY, (i % 2 ? 1 : -1) * sat * 3.2).add(V3(0, 1.5 + sat * 0.6, 0)); void n;
      kyAdim(e, hedef, 9, dt);
    } else git(hedef, 8, 2);
    e.yon.copy(hedefYon).setY(0);
    if (e.tip === 'karga') { e.olc = 1 + 0.14 * Math.max(0, Math.sin(e.t * 7)); e.bas = 0.35 * Math.sin(e.t * 9); e.kapa = 0.25 + 0.25 * Math.sin(e.t * 5); if (ritim(0.8)) C.Ses.gak(0.35, 0.9 + e.slot * 0.08, 1); }
    else if (e.tip === 'saksagan') { e.yat = 0.25 * Math.sin(e.t * 16); e.bas = 0.2 * Math.sin(e.t * 11); e.kapa = 0.5; e.olc = 1.05; if (ritim(0.12) && Math.sin(e.t * 2.2) > 0) C.Ses.tik(0.35); }   // kuyruk sallama, takırtı
    else if (e.tip === 'marti') { e.kapa = 0; e.bas = -0.45 + 0.25 * Math.sin(e.t * 2); e.olc = 1.08; if (ritim(1.1)) C.Ses.gak(0.4, 1.6, 2); }               // uzun çağrı, kanat açma
    else if (e.tip === 'guvercin') {                    // kabarma, boyun şişirme, eğilip dönme, kuyruk sürtme, kuğurdama
      e.olc = 1 + 0.17 * Math.max(0, Math.sin(e.t * 4.2)); e.bas = 0.45 * Math.max(0, Math.sin(e.t * 4.2 + 1.2)); e.kapa = 0.55 + 0.3 * Math.sin(e.t * 8);
      const don = e.t * 3.2; e.yon.set(Math.sin(don), 0, Math.cos(don)); e.yat = 0.2 * Math.sin(e.t * 4.2);
      if (ritim(0.9)) C.Ses.kugur(0.4, 0.92 + e.slot * 0.05); }
    if (S.gostOyuncu > 0 && e.tip === 'saksagan' && S.gostOyuncu >= DENGE.savas.gosteri.tam && !e.gostGordu) {   // saksağan gösteride kaçabilir
      e.gostGordu = true; e.ces = 0; C.olay('gosteri_kacti', { id: e.id }); S.kacir(e, null, 'gosteri'); return; }   // S4: kaçış yalnız cesaret sıfırda
    // gösteri yarışı: oyuncu kendi gösterisini yaparken rakip de gösteriyi sürdürür (en çok 4,5 sn)
    if (S.kanatBasili && e.t < 4.5) A.sonraki = Math.max(A.sonraki, O.t + 0.3);
    if (O.t >= A.sonraki - 0.05 || e.t > Math.max(K.gosteri[1], S.kanatBasili ? 4.5 : 0)) { e.d = 'cember'; e.t = 0; e.yat = 0; }
  },
  vurus(S, e, p, K) {
    const O = C.O;
    if (e.tip === 'marti' && e.saldiri === 'cek') {      // kuyruktan çekme: 1 sn hız -%60
      if (S.oyuncuyaVurus(e, 6, { cek: true })) { S.cekBit = O.t + K.cekSure; C.olay('kuyruk_cekti', { id: e.id }); }
    } else if (S.oyuncuyaVurus(e, K.kayip, e.tip === 'marti' ? { itme: K.itme } : null) && e.tip === 'saksagan') {   // saksağan: cebinden ışık çalar ve kaçar
      const n = C.Gelisim.cepKaybet(K.calar); e.calinan += n; e.caldi = true; C.olay('isik_calindi', { id: e.id, n }); C.Ses.tik(0.7); C.Ses.gak(0.4, 1.6, 2);
      if (!S.ilkCalma) { S.ilkCalma = true; C.svIpucu('sv_k6'); }
    }
    if (e.tip === 'marti') e.saldiri = e.saldiri === 'itme' ? 'cek' : 'itme';
  },
  kac(S, e, dt, p, K) {    // dengesini kaybeder, düzensiz kanatla, dağınık tüyle uzaklaşır (ölüm yok)
    const yon = V3().subVectors(e.poz, p.poz).setY(0).normalize(), vy = e.t < 0.9 ? -2.2 : 2.6, hiz = e.tip === 'atmaca' ? 20 : 14;
    e.v.lerp(yon.multiplyScalar(hiz * Math.min(1, 0.4 + e.t)).setY(e.tip === 'atmaca' ? 5 : vy), 1 - Math.exp(-dt * 2.5));
    e.yon.copy(e.v).setY(0);
    if (e.tip === 'atmaca') { e.yat = Math.sin(e.t * 2) * 0.2; e.kapa = 0.2; }
    else { e.yat = Math.sin(e.t * 9.5) * 0.65 + Math.sin(e.t * 23) * 0.15; e.kapa = 0.5 + 0.5 * Math.sin(e.t * 17) * Math.sin(e.t * 6.3); }
    if (e.tip !== 'atmaca' && Math.floor(e.t / 0.22) !== Math.floor((e.t - dt) / 0.22) && e.t < 2.4) S.tuyBulut(e.poz, 2, TUY_RENK[e.tip], 0.4);
    const kUz = Math.hypot(e.poz.x - e.kacBas.x, e.poz.z - e.kacBas.z);
    if (kUz >= DENGE.savas.karga.kacUzak) { e.d = 'gitti'; e.gittiT = 0; C.olay('dusman_kacti', { id: e.id, tip: e.tip, uzak: +kUz.toFixed(1), poz: e.poz.toArray().map(x => +x.toFixed(1)) }); }
  },
  // atmaca: gölgesi geçer (sürü sıkışır), kuyruğa takılır (dayanıklılık -10/sn). Vurulmaz; kasırga ya da sürüyle sıkı dönüş korkutur.
  atmaca(S, e, dt, p, K, m, hedefYon, L, git) {
    const O = C.O, fw = V3(Math.sin(p.yaw), 0, Math.cos(p.yaw));
    switch (e.d) {
      case 'tunek': { e.faz += dt * 0.3; git(V3(m.x + Math.cos(e.faz) * 14, m.y + 14, m.z + Math.sin(e.faz) * 14), 9, 2); e.yon.copy(e.v).setY(0); e.kapa = 0.1; break; }
      case 'gecis': {        // yukarıdan oyuncunun üstünden geçer: gölgesi kuşun üstünden kayar
        if (e.t < dt * 1.5) { e.gecBas = V3().copy(p.poz).addScaledVector(fw, 22).add(V3(0, 9, 0)); e.poz.copy(e.gecBas); C.olay('atmaca_golge', { id: e.id }); C.Ses.islik(0.8, 0.22); S.suruSikis = O.t + 2.5; }
        const u = Math.min(1, e.t / K.gecis), h = V3().copy(p.poz).addScaledVector(fw, 22 - 44 * u).add(V3(0, 4 + 5 * Math.abs(1 - 2 * u), 0));
        e.poz.lerp(h, 1 - Math.exp(-dt * 6)); e.v.set(0, 0, 0); e.yon.copy(fw).negate(); e.kapa = 0.35;     // yukarıdan karşıdan geçer (oyuncu hızından bağımsız)
        if (e.t >= K.gecis) { e.t = 0; if (C.O.ankaraVar) { e.d = 'takip'; C.olay('atmaca_takip', { id: e.id }); if (!S.ilkAtmaca) { S.ilkAtmaca = true; S.tipIpucu('atmaca'); } } else { e.d = 'tunek'; e.alan.d = 'hazir'; e.alan.atmacaBekle = O.t + 12; C.olay('atmaca_gecti', { id: e.id }); } }
        break; }
      case 'takip': {        // kuyruğa takılır
        // kuyruğun hemen üstünde ve yanında: kameranın görüş çizgisine girmez, kuşla birlikte kadrajda okunur
        const yanV = V3(fw.z, 0, -fw.x), arka = V3().copy(p.poz).addScaledVector(fw, -K.takip * 0.55).addScaledVector(yanV, 1.6 * Math.sin(e.t * 1.7)).add(V3(0, 2.6 + 0.4 * Math.sin(e.t * 2.3), 0));
        e.poz.lerp(arka, 1 - Math.exp(-dt * 20)); e.v.set(0, 0, 0); e.yon.copy(hedefYon).setY(0); e.kapa = 0.15 + 0.15 * Math.sin(e.t * 7);     // atmaca güvercinden hızlı: kuyruktan kopmaz
        if (L < 6 && !(p.sersem > O.t) && !p.konma) { S.dayan = Math.max(0, S.dayan - K.kayipSn * dt); S.sonVurus = O.t;
          if (Math.floor(e.t / 0.5) !== Math.floor((e.t - dt) / 0.5)) { C.olay('atmaca_tutunuyor', { dayan: +S.dayan.toFixed(1) }); C.Ses.tik(0.3); }
          if (S.dayan <= 0) { C.olay('dayan_bitti', { neden: 'atmaca' }); C.sersemle(DENGE.savas.sersem[0], DENGE.savas.sersem[1]); S.dayan = DENGE.savas.dayan.sersemDonus; e.d = 'donus'; e.t = -1.5; } }
        break; }
      case 'donus': {        // sıkı dönüşte ıskalayıp öne kayar, sonra yeniden takılır
        git(V3().copy(e.poz).add(e.v.clone().setY(0).setLength(6)).add(V3(0, 1.5, 0)), K.hiz, 2); e.yon.copy(e.v).setY(0); e.kapa = 0.3;
        if (e.t >= K.donusSure) { e.d = 'takip'; e.t = 0; }
        break; }
      case 'kac': this.kac(S, e, dt, p, K); break;
      case 'sabit': e.v.multiplyScalar(Math.exp(-dt * 6)); break;
      case 'gitti': e.gittiT = (e.gittiT || 0) + dt; e.v.set(0, 0, 0); break;
    }
    this.cevre(e, dt, L, hedefYon);
  },
  // S9: kargalar arası sert alt sınır (savas.js her kare, tüm düşmanlar güncellendikten sonra). Kenet/bastır/yerde konumu savaşta: yalnız serbest olan itilir.
  kargaSert(liste) {
    if (!DENGE.savas.kargaYuka) return;
    const L = liste.filter(e => e.tip === 'karga' && e.d !== 'gitti'), M = KY.min, kilitli = e => ['kenet', 'bastir', 'yerde'].includes(e.d); let en = 1e9;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j], d = V3().subVectors(a.poz, b.poz); let l = d.length();
      if (l < M) { const wa = kilitli(a) ? 0 : 1, wb = kilitli(b) ? 0 : 1; if (wa + wb) { if (l < 1e-3) { d.set(1, 0, 0); l = 1e-3; } const k = (M - l) / (wa + wb) / l; a.poz.addScaledVector(d, k * wa); b.poz.addScaledVector(d, -k * wb); l = M; } }
      en = Math.min(en, l); }
    if (en < 1e9) { KY.olc.min = Math.min(KY.olc.min, en); KY.olc.n++; }
  },
  kargaYukaOlc() { return { acik: !!DENGE.savas.kargaYuka, min: KY.olc.min < 1e9 ? +KY.olc.min.toFixed(2) : null, n: KY.olc.n }; },
  kargaYukaSifirla() { KY.olc = { min: 1e9, n: 0 }; },
  // ---------------- çizim: tip başına tek örnekli çizim ----------------
  ciz(liste, dt) {
    const say = {};
    for (const tip of Object.keys(this.gor)) { const s = this.gor[tip]; for (let i = 0; i < s.n; i++) s.gor[i] = 0; say[tip] = 0; }
    let kac = {};
    for (const e of liste) {
      const s = this.gor[e.tip]; if (!s || e.d === 'gitti') continue;
      const i = say[e.tip]++; if (i >= s.n) continue; e.cizSlot = i;
      s.gor[i] = 1; s.poz[i].copy(e.poz); s.hiz[i].copy(e.yon.lengthSq() > 1e-4 ? e.yon : V3(0, 0, 1)).normalize(); if (e.bas) s.hiz[i].y -= e.bas;
      s.yat[i] = e.yat + (e.flinch > 0 ? Math.sin(e.flinch * 40) * 0.3 : 0); s.kapa[i] = Math.max(0, Math.min(1, e.kapa)); s.olc[i] = e.olc; s.aKar.array[i] = Math.min(1, e.kar);
      if (e.d === 'kac' && e.tip !== 'atmaca') kac[e.tip] = 1;
    }
    for (const tip of Object.keys(this.gor)) {
      const s = this.gor[tip], g = say[tip] > 0; s.im.visible = g; s.hz = kac[tip] ? s.hz0 * 1.45 : s.hz0;
      if (g) { s.guncelle(dt); s.aKar.needsUpdate = true; }
    }
  },
  gizle(v) { for (const s of Object.values(this.gor)) s.im.visible = v && s.im.visible; },
  cizimVar() { return Object.fromEntries(Object.entries(this.gor).map(([k, s]) => [k, s.im.visible])); },
};
