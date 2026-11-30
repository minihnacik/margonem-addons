# margonem-addons

Dodatki Tampermonkey do Margonem. Docelowo: **panel dodatków** (loader + rejestr modułów), w którym każdy dodatek jest modułem.

## Instalacja (Tampermonkey) – jeden krótki skrypt
Zainstaluj **tylko instalator** (21 linii, sam pobiera panel i wszystkie dodatki z repozytorium, a przy braku sieci używa kopii z pamięci):

`https://raw.githubusercontent.com/minihnacik/margonem-addons/main/dist/loader.user.js`

Nowe wersje dodatków i nowe moduły pojawiają się po odświeżeniu gry – bez ponownej instalacji. Moduły włączasz i wyłączasz w panelu (przycisk **MP**).

Alternatywy (bez instalatora): pełny pakiet `dist/margonem-addons.user.js` (Tampermonkey aktualizuje go sam) albo samodzielny HeroHunt `dist/herohunt.user.js` (własne okno, przycisk **HH**). Nie instaluj kilku wariantów naraz.

> Uwaga: instalator uruchamia kod pobrany z repozytorium – kto ma zapis w repo, ten kontroluje kod. Chcesz zamrozić wersję? Zmień w instalatorze `main` na hash commita.

## Moduły
| Moduł | Opis | Źródło |
|---|---|---|
| **HeroHunt** 4.5 | plan najszybszej trasy po respawnach herosa, marsz klawiszem T, pamięć sprawdzonych respów, uczenie kolizji | `mods/herohunt/herohunt.js` |
| **Spell Trigger** 0.2 (w budowie) | warunkowanie ruchów w walce – zestawy, kolejka, warunki, cele ([opis](docs/SPELLTRIGGER.md)); wymaga kalibracji adaptera na prawdziwej walce | `mods/spelltrigger/spelltrigger.js` |

## Struktura
```
core/panel.js                    MargoPanel: okno z zakładkami, rejestr modułów, przycisk MP
mods/herohunt/herohunt.js        moduł HeroHunt (działa i jako moduł panelu, i samodzielnie)
mods/spelltrigger/spelltrigger.js moduł Spell Trigger
manifest.json                    lista modułów i adres raw repozytorium
tools/build.js                   buduje dist/ (panel + moduły, samodzielne skrypty)
tools/crawler_respy.js           skrypt konsolowy do pobrania respów herosów
dist/                            gotowe pliki (generowane: node tools/build.js): loader.user.js, margonem-addons.user.js, herohunt.user.js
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
node tests/loader_playwright.js                          # instalator: pobranie z sieci i kopia offline
```

## Dokumentacja
- [Architektura](docs/ARCHITEKTURA.md) · [Wymagania i zasady](docs/WYMAGANIA_I_ZASADY.md) · [Znane podziały map](docs/ZNANE_PODZIALY_MAP.md)
- [Plan panelu dodatków](docs/PANEL_DODATKOW_PLAN.md) · [Historia rozmowy](docs/HISTORIA_ROZMOWY.md)
