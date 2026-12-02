# Mapy z kolizjami dzielącymi obszary (BASE_SPLITS)

Plan używa węzłów `mapa@obszar`. Przejścia danej mapy mają etykiety grup (`m.cg`); do przejścia da się dojść tylko z tego samego obszaru. Po wejściu na mapę obszar wynika z miejsca wejścia (przejście zwrotne).

| Mapa (id) | Podział | Źródło |
|---|---|---|
| Niecka Xiuh Atl (1901) | dolne wyjścia do Oztotl Tzacua p.1 s.1 (→ Sucha Dolina) i s.2 (→ Płaskowyż Arpan) nie łączą się z górą | użytkownik (Tepeyollotl) |
| Fortyfikacja p.5 (252) | wyjście na Fort Eder niedostępne od strony p.4 | użytkownik (Złodziej) |
| Stary Kupiecki Trakt (2308) | wyjście z Ciemnicy Szubrawców s.3 → zamknięta kieszeń | użytkownik (Złodziej) |
| Smocze Skalisko (3326) | lewa (x ≤ 45: Ruiny, Skały Umarłych, Jaskinia Sępa s.2) / prawa (Jaskinia Sępa s.1, Pustynia, Urwisko, wyjście-NPC (58,63) → prawa część Skał Umarłych); łączy je tylko Jaskinia Sępa | użytkownik (Młody Smok) |
| Skały Umarłych (3328) | lewa (Dolina Suchych Łez, Skalisko) / prawa (Pustynia zachód) | użytkownik (Młody Smok) |
| Komnata Opętanych Dusz (3036) | góra: Korytarz Porzuconych Nadziei, Zachodni i Wschodni Tunel Jaźni; dół: Komnata Odnalezionych Skrytobójców, Korytarz Porzuconych Marzeń (granica y=30, potwierdzona `HHX.components()`) | użytkownik (Negthotep) |
| Potępione Zamczysko (4048) | wyjście z Wieży Szlochów p.1 → zamknięta kieszeń | użytkownik (Widmo Triady) |
| Źródło Zakorzenionego Ludu (3597) | wyjście z Jaskini Korzennego Czaru p.1 s.1 → zamknięta kieszeń (elita II) | użytkownik (Dęborożec) |

## Dodawanie kolejnych
W `BASE_SPLITS` w `herohunt.user.js`:
```js
'ID_MAPY': { g: [ ['B', g => g.to == ID_MAPY_DOCELOWEJ] ], s: q => (q[0] > 45 ? 'B' : 'A') }
```
`g` – reguły przypisania przejść do grup (reszta = `A`), `s` – opcjonalnie przypisanie respów (`q = [x,y]`) do grupy.
Diagnostyka: stojąc na mapie wpisz `HHX.components()` – wypisze rozłączne grupy przejść widziane z miejsca, w którym stoisz.

## Uczenie z gry (od v4.0)
Po wejściu na każdą mapę skrypt liczy z `Engine.map.col` odległości marszu i obszary (zapis `localStorage` `hhx_geo_v1`). Ręczne `BASE_SPLITS` mają pierwszeństwo. Zob. `HHX.geo()`, `geoExport`, `geoImport`, `geoDrop`.
