// Yedi Kanat v3 · Su altı (Adana Dik Dalış suya girince). Kredisiz, prosedürel.
// Yeşil-mavi su sisi, yüzeyin alttan görünüşü, dipte kostik desen, ışık huzmeleri, sallanan yosun ve su bitkileri,
// küçük balık sürüsü (InstancedMesh), batık antik sütun ve taşlar, kabarcıklar. Telefonda yoğunluk yarıya iner.
// Bütün küme dalış noktasına yerleşir; yalnız su altındayken çizilir.
import * as THREE from 'three';

const SU_SIS = new THREE.Color(0x2c7472);     // JAM v2: testçiler su altını karanlık buldu (0x1d585a, yoğunluk 0,085)
let C = null, S = null;

function huzmeDoku() {
  const cv = document.createElement('canvas'); cv.width = 32; cv.height = 128; const g = cv.getContext('2d');
  const gy = g.createLinearGradient(0, 0, 0, 128); gy.addColorStop(0, 'rgba(255,255,255,0.9)'); gy.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gy; g.fillRect(0, 0, 32, 128); g.globalCompositeOperation = 'destination-in';
  const gx = g.createLinearGradient(0, 0, 32, 0); gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(0.5, 'rgba(0,0,0,1)'); gx.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gx; g.fillRect(0, 0, 32, 128); return new THREE.CanvasTexture(cv);
}

const YUZEY_V = `varying vec3 vD; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vD = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;
const YUZEY_F = `uniform float uZaman; uniform vec3 uSis; varying vec3 vD;
void main(){ vec2 p = vD.xz; float t = uZaman;
  float w = sin(p.x*0.9 + t*1.3)*sin(p.y*0.8 - t*1.1) + 0.5*sin(p.x*2.3 - p.y*1.9 + t*2.0) + 0.25*sin(p.x*4.1 + p.y*3.3 - t*2.6);
  float pencere = (1.0 - smoothstep(0.0, 7.0, length(vD.xz - cameraPosition.xz)));          // Snell penceresi: tam üstte gök parlar
  vec3 c = mix(vec3(0.10, 0.36, 0.37), vec3(0.62, 0.90, 0.84), clamp(0.32 + 0.22*w, 0.0, 1.0));
  c = mix(c, vec3(0.95, 0.97, 0.86), pencere*0.65*(0.8 + 0.2*w));
  float d = distance(vD, cameraPosition); c = mix(c, uSis, 1.0 - exp(-d*0.07));
  gl_FragColor = vec4(c, 1.0); }`;
// kostik: bilinen döşenebilir su kostiği yaklaşımı (yinelemeli trig), toplamsal
const KOSTIK_F = `uniform float uZaman; uniform float uGuc; varying vec3 vD;
void main(){ vec2 p = mod(vD.xz*0.42, 6.2831) - 250.0; vec2 i = p; float c = 1.0; float inten = 0.005;
  for (int n = 0; n < 4; n++) { float tt = uZaman*0.55*(1.0 - (3.5/float(n+1)));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0/length(vec2(p.x/(sin(i.x + tt)/inten), p.y/(cos(i.y + tt)/inten))); }
  c /= 4.0; c = 1.17 - pow(c, 1.4); float k = pow(abs(c), 8.0);
  float d = distance(vD, cameraPosition);
  gl_FragColor = vec4(vec3(0.55, 0.95, 0.85)*k*uGuc*exp(-d*0.07), 1.0); }`;

export const Sualti = {
  aktif: false, gor: 0,
  kur(ctx) {
    C = ctx; const d = ctx.d, yog = (ctx.AZ ?? ctx.DOKUN) ? 0.5 : 1, r = ctx.rnd;
    const g = new THREE.Group(); g.visible = false; d.S.add(g);
    // yüzeyin alttan görünüşü
    const yU = { uZaman: d.U.uZaman, uSis: { value: SU_SIS.clone() } };
    const yuzey = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.ShaderMaterial({ vertexShader: YUZEY_V, fragmentShader: YUZEY_F, uniforms: yU, side: THREE.DoubleSide, fog: false }));
    yuzey.rotation.x = Math.PI / 2; yuzey.position.y = -0.03; yuzey.visible = false; d.S.add(yuzey);
    // dipte kostik
    const kU = { uZaman: d.U.uZaman, uGuc: { value: 1.1 } };
    const kostik = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShaderMaterial({ vertexShader: YUZEY_V, fragmentShader: KOSTIK_F, uniforms: kU, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    kostik.rotation.x = -Math.PI / 2; kostik.position.y = -3.52; kostik.renderOrder = 3; kostik.visible = false; d.S.add(kostik);
    // ışık huzmeleri
    const hd = huzmeDoku(), huzme = [];
    for (let i = 0; i < Math.round(9 * yog) + 2; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: hd, color: 0xcff5e0, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      m.geometry.translate(0, -0.5, 0); m.scale.set(1.2 + r() * 2.2, 4.2 + r() * 1.5, 1); m.renderOrder = 9;
      m.userData = { ox: (r() - 0.5) * 26, oz: (r() - 0.5) * 26, faz: r() * 6.28 }; g.add(m); huzme.push(m);
    }
    // yosun ve su bitkileri: sallanan şeritler (köşe gölgelendiricisi)
    const yosunGeo = new THREE.PlaneGeometry(0.16, 2.1, 1, 8); yosunGeo.translate(0, 1.05, 0);
    const yosunMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, side: THREE.DoubleSide });
    yosunMat.onBeforeCompile = sh => {
      sh.uniforms.uZaman = d.U.uZaman;
      sh.vertexShader = 'uniform float uZaman;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { float f = instanceMatrix[3].x*0.37 + instanceMatrix[3].z*0.29; float h = position.y/2.1;
          transformed.x += sin(uZaman*1.5 + f + position.y*1.3)*0.32*h*h; transformed.z += cos(uZaman*1.1 + f*1.7)*0.18*h*h; }`);
    };
    yosunMat.customProgramCacheKey = () => 'yosun';
    const nY = Math.round(260 * yog), yosun = new THREE.InstancedMesh(yosunGeo, yosunMat, nY); yosun.frustumCulled = false; g.add(yosun);
    // batık antik sütun ve taşlar (dini öğe yok: yalnız mimari kırıntı)
    const tasMat = new THREE.MeshStandardMaterial({ color: 0x8f9a86, roughness: 0.95 });
    const sutunGeo = new THREE.CylinderGeometry(0.42, 0.48, 1, 12); sutunGeo.translate(0, 0.5, 0);
    const blokGeo = new THREE.BoxGeometry(1, 1, 1);
    const nS = Math.round(7 * yog) + 2, sutun = new THREE.InstancedMesh(sutunGeo, tasMat, nS), nB = Math.round(10 * yog) + 2, blok = new THREE.InstancedMesh(blokGeo, tasMat, nB);
    sutun.frustumCulled = blok.frustumCulled = false; g.add(sutun, blok);
    // balık sürüsü
    const balikGeo = new THREE.SphereGeometry(0.075, 8, 6); balikGeo.scale(0.42, 0.8, 2.3);
    const nF = Math.round(40 * yog), balik = new THREE.InstancedMesh(balikGeo, new THREE.MeshStandardMaterial({ color: 0xe0d6a8, metalness: 0.35, roughness: 0.3, emissive: 0x4a4426 }), nF);
    balik.frustumCulled = false; g.add(balik);
    const B = Array.from({ length: nF }, () => ({ a: r() * 6.28, r: 0.8 + r() * 1.6, y: (r() - 0.5) * 0.8, h: 0.6 + r() * 0.5, f: r() * 6.28, kac: new THREE.Vector3() }));
    S = { g, yuzey, kostik, huzme, yosun, sutun, blok, balik, B, nY, nS, nB, nF, yog, merkez: new THREE.Vector3(), surU: 0 };
    const kat = document.createElement('div'); kat.id = 'sualti'; document.body.appendChild(kat); S.kat = kat;
  },
  // dalış noktasına yerleş
  yerles(x, z) {
    if (!S) return; const r = C.rnd, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Sc = new THREE.Vector3(), col = new THREE.Color();
    S.merkez.set(x, 0, z); const dip = (px, pz) => C.yukseklik(px, pz);
    const koy = (im, i, px, pz, y, rx, ry, rz, sx, sy, sz) => { E.set(rx, ry, rz); Q.setFromEuler(E); M.compose(P.set(px, y, pz), Q, Sc.set(sx, sy, sz)); im.setMatrixAt(i, M); };
    for (let i = 0; i < S.nY; i++) {
      const a = r() * 6.28, u = 1.5 + Math.sqrt(r()) * 20, px = x + Math.cos(a) * u, pz = z + Math.sin(a) * u, h = dip(px, pz), ic = h < -0.9;
      const b = 0.5 + r() * 0.9; koy(S.yosun, i, px, pz, h - 0.05, (r() - 0.5) * 0.3, r() * 6.28, (r() - 0.5) * 0.3, ic ? 1 : 0.001, ic ? b : 0.001, 1);
      S.yosun.setColorAt(i, col.setHSL(0.22 + r() * 0.16, 0.5, 0.14 + r() * 0.12));
    }
    S.yosun.instanceMatrix.needsUpdate = true; if (S.yosun.instanceColor) S.yosun.instanceColor.needsUpdate = true;
    for (let i = 0; i < S.nS; i++) {
      const a = r() * 6.28, u = 4 + r() * 15, px = x + Math.cos(a) * u, pz = z + Math.sin(a) * u, h = dip(px, pz), ic = h < -1.2;
      const yatik = i % 3 === 2, boy = yatik ? 2.5 + r() * 2 : 0.8 + r() * 1.2;
      koy(S.sutun, i, px, pz, h - (yatik ? -0.3 : 0.15), yatik ? Math.PI / 2 : (r() - 0.5) * 0.25, r() * 6.28, (r() - 0.5) * 0.2, ic ? 1 : 0.001, ic ? boy : 0.001, ic ? 1 : 0.001);
    }
    for (let i = 0; i < S.nB; i++) {
      const a = r() * 6.28, u = 3 + r() * 17, px = x + Math.cos(a) * u, pz = z + Math.sin(a) * u, h = dip(px, pz), ic = h < -1.0, s = 0.5 + r() * 0.8;
      koy(S.blok, i, px, pz, h + s * 0.25, (r() - 0.5) * 0.4, r() * 6.28, (r() - 0.5) * 0.4, ic ? s * 1.5 : 0.001, ic ? s * 0.7 : 0.001, ic ? s : 0.001);
    }
    S.sutun.instanceMatrix.needsUpdate = S.blok.instanceMatrix.needsUpdate = true;
    for (const h of S.huzme) { const px = x + h.userData.ox, pz = z + h.userData.oz; h.position.set(px, -0.05, pz); h.rotation.z = 0.28; }
  },
  // her kare: kamera su altındaysa görünüm moduna geç
  guncelle(dt, kus) {
    if (!S) return 0; const d = C.d, c = d.C.position;
    const alt = c.y < -0.04 && C.yukseklik(c.x, c.z) < -0.2;
    this.gor += ((alt ? 1 : 0) - this.gor) * (1 - Math.exp(-dt * 10)); if (alt) this.gor = Math.max(this.gor, 0.6);
    const ac = this.gor > 0.02; this.aktif = alt;
    S.g.visible = S.yuzey.visible = S.kostik.visible = ac; S.kat.style.opacity = this.gor.toFixed(3);
    d.gok.grup.visible = !alt;
    if (alt !== this._alt) { this._alt = alt; d.C.far = alt ? 140 : 2600; d.C.updateProjectionMatrix(); }
    if (!ac) { this.taban = d.S.fog.density; return 0; }
    d.S.fog.color.lerp(SU_SIS, this.gor); d.S.fog.density = (this.taban ?? 0.003) * (1 - this.gor) + 0.06 * this.gor; d.S.background.copy(d.S.fog.color);
    S.yuzey.position.x = c.x; S.yuzey.position.z = c.z; S.kostik.position.x = c.x; S.kostik.position.z = c.z;
    const t = d.U.uZaman.value;
    for (const h of S.huzme) { h.rotation.y = Math.atan2(c.x - h.position.x, c.z - h.position.z); h.material.opacity = 0.24 * (0.6 + 0.4 * Math.sin(t * 0.8 + h.userData.faz)); }
    // balık sürüsü: kuşun önünde daire çizer, kuş yaklaşınca dağılır
    S.surU += dt; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Sc = new THREE.Vector3(1, 1, 1);
    if (kus) { const ix = kus.x + Math.sin(C.O.p.yaw) * 6.5, iz = kus.z + Math.cos(C.O.p.yaw) * 6.5; S.merkez.x += (ix - S.merkez.x) * (1 - Math.exp(-dt * 1.2)); S.merkez.z += (iz - S.merkez.z) * (1 - Math.exp(-dt * 1.2)); }
    const mx = S.merkez.x + Math.cos(S.surU * 0.35) * 1.5, mz = S.merkez.z + Math.sin(S.surU * 0.35) * 1.5, my = Math.max(C.yukseklik(mx, mz) + 1.2, -2.4);
    S.B.forEach((b, i) => {
      b.a += dt * (0.9 + 0.3 * Math.sin(b.f)); const x = mx + Math.cos(b.a) * b.r, z = mz + Math.sin(b.a) * b.r, y = my + b.y + Math.sin(S.surU * 2 + b.f) * 0.15;
      P.set(x, y, z);
      if (kus) { const dx = x - kus.x, dy = y - kus.y, dz = z - kus.z, u = Math.hypot(dx, dy, dz); if (u < 1.8) b.kac.add(new THREE.Vector3(dx, dy * 0.3, dz).multiplyScalar((3.5 - u) * dt * 1.5 / (u || 1))); }
      b.kac.multiplyScalar(Math.exp(-dt * 0.6)); P.add(b.kac);
      E.set(0, Math.atan2(-Math.sin(b.a), Math.cos(b.a)) + Math.sin(S.surU * 9 + b.f) * 0.18, 0); Q.setFromEuler(E);
      M.compose(P, Q, Sc); S.balik.setMatrixAt(i, M);
    });
    S.balik.instanceMatrix.needsUpdate = true;
    // kabarcıklar
    if (kus && C.rnd() < ((C.AZ ?? C.DOKUN) ? 0.35 : 0.7)) C.P.ekle({ x: kus.clone().add(C.V3((C.rnd() - 0.5) * 0.6, 0.2, (C.rnd() - 0.5) * 0.6)), v: C.V3((C.rnd() - 0.5) * 0.3, 1.3 + C.rnd(), (C.rnd() - 0.5) * 0.3), omur: 1.4, boy: 0.05 + C.rnd() * 0.06, alfa: 0.8, renk: [0.85, 0.97, 1] });
    if (C.rnd() < 0.3 * S.yog) { const a = C.rnd() * 6.28, u = C.rnd() * 14; C.P.ekle({ x: C.V3(c.x + Math.cos(a) * u, -3.2, c.z + Math.sin(a) * u), v: C.V3(0, 0.8 + C.rnd(), 0), omur: 3.5, boy: 0.04 + C.rnd() * 0.04, alfa: 0.6, renk: [0.8, 0.95, 1] }); }
    return this.gor;
  },
  kabarcikPatla(poz, n) { if (!S) return; for (let i = 0; i < n * S.yog; i++) C.P.ekle({ x: poz.clone().add(C.V3((C.rnd() - 0.5), (C.rnd() - 0.5), (C.rnd() - 0.5))), v: C.V3((C.rnd() - 0.5) * 2, 1 + C.rnd() * 2.5, (C.rnd() - 0.5) * 2), omur: 1.2 + C.rnd(), boy: 0.06 + C.rnd() * 0.1, alfa: 0.85, renk: [0.88, 0.97, 1], surt: 1 }); },
  bilgi() { return S ? { aktif: this.aktif, gor: +this.gor.toFixed(2), yosun: S.nY, balik: S.nF, sutun: S.nS, blok: S.nB, far: C.d.C.far } : null; },
};
