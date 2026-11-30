# margonem-addons

Dodatki Tampermonkey do Margonem. Docelowo: **panel dodatków** (loader + rejestr modułów), w którym każdy dodatek jest modułem.

## Dodatki
| Moduł | Opis | Plik |
|---|---|---|
| **HeroHunt (HHX)** v4.4 | własny Hero Hunt: plan najszybszej trasy po respawnach herosa, marsz klawiszem T, pamięć sprawdzonych respów, uczenie kolizji | `mods/herohunt/herohunt.user.js` |

## Struktura
```
mods/herohunt/herohunt.user.js   dodatek HeroHunt (Tampermonkey, @grant none, global Engine)
data/mapy.json                   graf przejść 2785 map
data/herosi_respy.json           27 herosów z respawnami (margoworld.pl)
tools/crawler_respy.js           skrypt konsolowy do pobrania respów herosów
tests/                           testy w node na atrapie Engine (testy_mock.js)
docs/                            architektura, wymagania, podziały map, plan panelu, historia rozmowy
```

## Instalacja HeroHuntera
Tampermonkey → Utwórz skrypt → wklej zawartość `mods/herohunt/herohunt.user.js` (lub dodaj z adresu „raw”). W grze pojawi się przycisk **HH**: wybierz herosa → kliknij tytuł trasy → **▶ Idź (T)**.

## Testy
```
node tests/testy_t8.js                                   # Atalia: ruch + oznaczanie respów (41/41)
node tests/testy_t17.js "Młody Smok" 3315 282            # plan: heros, mapa startu, poziom
```

## Dokumentacja
- [Architektura](docs/ARCHITEKTURA.md) · [Wymagania i zasady](docs/WYMAGANIA_I_ZASADY.md) · [Znane podziały map](docs/ZNANE_PODZIALY_MAP.md)
- [Plan panelu dodatków](docs/PANEL_DODATKOW_PLAN.md) · [Historia rozmowy](docs/HISTORIA_ROZMOWY.md)
