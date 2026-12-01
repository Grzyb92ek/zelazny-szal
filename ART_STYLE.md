# Żelazny Szał — styl graficzny

Żelazny Szał opiera się na groteskowej stylistyce grimdark fantasy. Panele są ciemne, obramowania przypominają postarzane złoto i żelazo, a czerwień i złoto wyróżniają kluczowe informacje. Istniejące grafiki najlepiej oceniać w skali, w jakiej pojawiają się w sklepie, plecaku i walce.

## Wzorzec interfejsu

Docelowy wygląd całej gry pokazuje [`docs/art/ui-reference.webp`](docs/art/ui-reference.webp). To wzorzec układu, proporcji, kolorów i ornamentów, a nie źródło tekstów: napisy, statystyki i liczba slotów na obrazie mogą być błędne i zawsze pochodzą z kodu gry. Nowe ekrany, lokacje i tryby porównuj z tym obrazem.

## Grafiki

| Element | Gdzie jest przechowywany i jak jest używany |
| --- | --- |
| Przedmioty | [`assets/items/`](assets/items/) — ikony PNG z przezroczystym tłem. Jedna ikona może służyć każdej rzadkości. W katalogu dostępny jest symbol zastępczy. |
| Barbarzyńca | [`barbarian.webp`](assets/barbarian.webp) — wspólna grafika postaci w interfejsie i walce. |
| Przeciwnicy | [`enemies.webp`](assets/enemies.webp) — arkusz sześciu pól w układzie 3 × 2 dla pierwszych przeciwników ([mapowanie pól](js/art.js)). Pozostali mają osobne obrazy w [`assets/enemies/`](assets/enemies/). |
| Tło gry | [`game_bg_battlefield.webp`](assets/backgrounds/game_bg_battlefield.webp) — malarskie pole bitwy z czerwonym księżycem, zamkiem po prawej i mieczem z czaszką po lewej. Środek jest ciemny i spokojny pod panele. Wspólne dla wszystkich ekranów, także startowego, gdzie animują je warstwy CSS: parallax, mgła, żar i przyciemnienie (wyłączane przy ograniczeniu ruchu). |
| Tablica ogłoszeń | [`notice_board.webp`](assets/backgrounds/notice_board.webp) — pixelartowa drewniana tablica w deszczowym, mrocznym mieście, z podartymi i przemoczonymi pergaminami. Grafika przycisku tablicy w Mieście. |
| Elementy interfejsu | [`assets/ui/`](assets/ui/) — ramki, nagłówki, przyciski i ornamenty PNG z przezroczystością oraz tekstury WebP. Szczegóły w tabeli poniżej. |
| Berserk | [`berserk.png`](assets/subclasses/berserk.png) — portret z czerwoną aurą. Używany przy wyborze podklasy i w medalionie, który może mieć też osobną grafikę. |
| Efekty Berserka | [`assets/effects/`](assets/effects/) — przezroczyste arkusze PNG. Pomarańczowa fala Okrzyku bojowego i krótka szkarłatna aura Rage odtwarzają się za sylwetką. Napis **RAGE!!!** wyświetla interfejs. |
| Koło Berserka | [`assets/skills/`](assets/skills/) — przezroczyste ikony umiejętności w stylu pixel art, 64 × 64 px. |

Nowe grafiki generuje Codex CLI przez [`tools/codex-imagegen.ps1`](tools/codex-imagegen.ps1), który zapisuje je w odpowiednim podfolderze `assets`. Ikony przedmiotów powstają jako pixel art 64 × 64 z ciemnym konturem. Tła (kategoria `backgrounds`) to szerokie, nieprzezroczyste sceny, a elementy interfejsu (kategoria `ui`) to symetryczne, malarskie ornamenty ze złota i ciemnego żelaza z czerwonymi akcentami, widziane na wprost. Większe grafiki i tekstury konwertuj w Asset Studio do WebP, a ornamenty i ikony zostaw jako PNG z przezroczystością.

Zachowuj przezroczystość i proporcje grafik. Ikony przedmiotów powinny mieć czytelną sylwetkę w małej skali i wyraźny kontrast na ciemnej karcie. Nazwy i opisy wyświetla interfejs gry.

Nowe portrety przeciwników w `assets/enemies/` pokazują całą sylwetkę zwróconą w lewo, z czytelnymi detalami i przezroczystym tłem. Gatunek używa tego samego portretu we wszystkich rangach. Kolor rzadkości nadaje ramka karty.

W Asset Studio używaj skalowania **nearest-neighbor** dla pixel artu. Do animacji przygotuj przezroczysty arkusz PNG z równymi klatkami, czytany od lewej do prawej, wiersz po wierszu. Przypisuj animacje do poszczególnych stanów aktora, zostawiając jego grafikę statyczną jako zastępczą. Obróbka zapisuje osobną kopię obrazu.

## System graficzny interfejsu

Ramki nie są jednym obrazem całego ekranu. Każdy element to osobna grafika skalowana przez CSS `border-image` (9-slice): narożniki i zakończenia zachowują proporcje, a krawędzie i środek się rozciągają. Teksty, liczby, ceny i przyciski pozostają w HTML. Reguły są na końcu [`style.css`](style.css), w sekcji „Wspólny system graficzny”, a kolory i rozmiary ramek w zmiennych `--ui-*` i `--frame-*`.

| Grafika | Klasa lub miejsce | Użycie |
| --- | --- | --- |
| `panel_frame.png` + `panel_texture.webp` | każdy `<section>`, `.equipment-panel`, `.overlay-box`, `.skill-window`, `.start-menu`, `.ui-panel` | Złota rama z rubinami w narożnikach i ciemna tekstura skóry i żelaza. |
| `header_banner.png` | `.panel-banner`, tytuły lokacji | Czerwony nagłówek ze złotymi, szpiczastymi końcami. Nagłówki paneli nachodzą na górną krawędź ramy. |
| `skull_crest.png` | `.game-crest`, `.banner-crest` | Rogata czaszka ze skrzydłami na środku górnego paska i nad nagłówkiem wyposażenia. |
| `topbar.webp` | `.game-header` | Ciemny pasek z nitami i złotym ornamentem u dołu. |
| `logo_swords.png` | tytuł gry (ikona UI przypisana w Asset Studio), przycisk **Walcz** | Skrzyżowane złote miecze. |
| `button_red.png` | `.btn-main`, `.start-btn` | Główne akcje: Walcz, Przelosuj, Koło umiejętności, Odbierz nagrodę, Kontynuuj. |
| `button_dark.png` | `.btn` | Akcje pomocnicze: powrót, zamknięcie, ranking, menu przedmiotu. Przycisk **Kup** używa jego końców z pomarańczowym środkiem. |
| `hud_box.png` | `.ui-plaque`, pola HUD, statystyki postaci, wiersze przeciwnika, karty sklepu, lokacje, walka | Ciemna plakietka z cienką złotą ramką. |
| `slot_frame.png` | `.gear-slot`, `.backpack-slot` | Kamienny slot w złotej ramce. Rzadkość pokazuje wewnętrzna obwódka: ciemnoszara pusty, biała pospolity, zielona niepospolity, niebieska rzadki. |
| `portrait_frame.png` | `.next-portrait` | Ramka portretu przeciwnika z rubinami i czaszkami. |
| `notice_frame.png` | `.ui-alert`, pasek dodatkowych statystyk | Złota, świecąca ramka powiadomień. |
| `medallion_frame.png` | medalion koła umiejętności | Złota okrągła ramka z rubinami wokół portretu podklasy. Nazwa podklasy leży na pasku `header_banner.png` w dolnej części portretu. |
| `stun_stars.png` | `.avatar.is-stunned` | Pixelartowy pierścień złotych gwiazdek, obracany w CSS w perspektywie nad głową ogłuszonej postaci lub przeciwnika. |
| `cost_plaque.png` | `.reroll-cost` | Mała, nieklikalna plakietka „Koszt X zł” pod przyciskiem przelosowania, który częściowo na nią nachodzi. |

- **Typografia:** nagłówki i etykiety mają szeryfowy krój (`--ui-title`), złoty kolor i twardy czarny cień. Wartości liczbowe są jasne, złoto ma kolor żółty, a HP zielony.
- **Powiadomienia:** `.ui-alert` pulsuje złotą poświatą z przesuwającym się błyskiem, a iskra `skill_point_spark.png` ma własną animację. Klasa `.claim-alert` daje ten sam puls przyciskowi. Animacje są wyłącznie w CSS i wyłączają się przy `prefers-reduced-motion`.
- **Rzadkości:** biały oznacza pospolity, zielony niepospolity, a niebieski rzadki. Tekst podaje też nazwę rzadkości.
- **Sklep:** czerwony wyróżnia niedostępną cenę i zajęty slot, złoty ulepszenie, zielony przedmiot założony, a niebieski przedmiot w plecaku. Etykiety tekstowe zachowują czytelność bez polegania wyłącznie na kolorze.
- **Koło umiejętności:** centralny medalion w złotej ramce i wyłącznie rzeczywiste połączenia między węzłami, w oknie ze wspólną ramą panelu. Aktywne połączenia świecą i mają przesuwający się błysk, nieaktywne są przygaszone i przerywane. Pierścienie widać tylko w Studio. Węzeł ma cztery stany: szary zablokowany, czerwony dostępny, bursztynowy rozwijany i złoty maksymalnie rozwinięty. Węzły wielorangowe mają pod sobą plakietkę z rangą (np. 2/5). Połączenia dostępne do rozwoju są bursztynowe i przerywane, a wymaganą rangę oznacza napis „≥N”. Przyciski +, − i dopasuj leżą w prawym górnym rogu koła, a legenda stanów pod kołem. Podpowiedź ma ciemne tło i złote obramowanie.
- **Okna:** ekran startowy, wybór postaci, ranking, awans i koniec gry używają ramy panelu. Napis „Koniec gry” jest czerwony, pozostałe tytuły złote.
- **Układ:** na szerokim ekranie trzy kolumny w proporcji 1 : 2,1 : 1 (postać, Przygoda, wyposażenie), maksymalnie 1680 px. Poniżej 1024 px układ przechodzi do jednej kolumny o szerokości do 720 px, a ramy są cieńsze. Poniżej 560 px portret przeciwnika stoi nad statystykami.
- **Nowe lokacje i tryby:** treść umieszczaj w `<section>`, nagłówek w `.panel-banner`, akcje w `.btn` lub `.btn-main`, a powiadomienia w `.ui-alert`. Własne tło lokacji ustawiaj przez `body[data-location="…"] {--scene-bg:url(…)}`.

Reguły layoutu, kolorów, efektów i animacji są w [`style.css`](style.css). Styl koła i jego podpowiedzi jest w [`skill-wheel.css`](skill-wheel.css).
