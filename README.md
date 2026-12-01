# Seven Wings (Yedi Kanat)

**GitHub Game Off 2026 entry · Theme: SHIFT**

A 3D flying adventure in the browser. You fly a flock of real Turkish pigeon breeds over a misty reed lake.
Every breed has one power that grows out of how that breed really flies, and you **shift between birds to shift your power**:
the Adana Diver plunges almost straight down, the Ankara Tumbler rolls through the air and its tumble becomes a cyclone.
Shift to the right bird at the right moment to open gates, clear mist, drive off rivals and face the Lake Warden.

**The first minute is the theme:** the Ankara Tumbler joins your flock within the first 30 seconds; then a wind cage that only Ankara's cyclone
can break, and right after it a light on the lake bed that only the Adana Diver can dive to.

This jam build contains **Chapter 1: The Reed Lake**, complete (about 10-30 minutes). Headphones recommended. Chapter 2 is in development and is shown as "Coming soon".

Play it on itch.io: https://guvercinatlasi.itch.io/seven-wings ·  Source: https://github.com/ceasar123/seven-wings Runs in desktop and mobile browsers (landscape on phones).

## Controls

Keyboard and mouse (Easy controls, default):

| Key | Action |
| --- | --- |
| W / S | Fly faster / slow down and hover |
| A / D | Turn |
| Space / Shift | Climb / descend |
| Q (or click the bird portraits, top left) | **Shift bird** (a new bird, a new power) |
| E | Power (lands near a nest stone; you pick the bird with Q) |
| J (hold) | Attack (combo flows by itself) |
| L | Dodge |
| V or drag the mouse | Look around; press S twice to turn back fast |
| R / M | Wind trail to the goal / map |
| P | Photo mode · gear icon: settings (controls, camera, quality, music / effects / ambience volume) |

Touch: left stick to fly, ▲ ▼ to climb and descend, POWER / ATTACK / DODGE buttons, tap the bird portrait to shift birds,
swipe empty space to look around. Gamepads are supported (left bumper shifts birds).

## How the theme is used

New in this build (v3): **Wind Roads** (ring chains where the right bird gives double thrust, with stars), **rival weaknesses**
(each rival type is weak to one breed), **power finish** (the right bird's power scatters a whole flock), a 5-star chapter score,
and **Q to pick your bird** everywhere: no automatic shifting at obstacles or bosses.

SHIFT is the core verb. Two breeds are in your flock from the first half minute, and the active bird decides what you can do:
dive or tumble, break through a pass or clear the mist. Even in the Easy scheme you choose the bird yourself (Q) at obstacles, rivals and bosses:
the game is built around choosing the right bird. Breeds are not reskins: each power comes from documented behaviour
(sources below). Each switch is instant and felt: a camera pulse, a screen-edge glow in the breed's colour, a breed-specific sound,
the HUD portrait flips and the bird's name and power appear in one line.

## Running locally

No build step. Serve the folder with any static server and open `index.html`:

    python3 -m http.server 8000
    # then open http://localhost:8000/

All paths are relative, so it also works from a sub-folder (as on itch.io). Progress is saved in `localStorage`.

## Made with

- [three.js](https://threejs.org) r170 (MIT), [pmndrs/postprocessing](https://github.com/pmndrs/postprocessing) (Zlib),
  [three.quarks](https://github.com/Alchemist0823/three.quarks) (MIT), [yuka](https://github.com/Mugen87/yuka) (MIT),
  [detect-gpu](https://github.com/pmndrs/detect-gpu) (MIT). Licence texts in `lib/LISANSLAR/`.
- Breed facts: Güvercin Atlası (guvercinatlasi.com), which is built on official Turkish breed descriptions (Resmî Gazete registrations)
  and published research. Powers are fantasy; the behaviour they come from is real.

## AI use (disclosure)

AI-assisted development is allowed in Game Off 2026; this is what we used, honestly:

- **Code:** written with AI coding agents (Anthropic Claude models through the Hermes agent), directed, tested and reviewed by the author.
- **3D models:** generated with Tripo (image-to-3D) through Higgsfield from AI reference images, then simplified locally (gltf-transform, meshoptimizer).
- **Images** (reference art, sky, breed portraits): AI image models (Nano Banana Pro, GPT Image) through Higgsfield.
- **Music and sound effects:** ElevenLabs Music and Sound Effects, made for this game; ambience is procedural Web Audio code.
- **Text:** written in Turkish and English with AI help, checked against the cited breed sources.
- Testing used scripted Playwright bots that play the chapter end to end.

## Licence

- **Code** (`js/`, `css/`, `index.html`, `test/`): MIT, see `LICENSE`.
- **Art, 3D models, music and sound** (`assets/`, `model/`): © Güvercin Atlası, all rights reserved. Not covered by the MIT licence.
- Third-party libraries in `lib/` keep their own licences.

---

# Yedi Kanat (TR)

**GitHub Game Off 2026 katılımı · Tema: SHIFT**

Tarayıcıda çalışan 3D uçuş macerası. Sisli bir sazlı gölün üstünde gerçek Türk güvercin ırklarından bir sürüyü uçuruyorsun.
Her ırkın, o ırkın gerçek uçuşundan doğan bir gücü var; **kuş değiştirince gücün de değişir**: Adana Dalıcısı neredeyse dik dalar,
Ankara Taklacısı havada takla atar ve taklası kasırgaya döner. Geçitleri açmak, sisi dağıtmak, rakipleri kaçırmak ve Göl Bekçisi'yle
yüzleşmek için doğru anda doğru kuşa geç.

**İlk dakika temanın kendisi:** Ankara Taklacısı ilk 30 saniyede sürüne katılır; ardından yalnız Ankara'nın kasırgasının dağıtabildiği
bir rüzgâr kafesi, hemen sonra yalnız Adana Dalıcısı'nın dalabildiği göl dibindeki ışık.

Bu jam sürümünde **Bölüm 1: Sazlı Göl** tam (yaklaşık 10-30 dakika). Kulaklıkla oynamanı öneririz. Bölüm 2 yapımda, oyunda "Yakında" olarak görünür.

## Kontroller

Klavye: W/S hızlan/yavaşla, A/D dön, Boşluk/Shift yüksel/alçal, **Q kuş değiştir** (ya da sol üstteki kuş resmine tıkla),
E güç (taşın yanında konar; kuşu Q ile sen seçersin), J basılı saldır, L kaç, V ya da fareyle sürükle etrafına bak,
R rüzgâr izi, M harita, P fotoğraf modu, dişli: ayarlar. Dokunmatik: sol çubuk, ▲▼, GÜÇ / SALDIR / KAÇ, kuş resmine dokun: kuş değiştir.
Oyun kolu desteklenir.

## Tema yorumu

SHIFT oyunun ana fiili: ilk yarım dakikadan itibaren sürüde iki ırk vardır, aktif kuş ne yapabileceğini belirler. Irklar kostüm değil; her güç kaynaklı bir
davranıştan gelir. Her değişim anlık ve hissedilir: kamera nabzı, ekran kenarında ırkın rengi, ırka özgü ses, portre dönüşü, tek satırda kuş adı ve gücü.

## Yapay zekâ kullanımı (beyan)

Kod yapay zekâ kodlama ajanlarıyla (Hermes üzerinden Anthropic Claude) yazıldı, yazar yönetti, test etti ve gözden geçirdi.
3D modeller Higgsfield üzerinden Tripo ile, görseller Nano Banana Pro ve GPT Image ile, müzik ve efektler ElevenLabs ile üretildi;
ortam sesi kodla üretilir. Metinler yapay zekâ desteğiyle yazıldı ve ırk kaynaklarıyla karşılaştırıldı.

## Lisans

Kod MIT (`LICENSE`). Görseller, 3D modeller, müzik ve sesler (`assets/`, `model/`): © Güvercin Atlası, tüm hakları saklıdır.
`lib/` içindeki kütüphaneler kendi lisanslarıyla gelir.
