# JAM HUD çakışma ölçümü: telefon 844x390 ve masa 1280x720, TR/EN; görünür HUD öğelerinin dikdörtgen kesişimi (px²).
import asyncio, json, os, sys, functools, http.server, threading
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ortak import ARG, Sunucu
OYUN = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), sys.argv[1] if len(sys.argv) > 1 else 'oyun')
IDS = ['suru', 'kus_ad', 'pusula', 'gorev', 'harita_dug', 'ayar_dug', 'iz', 'isik', 'guc', 'kanat', 'takla', 'yuksel', 'alcal', 'cubuk', 'kenar_ok']
JS = """(ids) => { const R = {}; for (const i of ids) { const e = document.getElementById(i); if (!e) continue; const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05 || e.offsetParent === null && s.position !== 'fixed') continue;
  const r = e.getBoundingClientRect(); if (r.width < 2) continue; R[i] = [r.left, r.top, r.right, r.bottom]; }
  const K = []; const a = Object.keys(R); for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { const p = R[a[i]], q = R[a[j]];
  const w = Math.min(p[2], q[2]) - Math.max(p[0], q[0]), h = Math.min(p[3], q[3]) - Math.max(p[1], q[1]); if (w > 0 && h > 0) K.push([a[i], a[j], Math.round(w * h)]); } return { R, K }; }"""


async def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8997), functools.partial(Sunucu, directory=OYUN)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    out = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(args=ARG)
        for tel in (True, False):
            for dil in ('en', 'tr'):
                ctx = await b.new_context(viewport={'width': 844 if tel else 1280, 'height': 390 if tel else 720}, has_touch=tel, is_mobile=tel, device_scale_factor=1)
                pg = await ctx.new_page()
                await pg.goto(f'http://127.0.0.1:8997/index.html?test=1&savas=1&s4=1&s6=1&s8=1&s9=1&kolay=1&manzara=1&dil={dil}' + ('&dokun=1' if tel else ''))
                await pg.wait_for_function('window.HAZIR===true', timeout=600000)
                await pg.evaluate('OYUN.basla()'); await pg.evaluate('OYUN.ilerle(6)')
                k = await pg.evaluate(JS, IDS)
                await pg.evaluate("OYUN.ekip(['ankara'])"); await pg.evaluate('OYUN.ilerle(1)')
                k2 = await pg.evaluate(JS, IDS)
                out[f"{'tel' if tel else 'masa'}_{dil}"] = {'once': k['K'], 'ankara_sonra': k2['K']}
                await ctx.close()
        await b.close()
    print(json.dumps(out, ensure_ascii=False, indent=1))

asyncio.run(main())
