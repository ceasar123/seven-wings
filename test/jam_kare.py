# JAM: hafif kare + konsol denetimi. Kullanım: python -I test/jam_kare.py <kök klasör> <alt yol (ör. oyun/ ya da paket/yk/)> <ek sorgu> <etiket> [masa|tel|ikisi]
# Oyunu ALT DİZİNDEN servis eder (itch iframe benzeri), başlık karesi alır, Başla'ya basar, birkaç saniye oyun saatini ilerletip kare alır.
import asyncio, json, os, sys, functools, http.server, threading, time
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ortak import ARG, Sunucu
KOK, ALT, EK, ETIKET = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
HEDEF = sys.argv[5] if len(sys.argv) > 5 else 'ikisi'
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'kanit', 'jam'); os.makedirs(OUT, exist_ok=True)


def sunucu(port):
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(Sunucu, directory=KOK))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{port}/{ALT}index.html'


async def tek(b, url, tel, dil):
    hatalar, uyarilar = [], []
    ctx = await b.new_context(viewport={'width': 844 if tel else 1280, 'height': 390 if tel else 720}, has_touch=tel, is_mobile=tel, device_scale_factor=1, locale='tr-TR' if dil == 'tr' else 'en-US')
    pg = await ctx.new_page(); e = 'tel' if tel else 'masa'
    pg.on('console', lambda m: (hatalar if m.type == 'error' else uyarilar).append(m.text) if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda x: hatalar.append('pageerror ' + str(x)))
    pg.on('response', lambda r: r.status >= 400 and hatalar.append(f'HTTP {r.status} {r.url}'))
    t0 = time.time()
    await pg.goto(url + EK)
    await pg.wait_for_timeout(1500)
    await pg.screenshot(path=os.path.join(OUT, f'{ETIKET}_{e}_{dil}_0yukleme.png'), timeout=120000)
    await pg.wait_for_function('window.HAZIR===true', timeout=600000)
    yk = round(time.time() - t0)
    await pg.wait_for_timeout(1200)
    await pg.screenshot(path=os.path.join(OUT, f'{ETIKET}_{e}_{dil}_1baslik.png'), timeout=120000)
    test = 'test=1' in EK
    if tel: await pg.tap('#b_basla')
    else: await pg.click('#b_basla')
    if test:
        for _ in range(12): await pg.evaluate('OYUN.ilerle(0.5)')
    else: await pg.wait_for_timeout(6000)
    await pg.screenshot(path=os.path.join(OUT, f'{ETIKET}_{e}_{dil}_2oyun.png'), timeout=120000)
    if test:
        for _ in range(8): await pg.evaluate('OYUN.ilerle(0.5)')
        await pg.evaluate('OYUN.ciz()')
        await pg.screenshot(path=os.path.join(OUT, f'{ETIKET}_{e}_{dil}_3oyun.png'), timeout=120000)
    ls = await pg.evaluate("(() => { try { return Object.keys(localStorage); } catch (e) { return 'yok ' + e; } })()")
    await ctx.close()
    return {'cihaz': e, 'dil': dil, 'yukleme_sn': yk, 'hata': hatalar, 'uyari': [u for u in uyarilar if 'GPU stall' not in u and 'GL Driver' not in u][:8], 'localStorage': ls}


async def main():
    url = os.environ.get('URL') or sunucu(int(os.environ.get('PORT', '8990')))
    sonuc = []
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARG)
        isler = [(False, 'tr'), (True, 'en')] if HEDEF == 'ikisi' else [(HEDEF == 'tel', os.environ.get('DIL', 'tr'))]
        for tel, dil in isler:
            sonuc.append(await tek(b, url, tel, dil))
        await b.close()
    print(json.dumps(sonuc, ensure_ascii=False, indent=1))
    print('SONUÇ', 'hata yok' if not any(s['hata'] for s in sonuc) else 'HATA VAR')

asyncio.run(main())
