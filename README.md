# margonem-addons

Dodatki Tampermonkey do Margonem. Docelowo: **panel dodatków** (loader + rejestr modułów), w którym każdy dodatek jest modułem.

## Instalacja (Tampermonkey)
**Zalecane – panel z dodatkami** (przycisk **MP** w grze, zakładki, włączanie/wyłączanie modułów; aktualizuje się sam):
`https://raw.githubusercontent.com/minihnacik/margonem-addons/main/dist/margonem-addons.user.js`

Samodzielny HeroHunt (własne okno i przycisk **HH**, bez panelu):
`https://raw.githubusercontent.com/minihnacik/margonem-addons/main/dist/herohunt.user.js`

Nie instaluj obu naraz – moduł ma ochronę przed podwójnym uruchomieniem, ale po co dublować.

## Moduły
| Moduł | Opis | Źródło |
|---|---|---|
| **HeroHunt** 4.5 | plan najszybszej trasy po respawnach herosa, marsz klawiszem T, pamięć sprawdzonych respów, uczenie kolizji | `mods/herohunt/herohunt.js` |
| **Spell Trigger** 0.1 (w budowie) | warunkowanie ruchów w walce – zestawy, kolejka, warunki, cele ([opis](docs/SPELLTRIGGER.md)); wymaga kalibracji adaptera na prawdziwej walce | `mods/spelltrigger/spelltrigger.js` |

## Struktura
```
core/panel.js                    MargoPanel: okno z zakładkami, rejestr modułów, przycisk MP
mods/herohunt/herohunt.js        moduł HeroHunt (działa i jako moduł panelu, i samodzielnie)
mods/spelltrigger/spelltrigger.js moduł Spell Trigger
manifest.json                    lista modułów i adres raw repozytorium
tools/build.js                   buduje dist/ (panel + moduły, samodzielne skrypty)
tools/crawler_respy.js           skrypt konsolowy do pobrania respów herosów
dist/                            gotowe pliki do instalacji (generowane: node tools/build.js)
data/                            mapy.json (2785 map), herosi_respy.json (27 herosów)
tests/                           testy w node (atrapa Engine) i Playwright (panel)
docs/                            architektura, wymagania, podziały map, plan panelu, historia rozmowy
```

## Dodawanie nowego modułu
1. `mods/<nazwa>/<nazwa>.js`:
```js
window.MargoPanel.register({ id: 'nazwa', name: 'Nazwa', version: '1.0', description: '…',
  init(api) { api.container.appendChild(/* twoje UI */); /* api.engine(), api.storage.get/set, api.toast() */ } });
```
2. Dopisz moduł do `manifest.json`, uruchom `node tools/build.js`, zacommituj `dist/`.

## Testy
```
node tests/testy_t8.js                                   # Atalia: ruch + oznaczanie respów (41/41)
node tests/testy_t17.js "Młody Smok" 3315 282            # plan: heros, mapa startu, poziom
node tests/panel_playwright.js                           # panel: przycisk MP, zakładki, moduł HeroHunt
node tests/spelltrigger_test.js                          # logika Spell Trigger
```

## Dokumentacja
- [Architektura](docs/ARCHITEKTURA.md) · [Wymagania i zasady](docs/WYMAGANIA_I_ZASADY.md) · [Znane podziały map](docs/ZNANE_PODZIALY_MAP.md)
- [Plan panelu dodatków](docs/PANEL_DODATKOW_PLAN.md) · [Historia rozmowy](docs/HISTORIA_ROZMOWY.md)
