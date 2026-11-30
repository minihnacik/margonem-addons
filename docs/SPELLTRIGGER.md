# Spell Trigger (moduł) – warunkowanie ruchów w walce

Specyfikacja dodatku (z opisu użytkownika) i stan implementacji.

## Funkcje
- **Kolejka ruchów** (wyższy priorytet): ruchy wybierane z kolejki budowanej w walce; po porażce ruchu decyduje gracz; „powtarzaj” zapętla kolejkę; „wyczyść”.
- **Zestawy ruchów** (przygotowane przed walką): ruch = umiejętność + odnowienie addonu (w turach) + limit użyć + warunek użycia (+ grupa: sojusznicy/wrogowie/wszyscy) + cel (sojusznik, także gracz, lub wróg) + metoda wyboru celu. Ruchy sprawdzane od góry do dołu; wykonywany jest pierwszy spełniony i możliwy (zasięg, mana, energia, cooldown gry).
- **Ustawienia**: przezroczystość okna, pokaż w walce, stan aktywności przed walką PvP / PvE.

## Warunki użycia
brak · losowo (%) · zdrowie poniżej/powyżej (%, min. celów) · aktywny efekt / brak efektu (efekt, min. celów) · pancerz zniszczony (tak/nie) · punkty kombinacji (min. wartość) · unieszkodliwiony (oślepienie, ogłuszenie, wytrącenie z równowagi) · przygotowuje atak (opcjonalnie nazwa; bez nazwy – wszystkie fazy poza 100%) · istnieje / brak profesji (litery `mhtwpb`, liczba celów).
Efekty: combination, prepare, glare, curse, distract, stun, slow, haste, beast_mark, heal_debuff, heal_target, heal_all, last_heal, res_shield, holy_touch.

## Metody wyboru celu (pierwszy spełniający)
priorytet (kolejność liter profesji) · zdrowie poniżej/powyżej · mana poniżej/powyżej · energia poniżej/powyżej · pancerz · najniższy/najwyższy poziom · id · nazwa · **przerwij atak** (oddaje ruch graczowi, gdy warunek ruchu jest spełniony – np. przy specjalnym ataku).

## Interfejs (v0.2, wzorowany na oryginale)
- **Okno „Spell Trigger”** (przeciągalne, widoczne w walce): kropka aktywności (klik = włącz/wyłącz), wybrany zestaw, „Powtarzaj”, czerwony „Wyczyść”, „Planowane ruchy”.
- **Ustawienia** (zakładka w panelu): widoczność tła okna, „Pokaż w walce”, aktywność przed walką PvP/PvE, zestawy (lista, dodaj `+`, usuń `✕`), nazwa zestawu, lista ruchów (↑ ↓ ✎ ✕).
- **Edytor ruchu**: umiejętność, cooldown, limit, warunek użycia + „Dotyczy” (gracz / sojusznicy / wrogowie / wszyscy), cel (gracz / sojusznik / wróg), „Wybierz według” + parametry.

## Stan implementacji (v0.2)
| Część | Stan |
|---|---|
| Logika warunków, celów, zestawów, kolejki | gotowa, 36 testów (`node tests/spelltrigger_test.js`) |
| UI w panelu (zestawy, kolejka, ustawienia) | gotowe |
| **Adapter silnika** (odczyt walki, wykonanie ruchu) | **niezweryfikowany** – ścieżki w `Engine` są zgadywane |
| PPM na pasku umiejętności (dodawanie do kolejki) | wymaga kalibracji (DOM paska umiejętności) |
| Lista umiejętności profesji, przezroczystość/„pokaż w walce”, PvP/PvE | po kalibracji |

## Kalibracja (potrzebne dane z gry)
W trakcie walki, w konsoli (F12): `SpellTrigger.probe()` – zrzut struktury `Engine.battle`, wojowników i umiejętności; `SpellTrigger.learn()` a potem ręczny ruch w walce i `SpellTrigger.learned()` – komendy, które gra wysyła na serwer (to pozwala wykonywać ruchy). Przyciski „Zrzut walki” i „Podsłuch” są w zakładce *Kalibracja*.

## Dane gry potwierdzone nagraniem (ST.dataTap)
- `Engine.battle.updateData(d)`: `d.w[id]` (hp, mana, energy, `buffs` = maska 9 bitów, `cooldowns` = [[id, zostało]…] liczone w ruchach gracza), `d.current`, `d.move`, `d.turns_warriors` (przewidywana kolejność tur), `d.m` (log walki: `casterId=hp;targetId=hp;tspell=<nazwa>;skillId=<id>;<efekty>`, np. `allslow_per=14` = Szadź, `critslow_per=10` = spowolnienie z krytyka).
- `Engine.battle.newTurn(id)`: id wojownika, którego tura się zaczyna – źródło liczników tur (gracz może mieć kilka tur na jedną turę wroga).
- Maska `buffs` (bity 0–8): głęboka rana, zranienie, krytyczna głęboka rana, zatrucie, podpalenie, spowolnienie, przyspieszenie, odmrożenie, porażenie.
- Czas trwania efektu w warunkach „brak efektu / aktywny efekt” liczony jest w turach CELU (licznik z `newTurn(id)`), nie gracza.
