# Wymagania i zasady

## Cel
Samodzielny dodatek Tampermonkey do Margonem, który odtwarza „Hero Hunt” z rojv.pl:
- lista herosów dostępnych dla postaci,
- plan najszybszej, **pełnej** trasy (mapy, przejścia, opcjonalnie teleporty) przez wszystkie respawny wybranego herosa,
- automatyczny marsz klawiszem **T**, zapamiętywanie sprawdzonych respów, pasek postępu,
- małe okno: przeciągalne, chowane, pływający przycisk „HH”.

## Zasady świata prywatnego
- Zasięg herosów: od `eff + 50` w górę do `eff − 36` w dół, gdzie `eff = min(poziom, 300)`; przy `eff ≥ 300` dolna granica to 250.
- Heros pojawia się w okręgu o promieniu **11 kratek** wokół gracza (margines w skrypcie 0,5 → 10,5).
- Tylko herosy – bez kolosów i tytanów (stała baza 27 herosów, nic nie jest dopisywane ze skanu NPC).

## Zachowanie trasy (ustalone w rozmowie)
- Plan liczony od **aktualnej pozycji** postaci, z całą trasą przez mapy i przejścia, najkrótszy wg modelu; dostępne są też plany od teleportów z torby (także na mapy bez respów, gdy szybciej).
- Respawny mogą być wielokrotnie na jednej mapie; mapy można odwiedzać ponownie (np. jaskinie przeplatane z mapami zewnętrznymi).
- Żadnych „losowych kroków”. Jedyny dozwolony krok: gdy stoimy w lokacji i wszystkie niesprawdzone respy tej lokacji są już w zasięgu, a gra nie odświeżyła widoczności.
- Respy w zasięgu (na dowolnej mapie) liczą się jako sprawdzone i trafiają do pamięci (`localStorage`, ważność 12 h).
- Pola przejścia nie są polami do chodzenia; szerokie wejścia (kilka pól) nie mogą powodować przeskakiwania między polami.
- Marsz (AUTO) nie wyłącza się przy zmianie mapy.
- Trasy muszą uwzględniać **kolizje dzielące mapę na rozłączne obszary** (patrz `ZNANE_PODZIALY_MAP.md`), zamknięte kieszenie bez wyjścia oraz poprawne dojścia (np. piramidy razem, jaskinie osobno).

## Okno
- Lista herosów; po wejściu w herosa widać same tytuły tras z czasem (bez szczegółów).
- Kliknięcie tytułu wybiera trasę (pogrubienie + podświetlenie), przycisk `▾/▴` rozwija szczegóły.
- Wzorcowa trasa z rojv.pl dla Złodzieja jest wbudowana; własne trasy: `HHX.route('Heros', 'lista map')`.
