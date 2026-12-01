# Yedi Kanat v3 · S7 zorunlu kabul (C): İNSAN GİBİ OYNA. TR masa + TR telefon + EN masa bölüm sonuna (bitiş kartı) ulaşmalı.
# Kurallar: oto pilot YOK, ışınlama YOK, OYUN.* yazma/kısayol kancası YOK (Proxy ile sayılır; ilerle/ilerleInce = oyun saatini
# hızlandırma, swiftshader'da GPU olmadığı için serbest). Girdi yalnız gerçek olay: masada CDP klavye (Playwright keyboard.down/up/press),
# telefonda CDP dokunma (Input.dispatchTouchEvent: çubuk sürükleme, ▲▼, GÜÇ, portre = DEĞİŞ, KON, KANAT/GAGA/TAKLA). Başla düğmesine
# gerçek tık/dokunuş. Karar test/s7_insan.js'te: pusula şeridini DOM'dan okur, ekrandaki altyazıyı okur ("E tuşuna bas", "Ankara'ya geç"),
# GÜÇ düğmesinin bekleme sınıfına bakar; boss telgrafını (kabarma, pırıltı halkası, dalga, pike) okuma kancası OYUN.boss.bilgi üzerinden (yalnız okuma).
# Bayraklar &savas=1&s4=1&s6=1&manzara=1 = oyundaki (test dışı) davranışın tamamı açık.
# Takılırsa: kare + son altyazı + görev satırı kanit/s7/insan_* altına.
# S8: s7_insan.py'nin genellemesi. Kullanım: python -I test/s8_insan.py <klasör: oyun|red_oyun_...> <ek bayrak: '-' ya da '&s8=1&kolay=1'> <etiket> [tr_masa tr_tel en_masa]
# Ölçüm: bölüm boyunca basılan FARKLI eylem tuşu (J,K,L,F,Q,E; yön/irtifa sayılmaz), Bekçi süresi (adim_sure 'bekci').
import asyncio, collections, json, math, os, sys, time
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ortak import ARG, KANIT, KOK, Sunucu, sayfa
import functools, http.server, threading
DIZIN, EK, ETIKET = sys.argv[1], ('' if sys.argv[2] == '-' else sys.argv[2]), sys.argv[3]
def sunucu_ac(port):
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(Sunucu, directory=os.path.join(KOK, DIZIN)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{port}/index.html'

BOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), os.environ.get('BOT_JS', 's8_insan.js'))
OUT = os.path.join(KANIT, 's8'); os.makedirs(OUT, exist_ok=True)
SONUC = {'kontroller': {}, 'hatalar': [], 'uyarilar': [], 'olcum': {}}
# OYUN üzerinde yalnız okuma ve zaman serbest; bunların dışındaki her çağrı "kısayol" sayılır
OKUMA = {'durum', 'olaylar', 'pusula', 'izBilgi', 'bitis', 'boss', 'durumlar', 'bilgi', 'kargaPoz', 'yavasPay', 'ilerle', 'ilerleInce', 'ciz', 'kapi', 'ortam',
         'muzik', 'savas', 'kam', 'kilitEkran', 'yazi', 'biyom', 'p1', 'halka', 'yildiz'}
YAKALA = """(() => { const say = window.KISAYOL = {}; const sar = (o, yol) => new Proxy(o, { get(t, k) { const v = t[k]; if (typeof k !== 'string') return v;
  if (typeof v === 'function') return (...a) => { if (!%s.has(k)) say[yol + k] = (say[yol + k] || 0) + 1; return v.apply(t, a); };
  if (v && typeof v === 'object' && !Array.isArray(v) && (k === 'boss' || k === 'savas' || k === 'kayit' || k === 'canli' || k === 'pirilti')) return sar(v, yol + k + '.');
  return v; } }); window.OYUN = sar(window.OYUN, ''); })()""" % ('new Set(' + json.dumps(sorted(OKUMA)) + ')')


def kontrol(ad, kosul, ayrinti=''):
    SONUC['kontroller'][ad] = {'gecti': bool(kosul), 'ayrinti': str(ayrinti)[:2500]}
    print(('GEÇTİ ' if kosul else 'KALDI ') + ad, str(ayrinti)[:1500], flush=True)


class Dokun:
    """telefon: gerçek dokunma olayları (CDP). Parmak 1 çubuk, parmak 2 ▲/▼, 3 tek dokunuşlar."""
    def __init__(self, pg, cdp): self.pg, self.cdp, self.cubuk, self.dikey, self.saldir, self.mer = pg, cdp, None, None, None, {}

    async def merkez(self, sel):
        if sel not in self.mer:
            r = await self.pg.evaluate(f"(() => {{ const r = document.querySelector('{sel}').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width]; }})()")
            self.mer[sel] = r
        return self.mer[sel]

    async def _gonder(self, tur, noktalar):
        await self.cdp.send('Input.dispatchTouchEvent', {'type': tur, 'touchPoints': [{'x': x, 'y': y, 'id': i, 'radiusX': 4, 'radiusY': 4, 'force': 1} for i, (x, y) in noktalar]})

    def _aktif(self):
        L = []
        if self.cubuk: L.append((1, self.cubuk))
        if self.dikey: L.append((2, self.dikey))
        if self.saldir: L.append((4, self.saldir))
        return L

    async def _kume(self, onceki, simdi):
        # CDP: touchStart/touchMove GÜNCEL parmak kümesini taşır; bu Chrome'da touchMove ile parmak eksiltmek pointerup üretmiyor (yoklama).
        # Parmak kalkınca: hepsini bırak (touchEnd), kalanları yeniden bas (çubuk parmağı merkezine iner, sonra kayar: insan da yeniden tutar).
        ids0, ids1 = {i for i, _ in onceki}, {i for i, _ in simdi}
        if ids0 - ids1:
            await self._gonder('touchEnd', [])
            if simdi:
                bas = [(i, (self.mer['#cubuk'][0], self.mer['#cubuk'][1]) if i == 1 else q) for i, q in simdi]
                await self._gonder('touchStart', bas)
                if bas != simdi: await self._gonder('touchMove', simdi)
            return
        if ids1 - ids0: await self._gonder('touchStart', simdi)
        elif simdi: await self._gonder('touchMove', simdi)

    async def uygula(self, tus):
        onceki = self._aktif()
        ileri = (1 if tus.get('KeyW') else 0) - (1 if tus.get('KeyS') else 0)
        don = (1 if tus.get('KeyA') else 0) - (1 if tus.get('KeyD') else 0)
        cx, cy, _ = await self.merkez('#cubuk')
        hedef = None if (ileri == 0 and don == 0) else (cx - don * 46, cy - ileri * 46)
        if hedef != self.cubuk:
            if self.cubuk is None and hedef is not None:     # parmak çubuğun ortasına iner, sonra kayar
                self.cubuk = (cx, cy); await self._kume(onceki, self._aktif()); onceki = self._aktif()
            self.cubuk = hedef
        dk = 'yuksel' if tus.get('Space') else 'alcal' if tus.get('ShiftLeft') else None
        hd = None
        if dk: x, y, _ = await self.merkez('#' + dk); hd = (x, y)
        if hd != self.dikey:
            if self.dikey is not None and hd is not None:     # ▲'den ▼'e: önce kaldır
                self.dikey = None; await self._kume(onceki, self._aktif()); onceki = self._aktif()
            self.dikey = hd
        sd = None
        if tus.get('KeyJ'): x, y, _ = await self.merkez('#kanat'); sd = (x, y)     # S8 kolay: SALDIR basılı (4. parmak)
        self.saldir = sd
        if self._aktif() != onceki: await self._kume(onceki, self._aktif())

    async def tek(self, sel):
        x, y, _ = await self.merkez(sel); a = self._aktif(); await self.merkez('#cubuk')
        await self._gonder('touchStart', a + [(3, (x, y))]); await self._kume(a + [(3, (x, y))], a)


TEL_ESLE = {'KeyE': '#guc', 'KeyQ': '#suru', 'KeyF': '#kon', 'KeyJ': '#kanat', 'KeyK': '#gaga', 'KeyL': '#takla'}


async def oyna(b, url, dil, cihaz, sinir_sn=1500):
    on = f'{ETIKET}_{dil}_{cihaz}'; tel = cihaz == 'tel'
    ctx, pg = await sayfa(b, url + f'?test=1&dil={dil}&savas=1&s4=1&s6=1&manzara=1' + EK + ('&dokun=1' if tel else ''), 844 if tel else 1280, 390 if tel else 720, tel, SONUC['hatalar'], SONUC['uyarilar'])
    cdp = await ctx.new_cdp_session(pg); dk = Dokun(pg, cdp) if tel else None
    await pg.add_script_tag(path=BOT); await pg.evaluate(YAKALA)
    # başla: gerçek tık / dokunuş
    if tel: await pg.tap('#b_basla')
    else: await pg.click('#b_basla')
    await pg.evaluate('OYUN.ilerle(0.2)')
    t0 = time.time(); basili = {}; adim = 0; bitti = False; son_ilerleme = (0, 0.0); takildi = None; kareler = {}
    vur_say = collections.Counter(); oyunT = 0.0; tut_onceki = False
    while True:
        k = await pg.evaluate('BOT.karar()')
        if k['bitti']: bitti = True; break
        # girdi: yalnız gerçek olay
        if k['tus'].get('KeyJ') and not tut_onceki: vur_say['KeyJ_tut'] += 1
        tut_onceki = bool(k['tus'].get('KeyJ'))
        if tel:
            await dk.uygula(k['tus'])
            for code in k['vur']:
                vur_say[code] += 1
                if code in TEL_ESLE and await pg.evaluate(f"(() => {{ const e = document.querySelector('{TEL_ESLE[code]}'); return !!e && e.offsetParent !== null; }})()"): await dk.tek(TEL_ESLE[code])
                else: vur_say['tel_yok_' + code] += 1
        else:
            for kod, v in k['tus'].items():
                if bool(v) != basili.get(kod, False):
                    basili[kod] = bool(v)
                    if v: await pg.keyboard.down(kod)
                    else: await pg.keyboard.up(kod)
            for code in k['vur']: vur_say[code] += 1; await pg.keyboard.press(code)
        # oyun saati (hızlandırma serbest)
        if k['dt'] < 0.099: await pg.evaluate(f"OYUN.ilerleInce({k['dt']}, {k['dt']})")
        else: await pg.evaluate('OYUN.ilerle(0.1)')
        oyunT += k['dt']; adim += 1
        if adim % 150 == 0:
            pu = await pg.evaluate('OYUN.pusula()'); d = await pg.evaluate('OYUN.durum()')
            ilerleme = (pu['adim'], d['bulunan'])
            print(f"{on} oyunT {oyunT:6.0f}s adim {pu['adim']} {pu['id']} {pu['uzakYazi']} gorev '{pu['gorev']}' kus {d['kus']} poz {d['poz']} gercek {round(time.time() - t0)}s", flush=True)
            if ilerleme != son_ilerleme[0]: son_ilerleme = (ilerleme, oyunT)
            if pu['id'] and pu['id'] not in kareler: kareler[pu['id']] = 1; await pg.evaluate('OYUN.ciz()'); await pg.screenshot(path=os.path.join(OUT, f'{on}_{pu["adim"]:02d}_{pu["id"]}.png'), timeout=120000)
            if oyunT - son_ilerleme[1] > 300:     # 5 dk oyun zamanı ilerleme yok: takıldı
                takildi = {'oyunT': round(oyunT), 'pusula': pu, 'durum': d, 'altyazi_son': (await pg.evaluate('BOT.altyazi'))[-4:]}; break
            if oyunT > sinir_sn: takildi = {'oyunT': round(oyunT), 'neden': 'süre sınırı', 'pusula': pu}; break
    await pg.evaluate('OYUN.ciz()'); await pg.screenshot(path=os.path.join(OUT, f'{on}_son.png'), timeout=120000)
    bt = await pg.evaluate('OYUN.bitis()'); ev = await pg.evaluate('OYUN.olaylar()'); kis = await pg.evaluate('window.KISAYOL')
    alt = await pg.evaluate('BOT.altyazi'); log = await pg.evaluate('BOT.log'); A = [x for x in log if x[1] == 'adim']
    o = {'bitti': bitti, 'kart': bt['kart'], 'oyunT_dk': round(oyunT / 60, 2), 'bitis_sure': bt['sure'], 'gercek_sn': round(time.time() - t0), 'kisayol': kis, 'vur': dict(vur_say),
         'adim_sure': [(A[i][3], round(A[i + 1][4] - A[i][4])) for i in range(len(A) - 1)], 'altyazi_say': len(alt), 'altyazi': [a for _, a in alt][:40], 'takildi': takildi,
         'say': dict(collections.Counter(x['ad'] for x in ev if x['ad'] in ('sersem', 'yuvaya_don', 'savas_basla', 'alan_temiz', 'kapi_acildi', 'kapi_kilitli', 'tuy', 'guc', 'dalis', 'takla'))),
         'metin': bt['metin'][:300]}
    EY = {'KeyJ', 'KeyK', 'KeyL', 'KeyF', 'KeyQ', 'KeyE', 'Tab'}
    o['farkli_eylem'] = sorted({k.replace('_tut', '') for k in vur_say if k.replace('_tut', '') in EY}); o['farkli_eylem_n'] = len(o['farkli_eylem'])
    o['bekci_sn'] = dict(o['adim_sure']).get('bekci')
    print(on, 'FARKLI EYLEM', o['farkli_eylem'], 'BEKCI', o['bekci_sn'], 'dk', o['oyunT_dk'], flush=True)
    SONUC['olcum'][on] = o
    kontrol(f'{on}: insan gibi (yalnız gerçek {"dokunma" if tel else "tuş"}, ekrandaki pusula ve altyazı) bölüm sonuna ulaşır, bitiş kartı görünür; OYUN kısayolu 0',
            bitti and bt['kart'] and not kis, {k2: o[k2] for k2 in ('bitti', 'kart', 'oyunT_dk', 'gercek_sn', 'kisayol', 'vur', 'adim_sure', 'takildi', 'say')})
    await ctx.close()
    return o


async def main():
    url = os.environ.get('URL') or sunucu_ac(int(os.environ.get('PORT', '8985')))     # JAM: URL verilirse dış sunucu (zip testi)     # JAM: port ortamdan (v3 turuyla çakışmasın)
    hedef = sys.argv[4:] or ['tr_masa', 'tr_tel', 'en_masa']
    async with async_playwright() as p:
        for h in hedef:
            dil, cihaz = h.split('_')
            b = await p.chromium.launch(args=ARG)
            await oyna(b, url, dil, cihaz)
            await b.close()
            json.dump(SONUC, open(os.path.join(KANIT, f's8_insan_{ETIKET}_{"_".join(hedef)}.json'), 'w'), ensure_ascii=False, indent=1)
    kontrol('konsol hatası 0', not SONUC['hatalar'], SONUC['hatalar'][:5])
    g = sum(v['gecti'] for v in SONUC['kontroller'].values()); print(f'SONUÇ {g}/{len(SONUC["kontroller"])}')

asyncio.run(main())
