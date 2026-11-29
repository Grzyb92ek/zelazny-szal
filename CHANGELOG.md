# Historia zmian Żelaznego Szału

Skrót wydań i istotnych etapów z lokalnej historii projektu. Aktualne reguły gry znajdują się w [GAME_DESIGN.md](GAME_DESIGN.md).

## Nieopublikowane zmiany

- Dodano ekran startowy z animowanym pixelartowym tłem pola bitwy oraz przyciskami **Rozpocznij grę** i **Ranking globalny**.
- Usunięto ranking lokalny wraz z zapisem wyników w przeglądarce. Gra pokazuje tylko ranking globalny TOP 100.
- Śmierć otwiera ekran **Koniec gry** z wynikiem, rundą, poziomem i pozycją w rankingu globalnym, także poza TOP 100. Funkcja rankingu zwraca pozycję po zapisie wyniku.
- Po awansie pojawia się okno z poziomem i punktami umiejętności, z przejściem do koła albo pominięciem.
- Dodano przeciwnika **Krokodyl** w kategorii 3. Korzysta z efektu „Ogłuszenie” przypisanego do przeciwnika i własnej grafiki `assets/enemies/crocodile.png`.
- Dodano ikonę przedmiotu `assets/items/cursed_sword.png`. Nie jest jeszcze przypisana do żadnego przedmiotu w grze.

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
