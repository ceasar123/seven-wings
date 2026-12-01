// Yedi Kanat v3 · B2-P0 giriş: ?bolum=2 ise Bölüm 2 sahnesi (js/b2/), değilse Bölüm 1 (js/oyun.js, değişmedi).
// İki bölüm aynı sayfada birlikte yüklenmez: B1 sahnesi B2 açıkken hiç kurulmaz.
const B = new URLSearchParams(location.search).get('bolum');
const B2ACIK = new URLSearchParams(location.search).get('b2') === '1';     // JAM (Game Off 2026): Bölüm 2 yarım, yalnız ?b2=1 ile açılır; kod silinmedi
if (B === '2' && B2ACIK) import('./b2/oyun2.js').catch(e => console.error('bölüm 2 yüklenemedi', e));
else import('./oyun.js').catch(e => console.error('bölüm 1 yüklenemedi', e));
