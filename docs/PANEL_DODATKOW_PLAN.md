# Panel dodatków z HeroHunterem jako modułem

> **Status (v0.1):** zrobione – `core/panel.js` (okno z zakładkami, rejestr, przycisk MP, włączanie modułów po odświeżeniu), HeroHunt działa jako moduł i samodzielnie, build `tools/build.js` składa `dist/`. Zostaje: wydzielenie wspólnego `core` (graf map, kolizje, ruch, magazyn), ładowanie modułów z manifestu przez URL, dane map jako osobne pliki.

## Cel
Jeden dodatek‑panel Tampermonkey, w którym użytkownik włącza/wyłącza moduły. HeroHunter to pierwszy moduł. Wszystko w jednym repo (gist) – ładowanie modułów z URL „raw”.

## Ograniczenie gista
Gist nie ma katalogów – tylko płaska lista plików. Konwencja nazw: `core.user.js`, `mod-herohunt.js`, `mod-<nazwa>.js`, `manifest.json`, dane `data-*.json`.

## Architektura
```
┌─ panel.user.js (Tampermonkey, @grant none) ───────────────┐
│  window.MargoPanel = { register(mod), enable/disable,     │
│     storage(modId), ui: {addTab, toast, dock}, bus }      │
│  ładuje manifest.json → pobiera mod-*.js (fetch + eval    │
│  lub <script src=raw>) → mod.init(api)                    │
└───────────────────────────────────────────────────────────┘
        │ api.engine (Engine), api.storage, api.ui, api.geo
   ┌────┴─────────────┬──────────────────┐
 mod-herohunt.js   mod-<kolejny>.js …    wspólne usługi (core)
```
- **manifest.json**: `[{id, name, version, url, defaultOn, requires:[…]}]`.
- **Moduł**: `MargoPanel.register({ id:'herohunt', name:'HeroHunt', version, init(api){…}, destroy(){…}, ui:{panel(container){…}} })`.
- **Usługi wspólne (core)** – do wyciągnięcia z HeroHunta: graf map i Dijkstra, kolizje (`blockedFn`, `field`, `liveGroup`, `learnGeo`, `BASE_SPLITS`), ruch (`moveTo`), pamięć (`storage` z przestrzenią nazw na moduł), okno/widget (draggable box, przycisk), odczyt przedmiotów/teleportów. Inne dodatki (np. trasy po mapach, zbieractwo) dostają je za darmo.
- **Panel UI**: pływający przycisk → okno z zakładkami (po jednej na moduł) + lista modułów z przełącznikami i wersjami; stan okna w `localStorage` (`margopanel_ui`).
- **Dane**: `data-mapy.json`, `data-herosi.json` ładowane raz przez core i współdzielone (dziś są wbudowane w skrypt: ~530 KB).
- **Aktualizacje**: panel sprawdza `manifest.json` (wersje) i pobiera nowe pliki modułów; Tampermonkey aktualizuje tylko `panel.user.js`.

## Kroki migracji HeroHuntera
1. Wydzielić z `herohunt.user.js` warstwę core (graf, kolizje, ruch, storage, okno) → `core.js`.
2. Zamienić `window.HHX`/własne UI na `register()` + zakładkę w panelu; klucze `localStorage` zostają (`hhx_v2`, `hhx_geo_v1`) dla zgodności.
3. Dane (`HEROES_BASE`, `MAPS_BASE`) do `data-*.json`, ładowane przez core; cache w `localStorage`/IndexedDB.
4. `panel.user.js` + `manifest.json` + `mod-herohunt.js` w jednym gistcie; test w node na atrapie `Engine` (jak `testy_mock.js`).
5. Kolejne moduły rejestrują się tym samym API.

## Ryzyka
- Ładowanie kodu z zewnętrznego URL (CSP gry, CORS dla `raw.githubusercontent.com`/gist); zapas: jeden plik zbudowany skryptem (bundle) lub `@require` w nagłówku Tampermonkey.
- Wersjonowanie danych i migracje `localStorage`.
- Rozmiar danych map przy każdym starcie (cache).
