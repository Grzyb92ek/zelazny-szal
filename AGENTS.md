# Żelazny Szał — wspólne zasady pracy (Claude Code i Codex)

Ten plik jest głównym źródłem zasad dla obu agentów. [CLAUDE.md](CLAUDE.md) importuje go i dodaje tylko instrukcje specyficzne dla Claude Code. Reguły gry: [GAME_DESIGN.md](GAME_DESIGN.md). Grafika: [ART_STYLE.md](ART_STYLE.md). Świat: [LORE.md](LORE.md).

## Podział pracy

- Claude Code programuje: kod, dane, testy i dokumentację.
- Codex CLI tylko generuje grafiki, przez [`tools/codex-imagegen.ps1`](tools/codex-imagegen.ps1). Wywołany w tej roli nie zmienia kodu, nie instaluje pakietów i nie korzysta z płatnego API ani klucza `OPENAI_API_KEY`.

## Praca lokalna i oszczędzanie limitów AI

- Pracuj domyślnie lokalnie, na aktualnym kodzie projektu.
- Ogranicz analizę do plików związanych z zadaniem, ich niezbędnych zależności i testów. Nie analizuj kodu niezwiązanego z zadaniem i przy drobnych zmianach pomiń pełny audyt repozytorium.
- Wyszukuj konkretne funkcje i odczytuj tylko potrzebne fragmenty plików. Unikaj wczytywania całych dużych plików oraz ponownego odczytu niezmienionego kodu.
- Grupuj powiązane odczyty, edycje i testy. Ogranicz liczbę zbędnych wywołań narzędzi.
- Wprowadzaj minimalne zmiany potrzebne do zadania. Nie odtwarzaj całej gry przy małych aktualizacjach i nie wykonuj niezamówionego refaktoringu.
- Zachowuj interfejs, grafikę i balans poza zakresem zadania. Istniejące mechaniki zmieniaj wyłącznie na polecenie użytkownika.
- Uruchamiaj testy adekwatne do zakresu zmian. Przy małych zadaniach pomiń rozbudowane plany i dokumentację.
- Oszczędzaj tokeny bez pogarszania poprawności kodu, testów i weryfikacji balansu.
- Przy niezależnych zadaniach rekomenduj nową sesję. Przy dużych zadaniach wieloetapowych przygotuj krótką notatkę techniczną, która pozwoli kontynuować pracę w nowej sesji.
- Ogranicz komunikaty pośrednie i końcowy raport do istotnych informacji: zmiany, wynik testów i ewentualne problemy.

## Współpraca równoległa

- Claude i Codex nie mogą równocześnie modyfikować tych samych plików. Przed edycją pliku upewnij się, że drugi agent nie pracuje nad nim w tym samym czasie. Przy konflikcie zatrzymaj pracę i zgłoś to użytkownikowi.

## Zakazy bez zgody użytkownika

- Nie publikuj niczego: ani na GitHubie, ani na PlayDrop, ani w GitHub Pages.
- GitHub jest docelowym źródłem kodu. Wysyłaj zmiany wyłącznie na wyraźne polecenie. Wysłanie do gałęzi `main` może uruchomić publikację w GitHub Pages.
- PlayDrop aktualizuj wyłącznie wtedy, gdy użytkownik wprost zleci publikację na PlayDrop. Ogólna prośba o publikację albo wdrożenie na GitHubie nie jest na to zgodą. Zachowaj istniejącą grę 80949 i jej adres https://www.playdrop.ai/@grzyb92ek/iron-fury-autobattler. Zgłoś problem, jeśli zleconej publikacji nie da się wykonać.
- Nie konfiguruj ani nie używaj płatnego API (w tym `OPENAI_API_KEY`) bez zgody użytkownika. Dotyczy to każdego agenta, Claude Code i Codex, bez względu na to, który z nich pracuje.
- Nie dodawaj sekretów, tokenów ani danych prywatnych do publicznego repozytorium.

## Asset Studio

- Lokalne przetwarzanie grafik (import, obróbka, przypisania, animacje) wykonuj w istniejącym Asset Studio, zamiast pisać nowe narzędzia lub skrypty.
- Asset Studio jest wdrożone i opisane w [GAME_DESIGN.md](GAME_DESIGN.md). Skanuje `assets/`, pokazuje miniatury, parametry i przypisania oraz importuje i przetwarza grafiki lokalnie.
- Przypisania zapisuj w dotychczasowych katalogach, a profile importu, metadane i animacje trzymaj w `data/assets.js`. Logika grafik jest w `js/asset-rules.js`, a odtwarzacz animacji w `js/sprite-animation.js`.
- Animacje przygotowuj zgodnie z [ART_STYLE.md](ART_STYLE.md): przezroczysty arkusz PNG z równymi klatkami, czytany od lewej do prawej. Obróbka zapisuje osobną kopię obrazu, a grafika statyczna pozostaje zastępczą.

## Modułowość mechanik

- Każda nowa uniwersalna statystyka bojowa powinna być domyślnie dostępna dla przedmiotów, klas postaci i przeciwników oraz obsługiwana przez Game Designer Studio.
- Wszystkie przyszłe efekty specjalne podłączaj do wspólnego systemu zdarzeń i udostępniaj w Game Designer Studio dla wszystkich kompatybilnych elementów gry.
- Gra i [Simulation Studio](tools/simulation-studio/README.md) współdzielą sekwencję walki i rozliczenie efektów. Po zmianie mechaniki uruchom istniejące testy gry oraz `node tools/simulation-studio/test.cjs`. Ranking i renderowanie obsługuje interfejs gry. Symulacje bez panelu uruchamiaj przez CLI opisane w sekcji „Dla agentów AI” README Simulation Studio.
- Efekty i modyfikatory zaawansowane współdzielą mechaniki, schemat walidacji i formularz Studio. Definicje modyfikatorów zapisuj niezależnie w `data/modifiers.js`, z własnymi parametrami, licznikami i powiązaniem z elementem gry.
- Definicje podklas, kół i punktów umiejętności zapisuj w `data/skills.js`. Gra i Studio współdzielą reguły i renderer z `js/skill-rules.js` oraz `js/skill-wheel.js`. Moduły podklas i odblokowywania umiejętności to `js/subclasses.js` i `js/skills.js`.
- Połączenia koła definiują wymagania węzłów. Nowe statystyki, efekty podklas i umiejętności podłączaj do wspólnych rejestrów, walidacji Studio i panelu efektów postaci.
- Używaj lekkiego HTML, CSS i JavaScript bez zbędnych bibliotek. Projekt ma działać na telefonach i komputerach.
- Docelowy podział plików: index.html, style.css, js/items.js, js/enemies.js, js/classes.js, js/combat.js, js/shop.js, js/progression.js, js/ranking.js, js/game.js. Unikaj zbędnego rozdrobnienia i zależności cyklicznych.
- Wersja bazowa do migracji: PlayDrop 1.0.16. Nie nazywaj migracji ukończoną, dopóki pełny kod gry nie trafi do repozytorium i nie zostanie sprawdzony.

## Dokumentacja

- Zmiany handlu, ekwipunku, rozwoju lub przejścia między rundami sprawdzaj także poleceniem `node tools/simulation-studio/test-campaign.cjs`. Autonomiczny gracz wykonuje akcje przez wspólne funkcje gry.

- Po każdej istotnej zmianie mechaniki zaktualizuj w tym samym zadaniu [GAME_DESIGN.md](GAME_DESIGN.md) i wpis w [CHANGELOG.md](CHANGELOG.md). W regułach podawaj aktualne wartości i wskazuj plik, w którym są konfigurowane.
- Aktualizuj [ROADMAP.md](ROADMAP.md), gdy zmieni się status planu lub funkcja wejdzie do gry. [ART_STYLE.md](ART_STYLE.md) i [LORE.md](LORE.md) aktualizuj przy zmianach grafiki i ustalonych elementów świata.
- Opisuj wdrożone funkcje na podstawie kodu i danych. Plany oznaczaj osobno. Zachowuj zwięzłość.
- Opisy mechanik dla graczy pisz krótko i naturalnie po polsku, z użyciem wspólnego generatora i aktualnych wartości. Pomijaj identyfikatory, nazwy pól i żargon techniczny.

## Wersjonowanie i ranking

- Zachowuj numer wersji przy drobnych zmianach. Zwiększaj go przy uzgodnionym wydaniu lub na polecenie użytkownika.
- Gra ma wyłącznie ranking globalny Supabase TOP 100. Nie dodawaj rankingu lokalnego. Punktacja: 100 pkt za wygraną walkę, 50 za awans, 25 za aktualnie wyposażony przedmiot niepospolity lub rzadki; broń dwuręczną licz raz. W localStorage zapisuj tylko pseudonim i kolejkę niewysłanych wyników.
