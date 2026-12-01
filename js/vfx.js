// Yedi Kanat v3 · S8 savaş VFX (three.quarks 0.16.0 + quarks.core 0.16.0, MIT; r170 uyumlu son sürüm; yerel lib/quarks).
// Mevcut tüy efektinin (savas.js TuyHavuzu, Parcacik) YANINDA: kanat darbesinde açık renkli tüy patlaması, dalışta su sıçraması, taklada rüzgâr izi.
// KIRMIZI parçacık yok (renkler: kırık beyaz, gri, kum, su mavisi; testte r > g + 0,2 ve r > b + 0,2 olan renk 0), kan yok.
// Telefon bütçesine sayılır: üç sistem tek BatchedRenderer altında ortak malzemeyle (2 toplu çizim: normal ve toplamsal). Düşük kademede parçacık sayısı x0,4.
// quarks kendi Math.random'ını kullanır: oyunun tohumlu ortak rnd akışı TÜKETİLMEZ (boss / sürü testleri değişmez).
import * as THREE from 'three';
import { BatchedRenderer, ParticleSystem, RenderMode } from 'three.quarks';
import { ConstantValue, IntervalValue, ColorRange, Vector4, SphereEmitter, ConeEmitter, PointEmitter, SizeOverLife, PiecewiseBezier, Bezier, ColorOverLife, Gradient, ApplyForce, RotationOverLife, Vector3 as QV3 } from 'quarks.core';

let C = null;
const dokuYap = (tur) => {     // küçük tuval dokusu: tüy (sivri elips + sap) ya da yumuşak damla
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  if (tur === 'tuy') { g.translate(32, 32); g.rotate(-0.5); const gr = g.createLinearGradient(0, -28, 0, 28); gr.addColorStop(0, 'rgba(255,255,255,0.0)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0.75)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, 9, 27, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -26); g.lineTo(0, 30); g.stroke(); }
  else { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const V4 = (r, g, b, a = 1) => new Vector4(r, g, b, a);
const solma = () => new ColorOverLife(new Gradient([[new QV3(1, 1, 1), 0], [new QV3(1, 1, 1), 1]], [[1, 0], [0.9, 0.6], [0, 1]]));

export const Vfx = {
  hazir: false, sayi: { tuy: 0, su: 0, iz: 0 }, k: 1, renkler: [],
  kur(ctx, { carpan = 1 } = {}) {
    C = ctx; this.k = carpan;
    try {
      const R = this.R = new BatchedRenderer(); R.name = 'vfx_quarks'; R.renderOrder = 8; ctx.d.S.add(R);
      const tuyMat = new THREE.MeshBasicMaterial({ map: dokuYap('tuy'), transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true });
      const damMat = new THREE.MeshBasicMaterial({ map: dokuYap('dam'), transparent: true, depthWrite: false, blending: THREE.NormalBlending, fog: true });
      const izMat = new THREE.MeshBasicMaterial({ map: dokuYap('dam'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
      const n = x => Math.max(1, Math.round(x * carpan));
      const yap = (o) => { const ps = new ParticleSystem(Object.assign({ duration: 1, looping: false, worldSpace: true, autoDestroy: false, emissionOverTime: new ConstantValue(0) }, o)); ps.emitter.name = o.ad; ctx.d.S.add(ps.emitter); R.addSystem(ps); ps.pause(); return ps; };
      // tüy patlaması: kırık beyaz / gri / kum (kahramanın ve rakibin tüy tonları), dönerek yavaş düşer
      this.tuy = yap({ ad: 'vfx_tuy', material: tuyMat, renderMode: RenderMode.BillBoard, startLife: new IntervalValue(1.1, 1.8), startSpeed: new IntervalValue(2.5, 6), startSize: new IntervalValue(0.25, 0.45),
        startRotation: new IntervalValue(0, 6.28), startColor: new ColorRange(V4(0.95, 0.93, 0.88, 1), V4(0.62, 0.63, 0.66, 1)), shape: new SphereEmitter({ radius: 0.4 }),
        emissionBursts: [{ time: 0, count: new ConstantValue(n(12)), cycle: 1, interval: 0.01, probability: 1 }],
        behaviors: [new ApplyForce(new QV3(0, -1, 0), new ConstantValue(2.2)), new RotationOverLife(new IntervalValue(-3, 3)), solma(), new SizeOverLife(new PiecewiseBezier([[new Bezier(1, 1, 0.9, 0.7), 0]]))] });
      this.renkler.push([0.95, 0.93, 0.88], [0.62, 0.63, 0.66]);
      // su sıçraması: yukarı koni, yerçekimi, su mavisi-beyaz
      this.su = yap({ ad: 'vfx_su', material: damMat, renderMode: RenderMode.BillBoard, startLife: new IntervalValue(0.7, 1.2), startSpeed: new IntervalValue(5, 11), startSize: new IntervalValue(0.25, 0.6),
        startColor: new ColorRange(V4(0.86, 0.93, 1, 0.9), V4(0.7, 0.82, 0.92, 0.8)), shape: new ConeEmitter({ radius: 0.8, angle: 0.45 }),
        emissionBursts: [{ time: 0, count: new ConstantValue(n(40)), cycle: 1, interval: 0.01, probability: 1 }],
        behaviors: [new ApplyForce(new QV3(0, -1, 0), new ConstantValue(14)), solma(), new SizeOverLife(new PiecewiseBezier([[new Bezier(0.6, 1, 1.2, 1.4), 0]]))] });
      this.su.emitter.rotation.x = -Math.PI / 2;     // koni +z'den +y'ye (yukarı)
      this.renkler.push([0.86, 0.93, 1], [0.7, 0.82, 0.92]);
      // rüzgâr izi: taklada kuşun arkasında soluk beyaz zerre akışı (toplamsal, düşük alfa)
      this.iz = yap({ ad: 'vfx_iz', material: izMat, renderMode: RenderMode.BillBoard, duration: 0.6, startLife: new IntervalValue(0.35, 0.6), startSpeed: new ConstantValue(0.4), startSize: new IntervalValue(0.18, 0.32),
        startColor: new ColorRange(V4(0.95, 0.96, 1, 0.45), V4(0.85, 0.9, 0.95, 0.3)), shape: new PointEmitter(), emissionOverTime: new ConstantValue(n(70)), behaviors: [solma()] });
      this.renkler.push([0.95, 0.96, 1], [0.85, 0.9, 0.95]);
      this.hazir = true;
    } catch (e) { console.warn('VFX kurulamadı', e); this.hazir = false; this.hata = String(e).slice(0, 160); }
  },
  patla(sis, poz) { if (!this.hazir) return; sis.emitter.position.copy(poz); sis.emitter.updateMatrixWorld(true); sis.restart(); sis.play(); },
  tuyPatla(poz) { this.patla(this.tuy, poz); this.sayi.tuy++; },
  suSicra(poz) { this.patla(this.su, poz); this.sayi.su++; },
  izBaslat(k) { if (!this.hazir) return; this.izKus = k; this.izBit = C.O.t + 0.9; this.iz.emitter.position.copy(k.grup.position); this.iz.emitter.updateMatrixWorld(true); this.iz.restart(); this.iz.play(); this.sayi.iz++; },
  guncelle(dt) {
    if (!this.hazir) return;
    if (this.izKus) { if (C.O.t < this.izBit) { this.iz.emitter.position.copy(this.izKus.grup.position); } else { this.iz.endEmit(); this.izKus = null; } }
    this.R.update(Math.min(dt, 0.05));
  },
  canli() { if (!this.hazir) return 0; let n = 0; for (const s of [this.tuy, this.su, this.iz]) n += s.particleNum; return n; },
  bilgi() { return { hazir: this.hazir, hata: this.hata || null, sayi: { ...this.sayi }, canli: this.canli(), carpan: this.k, renkler: this.renkler, toplu: this.R ? this.R.batches.length : 0 }; },
};
