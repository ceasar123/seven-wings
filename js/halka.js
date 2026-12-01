// Yedi Kanat JAM v3 · Rüzgâr Yolu (tema SHIFT, orta bölüm temposu). Ana rotanın iki uzun uçuş bacağında zamanlı halka zinciri.
// Kural: halkalar sırayla geçilir; her halkanın rengi bir kuşu ister (mavi-beyaz Adana, amber Ankara). O kuşla geçersen rüzgâr itişi iki kat ve
// halka "doğru kuş" sayılır; başka kuşla da geçilir ama itiş küçük. İlk halkadan sonra sıradakine süre içinde ulaşılmazsa zincir kopar ve
// baştan denenir (ceza yok, ölüm yok). Zincir tamamlanınca yıldız; her halkada doğru kuş varsa ikinci yıldız. Zorluk eğrisi: ikinci yol daha kısa süreli.
// Çizim: tek InstancedMesh (1 çağrı, ~4 bin üçgen), yalnız yakındayken görünür. Kan ve ölüm yok; ışık huzmesi yok.
import * as THREE from 'three';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const RENK = { adana: new THREE.Color(0.22, 0.58, 1.0), ankara: new THREE.Color(1.0, 0.5, 0.1) };
const R = 3.4, GECIS_R = 6.8, MIK_R = 24;
let C = null;

export const Halka = {
  acik: false, yollar: [], aktifYol: -1, mesh: null, hud: null, ipucuT: -99,
  kur(ctx, acik, YOLLAR) {
    C = ctx; this.acik = !!acik; if (!this.acik || !YOLLAR || !YOLLAR.length) { this.acik = false; return; }
    this.yollar = YOLLAR.map((y, yi) => ({ id: y.id, sure: y.sure, kosul: y.kosul || null, sure0: y.sure, halkalar: y.n.map(([x, yy, z, kus]) => ({ c: V3(x, yy, z), kus, n: V3(0, 0, 1) })), k: 0, sonT: 0, dogru: 0, bitti: false, usta: false, deneme: 0, yi }));
    for (const y of this.yollar) y.halkalar.forEach((h, i, a) => { const o = a[Math.max(0, i - 1)].c, s = a[Math.min(a.length - 1, i + 1)].c; h.n.subVectors(s, o).normalize(); if (!isFinite(h.n.x) || h.n.lengthSq() < 0.5) h.n.set(0, 0, 1); });
    const N = this.yollar.reduce((s, y) => s + y.halkalar.length, 0);
    const geo = new THREE.TorusGeometry(R, 0.28, 6, 28);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.92, depthWrite: false, fog: false }), N);
    this.mesh.name = 'JAM3:ruzgar_yolu'; this.mesh.renderOrder = 6; this.mesh.frustumCulled = false; this.mesh.visible = false;
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3);
    ctx.d.S.add(this.mesh); this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._s = V3(); this._c = new THREE.Color();
    // HUD: sağ üstte, ışık sayacının altında
    const el = document.createElement('div'); el.id = 'halka_hud'; el.innerHTML = '<i></i><span></span>'; document.getElementById('hud').append(el); this.hud = el;
    this.yaz();
  },
  // her uçuş karesi
  guncelle(dt, p, engel = false) {
    if (!this.acik || !C) return;
    const O = C.O, t = O.t, ak = C.aktifAd();
    let yakin = null, yakU = 1e9;
    for (const y of this.yollar) { if (y.bitti || (y.kosul && !y.kosul())) continue; const h = y.halkalar[y.k]; const u = h.c.distanceTo(p.poz); if (u < yakU) { yakU = u; yakin = y; } }
    // zaman aşımı: zincir kopar (ilk halkadan yeniden)
    for (const y of this.yollar) { if (!y.bitti && y.k > 0 && (engel || p.konma)) y.sonT += dt; if (!y.bitti && y.k > 0 && t - y.sonT > y.sure) this.kop(y); }     // savaş/boss/konma sırasında süre durur
    this.aktifYol = yakin && (yakU < 140 || yakin.k > 0) ? yakin.yi : -1;
    const y = this.aktifYol >= 0 ? this.yollar[this.aktifYol] : null;
    if (y) {
      const h = y.halkalar[y.k], u = h.c.distanceTo(p.poz);
      if (y.k === 0 && u < 70 && t - this.ipucuT > 40 && !p.konma && !engel) { this.ipucuT = t; C.ipucu('hk_ip'); C.olay('halka_gordu', { yol: y.id }); }
      // yumuşak mıknatıs: rüzgâr yolu kuşu halkanın merkezine çeker (dalış ve konma dışında)
      if (u < MIK_R && u > 0.5 && !p.dalis && !p.konma && !engel) { const a = Math.min(1, dt * 1.6 * (1.25 - u / MIK_R)); p.poz.x += (h.c.x - p.poz.x) * a * 0.55; p.poz.y += (h.c.y - p.poz.y) * a * 0.7; p.poz.z += (h.c.z - p.poz.z) * a * 0.55; }
      if (u < GECIS_R) this.gec(y, h, ak, p);
      else if (y.k === 0 && y.halkalar[1] && y.halkalar[1].c.distanceTo(p.poz) < GECIS_R) { y.k = 1; y.dogru = 0; y.deneme++; this.gec(y, y.halkalar[1], ak, p); }
    }
    this.ciz(t, p);
    if (Math.floor(t * 4) !== this._hudT) { this._hudT = Math.floor(t * 4); this.yaz(); }
  },
  gec(y, h, ak, p) {
    const O = C.O, dogru = ak === h.kus, k = y.k;
    if (k === 0) { y.dogru = 0; y.deneme++; }
    y.k++; y.sonT = O.t; if (dogru) y.dogru++;
    // itiş: doğru kuşla iki kat (hız ve kısa yükseliş)
    p.hiz = Math.max(p.hiz, Math.min(34, p.hiz + (dogru ? 7 : 3))); if (h.kus === 'ankara' && dogru) p.vy = Math.max(p.vy, 3.5);
    C.Gelisim.kazan(dogru ? 6 : 3); C.Ses.halka && C.Ses.halka(k + (dogru ? 1 : 0));
    for (let i = 0; i < (dogru ? 40 : 18); i++) { const a = Math.random() * 6.283, c = RENK[h.kus]; C.PI.ekle({ x: h.c.clone().add(V3(Math.cos(a) * R, Math.sin(a) * R, 0).applyQuaternion(this._q.setFromUnitVectors(V3(0, 0, 1), h.n))), v: h.n.clone().multiplyScalar(-4).add(V3((Math.random() - 0.5) * 2, Math.random() * 2, (Math.random() - 0.5) * 2)), omur: 0.8 + Math.random() * 0.5, boy: 0.16, alfa: 0.9, renk: [c.r, c.g, c.b], surt: 1.4 }); }
    C.olay('halka', { yol: y.id, k: y.k, n: y.halkalar.length, kus: ak, ister: h.kus, dogru });
    if (this.hud) { this.hud.classList.remove('parla'); void this.hud.offsetWidth; this.hud.classList.add('parla'); this.hud.classList.toggle('dogru', dogru); }
    if (y.k >= y.halkalar.length) {
      y.bitti = true; y.usta = y.dogru === y.halkalar.length; C.yildiz('halka_' + y.id); if (y.usta) C.yildiz('halka_' + y.id + '_usta');
      C.olay('halka_tamam', { yol: y.id, dogru: y.dogru, n: y.halkalar.length, deneme: y.deneme });
      C.basari(y.usta ? 'hk_usta' : 'hk_tamam', 'hk_ad'); C.Muzik.stinger && C.Muzik.stinger('tuy_bulundu'); C.Ses.yildiz && C.Ses.yildiz(y.usta ? 2 : 1); C.Gelisim.kazan(y.usta ? 30 : 15);
    }
    this.yaz();
  },
  kop(y) {
    C.olay('halka_koptu', { yol: y.id, k: y.k }); y.k = Math.max(0, y.k - 2); y.dogru = Math.min(y.dogru, y.k); y.sonT = C.O.t + 4; y.kop = (y.kop || 0) + 1; y.sure = Math.min(y.sure0 + 6, y.sure + 2);     // JAM v3: iki halka geri (baştan değil), 4 sn ek pay, her kopuşta süre +2 sn
    C.ipucu('hk_koptu', 4.5); C.Ses.dagildi && C.Ses.dagildi(); this.yaz();
  },
  ciz(t, p) {
    let i = 0, gor = false; const m = this._m, q = this._q, s = this._s, c = this._c;
    for (const y of this.yollar) {
      const yak = !y.bitti && !(y.kosul && !y.kosul()) && y.halkalar.some(h => h.c.distanceTo(p.poz) < 230);
      y.halkalar.forEach((h, j) => {
        const sira = !y.bitti && j === y.k, gecti = y.bitti || j < y.k;
        const nb = sira ? 1 + 0.14 * Math.sin(t * 6) : 1, sc = yak ? (gecti ? 0.001 : nb) : 0.001;
        q.setFromUnitVectors(V3(0, 0, 1), h.n); s.set(sc, sc, sc); m.compose(h.c, q, s); this.mesh.setMatrixAt(i, m);
        c.copy(RENK[h.kus]).multiplyScalar(sira ? 1.0 : 0.55); this.mesh.setColorAt(i, c); i++;
        if (yak && !gecti) gor = true;
      });
    }
    this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true; this.mesh.visible = gor;
  },
  yaz() {
    if (!this.hud || !C) return; const y = this.aktifYol >= 0 ? this.yollar[this.aktifYol] : null;
    const goster = !!y && !y.bitti; this.hud.classList.toggle('acik', goster); if (!goster) return;
    const h = y.halkalar[y.k], kal = y.k > 0 ? Math.max(0, Math.ceil(y.sure - (C.O.t - y.sonT))) : null;
    this.hud.dataset.kus = h.kus; this.hud.querySelector('i').style.background = '#' + RENK[h.kus].getHexString();
    this.hud.querySelector('span').textContent = `${C.M('hk_ad')} ${y.k}/${y.halkalar.length} · ${C.M(h.kus)}` + (kal !== null ? ` · ${kal} ${C.M('bt_sn')}` : '');
    this.hud.classList.toggle('acil', kal !== null && kal <= 3);
  },
  bilgi() {
    const y = this.aktifYol >= 0 ? this.yollar[this.aktifYol] : null, p = C && C.O.p.poz;
    return { acik: this.acik, aktif: y ? y.id : null, k: y ? y.k : null, ister: y && !y.bitti ? y.halkalar[y.k].kus : null, poz: y && !y.bitti ? y.halkalar[y.k].c.toArray().map(x => +x.toFixed(1)) : null, uzak: y && !y.bitti && p ? +y.halkalar[y.k].c.distanceTo(p).toFixed(1) : null,
      yollar: this.yollar.map(q => ({ id: q.id, k: q.k, n: q.halkalar.length, bitti: q.bitti, usta: q.usta, dogru: q.dogru, deneme: q.deneme })) };
  },
};
