// Kuşlar ve balık. Kanat çırpma: spike3d_v3/kanat.html içindeki shader yaması AYNEN (iskelet yok,
// kanat altı açık gri düzeltmesi dahil). Ek olarak dalış için uKapa katlaması yamadan SONRA eklenir;
// uKapa=0 iken kanat.html ile birebir aynı sonuç verir.
import * as THREE from 'three';
import { mergeBasit } from './dunya.js';

// ---- kanat.html'den aynen alınan yama ----
function kanatHtmlYamasi(sh) {
  sh.fragmentShader = 'varying float vAlt;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74,0.77,0.81)*(0.8+0.6*length(diffuseColor.rgb)), vAlt*0.9);`);
  sh.vertexShader = 'uniform float uZaman,uGovde,uAci,uEksen;\nvarying float vAlt;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', `
      { float y0 = uEksen<0.5 ? position.x : position.z;
        vAlt = smoothstep(uGovde*0.8, uGovde*1.6, abs(y0)) * (1.0 - smoothstep(-0.5, 0.05, normal.y)); }
      vec3 objectNormal = vec3( normal );
      { float yn = uEksen<0.5 ? position.x : position.z;
        float dn = max(abs(yn)-uGovde,0.0);
        float an = sin(uZaman*6.2831)*uAci * smoothstep(0.0,1.0,dn/(uGovde*3.5)) * sign(yn);
        float c2=cos(an), s2=sin(an);
        if(uEksen<0.5){ float nx=objectNormal.x*c2-objectNormal.y*s2; float ny=objectNormal.x*s2+objectNormal.y*c2; objectNormal.x=nx; objectNormal.y=ny; }
        else { float nz=objectNormal.z*c2-objectNormal.y*s2; float ny=objectNormal.z*s2+objectNormal.y*c2; objectNormal.z=nz; objectNormal.y=ny; } }
      #ifdef USE_TANGENT
        vec3 objectTangent = vec3( tangent.xyz );
      #endif`).replace('#include <begin_vertex>', `
      vec3 transformed=vec3(position);
      float yan = uEksen<0.5 ? transformed.x : transformed.z;
      float d = max(abs(yan)-uGovde,0.0);
      float a = sin(uZaman*6.2831)*uAci * smoothstep(0.0,1.0,d/(uGovde*3.5));
      float ca=cos(a), sa=sin(a);
      float yeniYan = sign(yan)*(uGovde + d*ca);
      float yeniY = transformed.y + d*sa;
      if(uEksen<0.5) transformed.x = abs(yan)>uGovde ? yeniYan : yan; else transformed.z = abs(yan)>uGovde ? yeniYan : yan;
      if(abs(yan)>uGovde) transformed.y = yeniY;` + KATLA);
}
// Ek: dalışta kanadı gövdeye katla (kanat ucu geriye ve gövdeye yaklaşır). uKapa=0 iken etkisiz.
const KATLA = `
      if(uKapa>0.001){
        float yk = uEksen<0.5 ? transformed.x : transformed.z;
        float dk = max(abs(yk)-uGovde*0.7,0.0);
        float yeniK = sign(yk)*(min(abs(yk),uGovde*0.7) + dk*(1.0-0.8*uKapa));
        if(uEksen<0.5){ transformed.x = yeniK; transformed.z -= dk*0.62*uKapa*uIleri; }
        else { transformed.z = yeniK; transformed.x -= dk*0.62*uKapa*uIleri; }
        transformed.y += dk*0.10*uKapa;
      }`;

export function kanatYama(kok, U) {
  kok.traverse(m => {
    if (!m.isMesh) return;
    m.castShadow = true; m.receiveShadow = false;
    m.material = m.material.clone();
    m.material.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      kanatHtmlYamasi(sh);
      sh.vertexShader = 'uniform float uKapa,uIleri;\n' + sh.vertexShader;
      // Kuşa özel dolgu ışığı: kameradan gelen yumuşak ışık + sırt aydınlığı + sıcak kenar.
      // Güneşe karşı ve arkadan bakışta da tüy rengi ve deseni okunur (kara siluet olmaz).
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { float on = max(dot(normal, vec3(0.0, 0.0, 1.0)), 0.0);
        vec3 nW = inverseTransformDirection(normal, viewMatrix);
        float ust = 0.5 + 0.5 * nW.y;
        reflectedLight.indirectDiffuse += diffuseColor.rgb * (0.26 * on + 0.22 * ust + 0.06);
        float rim = pow(1.0 - saturate(dot(normal, geometryViewDir)), 3.0);
        reflectedLight.indirectDiffuse += vec3(0.95, 0.88, 0.72) * rim * 0.30; }`);
    };
    m.material.customProgramCacheKey = () => 'kanat_dolgu';
    m.material.needsUpdate = true;
    // gölge de kanatla birlikte çırpsın
    const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    dm.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      const parca = { vertexShader: sh.vertexShader, fragmentShader: '' };
      kanatHtmlYamasi(parca);
      sh.vertexShader = 'uniform float uKapa,uIleri;\n' + parca.vertexShader;
    };
    dm.customProgramCacheKey = () => 'kanat_derinlik';
    m.customDepthMaterial = dm;
  });
}

// Turna balığı: kuyruk yüzme dalgası (gövde ekseni z, baş +z)
export function turnaYama(kok, U) {
  kok.traverse(m => {
    if (!m.isMesh) return;
    m.material = m.material.clone();
    m.material.onBeforeCompile = sh => {
      sh.uniforms.uZaman = U.uZaman; sh.uniforms.uHiz = U.uHiz;
      sh.vertexShader = 'uniform float uZaman,uHiz;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float kuyruk = (1.0 - smoothstep(-0.5, 0.25, position.z));
        transformed.x += sin(uZaman*uHiz*6.2831 - position.z*7.0) * 0.07 * kuyruk * (0.6+0.4*kuyruk);`);
    };
    m.material.customProgramCacheKey = () => 'turna';
    m.material.needsUpdate = true;
  });
}

// ---- Yer tutucular (dosya yoksa) ----
export function yerTutucuKus(renk) {
  const govde = new THREE.SphereGeometry(0.11, 16, 10); govde.scale(1, 0.9, 1.9);
  const bas = new THREE.SphereGeometry(0.07, 12, 8); bas.translate(0, 0.05, 0.2);
  const kanat = new THREE.BoxGeometry(0.98, 0.015, 0.22, 12, 1, 1);
  const kuyruk = new THREE.BoxGeometry(0.16, 0.012, 0.18); kuyruk.translate(0, 0, -0.27);
  const geo = mergeBasit([govde, bas, kanat, kuyruk]);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: renk, roughness: 0.7 }));
  const g = new THREE.Group(); g.add(m); return g;
}
export function yerTutucuTurna() {
  const geo = new THREE.SphereGeometry(0.1, 16, 10); geo.scale(0.9, 1, 4.8);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x4b5a32, roughness: 0.6 }));
  const g = new THREE.Group(); g.add(m); return g;
}

// ---- Kuş nesnesi ----
// kaynak: GLTF sahnesi. donus: modelin başını +Z'ye çeviren Y dönüşü. boy: dünya ölçeği.
export class Kus {
  constructor(kaynak, { donus = 0, boy = 1 } = {}) {
    this.grup = new THREE.Group();     // dünya konumu, yön, yatış
    this.takla = new THREE.Group();    // takla dönüşü
    this.yon = new THREE.Group();      // modeli +Z'ye çevirir
    this.grup.add(this.takla); this.takla.add(this.yon);
    this.grup.rotation.order = 'YXZ';
    const o = kaynak;
    const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
    o.position.sub(c); this.yon.add(o);
    const ekX = s.x >= s.z, yari = (ekX ? s.x : s.z) / 2;
    this.U = { uZaman: { value: 0 }, uGovde: { value: yari * 0.22 }, uAci: { value: 0.9 }, uEksen: { value: ekX ? 0 : 1 },
      uKapa: { value: 0 }, uIleri: { value: 1 } };
    kanatYama(o, this.U);
    this.yon.rotation.y = donus;
    const r = Math.max(s.x, s.y, s.z); this.yon.scale.setScalar(boy / r);
    this.faz = Math.random(); this.cirpHiz = 0.45; this.aci = 0.25; this.kapa = 0;
    this.hHiz = 0.45; this.hAci = 0.25; this.hKapa = 0; this.dondur = false;
  }
  hedef(hiz, aci, kapa = 0) { this.hHiz = hiz; this.hAci = aci; this.hKapa = kapa; }
  guncelle(dt) {
    const k = 1 - Math.exp(-dt * 7);
    this.cirpHiz += (this.hHiz - this.cirpHiz) * k; this.aci += (this.hAci - this.aci) * k; this.kapa += (this.hKapa - this.kapa) * k;
    if (!this.dondur) this.faz += dt * this.cirpHiz;
    this.U.uZaman.value = this.faz; this.U.uAci.value = this.aci; this.U.uKapa.value = this.kapa;
  }
}
