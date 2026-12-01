# Żelazny Szał — zasady pracy agentów AI

Jedyne źródło wspólnych zasad; [CLAUDE.md](CLAUDE.md) importuje je i dodaje tylko instrukcje Claude Code. Reguły gry: [GAME_DESIGN.md](GAME_DESIGN.md), grafika: [ART_STYLE.md](ART_STYLE.md), świat: [LORE.md](LORE.md), testy i struktura: [README.md](README.md).

## Kontrola środowiska przed implementacją

- Przed każdym zadaniem implementacyjnym, jeszcze przed analizą kodu, sprawdź nazwę hosta (`hostname`), bieżący katalog roboczy, katalog główny repozytorium (`git rev-parse --show-toplevel`), gałąź (`git branch --show-current`), aktualny HEAD (`git rev-parse HEAD`), wersję gry z lokalnych plików, stan drzewa roboczego (`git status --short`) oraz dostępność lokalnych narzędzi wymaganych do zadania.
- Upewnij się, że katalog roboczy i Git root wskazują właściwe repozytorium dla zadania. Jeśli katalog jest niewłaściwy lub należy do kopii `scratchpad`, `bench`, `direct-*` albo `gds-*`, przerwij zadanie przed analizą kodu i zgłoś przyczynę.
- Jeśli stwierdzisz konflikt z pracą innego agenta, przerwij zadanie i zgłoś konflikt. Jeśli brakuje narzędzia wymaganego do zadania, zgłoś brak przed rozpoczęciem implementacji.

## Role

- **Claude Code** i **Codex**: kod, silnik, narzędzia, poprawki, testy. Dane gry edytują wg GDS-first.
- **Codex jako generator grafik**: tylko przez [`tools/codex-imagegen.ps1`](tools/codex-imagegen.ps1) (procedura w CLAUDE.md). Nie zmienia kodu, nie instaluje pakietów, nie używa płatnego API.
- **GDS Work** (np. ChatGPT Work): pracuje na danych wyłącznie przez GDS CLI lub Studio (treść, przypisania grafik, `sim`). Nie zmienia kodu, mechanik ani wyglądu.
- Claude Code, Codex i GDS Work nie modyfikują równocześnie tych samych plików ani danych. Przy konflikcie zatrzymaj pracę i zgłoś go.

## GDS-first

- Zawartość (przedmioty, klasy, przeciwnicy, podklasy, modyfikatory, przypisania grafik itd.) twórz i edytuj przez `node tools/game-designer/cli.cjs` ([CLI.md](tools/game-designer/CLI.md); obowiązuje każdego agenta). Nie edytuj ręcznie `data/*.js`, jeśli CLI obsługuje operację. Jeśli nie obsługuje albo GDS jest niedostępny, zgłoś to użytkownikowi.
- Używaj filtrów, dry-run, walidacji i `sim` (test przed zapisem). Nowe mechaniki i moduły udostępniaj także w GDS CLI.
- Kod edytuj bezpośrednio tylko przy rozbudowie silnika i narzędzi.
- GDS, GDS CLI, Asset Studio i `start-game.bat` są prywatne i lokalne: `tools/game-designer/` i `start-game.bat` są celowo poza GitHubem i PlayDrop (`.gitignore`). Zachowaj to i nie proponuj ich publikacji. Brak GDS po sklonowaniu repo jest normalny: zgłoś to, nie odtwarzaj narzędzia. Gra i `tests/` nie wymagają GDS.

## Oszczędność zasobów

- Pracuj lokalnie, ograniczaj się do plików zadania, ich zależności i testów. Przy drobiazgach pomiń audyt repo, plany i dokumentację.
- Do lokalizacji kodu używaj Graphify (jeśli dostępne i aktualne) lub wyszukiwania tekstu. Czytaj tylko potrzebne zakresy. Plików >300 linii nie czytaj w całości bez uzasadnienia (np. przegląd struktury). Nie czytaj ponownie niezmienionego kodu. Grupuj odczyty, edycje i testy. Wyniki poleceń ograniczaj do końcówki lub błędów.
- Wprowadzaj minimalne zmiany: bez niezamówionego refaktoringu; interfejs, grafikę, balans i istniejące mechaniki zmieniaj tylko na polecenie.
- Raport: zmiany, wynik testów, problemy. Przy niezależnych zadaniach rekomenduj nową sesję; przy dużych zostaw krótką notatkę techniczną.
- Oszczędność nie może obniżać poprawności kodu, testów ani weryfikacji balansu.

## Zakazy bez zgody użytkownika

- Nic nie publikuj (GitHub, PlayDrop, GitHub Pages). Na GitHub wysyłaj tylko na wyraźne polecenie; push do `main` może uruchomić GitHub Pages.
- PlayDrop aktualizuj tylko na wprost zlecenie publikacji na PlayDrop (zgoda na GitHub jej nie obejmuje). Zachowaj grę 80949 i adres https://www.playdrop.ai/@grzyb92ek/iron-fury-autobattler. Jeśli publikacja się nie da, zgłoś to.
- Nie konfiguruj ani nie używaj płatnego API (w tym `OPENAI_API_KEY`).
- Nie dodawaj sekretów, tokenów ani danych prywatnych do publicznego repo.

## Asset Studio

Grafiki przetwarzaj w Asset Studio, bez nowych narzędzi i skryptów (opis: [GAME_DESIGN.md](GAME_DESIGN.md), [tools/game-designer/README.md](tools/game-designer/README.md)). Profile importu, metadane i animacje: `data/assets.js`; logika: `js/asset-rules.js`, `js/sprite-animation.js`. Przypisania zapisuj w dotychczasowych katalogach. Animacje wg [ART_STYLE.md](ART_STYLE.md): przezroczysty arkusz PNG, równe klatki od lewej do prawej; obróbka zapisuje osobną kopię, grafika statyczna zostaje zastępcza.

## Mechaniki, moduły i testy

- Nowa uniwersalna statystyka bojowa jest domyślnie dostępna dla przedmiotów, klas postaci i przeciwników oraz obsługiwana w Studio. Efekty specjalne podłączaj do wspólnego systemu zdarzeń i udostępniaj w Studio. Efekty i modyfikatory współdzielą mechanikę, walidację i formularz (`data/modifiers.js`, edycja przez GDS CLI).
- Przeciwnicy: klasyfikacja, rzadkości, pula ścieżek i premie to `js/enemy-rules.js` (wspólny generator wariantów gry, Simulation Studio i GDS), `js/enemies.js` (pula, wybór, `createEnemyVariant`) i `enemySettings` w `data/world.js` (GDS CLI: `enemy-settings`, `enemy-kinds`, `enemy-ranks`, `enemy-tags`, `enemy-bonuses`). Nowe zasady losowania dodawaj tylko w module reguł, aby gra i symulacja losowały tak samo; nagrody liczy `enemyExpReward` i `enemyRewardValue`.
- Podklasy, koła i punkty umiejętności: `data/skills.js` (GDS CLI); wspólne reguły i renderer w `js/skill-rules.js`, `js/skill-wheel.js`; moduły `js/subclasses.js`, `js/skills.js`. Nowe statystyki, efekty podklas i umiejętności podłączaj do wspólnych rejestrów, walidacji Studio i panelu efektów postaci.
- Gra i [Simulation Studio](tools/simulation-studio/README.md) współdzielą sekwencję walki i rozliczenie efektów. Po zmianie mechaniki uruchom `tests/` oraz `node tools/simulation-studio/test.cjs`; dla handlu, ekwipunku, rozwoju i przejść między rundami także `test-campaign.cjs`, dla rozliczenia złota `test-economy.cjs` (wszystkie w `tools/simulation-studio/`). Symulacje bez panelu: sekcja „Dla agentów AI” w README Simulation Studio. Pełny wykaz testów: [README.md](README.md).
- Lekki HTML/CSS/JS bez zbędnych bibliotek, działanie na telefonach i komputerach. Struktura plików: [GAME_DESIGN.md](GAME_DESIGN.md). Unikaj rozdrobnienia i zależności cyklicznych; kolejność skryptów w `index.html` zmieniaj po sprawdzeniu zależności.
- Zadania mają jeden moduł: definicje i ustawienia kontraktów w `data/world.js`, wspólne reguły, opisy i walidacja w `js/quest-rules.js` (używa ich także GDS), mechanika bez DOM w `js/quests.js` (wspólna z Simulation Studio), interfejs w `js/quests-ui.js`. Nowy rodzaj zadania dodawaj do `questKinds` i `questKindHandlers`. Polowania i tropienie (cele, premie zamrożone, rzut tropienia, integracja z kategorią IV) są wyłącznie w `js/quest-rules.js` i `js/quests.js` (hooki w `enemySetup` i `advanceEnemyRotation`); Simulation Studio nie powiela algorytmu, tylko dokłada strategie i telemetrię. Po zmianach uruchom `node tests/quests.cjs` i `node tools/simulation-studio/test-quests.cjs`.

## Dokumentacja

- Po istotnej zmianie mechaniki zaktualizuj w tym samym zadaniu [GAME_DESIGN.md](GAME_DESIGN.md) i [CHANGELOG.md](CHANGELOG.md): aktualne wartości, plik konfiguracji, bez zbędnych liczebności katalogów. [ROADMAP.md](ROADMAP.md) aktualizuj przy zmianie statusu planu; ART_STYLE.md i LORE.md przy zmianach grafiki i świata.
- Opisuj wdrożone funkcje na podstawie kodu i danych, plany osobno, zwięźle. Opisy dla graczy: krótko, naturalnie po polsku, wspólnym generatorem, bez identyfikatorów i żargonu.

## Changelog w grze

- Każda istotna aktualizacja zawartości, mechanik, balansu, interfejsu lub poprawka wpływająca na gracza musi aktualizować changelog dostępny w grze (`js/changelog.js`, jedyne źródło dla okna Wiki i Changelog; krótkie opisy po polsku dla graczy, najnowsza wersja na górze), niezależnie od publikacji na GitHubie lub PlayDrop. [CHANGELOG.md](CHANGELOG.md) pozostaje techniczną historią projektu.

## Wersjonowanie i ranking

- Numer wersji zmieniaj tylko przy uzgodnionym wydaniu lub na polecenie.
- Tylko ranking globalny Supabase TOP 100, bez lokalnego. Punkty: 100 za wygraną walkę, 50 za awans, 25 za wyposażony przedmiot niepospolity lub rzadki (broń dwuręczna raz).
- localStorage: tylko pseudonim, kolejka niewysłanych wyników i jeden automatyczny zapis rozgrywki (`js/save.js`: bez slotów, z blokadą innych wersji). Po zmianie `fresh()` w `js/state.js` zaktualizuj walidację w `js/save.js`; przy zmianie niezgodnej z zapisami podnieś `saveSchema`.
