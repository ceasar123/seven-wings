// Yedi Kanat v3 · P3 canlı shader'lar (Fable planı 2.7): iskeletsiz kanat çırpma, balık S dalgası, ekran kapısı çözünmesi,
// InstancedMesh sürüler (karga, güvercin), Göl Bekçisi'nin rastgele sıçrayışı. Ölçüler öznitelik uzayında alınır
// (boss modelleri KHR_mesh_quantization: POSITION artı eksi 1 normalize). Yön yoklaması kanit/p3_yon_yoklama.png:
// karga_reisi, sis_baykusu, karga_lod: kanat z ekseninde, baş +x. gol_bekcisi: gövde z, baş +z. kus_lod: kanat x, baş +z.
import * as THREE from 'three';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TAM = 6.2831853;

function oznitelikOlcu(kok) {
  const kutu = new THREE.Box3(); let var_ = false;
  kok.traverse(m => { if (m.isMesh) { m.geometry.computeBoundingBox(); kutu.union(m.geometry.boundingBox); var_ = true; } });
  return var_ ? kutu.getSize(V3()) : V3(1, 1, 1);
}

// ---------------- Kanat (Karga Reisi, Sis Gölgesi, sürüler) ----------------
const kanatBas = ornek => `
uniform float uFaz, uAci, uGovde, uEksen, uGecik, uSuzul, uKapa, uIleri;
${ornek ? 'attribute float aKapa;\n' : ''}
float ykFaz() {
#ifdef USE_INSTANCING
  return uFaz + fract(dot(instanceMatrix[3].xyz, vec3(0.137, 0.071, 0.113)));
#else
  return uFaz;
#endif
}
float ykKapa() { return ${ornek ? 'max(uKapa, aKapa)' : 'uKapa'}; }
// yanMut: gövde ekseninden yanal uzaklığın mutlak değeri. x: katlanma açısı, y: menteşeden uzaklık
vec2 ykKanat(float yanMut) {
  float dd = max(yanMut - uGovde, 0.0);
  float w = smoothstep(0.0, 1.0, dd / (uGovde * 3.5));
  float cirp = sin(ykFaz() * 6.2831 - dd * uGecik) * (1.0 - ${ornek ? 'aKapa' : '0.0'});   // uç gecikir
  return vec2(mix(cirp * uAci, 0.18, uSuzul) * w, dd);    // uSuzul = 1: sabit hafif V, çırpma yok
}
`;
const KANAT_NORMAL = `
vec3 objectNormal = vec3(normal);
{ float yn = uEksen < 0.5 ? position.x : position.z;
  float an = ykKanat(abs(yn)).x * sign(yn), c2 = cos(an), s2 = sin(an);
  if (uEksen < 0.5) { float nx = objectNormal.x * c2 - objectNormal.y * s2; objectNormal.y = objectNormal.x * s2 + objectNormal.y * c2; objectNormal.x = nx; }
  else { float nz = objectNormal.z * c2 - objectNormal.y * s2; objectNormal.y = objectNormal.z * s2 + objectNormal.y * c2; objectNormal.z = nz; } }
#ifdef USE_TANGENT
  vec3 objectTangent = vec3(tangent.xyz);
#endif`;
const KANAT_KONUM = `
vec3 transformed = vec3(position);
{ float yan = uEksen < 0.5 ? transformed.x : transformed.z;
  vec2 k = ykKanat(abs(yan)); float a = k.x, dd = k.y, kp = ykKapa();
  if (dd > 0.0) {
    float acik = 1.0 - 0.8 * kp;                                   // kapa = 1: kanat katlı (pike, tünek)
    float yeni = sign(yan) * (uGovde + dd * cos(a) * acik);
    float geri = dd * (0.10 * cos(ykFaz() * 6.2831 - dd * uGecik) * (1.0 - uSuzul) + 0.62 * kp) * uIleri;
    if (uEksen < 0.5) { transformed.x = yeni; transformed.z -= geri; }
    else { transformed.z = yeni; transformed.x -= geri; }
    transformed.y += dd * sin(a) * acik;
  } }`;
// Kenar ışığı: bakışa dik yüzeylerde yumuşak sıcak kenar + hafif taban ışıması (uzakta siyah leke gibi okunmasın)
const KENAR_FRAG = `#include <emissivemap_fragment>
  { vec3 vdK = normalize(vViewPosition); float rimK = pow(1.0 - clamp(abs(dot(normal, vdK)), 0.0, 1.0), 2.4);
    totalEmissiveRadiance += uKenar * rimK; }`;
const COZ_FRAG = `#include <clipping_planes_fragment>
  { vec2 q = floor(gl_FragCoord.xy * 0.5);
    float g = fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453);
    if (g > uGorun) discard; }`;

// Önceki onBeforeCompile (altDolgu) saklanır ve önce o çağrılır; önbellek anahtarı ikisini de içerir.
export function kanatYama2(kok, ayar = {}) {
  const s = oznitelikOlcu(kok), ekX = s.x >= s.z, yari = (ekX ? s.x : s.z) / 2, ornek = !!ayar.ornek, coz = !!ayar.cozunme;
  const U = { uFaz: { value: 0 }, uAci: { value: ayar.aci ?? 0.7 }, uGovde: { value: yari * (ayar.govde ?? 0.2) }, uEksen: { value: ekX ? 0 : 1 },
    uGecik: { value: (ayar.gecik ?? 1.2) / yari }, uSuzul: { value: 0 }, uKapa: { value: 0 }, uIleri: { value: ayar.ileri ?? 1 }, uGorun: { value: 1 } };
  const kenar = ayar.kenar ? new THREE.Color(ayar.kenar).multiplyScalar(ayar.kenarGuc ?? 0.6) : null; if (kenar) U.uKenar = { value: kenar };
  const bas = kanatBas(ornek), anahtar = 'kanat2' + (ornek ? 'o' : '') + (coz ? 'c' : '') + (kenar ? 'k' : '');
  kok.traverse(m => {
    if (!m.isMesh) return;
    // Material.clone onBeforeCompile'ı taşımaz: önceki yamayı (altDolgu) klonlamadan önce al
    const eski0 = m.material.hasOwnProperty('onBeforeCompile') ? m.material.onBeforeCompile : null, eskiAnahtar = eski0 ? m.material.customProgramCacheKey() : '';
    if (!ayar.paylas) m.material = m.material.clone();
    const mat = m.material, eski = eski0;
    mat.onBeforeCompile = (sh, r) => {
      if (eski) eski.call(mat, sh, r);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = bas + sh.vertexShader.replace('#include <beginnormal_vertex>', KANAT_NORMAL).replace('#include <begin_vertex>', KANAT_KONUM);
      if (coz) sh.fragmentShader = 'uniform float uGorun;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', COZ_FRAG);
      if (kenar) sh.fragmentShader = 'uniform vec3 uKenar;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', KENAR_FRAG);
    };
    mat.customProgramCacheKey = () => anahtar + '|' + eskiAnahtar;
    mat.needsUpdate = true;
    if (ayar.golge !== false) {
      const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });   // gölge de çırpsın
      dm.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = bas + sh.vertexShader.replace('#include <begin_vertex>', KANAT_KONUM); };
      dm.customProgramCacheKey = () => anahtar + '_derinlik'; m.customDepthMaterial = dm;
    } else m.castShadow = false;
  });
  return U;
}

// ---------------- Balık (Göl Bekçisi): kuyruğa doğru büyüyen S dalgası + C bükümü ----------------
const BALIK_BAS = `
uniform float uFaz, uGenlik, uDalga, uBukum, uUz, uIleri;
vec2 ykBalik(float z) {
  float s = z / uUz * uIleri;                                // +1 baş, -1 kuyruk
  float kuy = 1.0 - smoothstep(-1.0, 0.35, s); kuy *= kuy;   // baş sabit, kuyruk serbest
  float ac = uFaz * 6.2831 + s * uDalga;
  return vec2(sin(ac) * uGenlik * kuy + uBukum * kuy, cos(ac) * uDalga * uGenlik * kuy);
}
`;
const BALIK_NORMAL = `
vec3 objectNormal = vec3(normal);
objectNormal.z -= ykBalik(position.z).y * uIleri * objectNormal.x;
objectNormal = normalize(objectNormal);
#ifdef USE_TANGENT
  vec3 objectTangent = vec3(tangent.xyz);
#endif`;
const BALIK_KONUM = `
vec3 transformed = vec3(position);
transformed.x += ykBalik(position.z).x * uUz;`;
export function balikYama(kok, ayar = {}) {
  const s = oznitelikOlcu(kok);
  const U = { uFaz: { value: 0 }, uGenlik: { value: 0.10 }, uDalga: { value: 3.2 }, uBukum: { value: 0 }, uUz: { value: s.z / 2 }, uIleri: { value: ayar.ileri ?? 1 } };
  kok.traverse(m => {
    if (!m.isMesh) return;
    const eski = m.material.hasOwnProperty('onBeforeCompile') ? m.material.onBeforeCompile : null, eskiAnahtar = eski ? m.material.customProgramCacheKey() : '';
    m.material = m.material.clone();
    const mat = m.material;
    mat.onBeforeCompile = (sh, r) => {
      if (eski) eski.call(mat, sh, r);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = BALIK_BAS + sh.vertexShader.replace('#include <beginnormal_vertex>', BALIK_NORMAL).replace('#include <begin_vertex>', BALIK_KONUM);
    };
    mat.customProgramCacheKey = () => 'balik|' + eskiAnahtar; mat.needsUpdate = true;
    const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    dm.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = BALIK_BAS + sh.vertexShader.replace('#include <begin_vertex>', BALIK_KONUM); };
    dm.customProgramCacheKey = () => 'balik_derinlik'; m.customDepthMaterial = dm;
  });
  return U;
}

// ---------------- Sürü: tek InstancedMesh, örnek başına konum, hız, katlanma ----------------
// geo: başı +z, kanadı x ekseninde, boyu dünya ölçüsünde pişirilmiş geometri.
export class Suru {
  constructor(S, geo, mat, n, ayar = {}) {
    this.n = n; this.geo = geo;
    this.aKapa = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); this.aKapa.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aKapa', this.aKapa);
    this.im = new THREE.InstancedMesh(geo, mat.clone(), n); this.im.frustumCulled = false; this.im.castShadow = false; this.im.receiveShadow = false;
    this.im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.U = kanatYama2(this.im, { ornek: true, paylas: true, golge: false, aci: ayar.aci ?? 0.8, gecik: ayar.gecik ?? 0.8, govde: ayar.govde ?? 0.2, kenar: ayar.kenar, kenarGuc: ayar.kenarGuc });
    if (ayar.ek) {     // S3: ek köşe/parça yaması (düşman tipleri: karışık tüy, saksağan deseni); önceki yama önce çalışır
      const m = this.im.material, once = m.onBeforeCompile, k0 = m.customProgramCacheKey();
      m.onBeforeCompile = (sh, r) => { once.call(m, sh, r); ayar.ek(sh); }; m.customProgramCacheKey = () => k0 + '|' + ayar.ekAnahtar; m.needsUpdate = true;
    }
    this.hz = ayar.hz ?? 3.3;
    this.poz = Array.from({ length: n }, () => V3()); this.hiz = Array.from({ length: n }, () => V3(0, 0, 1));
    this.yaw = new Float32Array(n); this.kapa = new Float32Array(n); this.gor = new Uint8Array(n).fill(1); this.yat = new Float32Array(n); this.bas = new Float32Array(n);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._s = V3(1, 1, 1); this._b = V3(); this._o = new THREE.Object3D();
    S.add(this.im);
  }
  guncelle(dt) {
    this.U.uFaz.value += dt * this.hz;
    const o = this._o;
    for (let i = 0; i < this.n; i++) {
      if (!this.gor[i]) { this._m.makeScale(0, 0, 0); this.im.setMatrixAt(i, this._m); continue; }
      o.position.copy(this.poz[i]); const h = this.hiz[i];
      if (h.lengthSq() > 1e-4) { this._b.copy(this.poz[i]).add(h); o.lookAt(this._b); this.yaw[i] = Math.atan2(h.x, h.z); }
      else { o.rotation.set(0, this.yaw[i], 0); o.rotateX(this.bas[i]); }
      if (this.yat[i]) o.rotateZ(this.yat[i]);
      if (this.olc) o.scale.setScalar(this.olc[i]);     // S2: gösteride kabarma
      o.updateMatrix(); this.im.setMatrixAt(i, o.matrix); this.aKapa.array[i] = this.kapa[i];
    }
    this.im.instanceMatrix.needsUpdate = true; this.aKapa.needsUpdate = true;
  }
}
// GLTF sahnesinden sürü geometrisi: başı +z'ye çevir, ortala, kanat açıklığını 'acik' metreye ölçekle
export function suruGeometri(kok, { donY = 0, acik = 1.6 } = {}) {
  let geo = null, mat = null; kok.updateMatrixWorld(true);
  kok.traverse(m => { if (!geo && m.isMesh) { geo = m.geometry.clone().applyMatrix4(m.matrixWorld); mat = m.material; } });
  if (!geo) return null;
  for (const a of Object.keys(geo.attributes)) if (geo.attributes[a].normalized) {   // nicemlenmiş öznitelik: float'a çevir
    const at = geo.attributes[a], f = new Float32Array(at.count * at.itemSize);
    for (let i = 0; i < at.count; i++) for (let j = 0; j < at.itemSize; j++) f[i * at.itemSize + j] = at.getComponent(i, j);
    geo.setAttribute(a, new THREE.BufferAttribute(f, at.itemSize));
  }
  if (donY) geo.rotateY(donY);
  geo.computeBoundingBox(); const c = geo.boundingBox.getCenter(V3()); geo.translate(-c.x, -c.y, -c.z);
  geo.computeBoundingBox(); const s = geo.boundingBox.getSize(V3()); geo.scale(acik / s.x, acik / s.x, acik / s.x);
  return { geo, mat };
}

// ---------------- Sahnedeki canlılar ----------------
let C = null;
export const Canli = {
  reis: null, baykus: null, bekci: null, guvercin: null, karga: null,
  kur(ctx, { reis, baykus, bekci, kargaLod, kusLod }) {
    C = ctx; const { d, V3: _v } = ctx; const S = d.S;
    // Karga Reisi: dış grup yöne bakar (+z), iç grup modeli +x'ten +z'ye çevirir
    if (reis) {
      // kenar ışığı: sıcak, yumuşak (korkutucu değil); uzakta siyah nokta gibi okunmasın
      const U = kanatYama2(reis, { aci: 0.55, gecik: 1.2, govde: 0.18, kenar: 0xffc890, kenarGuc: 0.32 });
      const m = ctx.oturt(reis, 7); m.position.y -= 1.6; const ic = new THREE.Group(); ic.add(m); ic.rotation.y = -Math.PI / 2;
      const g = new THREE.Group(); g.add(ic); S.add(g);
      const goz = this.gozKur(g, ctx);
      this.reis = { g, ic, U, faz: 0, mod: 'devriye', a: 0, hz: 1.2, suzul: 0, yat: 0, goz };
    }
    if (baykus) {
      const U = kanatYama2(baykus, { aci: 0.9, gecik: 1.8, govde: 0.2, cozunme: true }); U.uGorun.value = 0.35;
      const m = ctx.oturt(baykus, 9); m.position.y -= 2; const ic = new THREE.Group(); ic.add(m); ic.rotation.y = -Math.PI / 2;
      const g = new THREE.Group(); g.add(ic); S.add(g);
      this.baykus = { g, ic, U, faz: 0, mod: 'devriye', a: 0 };
    }
    if (bekci) {
      const U = balikYama(bekci);
      const m = ctx.oturt(bekci, 16); m.position.y = -1.6; const g = new THREE.Group(); g.add(m); g.position.set(170, -8, 190); S.add(g);
      this.bekci = { g, U, t: 0, sonraki: 8 + ctx.rnd() * 11, faz: 'bekle', u: 0, yer: V3(170, 0, 190), yon: V3(1, 0, 0), s: 0 };
    }
    // Uzak güvercin sürüsü: Şafak Kıyısı kumsalında yem toplar, oyuncu 25 m'ye girince havalanır
    if (kusLod) {
      const sg = suruGeometri(kusLod, { acik: 1.5 });
      if (sg) {
        const n = (ctx.AZ ?? ctx.DOKUN) ? 8 : 12, ev = [], R = ctx.rnd;
        for (let i = 0; i < 1500 && ev.length < n; i++) { const x = -70 + R() * 140, z = -500 + R() * 130;
          if (ctx.yukseklik(x, z) > 0.4 && Math.hypot(x, z + 445) > 30 && Math.hypot(x, z + 445) < 70) ev.push(V3(x, ctx.zemin(x, z) + 0.45, z)); }
        if (ev.length) {
          const s = new Suru(S, sg.geo, sg.mat, ev.length, { hz: 3.4, aci: 0.85, gecik: 0.8 });
          ev.forEach((p, i) => { s.poz[i].copy(p); s.hiz[i].set(0, 0, 0); s.kapa[i] = 1; s.bas[i] = 0; s.yaw[i] = R() * TAM; });
          this.guvercin = { s, ev, durum: 'yer', t: 0, merkez: ev[0].clone(), yaw: ev.map(() => R() * TAM), gagala: ev.map(() => R() * 3) };
        }
      }
    }
    // Karga sürüsü (Karga Reisi'nin 8 kargası): değirmen çatısında tüner. Hareketi boss.js sürer.
    if (kargaLod) {
      const sg = suruGeometri(kargaLod, { donY: -Math.PI / 2, acik: 2.7 });
      // 1,6 kat büyük (1,7 m'den 2,7 m kanat açıklığı) ve hafif kenar ışığı: uzakta okunur
      if (sg) { const s = new Suru(S, sg.geo, sg.mat, 8, { hz: 3.1, aci: 0.8, gecik: 0.8, kenar: 0xcfd8ff, kenarGuc: 0.32 }); s.im.visible = false; this.karga = { s }; }
    }
  },
  // Reis'in göz parıltısı: başın ön yüzünde iki küçük sıcak ışık (sis ve uzaklıkta da görünür, yumuşak)
  gozKur(g, ctx, olcuAd = 'gozOlcu', renk = 0xffe6a8) {
    g.updateMatrixWorld(true); const v = V3(), l = [];
    let zmax = -1e9; g.traverse(m => { if (!m.isMesh) return; const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); l.push(v.x, v.y, v.z); if (v.z > zmax) zmax = v.z; } });
    // baş: gaga ucunun 0,4-0,75 m gerisi (7 m'lik modelde). Göz: başın üst yüzünün biraz altı, yanlarda
    const ic0 = zmax - 0.75, ic1 = zmax - 0.4; let yU = -1e9, n = 0, cx = 0;
    for (let i = 0; i < l.length; i += 3) if (l[i + 2] > ic0 && l[i + 2] < ic1) { yU = Math.max(yU, l[i + 1]); cx += l[i]; n++; }
    if (!n) return null; cx /= n; const cy = yU - 0.16; let xs = 0;
    for (let i = 0; i < l.length; i += 3) if (l[i + 2] > ic0 && l[i + 2] < ic1 && Math.abs(l[i + 1] - cy) < 0.08) xs = Math.max(xs, Math.abs(l[i] - cx));
    C = ctx; this[olcuAd] = { zmax: +zmax.toFixed(2), cx: +cx.toFixed(2), cy: +cy.toFixed(2), xs: +xs.toFixed(2), yU: +yU.toFixed(2), n };
    const mat = new THREE.SpriteMaterial({ map: ctx.sisDokusu(), color: renk, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    const gz = [];
    const ic = g.children[0];                              // gözler gövdeyle birlikte salınsın: iç gruba bağla
    for (const s of [-1, 1]) { const sp = new THREE.Sprite(mat); sp.position.copy(ic.worldToLocal(V3(cx + s * Math.max(0.08, xs * 0.92), cy, zmax - 0.58)));
      sp.scale.setScalar(0.26); sp.renderOrder = 8; ic.add(sp); gz.push(sp); }
    return { gz, mat, bas: V3(cx, cy, zmax) };
  },
  // Göl Bekçisi sıçrayış yeri: oyuncunun 80-140 m uzağında, derin suda (tohumlu, 8-19 sn arayla)
  bekciYer(p) {
    const R = C.rnd; let en = null, eh = 0;
    for (let i = 0; i < 40; i++) { const a = R() * TAM, r = 80 + R() * 60, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, h = C.yukseklik(x, z);
      if (Math.hypot(x, z) > 560) continue;
      if (h < -4) return V3(x, 0, z);
      if (h < eh) { eh = h; en = V3(x, 0, z); } }          // derin yer yoksa halkadaki en derin su
    return en || V3(150 + (R() - 0.5) * 60, 0, 170 + (R() - 0.5) * 60);
  },
  guncelle(dt, oyuncu) {
    const t = C.O.t;
    const R = this.reis;
    if (R && !R.donuk) {
      // devriye: 4 çırpış (1,2 Hz) + 2 sn süzülme döngüsü
      R.faz += dt * R.hz * (1 - R.suzul * 0.85);
      if (R.mod === 'devriye') {
        const dong = (t % 5.33), suz = dong > 3.33 ? 1 : 0; R.suzul += (suz - R.suzul) * (1 - Math.exp(-dt * 2.5));
        R.a += dt * 0.12; const a = R.a;
        R.g.position.set(-355 + Math.cos(a) * 40, 58 + Math.sin(t * 0.5) * 3, 55 + Math.sin(a) * 40);
        R.g.lookAt(R.g.position.x - Math.sin(a), R.g.position.y, R.g.position.z + Math.cos(a)); R.g.rotateZ(-0.22);
        R.U.uKapa.value += (0 - R.U.uKapa.value) * (1 - Math.exp(-dt * 3));
      }
      R.U.uFaz.value = R.faz; R.U.uSuzul.value = R.suzul;
      R.ic.position.y = -Math.sin(R.faz * TAM) * 0.06 * 7 * (1 - R.suzul);     // kanat aşağı vururken gövde yükselir
      if (R.goz) R.goz.mat.opacity = (R.gozGuc ?? 1) * (0.75 + 0.2 * Math.sin(t * 2.3));
    }
    const B = this.baykus;
    if (B && !B.donuk) {
      const dong = t % 5.5, suz = B.suzul !== undefined ? B.suzul : dong > 2.5 ? 1 : 0; B.U.uSuzul.value += (suz - B.U.uSuzul.value) * (1 - Math.exp(-dt * 1.5));
      B.faz += dt * (B.hz ?? 0.8) * (1 - B.U.uSuzul.value * 0.9); B.U.uFaz.value = B.faz;   // P6: boss sırasında golge.js hızı ve süzülmeyi verir
      if (B.mod === 'devriye') { B.a += dt * 0.05; const a = B.a;
        B.g.position.set(-280 + Math.cos(a) * 70, 24 + Math.sin(t * 0.3) * 2, 330 + Math.sin(a) * 50);
        B.g.lookAt(B.g.position.x - Math.sin(a) * 70, B.g.position.y, B.g.position.z + Math.cos(a) * 50); B.g.rotateZ(-0.12); }
      B.ic.position.y = -Math.sin(B.faz * TAM) * 0.06 * 9 * (1 - B.U.uSuzul.value);
    }
    const K = this.bekci;
    if (K && !K.donuk && K.mod !== 'boss') {   // P7: Bekçi dövüşe hazırlanınca bekci.js sürer
      K.t += dt;
      if (K.faz === 'bekle') {
        K.U.uFaz.value += dt * 0.9; K.U.uGenlik.value = 0.10; K.g.position.y = -9;
        if (K.t >= K.sonraki) {
          K.yer.copy(this.bekciYer(oyuncu)); const a = C.rnd() * TAM; K.yon.set(Math.cos(a), 0, Math.sin(a));
          K.faz = 'sicra'; K.u = 0; K.s = 0; K.aralik = +K.t.toFixed(2); K.t = 0;
          C.olay('bekci_sicra', { x: +K.yer.x.toFixed(1), z: +K.yer.z.toFixed(1), aralik: K.aralik, uzak: +Math.hypot(K.yer.x - oyuncu.x, K.yer.z - oyuncu.z).toFixed(1) });
        }
      } else {
        K.u += dt / 1.6; const u = Math.min(1, K.u);
        K.U.uFaz.value += dt * 2.4; K.U.uGenlik.value = 0.16;
        const y = -6 + 9 * Math.sin(u * Math.PI), vy = 9 * Math.PI * Math.cos(u * Math.PI) / 1.6, vh = 10 / 1.6;
        K.g.position.set(K.yer.x + K.yon.x * (u - 0.5) * 10, y, K.yer.z + K.yon.z * (u - 0.5) * 10);
        K.g.lookAt(K.g.position.x + K.yon.x * vh, y + vy, K.g.position.z + K.yon.z * vh);
        if (K.s === 0 && u > 0.12) { K.s = 1; C.sicrama(V3(K.g.position.x, 0, K.g.position.z), 1.0); }
        if (K.s === 1 && u > 0.85) { K.s = 2; C.sicrama(V3(K.g.position.x, 0, K.g.position.z), 1.4); }
        if (K.u >= 1) { K.faz = 'bekle'; K.t = 0; K.sonraki = 8 + C.rnd() * 11; }
      }
    }
    // güvercin sürüsü
    const G = this.guvercin;
    if (G) {
      const s = G.s, n = s.n; G.t += dt;
      if (G.durum === 'goc') {                                   // Ç3 güvercin göçü: kanyondan göle akar, sis denizinin üstünde kaybolur
        for (let i = 0; i < n; i++) { const tt = Math.max(0, G.t - i * 0.12), hedef = V3(4 + ((i % 4) - 1.5) * 5 + Math.sin(tt + i) * 2, 9 + (i % 3) * 2.5 + tt * 1.2, -400 + tt * 17);
          const ist = hedef.sub(s.poz[i]).multiplyScalar(1.6); if (ist.length() > 20) ist.setLength(20);
          s.hiz[i].lerp(ist, 1 - Math.exp(-dt * 2.5)); s.poz[i].addScaledVector(s.hiz[i], dt); s.kapa[i] = 0; s.bas[i] = 0; }
        if (G.t > 16) { G.durum = 'gitti'; C.olay('goc_bitti'); }
      } else if (G.durum === 'gitti') { G.gizli = true; }
      else if (G.durum === 'yer') {
        for (let i = 0; i < n; i++) { G.gagala[i] += dt; const g = G.gagala[i] % 3; s.bas[i] = g < 0.4 ? 0.5 * Math.sin(g / 0.4 * Math.PI) : 0; s.hiz[i].set(0, 0, 0);
          s.poz[i].copy(G.ev[i]); s.kapa[i] = 1; }
        let en = 1e9; for (const p of G.ev) en = Math.min(en, p.distanceTo(oyuncu));
        if (en < 25 && C.O.asama === 'ucus') { G.durum = 'kalk'; G.t = 0; C.olay('suru_kalk', { uzak: +en.toFixed(1) }); C.Ses.cal('kanat', 0.9); C.Ses.cal('kanat', 0.6);
          for (let i = 0; i < n; i++) { const a = C.rnd() * TAM; s.hiz[i].set(Math.cos(a) * 4, 7 + C.rnd() * 3, Math.sin(a) * 4); s.bas[i] = 0; } }
      } else if (G.durum === 'kalk') {
        // havalan, oyuncudan uzaklaşan geniş bir yayda dön, 20 sn sonra yerine kon
        const mx = G.ev[0].x, mz = G.ev[0].z;
        for (let i = 0; i < n; i++) {
          const a = G.t * 0.35 + i * 0.4, hedef = V3(mx + Math.cos(a) * 40, 16 + (i % 3) * 2 + Math.sin(G.t + i) * 1.5, mz + Math.sin(a) * 40 - 20);
          if (G.t > 18) hedef.copy(G.ev[i]).add(V3(0, Math.max(0, (21 - G.t)) * 3, 0));
          const ist = hedef.sub(s.poz[i]).multiplyScalar(1.4); if (ist.length() > 14) ist.setLength(14);
          s.hiz[i].lerp(ist, 1 - Math.exp(-dt * 2)); s.poz[i].addScaledVector(s.hiz[i], dt);
          s.kapa[i] = G.t > 20 ? Math.min(1, (G.t - 20) * 2) : 0;
        }
        if (G.t > 21.5) { let en = 1e9; for (const p of G.ev) en = Math.min(en, p.distanceTo(oyuncu)); if (en > 30) { G.durum = 'yer'; C.olay('suru_kondu'); } }
      }
      // ekrandan uzaksa çizme (sürü InstancedMesh'i kırpılmaz)
      let yakin = false; const kp = C.d.C.position; for (let i = 0; i < n; i++) if (s.poz[i].distanceToSquared(kp) < 320 * 320) { yakin = true; break; }
      s.im.visible = yakin && !G.gizli; if (yakin) s.guncelle(dt);
    }
    if (this.karga && this.karga.s.im.visible) this.karga.s.guncelle(dt);
  },
  goc() { const G = this.guvercin; if (!G || G.durum === 'gitti' || G.durum === 'goc') return false; G.durum = 'goc'; G.t = 0; G.gizli = false;
    for (let i = 0; i < G.s.n; i++) { const a = C.rnd() * TAM; G.s.hiz[i].set(Math.cos(a) * 3, 8, Math.sin(a) * 3 + 4); } return true; },
  gocBitti() { const G = this.guvercin; if (G) { G.durum = 'gitti'; G.gizli = true; G.s.im.visible = false; } },
  // test kancası: bir canlıyı sabit faz ve konumda dondur (yön karesi)
  gizle(ad, g) { const o = this[ad]; if (o && o.s) { o.gizli = g; o.s.im.visible = !g; } else if (o && o.g) o.g.visible = !g; },
  dondur(ad, faz, poz, yaw = 0) {
    const o = this[ad]; if (!o) return false;
    if (faz === null) { o.donuk = false; if (o.U.uGorun) o.U.uGorun.value = 0.35; return true; }
    o.donuk = true; o.U.uFaz.value = faz;
    if (o.U.uSuzul) o.U.uSuzul.value = 0; if (o.U.uGorun) o.U.uGorun.value = 1; if (o.U.uKapa) o.U.uKapa.value = 0; if (o.U.uGenlik) o.U.uGenlik.value = 0.16;
    if (o.ic) o.ic.position.y = 0;
    o.g.position.set(poz[0], poz[1], poz[2]); o.g.rotation.set(0, yaw, 0);
    return true;
  },
  bilgi() {
    const p = o => o ? o.g.position.toArray().map(x => +x.toFixed(1)) : null;
    return { reis: p(this.reis), baykus: p(this.baykus), bekci: p(this.bekci), bekciFaz: this.bekci?.faz, guvercin: this.guvercin ? { durum: this.guvercin.durum, n: this.guvercin.s.n, merkez: this.guvercin.s.poz.reduce((a, v) => a.add(v), V3()).multiplyScalar(1 / this.guvercin.s.n).toArray().map(x => +x.toFixed(1)), ev: this.guvercin.ev.map(v => [+v.x.toFixed(1), +v.y.toFixed(1), +v.z.toFixed(1)]) } : null,
      karga: this.karga ? this.karga.s.n : 0 };
  },
};
