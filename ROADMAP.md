# Żelazny Szał — stan i plan rozwoju

Stan na podstawie wersji **1.8.1**. Reguły rozgrywki i lokalizacje danych opisuje [GAME_DESIGN.md](GAME_DESIGN.md), a historię zmian [CHANGELOG.md](CHANGELOG.md).

## Wdrożone

- Pętla kolejnych walk, skalowanie przeciwników, sklep, wyposażenie i sprzedaż z plecaka.
- Trzy rzadkości przedmiotów, efekty wyposażenia i wspólny silnik modyfikatorów.
- Uniwersalna mechanika bloku (szansa, siła, limity w Studio, zdarzenia bloku, Żelazna garda i Riposta) z telemetrią w Simulation Studio.
- Wybór przeciwnika spośród do trzech kart, klasyfikacja przeciwników (rodzaj, ranga, znaczniki), losowe rzadkości (zwykły, niepospolity, rzadki) z dodatkowymi statystykami i nagrodami oraz przygotowany komponent „CEL POLOWANIA” (bez zadań, które go używają). Porównanie przed i po: [docs/porownanie-sciezek-przeciwnikow.md](docs/porownanie-sciezek-przeciwnikow.md).
- Barbarzyńca i podklasa Berserk, punkty rozwoju oraz osiem umiejętności.
- Menu, Miasto i Przygoda, tablica zadań oraz dziennik. Domyślnie jedno zadanie poziomowe.
- Ranking globalny TOP 100 z obsługą podklas i pozycją wyniku na ekranie końca gry.
- Ekran startowy z animowanym tłem, ekran końca gry i okno awansu.
- Automatyczny lokalny zapis i kontynuacja jednej aktywnej rozgrywki (w tym wznowienie tej samej walki po odświeżeniu).
- Osobne lokalne Studio do edycji katalogów świata, przedmiotów, efektów, rozwoju i sklepu.
- Asset Studio do lokalnego zarządzania grafikami i przypisywania animacji walki.
- [Simulation Studio, etap I](tools/simulation-studio/README.md) do testowania pojedynczych walk na wspólnym silniku, porównywania seedów i pomiaru wydajności.

- Simulation Studio, etap II. Pełne rozgrywki, osiem edytowalnych strategii, odkrywanie buildów z zapisem i wznowieniem oraz osobny benchmark.

- Kolekcjoner i edytowalne planowanie ulepszeń dla strategii oraz ewolucji w Simulation Studio. Raporty obejmują połączenia, cele i pary rzadkich efektów.

- CLI Game Designer Studio dla agentów AI (Claude Code, Codex, GDS Work): edycja katalogów i operacje Asset Studio z walidacją, kopiami, blokadą zapisu i testem balansu przed zmianą i po niej.
- CLI Simulation Studio dla agentów AI: wszystkie tryby bez panelu, flagi i pliki JSON, porównania wariantów na wspólnych seedach, katalog wyników z ostatnim raportem i pełne pokrycie katalogów w JSON.

## Kierunki przewidziane przez obecną konfigurację

- Rozbudowa katalogu przeciwników (kategorie 1 i 2 mają po dwóch, więc pula bywa krótsza niż trzy opcje), a potem tropienie, questy łowieckie, elity i bossowie. Rangi elitarny i boss są zarezerwowane, a generator wariantów (`createEnemyVariant`) i oznaczenie celu polowania (`state.huntTargets`) są gotowe na quest, który zażąda konkretnego przeciwnika, rangi i statystyk.

- Kolejne umiejętności, pierścienie, ścieżki i podklasy można dodać w Studio. Aktualny katalog zawiera koło Berserka i przykładowe koło ogólne do testów rang, wymagań i cykli; pełną zawartość oraz balans koła ogólnego zaplanowano osobno. [Katalog rozwoju](data/skills.js)
- Edytory pozwalają tworzyć warianty istniejących typów zadań i lokacji. Dostępne są nagrody w złocie, warunek poziomu oraz najwyżej jedno aktywne Miasto i jedna aktywna Przygoda. Reguły walidacji są lokalnie w `tools/game-designer/world-schema.cjs`. [Katalog świata](data/world.js)
- Silnik obsługuje własne modyfikatory bez edycji nazwanych efektów. Katalog przypisań jest pusty i gotowy do uzupełnienia. [Modyfikatory](data/modifiers.js)
- Kolejny etap może objąć kontrolowane testy buildów i porównania A/B sprawdzające kandydatów z raportu synergii.

## Brak zatwierdzonego planu

W lokalnej dokumentacji i katalogach nie ma ustalonego kolejnego wydania, dat ani kolejności rozwoju. Nowe typy lokacji i zadań oraz dodatkowe typy przedmiotów użytkowych pozostają poza aktualnym zakresem. Konkretne decyzje wpisuj tutaj po uzgodnieniu.
