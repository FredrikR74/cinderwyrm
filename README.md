# Cinderwyrm

Ett drakspel i 3D för mobil och surfplatta. Byggt med three.js, utan byggsteg.

- `docs/sim.js`: spellogik och balans, helt utan grafik
- `docs/view.js`: grafik och kamera
- `docs/audio.js`: ljud, skapade i webbläsaren
- `docs/main.js`: pekstyrning, gränssnitt och sparning
- `docs/text.js`: alla texter på svenska och engelska
- `docs/sw.js`: gör att spelet startar utan nät
- `test/bot.js`: spelar igenom kampanjen utan grafik (`npm test`)
- `test/shots.mjs`, `test/offline.mjs`: kontroller i webbläsare

Kör lokalt: `npm start` och öppna http://localhost:8123

GitHub Pages: Settings > Pages > Deploy from a branch > `main` och mappen `/docs`.
