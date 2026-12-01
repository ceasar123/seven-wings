// Yedi Kanat v3 · Tüy ışığı cüzdanı ve yuva taşı geliştirme menüsü.
// Işık önce cebe girer; yuva taşına konunca yuvaya yatar ve kalıcı olur. Sersemleyince yalnız cepten düşer.
// Satın alma geri alınmaz; bedeli yetmeyen satır soluk ve basılamaz. Menü yuva taşına konunca açılır, kalkınca kapanır.
import { DENGE, GELISIM, SV } from './denge.js';

const W = { cep: 0, yuva: 0, toplam: 0 };
let C = null, panel = null;

export const Gelisim = {
  W,
  kur(ctx) { C = ctx; panel = document.getElementById('yuva'); this.ciz(); },
  kazan(n) { n = Math.max(0, Math.round(n)); W.cep += n; W.toplam += n; C?.olay('isik', { n, cep: W.cep }); C?.isikHud?.(n); return W.cep; },
  cepKaybet(n) { const k = Math.min(W.cep, Math.max(0, Math.round(n))); W.cep -= k; if (k) C?.olay('isik_kayip', { n: k }); C?.isikHud?.(-k); return k; },
  yatir() { const n = W.cep; W.yuva += n; W.cep = 0; C?.olay('yatir', { n, yuva: W.yuva }); C?.isikHud?.(0); this.ciz(); return n; },
  durum() { return { cep: W.cep, yuva: W.yuva, toplam: W.toplam, gelisim: { ...SV } }; },
  bedel(k) { const s = SV[k]; return s >= 3 ? null : DENGE.bedel[s]; },
  satinAl(k) {
    if (!(k in SV)) return false;
    const b = this.bedel(k); if (b === null || W.yuva < b) { C?.olay('satin_red', { k }); return false; }
    W.yuva -= b; SV[k]++; C?.olay('satin', { k, sv: SV[k], bedel: b });
    C?.satinSonra?.(k); C?.isikHud?.(0); this.ciz(); return true;
  },
  yukle(v) { W.yuva = v.isik | 0; W.cep = v.cep | 0; W.toplam = v.toplam | 0; for (const g of GELISIM) SV[g.k] = (v.gelisim || {})[g.k] | 0; this.ciz(); },
  ac(a) { if (!panel) return; panel.classList.toggle('gorunur', a); this.acik = a; if (a) this.ciz(); C?.olay(a ? 'yuva_ac' : 'yuva_kapa'); },
  // satırlar GELISIM tablosundan üretilir; metinler metin.js
  ciz() {
    if (!panel || !C) return; const M = C.M;
    panel.querySelector('#yuva_isik').textContent = `${M('yuvaIsik')} ${W.yuva}`;
    const kap = panel.querySelector('#yuva_dallar'); kap.innerHTML = '';
    for (const kus of ['adana', 'ankara', 'ortak', 'savas']) {     // S3: dördüncü sütun savaş
      const sut = document.createElement('div'); sut.className = 'yuva_sutun';
      for (const g of GELISIM.filter(x => x.kus === kus)) {
        const sv = SV[g.k], b = this.bedel(g.k), el = document.createElement('button');
        el.className = 'dal' + (b === null ? ' tam' : W.yuva < b ? ' soluk' : ''); el.dataset.k = g.k;
        el.innerHTML = `<span class="dal_simge s_${kus}"></span><span class="dal_ic"><span class="dal_ad"></span>` +
          `<span class="dal_alt"><span class="noktalar">${[0, 1, 2].map(i => `<i class="${i < sv ? 'dolu' : ''}"></i>`).join('')}</span>` +
          `<span class="dal_bedel">${b === null ? '' : b}</span></span></span>`;
        el.querySelector('.dal_ad').textContent = M('d_' + g.k); el.title = M('a_' + g.k);
        el.addEventListener('pointerdown', e => {
          e.preventDefault(); e.stopPropagation();
          const ok = this.satinAl(g.k); panel.querySelector('#yuva_not').textContent = M('a_' + g.k);
          if (!ok) { el.classList.remove('red'); void el.offsetWidth; el.classList.add('red'); }
        });
        sut.appendChild(el);
      }
      kap.appendChild(sut);
    }
  },
  dallar: GELISIM,
};
