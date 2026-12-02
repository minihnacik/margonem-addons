# Architektura HeroHunt (v4.4)

Jeden plik `herohunt.user.js`, `@grant none`, IIFE. Silnik gry: globalny `Engine`.

## Używane elementy silnika
`Engine.hero.d.{x,y,lvl,nick}`, `Engine.map.d.{id,name}`, `Engine.map.size.{x,y}`, `Engine.map.col.check(x,y)`, `Engine.map.gateways.getList()` (`.d.{id,x,y,key,lvl}`), `Engine.npcs.getDrawableList()`, `Engine.items.test().items`. Ruch: `Engine.hero.autoGoTo({x,y})` (zapas: `goTo`; diagnostyka `HHX.moveApi()`).

## Dane
- `HEROES_BASE` – 27 herosów `{lvl, maps[], spots{idMapy:[[x,y]…]}}` (z margoworld; crawler: `crawler_respy.js`).
- `MAPS_BASE` – graf przejść 2785 map.
- `localStorage`: `hhx_v2` (nauczone mapy `L`, sprawdzone respy, pozycje wejść `arr`, kary `pen`, trasy własne), `hhx_geo_v1` (kolizje: macierze odległości + obszary), `hhx_ui_v1` (położenie okna).

## Model grafu
Węzły = mapy (lub `mapa@obszar`, gdy mapa ma kilka obszarów). Dijkstra z kopcem binarnym. Koszt krawędzi = kroki marszu × `SEC_PER_TILE` (0,25 s) + `MAP_CHANGE_SEC` (4 s) + kara za klucz (30 s) + opcjonalna kara tranzytowa `pen`. Kroki marszu: prawdziwa odległość po kolizjach (`geo`), a gdy nieznana – odległość Czebyszewa.

## Planer
1. Respawny herosa na mapie → pokrycie okręgami (zachłanne `coverSet`, promień 10,5) = przystanki; pomijane są już sprawdzone.
2. Macierze: `S` (start → przystanek), `D` (przystanek → przystanek) z Dijkstry z każdego przystanku (+ `legc` – poprawka na wejście w zasięg zamiast na sam resp).
3. Otwarty ATSP po wszystkich przystankach wszystkich map: Held–Karp dla N ≤ 12, powyżej or-opt z restartami (budżet ~0,9 s, `SOLVE_MS`). `OUTWARD_BIAS` karze cofanie w stronę startu.
4. Symulacja trasy → kolejność, mapy pośrednie (`via`), ścieżka, czasy.
5. Warianty: „z obecnego miejsca”, teleporty z torby (na mapy z respami zawsze; na inne – tylko gdy szybciej), trasa własna (`db.routes`, np. rojv dla Złodzieja).

## Wykonanie trasy (`nextPlan` / `updateNext`)
Pętla co `TICK_MS` (400 ms): znajdź pierwszy niesprawdzony przystanek → idź do niego albo do przejścia prowadzącego do następnej mapy (`nextHop`). Respy w zasięgu (dowolna mapa) są oznaczane po ruchu + 600 ms (lub 1,5 s po wejściu). Pola przejść są blokowane w BFS i nigdy nie są celem marszu. Obsługa: stuck, szerokie wejścia, wejście na mapę (odczekanie), przejściowe „off” do 8 s, **auto‑przeliczenie** trasy po 1,5 s braku drogi, **licznik wejść na mapę** (po 3 wejściach bez postępu idzie „na ślepo” – drogę wyznacza gra), żywe kolizje mają pierwszeństwo przed nauczonymi obszarami.

## Kolizje
- `blockedFn` – kolizja = wartość różna od kalibracji `v0` (pole pod postacią lub 0 przy polu przejścia); BFS 8‑kierunkowy bez cięcia rogów.
- `liveGroup` – obszar mapy, w którym stoimy (BFS z pozycji bohatera).
- `learnGeo` – po wejściu na mapę: BFS z każdego przejścia i respa → macierz odległości + składowe spójności (obszary).
- `BASE_SPLITS` – ręczne podziały, pierwszeństwo przed nauczonymi.

## API w konsoli (`window.HHX`)
`db, export, teleports, plan(hero), elites, moveApi, checked, route(hero, tekst), pen(mapa, sek), geo(), geoLearn(), geoDrop(mapa), geoExport(), geoImport(json), components(), start, auto, tick, walk, cfg`.

## Znane ograniczenia
- Nie wiadomo, czy `Engine.map.col` zawiera kolizje stojących NPC (ryzyko fałszywych podziałów mapy przy uczeniu).
- Mapy, na których postać jeszcze nie była, liczone są linią prostą.
- Model nie zna rzeczywistych dróg i przeszkód map, na których nie byłeś; trasa rojv dla Złodzieja wychodzi w modelu ok. 7% dłużej niż najlepsza wg planera (stąd `HHX.pen` i trasy własne).
- `autoGoTo` niezweryfikowane w każdej wersji gry.

## Testy (node)
`tests/testy_mock.js` – atrapa `Engine` (mapa, kolizje, NPC, przedmioty), ładuje `herohunt.user.js`. `testy_t8/t13` – marsz po Atalii (41 respów), `testy_t17` – plan od zadanej mapy, `testy_t22/t24` – kara `pen` i trasa własna, `testy_t25` – uczenie kolizji, `testy_t28` – Viviana Nandin.

## Wbudowana baza nauczonych map
`GEO_BASE` w `mods/herohunt/herohunt.js` to eksport `HHX.geoExport()` (wersja algorytmu GEOVER=2, 335 map). Lokalnie nauczone mapy mają pierwszeństwo; mapy ze starą wersją są ignorowane. Aktualizacja: `copy(HHX.geoExport())`, wkleić do rozmowy i podmienić/dopisać mapy.
