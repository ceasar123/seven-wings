// Yedi Kanat v3 · Pırıltı noktaları (isabetli dalış). Göl yüzeyinde 8 nokta; telgraf halkası 9 m'den 1 m'ye
// daralır, kapanınca pencere açılır. Dalış freni anında değerlendirilir: tam, kenar, erken, gec, iska, bos.
// Yalnız ctx.rnd ve dt kullanır (OYUN.ilerle ile birebir tekrarlanır).
import * as THREE from 'three';
import { DENGE, DG } from './denge.js';

const NOKTA = [[70, -250], [-30, -320], [150, -120], [40, -40], [-90, 60], [110, 150], [-60, 220], [30, 300]];
let C = null; const noktalar = [];

function halkaMat(renk, op) {
  return new THREE.MeshBasicMaterial({ color: renk, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
}

export const Pirilti = {
  kur(ctx) {
    C = ctx;
    const geo = new THREE.RingGeometry(0.86, 1, 56), geo2 = new THREE.CircleGeometry(1, 32);
    for (const [x, z] of NOKTA) {
      if (ctx.yukseklik(x, z) > -1) continue;            // yalnız göl yüzeyi
      const g = new THREE.Group(); g.position.set(x, 0.09, z);
      const halka = new THREE.Mesh(geo, halkaMat(0xffd27a, 0)); halka.rotation.x = -Math.PI / 2; halka.renderOrder = 7;
      const ic = new THREE.Mesh(geo2, halkaMat(0xfff0c0, 0)); ic.rotation.x = -Math.PI / 2; ic.renderOrder = 7;
      const isik = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctx.sisDokusu(), color: 0xffe2a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      isik.position.y = 0.6; isik.scale.set(4, 2, 1);
      g.add(halka, ic, isik); g.visible = false; ctx.d.S.add(g);
      const ara = DENGE.piriltiAra;
      noktalar.push({ i: noktalar.length, x, z, g, halka, ic, isik, durum: 'kapali', acilis: 0, kapanis: 0, sonraki: 4 + ctx.rnd() * (ara[1] - ara[0]), isabet: 0 });
    }
  },
  yak(i) { const n = noktalar[i]; if (!n) return false; this._yak(n); return true; },
  _yak(n) {
    n.durum = 'telgraf'; n.acilis = C.O.t + DENGE.telgraf;
    n.kapanis = n.acilis + DENGE.pencere * DG('pencereCarpan', 'ad_pencere'); n.g.visible = true;
    C.olay('pirilti', { i: n.i });
  },
  guncelle(dt) {
    if (!C) return; const t = C.O.t, ara = DENGE.piriltiAra;
    for (const n of noktalar) {
      if (n.durum === 'kapali') {
        if (t >= n.sonraki) this._yak(n);
        continue;
      }
      if (n.durum === 'telgraf') {
        const u = 1 - (n.acilis - t) / DENGE.telgraf;          // 0 -> 1
        n.halka.scale.setScalar(4.5 - 4 * Math.min(1, u)); n.halka.material.opacity = 0.25 + 0.55 * u;
        n.ic.material.opacity = 0; n.isik.material.opacity = 0.2 * u;
        if (t >= n.acilis) n.durum = 'acik';
      } else if (n.durum === 'acik') {
        const p = 0.5 + 0.5 * Math.sin(t * 22);
        n.halka.scale.setScalar(0.6 + 0.15 * p); n.halka.material.opacity = 0.9;
        n.ic.scale.setScalar(0.5); n.ic.material.opacity = 0.35 + 0.3 * p;
        n.isik.material.opacity = 0.75 + 0.25 * p; n.isik.scale.set(4 + p, 2, 1);
        if (C.rnd() < 0.5) C.PI.ekle({ x: C.V3(n.x + (C.rnd() - 0.5) * 2, 0.2, n.z + (C.rnd() - 0.5) * 2), v: C.V3(0, 1.5 + C.rnd() * 2, 0), omur: 0.6, boy: 0.12, alfa: 1, renk: [1, 0.86, 0.45] });
        if (t > n.kapanis) n.durum = 'sonuyor';
      } else if (n.durum === 'sonuyor') {
        const u = Math.min(1, (t - n.kapanis) / 1.0);
        n.halka.material.opacity = 0.5 * (1 - u); n.ic.material.opacity = 0; n.isik.material.opacity = 0.4 * (1 - u);
        if (u >= 1) this._kapat(n);
      }
    }
  },
  _kapat(n) {
    n.durum = 'kapali'; n.g.visible = false; const ara = DENGE.piriltiAra;
    n.sonraki = C.O.t + ara[0] + C.rnd() * (ara[1] - ara[0]);
  },
  // dalış freni anında: yatay uzaklık ve zaman
  degerlendir(poz, t) {
    const R = DG('isabetR', 'ad_pencere');
    for (const n of noktalar) {
      if (n.durum === 'kapali') continue;
      const u = Math.hypot(poz.x - n.x, poz.z - n.z);
      if (u > R * 1.6) continue;
      let sonuc;
      if (t < n.acilis) sonuc = 'erken';
      else if (t > n.kapanis) sonuc = 'gec';
      else sonuc = u <= R * 0.5 ? 'tam' : u <= R ? 'kenar' : 'iska';
      if (sonuc === 'tam' || sonuc === 'kenar') n.isabet++;
      this._kapat(n);
      return { sonuc, i: n.i, u: +u.toFixed(2), tekrar: n.isabet > 1 };
    }
    return { sonuc: 'bos' };
  },
  bilgi() { return noktalar.map(n => ({ i: n.i, x: n.x, z: n.z, acilis: +n.acilis.toFixed(2), kapanis: +n.kapanis.toFixed(2), durum: n.durum })); },
};
