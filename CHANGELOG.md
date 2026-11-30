# Historia zmian Żelaznego Szału

Skrót wydań i istotnych etapów z lokalnej historii projektu. Aktualne reguły gry znajdują się w [GAME_DESIGN.md](GAME_DESIGN.md).

## Nieopublikowane zmiany

- Simulation Studio: CLI dla agentów AI. Nowe polecenia `compare` (warianty walk lub rozgrywek na identycznych seedach, także dla wszystkich przeciwników), `catalog`, `defaults`, `last`, `reports`, `show`, `experiments` i `experiment` oraz flagi dla parametrów panelu z `--set` dla pozostałych pól. Raporty `ID.md` i `ID.json` oraz `latest.*` trafiają do `tools/simulation-studio/results/`. JSON zawiera podsumowanie, pokrycie wszystkich przeciwników, przedmiotów, umiejętności i efektów oraz pełne listy synergii i umiejętności. Dodano test `test-cli.cjs`. Balans i silnik symulacji bez zmian.

- Kradzież złota Elfa Złodzieja pokazuje nad portretem gracza złoty napis „-N złota” (#FFD700), w stylu komunikatów BLOK i RIPOSTA. Pokazywana jest faktycznie skradziona kwota, a przy braku złota napisu nie ma.
- Dodano przeciwnika **Ropucha Pucha** (kategoria 4, dane w `data/world.js`, grafika `assets/enemies/puffer_toad.png`, odbita poziomo względem źródła). Kategoria 4 jest uniwersalną pulą dodatkowych starć. Pojawia się po wygranej z kategorią 3, od poziomu 5, z szansą `spawnChance` 10%, losowaną raz na zwycięstwo. Kolejność kategorii trzyma `state.enemyCategory`, a numer rundy zostaje przy skalowaniu. Sekwencje to 1 → 2 → 3 → 1 albo 1 → 2 → 3 → 4 → 1.
- Efekt **Lepki język** (`data/effects.js`, przypisany w Studio do Ropuchy): na początku walki obniża szybkość ataku gracza o 0,4 do końca walki. Nie kumuluje się. Po nałożeniu pojawia się napis „LICK 👅” (pole `feedbackText` efektu, pokazywany w walce jak inne komunikaty). Wpis w logu nazywa efekt.
- Game Designer Studio: kategoria 4, pole „Szansa pojawienia się po kategorii 3”, nowe pole `feedbackText` dla efektów akcji „stat” z walidacją długości.
- Simulation Studio (seed 2024, 300 walk na strategię, limit 30 rund) przed i po zmianie: Zbalansowana śr. runda 23,51 → 23,29, śmierci 732 → 730; Ofensywna 17,97 → 17,51; Defensywna 23,91 → 23,64. Porównanie dotyczy tej samej wersji katalogów przed dodaniem Ropuchy i po niej.

- Dodano przeciwnika **Elf Złodziej** (kategoria 3, grafika `assets/enemies/thief_elf.png`, dane w `data/world.js`). Pojawia się od 3. poziomu gracza. Nowe pole `minPlayerLevel` (domyślnie 1) filtruje pulę przed równym losowaniem w kategorii, a Studio je edytuje. Zdolność „Kradzież złota”: przy każdym nieuniknionym ataku 50% szansy na kradzież 2 złota (`stealChance`, `stealGold`), bez spadku poniżej 0. Skradzione złoto przepada i pojawia się w raporcie walki. Przeciwnik ma też `speed` (szybkość ataku), edytowalną w Studio.
- Dodano uniwersalną mechanikę bloku. Szansa na blok to bazowo 0% i najwyżej 75%. Siła bloku to bazowo 50% i najwyżej 80%. Rzut następuje po uniku, krytyku, pancerzu i przebiciu, a przed redukcją obrażeń. Zablokowane trafienie zadaje co najmniej 1 HP. Nowe zdarzenia `onBlock` i `onBlocked` oraz akcja „Statystyka zależna od innej statystyki”. Studio edytuje limity, statystyki i efekty. Walka pokazuje komunikaty BLOK i RIPOSTA i opisuje bloki w dzienniku.
- Premie bloku: Tarcza +15% szansy na blok, Kolczuga, Kolczasta Zbroja i Miecz +5%, Steel Helmet +10 p.p. siły bloku, z mnożnikiem ×1,5 dla wyższych rzadkości. Rzadka Kolczuga ma Żelazną gardę zamiast Żelaznych cierni, a rzadki Miecz Ripostę zamiast Mistrza ostrza. Rozrywające kolce dają +2 odbicia na trafienie, najwyżej +10.
- Simulation Studio zbiera telemetrię bloku (próby, bloki, zatrzymane obrażenia) i aktywacje efektów gracza. Ma strategię Obrońca i wycenia blok w decyzjach. Porównanie na identycznych seedach jest w [raporcie bloku](docs/blok-porownanie.md).

- Dodano Kolekcjonera, planowanie rzadkich przedmiotów i nowe parametry ewolucji w Simulation Studio. Rozszerzono raporty o połączenia, przyczyny zakończenia celów i pary rzadkich efektów. Wrodzone zdolności przeciwników mają po jednym wpisie z osobnym licznikiem starć z aktywacją.

- Rozbudowano Simulation Studio o autonomiczne pełne rozgrywki, osiem edytowalnych strategii, eksperymenty ewolucyjne, walidację na rozłącznych seedach i analizę kombinacji. Dodano zapis i wznawianie eksperymentów oraz odrębną kalibrację workerów.

- Dodano lokalne [Simulation Studio, etap I](tools/simulation-studio/README.md). Serwer uruchamia walki na wspólnym silniku gry i aktualnych katalogach, obsługuje benchmark puli workerów, testy zgodności z przeglądarką i eksport raportów.

- Powiadomienia są klikalne: punkty umiejętności otwierają koło, a nowe zadanie otwiera tablicę ogłoszeń bezpośrednio nad bieżącym ekranem. Mają efekt najechania i kursor wskazujący.
- Nowa grafika tablicy ogłoszeń: drewniana tablica w deszczowym, mrocznym mieście z przemoczonymi pergaminami (`assets/backgrounds/notice_board.webp`).
- Koło umiejętności: złota okrągła ramka medalionu z nazwą podklasy w ozdobnym pasku, usunięte dekoracyjne pierścienie (zostają w Studio jako pomoc), wyłącznie rzeczywiste połączenia; aktywne świecą i mienią się.
- Usunięto czerwone ukośne kreski przy nazwach przeciwników (pseudo-element CSS, bez osobnej grafiki).
- Zdolności przeciwnika: osobny pasek dla każdej zdolności z nazwą i rozwijanym opisem. Krokodyl pokazuje „Ogłuszenie” zamiast „Brak zdolności specjalnych”. Tytuł walki pokazuje zdolności z nazwami.
- Ogłuszenie ma w Studio dwa tryby: co N skutecznych trafień albo X% szansy przy skutecznym trafieniu, z walidacją i generowanym opisem. Dotychczasowe ogłuszenie (co 3. trafienie) działa bez zmian. Nad ogłuszoną postacią lub przeciwnikiem krążą złote gwiazdki.
- Przywrócono LPM w ekwipunku: założony przedmiot trafia do plecaka, przedmiot z plecaka zostaje założony (z zamianą) albo użyty. Menu kontekstowe jest pod PPM.
- Nowa oprawa graficzna całej gry według wzorca `docs/art/ui-reference.webp`: górny pasek z logo, czaszką i polami Runda/Złoto/Poziom/Punktacja, złoto-metalowe ramki paneli z rubinami, czerwono-złote nagłówki, przyciski główne i pomocnicze, plakietki statystyk, ramki slotów, portretu i powiadomień. Wszystkie elementy są grafikami z `assets/ui/` skalowanymi techniką 9-slice, a teksty pozostają w HTML.
- Wspólne tło pola bitwy z czerwonym księżycem `assets/backgrounds/game_bg_battlefield.webp` zastąpiło szare tło ekranu startowego i obowiązuje na wszystkich ekranach. Lokacja może je nadpisać przez `body[data-location]`.
- Panel przeciwnika ukrywa kategorię (także w tytule walki). Pasek dodatkowych statystyk pokazuje „Brak” i nie rozwija się, gdy przeciwnik ich nie ma.
- Sklep: przycisk **Przelosuj (2/2)** z nachodzącą ramką „Koszt 3 zł” pod spodem. Usunięto nieaktualny opis jednego przelosowania. Wartości pochodzą z ustawień sklepu.
- Quest log: pulsujące powiadomienie o nowym zadaniu na tablicy ogłoszeń i świecący przycisk **Odbierz nagrodę** (dawniej „Odbierz nagrody”). Powiadomienie o punktach umiejętności przeniesiono pod przycisk koła i dostało tę samą złotą ramkę.
- Panel wyposażenia i plecaka jest szerszy, z większymi slotami. Narzędzie `tools/codex-imagegen.ps1` obsługuje kategorię `ui` i przełącznik `-Opaque`. Audyt Asset Studio liczy grafiki użyte w HTML i CSS.
- Przebudowano panel **Następny przeciwnik** według referencji: pasek nagłówka, duży portret w ramce, wiersze HP, Obrażeń, Pancerza i Szybkości, wiersz zdolności oraz pasek „Dodatkowe statystyki · Ilość: X” z ramką po najechaniu lub dotknięciu. Wartości pochodzą z `battleStat`, czyli z tej samej logiki co walka.
- Przebudowano panel wyposażenia i plecaka: wąska rama z nitowanego żelaza, wyposażenie w trzech kolumnach (górny rząd amulet, hełm, talizman; dolny lewa ręka, zbroja, prawa ręka) i szare ikony pustych slotów. Plecak ma 6 pól w dwóch kolumnach z ikoną skórzanego plecaka. Przedmioty pokazują ikonę, nazwę i ramkę rzadkości (pusty ciemnoszary, pospolity biały, niepospolity zielony, rzadki niebieski), bez stałych statystyk, tekstu rzadkości i przycisków „Zdejmij”.
- LPM na przedmiocie w wyposażeniu otwiera menu „Zdejmij” (zablokowane przy pełnym plecaku). LPM na przedmiocie w plecaku otwiera menu „Załóż”, „Użyj” albo „Sprzedaj”. Podpowiedź pokazuje rzadkość, statystyki, efekty specjalne, modyfikatory zaawansowane i właściwości.
- Dodano ekran startowy z animowanym pixelartowym tłem pola bitwy oraz przyciskami **Rozpocznij grę** i **Ranking globalny**.
- Usunięto ranking lokalny wraz z zapisem wyników w przeglądarce. Gra pokazuje tylko ranking globalny TOP 100.
- Śmierć otwiera ekran **Koniec gry** z wynikiem, rundą, poziomem i pozycją w rankingu globalnym, także poza TOP 100. Funkcja rankingu zwraca pozycję po zapisie wyniku.
- Po awansie pojawia się okno z poziomem i punktami umiejętności, z przejściem do koła albo pominięciem.
- Dodano przeciwnika **Krokodyl** w kategorii 3. Korzysta z efektu „Ogłuszenie” przypisanego do przeciwnika i własnej grafiki `assets/enemies/crocodile.png`.
- Dodano ikonę przedmiotu `assets/items/cursed_sword.png`. Nie jest jeszcze przypisana do żadnego przedmiotu w grze.
- Licznik punktów umiejętności obok przycisku **Koło umiejętności** zastąpiono zielonym, pulsującym powiadomieniem „X nowych punktów do wydania”. Jest widoczne tylko przy punktach większych od zera i aktualizuje się po wydaniu punktu.

## Obsługa zasobów po wydaniu 1.7.1

- Gra obsługuje konfigurowalne ikony UI i efektów oraz arkusze animacji walki z grafiką zastępczą.
- Lokalne Asset Studio zawiera bibliotekę, import, obróbkę i audyt grafik oraz edytor animacji.

## 1.7.1

- Uproszczono opisy przedmiotów, efektów i umiejętności. Regeneracja pokazuje aktualną wartość, np. „Regeneracja 6”.
- W obu rankingach połączono nazwę klasy i podklasy. Dodano obsługę podklas w globalnym rankingu z zachowaniem starszych wyników.
- W sklepie dodano oznaczenia **UŻYWANY** i **W PLECAKU**. Mikstura jest losowana niezależnie od pięciu ofert wyposażenia.

## Etapy pomiędzy 1.7.0 a 1.7.1

- Dodano plecak i sprzedaż, łączenie dwóch niepospolitych egzemplarzy w rzadki oraz efekty rzadkiego wyposażenia.
- Wprowadzono podklasę Berserk, koło umiejętności, punkty rozwoju, opisy w wyskakujących podpowiedziach i panel dodatkowych efektów.
- Rozszerzono Studio o podklasy, koła, efekty specjalne, niezależne modyfikatory zaawansowane i ustawienia sklepu.
- Dodano dwa przelosowania na rundę i osobną konfigurację losowania mikstury.

## 1.7.0

- Gra zaczęła korzystać z katalogów edytowanych w Game Designer Studio.
- Dodano wyposażenie i trzy modyfikatory walki: przywracanie zdrowia po trafieniu, odbicie obrażeń i przebicie pancerza.

## 1.6.0

- Dodano globalny ranking TOP 100 oparty na Supabase obok lokalnego TOP 10.

## Wcześniejsze etapy

- **1.5.5** — dziennik zadań dostępny w Przygodzie.
- **1.5.0–1.5.4** — wejścia do lokacji, aktualizacje portretu i animacji Barbarzyńcy, grafiki przeciwników oraz ikony przedmiotów.
- **1.0.16** — wersja PlayDrop stanowiąca punkt odniesienia dla migracji gry do osobnych plików.
