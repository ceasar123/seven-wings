// Sazlı Göl sahnesi: gök, su, kıyı, sazlar, kayalar, tepeler, sis, parçacıklar, model yükleme.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export const GUNES_YON = new THREE.Vector3(-0.72, 0.34, 0.6).normalize();
export const SIS_RENK = new THREE.Color(0xc9cdb4);
export const SIS_TABAN = 0.0042;
export const Z_SON = 1000;
// Ç2 görüş perdesi (TASARIM_CESITLILIK K2): sis, üstel yoğunluğun yanında 180-280 m arasında tamamen örter (bölge sis rengine döner).
// Uzak tepe halkası ve gök sisli değil (ufuk silueti kalır). Bölgeler arası 180 m üstü görüş kapanır; hücreler 280 m + yarıçap ötesinde çizilmez.
export const PERDE = [180, 280];
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
  #else
    float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
  #endif
  fogFactor = max( fogFactor, smoothstep( ${PERDE[0].toFixed(1)}, ${PERDE[1].toFixed(1)}, vFogDepth ) );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`;

// Tekrarlanabilir rastgele (test kareleri her seferinde aynı olsun)
export function rastgele(tohum) {
  let a = tohum >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const yumus = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function golKenari(z) { return 40 + 7 * Math.sin(z * 0.013) + 4 * Math.sin(z * 0.037 + 1.0); }
export function yukseklik(x, z) {
  const e = golKenari(z), ax = Math.abs(x);
  const ys = -18 + 4 * Math.sin(x * 0.05), us = 1012 + 8 * Math.sin(x * 0.045);
  const kara = Math.max(yumus(e - 4, e + 12, ax), yumus(ys + 4, ys - 14, z), yumus(us - 6, us + 14, z));
  const tumsek = 1.2 * Math.sin(x * 0.031 + z * 0.017) * Math.sin(z * 0.023 - x * 0.011) + 0.6 * Math.sin(x * 0.11) * Math.sin(z * 0.09);
  const uzak = yumus(95, 420, ax) * 10 * (0.6 + 0.4 * Math.sin(z * 0.006 + x * 0.004));
  return -1.7 * (1 - kara) + kara * (0.6 + Math.max(0, tumsek) + uzak);
}

// ---------- Varlık listesi (araclar/hazirla.sh üretir; 404 ve konsol hatası olmasın diye) ----------
let VARLIK = null;
export async function varlikOku() {
  try { const r = await fetch('model/varlik.json', { cache: 'no-store' }); VARLIK = r.ok ? (await r.json()).dosyalar : null; }
  catch (e) { VARLIK = null; }
  return VARLIK;
}
export const varMi = yol => VARLIK === null ? null : VARLIK.includes(yol);

const yukleyici = new GLTFLoader(); yukleyici.setMeshoptDecoder(MeshoptDecoder);
export function glbYukle(yol) {
  return new Promise(res => {
    if (varMi(yol) === false) { console.warn('[yer tutucu] dosya yok:', yol); res(null); return; }
    yukleyici.load(yol, g => res(g.scene), undefined, () => { console.warn('[yer tutucu] yüklenemedi:', yol); res(null); });
  });
}
// Sahnedeki ilk mesh geometrisini dünya dönüşümüyle birlikte al (instancing için)
export function tekGeometri(kok) {
  let geo = null, mat = null; kok.updateMatrixWorld(true);
  kok.traverse(m => { if (!geo && m.isMesh) { geo = m.geometry.clone().applyMatrix4(m.matrixWorld); mat = m.material; } });
  return { geo, mat };
}

// ---------- Renderer, sahne, ışık ----------
export function dunyaKur(kap, dokunmatik) {
  const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, dokunmatik ? 1.5 : 2));
  R.setSize(innerWidth, innerHeight);
  R.outputColorSpace = THREE.SRGBColorSpace;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  kap.appendChild(R.domElement);

  const S = new THREE.Scene();
  S.fog = new THREE.FogExp2(SIS_RENK.clone(), SIS_TABAN);
  S.background = SIS_RENK.clone();
  const C = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 3200);

  const hemi = new THREE.HemisphereLight(0xa9c0de, 0x4e6a3a, 1.2); S.add(hemi);
  const gunes = new THREE.DirectionalLight(0xffd3a0, 2.9);
  gunes.castShadow = true;
  const sb = dokunmatik ? 1024 : 2048; gunes.shadow.mapSize.set(sb, sb);
  const sc = gunes.shadow.camera; sc.left = -38; sc.right = 38; sc.top = 38; sc.bottom = -38; sc.near = 1; sc.far = 260;
  gunes.shadow.bias = -0.0004; gunes.shadow.normalBias = 0.03; gunes.shadow.radius = 3;
  S.add(gunes); S.add(gunes.target);

  const U = { uZaman: { value: 0 } };   // saz salınımı, su
  return { R, S, C, gunes, hemi, U, dokunmatik };
}

// Güneşi ve gölge kutusunu odak noktasına taşı
export function gunesTakip(d, odak) {
  d.gunes.target.position.copy(odak);
  d.gunes.position.copy(odak).addScaledVector(GUNES_YON, 120);
}

// ---------- Gök: degrade kubbe + varsa gokyuzu görseli silindirde ----------
const GOK_V = `varying vec3 vYon; void main(){ vYon = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w; }`;
const GOK_F = `uniform vec3 uUfuk, uTepe, uGunesR, uGunes; varying vec3 vYon;
#include <common>
void main(){ vec3 y = normalize(vYon); float h = max(y.y, 0.0);
  vec3 c = mix(uUfuk, uTepe, pow(h, 0.55));
  float g = max(dot(y, uGunes), 0.0);
  c += uGunesR * (pow(g, 900.0) * 6.0 + pow(g, 40.0) * 0.55 + pow(g, 6.0) * 0.22);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export function gokKur(d) {
  const grup = new THREE.Group(); grup.name = 'gok';
  const kubbe = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), new THREE.ShaderMaterial({
    vertexShader: GOK_V, fragmentShader: GOK_F, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uUfuk: { value: SIS_RENK.clone() }, uTepe: { value: new THREE.Color(0x8aa6c8) },
      uGunesR: { value: new THREE.Color(0xffc98a) }, uGunes: { value: GUNES_YON.clone() } } }));
  kubbe.renderOrder = -10; grup.add(kubbe);
  // uzak tepeler: basit geometri, tabanı sise gömülü (yükseklik degradesi), uzaklığa göre açılan mavi ton
  const r = rastgele(7);
  const tepeMat = (k) => new THREE.ShaderMaterial({ fog: false, depthWrite: true,
    uniforms: { uTepe: { value: new THREE.Color(0x5f7391).lerp(SIS_RENK, k) }, uSis: { value: SIS_RENK.clone() } },
    vertexShader: 'varying float vY; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vY = w.y; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform vec3 uTepe, uSis; varying float vY; void main(){ gl_FragColor = vec4(mix(uSis, uTepe, smoothstep(-8.0, 70.0, vY)), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2 + r() * 0.15, uz = 820 + r() * 380;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), tepeMat(0.25 + 0.45 * (uz - 820) / 380));
    m.scale.set(150 + r() * 200, 35 + r() * 70, 110 + r() * 90);
    m.position.set(Math.sin(a) * uz, -12, Math.cos(a) * uz); m.rotation.y = r() * 3;
    m.renderOrder = -9; grup.add(m);
  }
  d.S.add(grup);
  d.gok = { grup, kubbe };
  return grup;
}
// gokyuzu.jpg geldiyse silindire sar (equirect değil)
export function gokGorselEkle(d, doku) {
  // Görsel: ufuk çizgisi yüksekliğin ~%80'inde, güneş yatay ortada. Yalnız ufkun üstü kullanılır (su bizim).
  // 234 derecelik yarım silindir (equirect değil), ortası güneş yönüne (GUNES_YON) hizalı; kenarlar degrade köke erir.
  doku.colorSpace = THREE.SRGBColorSpace;
  const UFUK = 0.8; doku.repeat.set(-1, UFUK); doku.offset.set(1, 1 - UFUK);   // içeriden bakış: yatay ayna düzeltmesi
  const R0 = 1400, L = Math.PI * 1.3, oran = doku.image.width / (doku.image.height * UFUK);
  const yuk = (L * R0) / oran;
  const az = Math.atan2(GUNES_YON.x, GUNES_YON.z);
  const geo = new THREE.CylinderGeometry(R0, R0, yuk, 96, 8, true, az - L / 2, L);
  const mat = new THREE.MeshBasicMaterial({ map: doku, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false, transparent: true });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uSis = { value: SIS_RENK };
    sh.fragmentShader = 'uniform vec3 uSis;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      diffuseColor.rgb = mix(uSis, diffuseColor.rgb, smoothstep(0.0, 0.14, vMapUv.y - ${(1 - UFUK).toFixed(2)}));
      diffuseColor.a *= (1.0 - smoothstep(0.88, 1.0, vMapUv.y)) * smoothstep(0.0, 0.12, vMapUv.x) * (1.0 - smoothstep(0.88, 1.0, vMapUv.x));`);
  };
  const sil = new THREE.Mesh(geo, mat);
  sil.position.set(0, yuk / 2 - 45, 0); sil.renderOrder = -9.5;
  d.gok.grup.add(sil); d.gok.sil = sil;
  d.gok.kubbe.material.uniforms.uGunesR.value.multiplyScalar(0.35);
  // kubbenin tepe rengini görselin üst kenarından al
  try { const cv = document.createElement('canvas'); cv.width = 32; cv.height = 4; const g = cv.getContext('2d');
    g.drawImage(doku.image, 0, 0, doku.image.width, doku.image.height * 0.04, 0, 0, 32, 4);
    const p = g.getImageData(0, 0, 32, 4).data; let rr = 0, gg = 0, bb = 0; for (let i = 0; i < p.length; i += 4) { rr += p[i]; gg += p[i + 1]; bb += p[i + 2]; }
    const n = p.length / 4; d.gok.kubbe.material.uniforms.uTepe.value.setRGB(rr / n / 255, gg / n / 255, bb / n / 255, THREE.SRGBColorSpace);
  } catch (e) { /* tepe rengi varsayılan */ }
}
// Su ve kuşlar için ortam yansıması (fresnel standart malzemede)
export function ortamUret(d) {
  const gs = new THREE.Scene(); gs.add(d.gok.kubbe.clone());
  d.gok.grup.children.forEach(c => { if (c !== d.gok.kubbe) gs.add(c.clone()); });
  const pm = new THREE.PMREMGenerator(d.R);
  const rt = pm.fromScene(gs, 0.02, 0.1, 3500);
  d.S.environment = rt.texture; d.S.environmentIntensity = 0.75;
  pm.dispose();
}

// ---------- Su ----------
// Analitik dalga normali (dünya uzayında 6 sinüs), uzaklıkla sönümlenir: uzakta ayna gibi durgun, yakında hafif dalga.
// Fresnel ve gök yansıması MeshStandardMaterial + ortam haritasından gelir; güneş parıltısı yönlü ışığın speküleridir.
export function suKur(d) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x324b4c, roughness: 0.12, metalness: 0.0, transparent: true, opacity: 0.86, envMapIntensity: 1.15 });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uZaman = d.U.uZaman;
    sh.vertexShader = 'varying vec3 vDunya;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vDunya = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    sh.fragmentShader = 'uniform float uZaman;\nvarying vec3 vDunya;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        vec2 p = vDunya.xz; float t = uZaman; vec2 g = vec2(0.0);
        vec2 k; float a;
        k = vec2(0.31, 0.95)*1.05; a = 0.050; g += a*k*cos(dot(k,p) + t*1.10);
        k = vec2(-0.72, 0.69)*1.70; a = 0.030; g += a*k*cos(dot(k,p) + t*1.45 + 1.3);
        k = vec2(0.93, 0.36)*2.60; a = 0.018; g += a*k*cos(dot(k,p) + t*1.90 + 2.1);
        k = vec2(-0.25, 0.97)*4.10; a = 0.010; g += a*k*cos(dot(k,p) + t*2.40 + 0.4);
        k = vec2(0.60, -0.80)*6.30; a = 0.006; g += a*k*cos(dot(k,p) + t*3.00 + 4.0);
        k = vec2(0.99, 0.12)*0.42; a = 0.080; g += a*k*cos(dot(k,p) + t*0.70 + 5.0);
        float uz = length(vDunya - cameraPosition);
        g *= exp(-uz / 55.0) * 0.9 + 0.08;
        vec3 nW = normalize(vec3(-g.x, 1.0, -g.y));
        normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
      }`);
  };
  const su = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), mat);
  su.rotation.x = -Math.PI / 2; su.position.set(0, 0, 500); su.receiveShadow = true; su.renderOrder = 1;
  d.S.add(su); d.su = { su };
  return su;
}

// ---------- Kıyı ----------
export function kiyiKur(d) {
  const geo = new THREE.PlaneGeometry(1000, 1900, 170, 300); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, 550);
  const p = geo.attributes.position, renk = new Float32Array(p.count * 3), c = new THREE.Color();
  const dip = new THREE.Color(0x46523f), camur = new THREE.Color(0x6e5c42), cimen = new THREE.Color(0x4f7f34), kuru = new THREE.Color(0x76913f);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = yukseklik(x, z); p.setY(i, y);
    if (y < -0.4) c.copy(dip); else if (y < 0.75) c.copy(camur).lerp(cimen, yumus(0.2, 0.75, y));
    else c.copy(cimen).lerp(kuru, 0.35 + 0.35 * Math.sin(x * 0.07 + z * 0.05) * Math.sin(z * 0.031));
    renk[i * 3] = c.r; renk[i * 3 + 1] = c.g; renk[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(renk, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }));
  m.receiveShadow = true; d.S.add(m); return m;
}

// ---------- Saz ve kaya: bölgeli InstancedMesh (her bölge ayrı kırpılır) ----------
function bolgeliInstance(d, geo, mat, liste, golge) {
  const bolgeler = new Map();
  for (const o of liste) { const k = Math.floor(o.z / 110); if (!bolgeler.has(k)) bolgeler.set(k, []); bolgeler.get(k).push(o); }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), O = new THREE.Vector3();
  let toplam = 0;
  for (const [, l] of bolgeler) {
    const im = new THREE.InstancedMesh(geo, mat, l.length);
    l.forEach((o, i) => { E.set(o.rx || 0, o.ry, o.rz || 0); Q.setFromEuler(E); V.set(o.sx || o.s, o.s, o.sz || o.s);
      M.compose(O.set(o.x, o.y, o.z), Q, V); im.setMatrixAt(i, M); });
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.computeBoundingBox();
    im.castShadow = golge; im.receiveShadow = true; d.S.add(im); toplam += l.length;
    (d.bolgeler ||= []).push({ im, z: (Math.floor(l[0].z / 110) + 0.5) * 110, golge });
  }
  return toplam;
}
// Kameradan uzak bölgeleri çizme; gölgeyi yalnız yakındakiler atsın
export function bolgeGuncelle(d, kz) {
  for (const b of d.bolgeler || []) {
    const fark = b.z - kz;
    b.im.visible = fark > -120 && fark < (d.dokunmatik ? 330 : 440);
    b.im.castShadow = b.golge && Math.abs(fark) < 115;
  }
}
export function sazMalzemeYama(mat, U) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uZaman = U.uZaman;
    sh.vertexShader = 'uniform float uZaman;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ipz = vec3(instanceMatrix[3]);
      #else
        vec3 ipz = vec3(0.0);
      #endif
      float syk = max(position.y + 0.45, 0.0);
      transformed.x += sin(uZaman*1.4 + ipz.x*0.21 + ipz.z*0.13) * 0.05 * syk*syk;
      transformed.z += sin(uZaman*1.1 + ipz.z*0.17 + 0.7) * 0.03 * syk*syk;`);
  };
  mat.needsUpdate = true;
}
export function sazKayaKur(d, saz, kaya, gecitZ = [], seyrek = 1) {
  const r = rastgele(42), sazL = [], kayaL = [];
  for (const gz of gecitZ) for (const yan of [-1, 1]) for (let k = 0; k < 7; k++) // geçit kapısı: iki saz adacığı
    sazL.push({ x: yan * (15 + r() * 6), z: gz + (r() - 0.5) * 6, y: 2.2 + r() * 0.6, s: 4.6 + r() * 2.2, ry: r() * 6.28, rz: (r() - 0.5) * 0.1 });
  const sazEkle = (x, z, s) => { if (r() > seyrek) return; const y = Math.min(yukseklik(x, z), 1.2); sazL.push({ x, z, y: y + 0.45 * s - 0.25, s, sx: s * (0.85 + r() * 0.4), ry: r() * 6.28, rz: (r() - 0.5) * 0.12 }); };
  for (let z = -70; z < 1060; z += 3.4) for (const yan of [-1, 1]) {
    const e = golKenari(z); sazEkle(yan * (e - 9 + r() * 20), z + r() * 2.5, 3.6 + r() * 3.2);
    if (r() < 0.5) sazEkle(yan * (e + 6 + r() * 26), z + r() * 3, 3 + r() * 3);
  }
  for (let i = 0; i < 18; i++) { // gölün içinde küçük saz adacıkları
    const z = 60 + r() * 880, x = (r() < 0.5 ? -1 : 1) * (22 + r() * 22);
    for (let k = 0; k < 4; k++) sazEkle(x + (r() - 0.5) * 7, z + (r() - 0.5) * 7, 3 + r() * 2.5);
  }
  for (let x = -90; x <= 90; x += 3.1) { // karşı kıyı sazlığı, ortada çıkış aralığı
    if (Math.abs(x) < 7) continue;
    for (let k = 0; k < 2; k++) sazEkle(x + r() * 2, 988 + r() * 40 + k * 14, 4.2 + r() * 3);
  }
  for (let x = -70; x <= 70; x += 4) sazEkle(x + r() * 2, -24 + r() * 10, 3.5 + r() * 2); // başlangıç kıyısı
  for (let z = -60; z < 1050; z += 9) for (const yan of [-1, 1]) {
    if (r() < 0.45) continue;
    const e = golKenari(z), x = yan * (e - 3 + r() * 16), s = 1.3 + r() * 4.2;
    kayaL.push({ x, z: z + r() * 6, y: Math.max(yukseklik(x, z), -0.8) + 0.12 * s, s, ry: r() * 6.28, rx: (r() - 0.5) * 0.3 });
  }
  sazMalzemeYama(saz.mat, d.U);
  const ns = bolgeliInstance(d, saz.geo, saz.mat, sazL, true);
  const nk = bolgeliInstance(d, kaya.geo, kaya.mat, kayaL, true);
  return { saz: ns, kaya: nk };
}

// ---------- Yer tutucu geometriler ----------
export function yerTutucuSaz() {
  const g = []; const r = rastgele(3);
  for (let i = 0; i < 9; i++) { const c = new THREE.CylinderGeometry(0.008, 0.014, 0.95, 4); c.translate((r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3); g.push(c); }
  const geo = mergeBasit(g);
  return { geo, mat: new THREE.MeshStandardMaterial({ color: 0x6f8a3a, roughness: 0.9 }) };
}
export function yerTutucuKaya() {
  return { geo: new THREE.IcosahedronGeometry(0.35, 1), mat: new THREE.MeshStandardMaterial({ color: 0x8a8578, roughness: 1 }) };
}
export function mergeBasit(liste) {
  let n = 0; liste.forEach(g => { g = g.index ? g.toNonIndexed() : g; n += g.attributes.position.count; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  liste.forEach(g0 => { const g = g0.index ? g0.toNonIndexed() : g0; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return geo;
}

// ---------- Sis bulutları (sprite) ----------
let SIS_DOKU = null;
export function sisDokusu() {
  if (SIS_DOKU) return SIS_DOKU;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  SIS_DOKU = new THREE.CanvasTexture(cv); return SIS_DOKU;
}
export function sisBulutu(d, merkez, yay, adet, boy, opak, renk, tohum) {
  const r = rastgele(tohum), liste = [];
  for (let i = 0; i < adet; i++) {
    const m = new THREE.SpriteMaterial({ map: sisDokusu(), color: renk, transparent: true, opacity: opak, depthWrite: false, fog: true });
    const s = new THREE.Sprite(m);
    s.position.set(merkez.x + (r() - 0.5) * 2 * yay.x, merkez.y + (r() - 0.5) * 2 * yay.y, merkez.z + (r() - 0.5) * 2 * yay.z);
    const b = boy[0] + r() * (boy[1] - boy[0]); s.scale.set(b, b * 0.6, 1);
    s.userData = { ev: s.position.clone(), opak, hiz: new THREE.Vector3((r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.4) };
    s.renderOrder = 5; d.S.add(s); liste.push(s);
  }
  return liste;
}

// ---------- Parçacıklar (tek çizim çağrısı) ----------
const PV = `attribute float aBoyut; attribute float aAlfa; attribute vec3 aRenk; uniform float uOlcek; varying float vA; varying vec3 vR;
void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); gl_PointSize = aBoyut*uOlcek/max(-mv.z,0.1); gl_Position = projectionMatrix*mv; vA=aAlfa; vR=aRenk; }`;
const PF = `varying float vA; varying vec3 vR; void main(){ float d = length(gl_PointCoord-0.5); float a = (1.0 - smoothstep(0.05, 0.5, d))*vA; if(a<0.01) discard; gl_FragColor = vec4(vR, a);
  #include <colorspace_fragment>
}`;
export class Parcacik {
  constructor(d, N, toplamsal) {
    this.N = N; this.p = []; this.d = d;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(N * 3); this.boy = new Float32Array(N); this.alfa = new Float32Array(N); this.renk = new Float32Array(N * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aBoyut', new THREE.BufferAttribute(this.boy, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAlfa', new THREE.BufferAttribute(this.alfa, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aRenk', new THREE.BufferAttribute(this.renk, 3).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false,
      blending: toplamsal ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uOlcek: { value: 400 } } });
    this.nokta = new THREE.Points(g, this.mat); this.nokta.frustumCulled = false; this.nokta.renderOrder = 8; this.g = g;
    d.S.add(this.nokta);
  }
  ekle(o) { if (this.p.length >= this.N) this.p.shift(); this.p.push(Object.assign({ omur: 1, yas: 0, yer: 0, surt: 0, boy: 0.3, boy2: null, alfa: 1, renk: [1, 1, 1], don: null }, o)); }
  guncelle(dt, C, H) {
    this.mat.uniforms.uOlcek.value = H / (2 * Math.tan(THREE.MathUtils.degToRad(C.fov) / 2));
    let j = 0;
    for (let i = this.p.length - 1; i >= 0; i--) { const q = this.p[i]; q.yas += dt; if (q.yas >= q.omur) this.p.splice(i, 1); }
    for (const q of this.p) {
      if (q.don) q.don(q, dt); else { q.v.y -= q.yer * dt; q.v.multiplyScalar(Math.exp(-q.surt * dt)); q.x.addScaledVector(q.v, dt); }
      const k = q.yas / q.omur;
      this.pos[j * 3] = q.x.x; this.pos[j * 3 + 1] = q.x.y; this.pos[j * 3 + 2] = q.x.z;
      this.boy[j] = q.boy2 === null ? q.boy : q.boy + (q.boy2 - q.boy) * k;
      this.alfa[j] = q.alfa * Math.min(1, (1 - k) * 2.5) * Math.min(1, k * 12 + 0.2);
      this.renk[j * 3] = q.renk[0]; this.renk[j * 3 + 1] = q.renk[1]; this.renk[j * 3 + 2] = q.renk[2]; j++;
    }
    this.g.setDrawRange(0, j);
    for (const a of ['position', 'aBoyut', 'aAlfa', 'aRenk']) this.g.attributes[a].needsUpdate = true;
  }
}

// ---------- Yeşillik: söğüt, kavak, çalı, nilüfer, çiçek, çimen (bölgeli InstancedMesh) ----------
// Modeller Tripo çıktısı (birim kutu). Tabanı y=0'a, gövde ortası x/z=0'a oturtulur.
function tabanaOturt(g) {
  if (!g || !g.geo) return g;
  g.geo.computeBoundingBox(); const b = g.geo.boundingBox, c = new THREE.Vector3(); b.getCenter(c);
  const boy = Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z) || 1;
  g.geo.translate(-c.x, -b.min.y, -c.z); g.geo.scale(1 / boy, 1 / boy, 1 / boy);
  g.geo.computeBoundingBox(); g.yuk = g.geo.boundingBox.max.y; return g;
}
function salinimYama(mat, U, guc) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uZaman = U.uZaman;
    sh.vertexShader = 'uniform float uZaman;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 ipz = vec3(instanceMatrix[3]);
      #else
        vec3 ipz = vec3(0.0);
      #endif
      float syk = max(position.y, 0.0);
      transformed.x += sin(uZaman*0.9 + ipz.x*0.21 + ipz.z*0.13) * ${guc.toFixed(3)} * syk*syk;
      transformed.z += sin(uZaman*0.7 + ipz.z*0.17 + 0.7) * ${(guc * 0.6).toFixed(3)} * syk*syk;`);
  };
  mat.needsUpdate = true;
}
export function bitkiKur(d, M, gecitZ = [], seyrek = 1) {
  const r = rastgele(77), L = { soegut: [], kavak: [], cali: [], nilufer: [], cicek: [], cimen: [] };
  const zemin = (x, z) => Math.max(yukseklik(x, z), -0.2);
  const ekle = (ad, x, z, s, ek = {}) => { if (!M[ad] || r() > seyrek) return; L[ad].push({ x, z, y: (ek.y ?? zemin(x, z)) - 0.05 * s, s, ry: r() * 6.28, rz: (r() - 0.5) * 0.06, ...ek }); };
  const gecitYakin = z => gecitZ.some(g => Math.abs(g - z) < 12);
  for (let z = -60; z < 1060; z += 1) {
    for (const yan of [-1, 1]) {
      const e = golKenari(z);
      // söğütler: su kıyısında, dalları suya sarkar (gölün iki yanında yeşil duvar)
      if (r() < 0.03 && !gecitYakin(z)) ekle('soegut', yan * (e + 2 + r() * 7), z, 13 + r() * 7);
      // kavaklar: kıyının gerisinde sıra halinde
      if (r() < 0.04) ekle('kavak', yan * (e + 16 + r() * 30), z, 16 + r() * 10);
      if (r() < 0.015) ekle('kavak', yan * (e + 50 + r() * 60), z, 18 + r() * 12);
      // çalılar
      if (r() < 0.06) ekle('cali', yan * (e + 4 + r() * 24), z, 2.2 + r() * 2.2);
      // çiçek ve çimen tutamları kıyı boyunca
      if (r() < 0.1) ekle('cimen', yan * (e - 1 + r() * 28), z, 1.4 + r() * 1.4);
      if (r() < 0.07) ekle('cicek', yan * (e + 1 + r() * 22), z, 1.3 + r() * 1.2);
      // nilüferler: kıyıya yakın durgun suda
      if (r() < 0.05 && !gecitYakin(z)) ekle('nilufer', yan * (e - 6 - r() * 14), z, 2.2 + r() * 2.4, { y: 0.03, rz: 0 });
    }
  }
  // başlangıç kıyısı: Adana'nın uyandığı yer çiçekli olsun
  for (let i = 0; i < 70; i++) { const x = -26 + r() * 52, z = -16 + r() * 22; ekle(r() < 0.5 ? 'cicek' : 'cimen', x, z, 1.2 + r() * 1.3); }
  for (const x of [-34, -22, 21, 33]) ekle('soegut', x + r() * 4, -10 + r() * 6, 14 + r() * 5);
  // karşı kıyı: bölüm sonu sazlığının arkasında söğüt ve kavak
  for (let x = -110; x <= 110; x += 9) { if (Math.abs(x) < 10) continue; ekle(r() < 0.5 ? 'soegut' : 'kavak', x + r() * 4, 1030 + r() * 30, 15 + r() * 8); }
  const sayi = {};
  for (const ad of Object.keys(L)) {
    if (!M[ad] || !L[ad].length) { sayi[ad] = 0; continue; }
    const m = M[ad]; m.mat = m.mat.clone();
    if (ad !== 'nilufer') salinimYama(m.mat, d.U, ad === 'soegut' ? 0.035 : ad === 'kavak' ? 0.012 : 0.09);
    m.mat.side = THREE.DoubleSide; m.mat.alphaTest = m.mat.map ? 0.3 : 0;
    sayi[ad] = bolgeliInstance(d, m.geo, m.mat, L[ad], ad === 'soegut' || ad === 'kavak');
  }
  return sayi;
}
export { tabanaOturt };

// ---------- Mistik hava: süzülen ışık zerreleri ve ışık huzmeleri ----------
let HUZME_DOKU = null;
function huzmeDokusu() {
  if (HUZME_DOKU) return HUZME_DOKU;
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const g = cv.getContext('2d');
  const gy = g.createLinearGradient(0, 0, 0, 256); gy.addColorStop(0, 'rgba(255,255,255,0)'); gy.addColorStop(0.25, 'rgba(255,255,255,0.9)'); gy.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gy; g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = 'destination-in';
  const gx = g.createLinearGradient(0, 0, 64, 0); gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(0.5, 'rgba(0,0,0,1)'); gx.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gx; g.fillRect(0, 0, 64, 256);
  HUZME_DOKU = new THREE.CanvasTexture(cv); return HUZME_DOKU;
}
export function huzmeKur(d, adet = 26) {
  const r = rastgele(31), liste = [];
  const egim = Math.atan2(GUNES_YON.x, GUNES_YON.y) * 0.55;
  for (let i = 0; i < adet; i++) {
    const m = new THREE.MeshBasicMaterial({ map: huzmeDokusu(), color: 0xffe0a8, transparent: true, opacity: 0.08 + r() * 0.08, blending: THREE.AdditiveBlending, depthWrite: false, fog: true, side: THREE.DoubleSide });
    const h = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
    const yan = r() < 0.5 ? -1 : 1, z = 40 + r() * 960, x = yan * (golKenari(z) - 4 + r() * 18);
    const boy = 40 + r() * 35; h.scale.set(5 + r() * 9, boy, 1);
    h.position.set(x, boy * 0.42, z); h.rotation.set(0, (r() - 0.5) * 0.6, egim);
    h.userData = { taban: m.opacity, faz: r() * 6.28 }; h.renderOrder = 6; d.S.add(h); liste.push(h);
  }
  d.huzme = liste; return liste;
}
export function huzmeGuncelle(d, t, kam) {
  for (const h of d.huzme || []) {
    h.material.opacity = h.userData.taban * (0.7 + 0.3 * Math.sin(t * 0.35 + h.userData.faz));
    h.rotation.y = Math.atan2(kam.x - h.position.x, kam.z - h.position.z) * 0.15 + (h.userData.faz - 3) * 0.1;
  }
}
