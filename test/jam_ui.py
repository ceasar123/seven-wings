# JAM: ara arayüz kareleri (test kipi): Ankara katılınca 'kuş değiştir' ipucu + etiket, kuş değişimi, bitiş kartı (jenerik + AI beyanı).
# Kullanım: python -I test/jam_ui.py <kök> <alt yol> <etiket>
import asyncio, json, os, sys, functools, http.server, threading
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ortak import ARG, Sunucu
KOK, ALT, ETIKET = sys.argv[1], sys.argv[2], sys.argv[3]
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'kanit', 'jam'); os.makedirs(OUT, exist_ok=True)
EK = '?test=1&savas=1&s4=1&s6=1&s8=1&s9=1&kolay=1&manzara=1'


def sunucu(port):
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(Sunucu, directory=KOK))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{port}/{ALT}index.html'


async def tek(b, url, tel, dil):
    h = []
    ctx = await b.new_context(viewport={'width': 844 if tel else 1280, 'height': 390 if tel else 720}, has_touch=tel, is_mobile=tel, device_scale_factor=1)
    pg = await ctx.new_page(); e = 'tel' if tel else 'masa'
    pg.on('console', lambda m: m.type == 'error' and h.append(m.text)); pg.on('pageerror', lambda x: h.append(str(x)))
    pg.on('response', lambda r: r.status >= 400 and h.append(f'HTTP {r.status} {r.url}'))
    await pg.goto(url + EK + f'&dil={dil}' + ('&dokun=1' if tel else ''))
    await pg.wait_for_function('window.HAZIR===true', timeout=600000)
    if tel: await pg.tap('#b_basla')
    else: await pg.click('#b_basla')
    for _ in range(40): await pg.evaluate('OYUN.ilerle(0.5)')     # 20 sn: ilk ipuçları geçsin
    await pg.evaluate("OYUN.ekip(['ankara'])")
    for _ in range(3): await pg.evaluate('OYUN.ilerle(0.5)')
    await pg.evaluate('OYUN.ciz()')
    alt = await pg.evaluate("document.getElementById('altyazi').textContent")
    await pg.screenshot(path=os.path.join(OUT, f'{ETIKET}_{e}_{dil}_4degis_ip.png'), timeout=120000)
    if tel:
        r = await pg.evaluate("(() => { const r = document.getElementById('suru').getBoundingClientRect(); return [r.x + 30, r.y + 30]; })()")
        await pg.touchscreen.tap(r[0], r[1])
    else: await pg.keyboard.press('KeyQ')
    for _ in range(3): await pg.evaluate('OYUN.ilerle(0.3)')
    d = await pg.evaluate('OYUN.durum()')
    await pg.evaluate('OYUN.ciz()')
    await pg.screenshot(path=os.path.join(OUT, f'{ETIKET}_{e}_{dil}_5degisti.png'), timeout=120000)
    await pg.evaluate('OYUN.bitisZorla()')
    for _ in range(4): await pg.evaluate('OYUN.ilerle(0.5)')
    await pg.evaluate('OYUN.ciz()')
    bt = await pg.evaluate('OYUN.bitis()')
    await pg.screenshot(path=os.path.join(OUT, f'{ETIKET}_{e}_{dil}_6bitis.png'), timeout=120000)
    await ctx.close()
    return {'cihaz': e, 'dil': dil, 'altyazi': alt, 'kus': d['kus'], 'suru': d['suru'], 'bitis_metin': bt['metin'], 'hata': h}


async def main():
    url = sunucu(int(os.environ.get('PORT', '8992')))
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARG)
        S = [await tek(b, url, False, 'en'), await tek(b, url, True, 'tr')]
        await b.close()
    print(json.dumps(S, ensure_ascii=False, indent=1))
    ok = all(not s['hata'] and s['kus'] == 'ankara' for s in S)
    print('SONUÇ', 'geçti' if ok else 'KALDI')

asyncio.run(main())
