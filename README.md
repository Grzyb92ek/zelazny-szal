# Żelazny Szał

Przeglądarkowy fantasy autobattler (HTML, CSS i JavaScript bez bibliotek i bez budowania). Aktualny stan, reguły i lokalizacje danych opisuje [GAME_DESIGN.md](GAME_DESIGN.md), historię zmian [CHANGELOG.md](CHANGELOG.md), a plany [ROADMAP.md](ROADMAP.md). Zasady pracy agentów AI: [AGENTS.md](AGENTS.md).

## Uruchamianie gry

- **Po sklonowaniu repozytorium:** otwórz `index.html` w przeglądarce albo użyj GitHub Pages (Settings → Pages → Deploy from a branch → main / root). Nie potrzeba npm ani budowania.
- **Lokalnie u autora:** `start-game.bat` (Windows, Node.js 20 lub nowszy) uruchamia grę pod adresem `127.0.0.1:8766`. Skrypt korzysta z serwera w `tools/game-designer/`.

## Narzędzia lokalne i prywatne

Game Designer Studio (GDS), GDS CLI i Asset Studio (`tools/game-designer/`) oraz `start-game.bat` są prywatnymi narzędziami do pracy wyłącznie lokalnej. Są świadomie wykluczone z repozytorium GitHub i publikacji PlayDrop przez `.gitignore`, więc po sklonowaniu ich nie ma. To zamierzony stan, a nie błąd. Dane gry w `data/` można wtedy edytować tylko ręcznie. Agent AI bez dostępu do GDS zgłasza to ograniczenie ([AGENTS.md](AGENTS.md)). Simulation Studio (`tools/simulation-studio/`) należy do repozytorium.

## Struktura

Pełną tabelę plików i odpowiedzialności zawiera sekcja „Struktura projektu” w [GAME_DESIGN.md](GAME_DESIGN.md). Skrótowo:

- `index.html`, `style.css`, `skill-wheel.css` — ekrany i układ. Skrypty są klasyczne i współdzielą zakres globalny, więc nie zmieniaj kolejności ich ładowania w `index.html` bez sprawdzenia zależności.
- `js/` — mechaniki, stan i interfejs (`game.js` uruchamia grę, `ui.js` wyświetla stan, `art.js` mapuje pola arkusza przeciwników).
- `data/` — katalogi współdzielone przez grę i Studio.
- `assets/` — grafiki. `supabase/` — ranking globalny. `tests/` — testy.

## Testy

Node.js, bez zależności; uruchamiaj z katalogu gry.

| Polecenie | Zakres |
| --- | --- |
| `node tests/smoke.cjs` | Zachowanie gry na katalogach z `data/` |
| `node tests/effects.cjs` | Silnik efektów, zdolności nowych przeciwników i ochrona Zombie przed śmiercią |
| `node tests/general-wheel.cjs` | Zatwierdzone koło ogólne: rangi, efekty każdej rangi, pule punktów, ścieżki, Odsetki ze Szczęściem |
| `node tests/mechanics.cjs` | Mechaniki koła ogólnego: unik, rangi efektów, złoto, ekonomia sklepu, ogłuszenie, kumulacje, duże koło |
| `node tests/berserker-mechanics.cjs` | Mechaniki Berserka: damageTaken, konwersja statystyk, ogłuszenie na wiele ataków, czas w atakach i wspólny licznik kumulacji (Rage: odbicie, dodatkowe ataki, kontrataki, unik, ogłuszenie, blok), Wielki gniew, walidacja schematu |
| `node tests/berserk-wheel.cjs` | Koło Berserka na prawdziwych danych: progi Żądzy krwi, Berserkerski szał, sumowanie, furia, współdziałanie, opisy i panel |
| `node tests/hp-damage-mechanics.cjs` | Premie do obrażeń zależne od HP przeciwnika (progi) i własnego (kroki), sumowanie, wartości graniczne, warunkowy dodatkowy atak, walidacja i opisy |
| `node tests/enemy-paths.cjs` | Trzy ścieżki od poziomu 1, dodatkowa pula IV od poziomu 5, klasyfikacja, rzadkości, premie i nagrody, autozapis i oznaczenia celów polowań (rangi, rodzaje, znaczniki, wiele celów) |
| `node tests/quests.cjs` | Zadania: harmonogram kontraktów, limity, próby i blokady, dostawy, wszystkie nagrody, atomowość, jednorazowość, punkty obu kół, autozapis i pula przeciwników oraz polowania: sześć progów tropienia, reset licznika, kategorie bez rzutu, cele i rangi, premie zamrożone, kategoria IV bez podwójnego rzutu, oznaczenia kart, przyjęcie i porzucenie bez przelosowania, wagi rodzajów, walidacja i zgodność ze starszymi zapisami |
| `node tools/simulation-studio/test-quests.cjs` | Zadania w Simulation Studio: decyzje strategii (także polowania i wybór celu), limity w 480 rozgrywkach, wspólny algorytm tropienia z grą, niezmienniki IV, telemetria, raport |
| `node tests/stat-panel.cjs` | Panel statystyk postaci a silnik walki: Hartowana stal, Najemnik, Złota zbroja, Brutalna siła, Siła w cierpieniu, Krwawa przemiana |
| `node tests/skills.cjs` | Koła umiejętności: rangi, koszty, ścieżki od centrum, ANY/ALL, cykle, dwie pule punktów |
| `node tests/save.cjs` | Autozapis i kontynuacja: odświeżenie przed walką, w walce, po zwycięstwie, awansie i śmierci, uszkodzone zapisy, wersje, błędy pamięci, wiele kart |
| `node tests/builds.cjs` | Buildy startowe koła ogólnego: zapis, lista, nazwy, wczytanie tylko przy przygotowaniu, wersje, koszty, wymagania, niezależność od autozapisu |
| `node tests/global-ranking.mjs` | Klient i funkcja rankingu |
| `node tests/wiki.cjs` | Wiki i changelog w grze |
| `node tests/global-ranking-db.mjs KATALOG` | Migracje rankingu na lokalnej bazie PGlite (wymaga katalogu z `@electric-sql/pglite`) |
| `node tools/simulation-studio/test.cjs`, `test-campaign.cjs`, `test-cli.cjs`, `test-economy.cjs`, `test-paths.cjs` | Simulation Studio: walki, pełne rozgrywki, CLI, rozliczenie złota oraz ścieżki przeciwników (wybór strategii, raporty rzadkości, pojedynczy wariant) |

Testy narzędzi GDS (`tools/game-designer/test.cjs`, `test-cli.cjs`) istnieją tylko lokalnie, razem z GDS.

PlayDrop: https://www.playdrop.ai/@grzyb92ek/iron-fury-autobattler
