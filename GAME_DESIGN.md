# Żelazny Szał — projekt gry

Stan lokalnego kodu w wersji **1.7.1**. Żelazny Szał to turowy autobattler fantasy w przeglądarce. Gracz wybiera postać, przygotowuje wyposażenie i uruchamia walkę. Ataki przebiegają automatycznie. Zwycięstwo pozwala przejść do kolejnej rundy, a śmierć kończy rozgrywkę.

## Przebieg rozgrywki i lokacje

1. Na ekranie startowym wybierz **Rozpocznij grę** albo **Ranking globalny**. Start prowadzi do podania pseudonimu oraz wyboru klasy i dostępnej podklasy. W aktualnym katalogu jest Barbarzyńca z podklasą Berserk. Wybór podklasy obowiązuje do końca rozgrywki.
2. Z **Menu głównego** przejdź do **Miasta** albo **Przygody**. Powrót między tymi lokacjami prowadzi przez menu.
3. W **Mieście** przyjmij zadanie z tablicy. Obecne zadanie wymaga zdobycia 3. poziomu i daje 10 złota. Nagrodę po spełnieniu warunku odbierasz z dziennika w Menu głównym lub Przygodzie. Gdy na tablicy czeka nieprzyjęte zadanie, dziennik pokazuje pulsujące powiadomienie „Dostępny jest nowy Quest - Sprawdź tablicę ogłoszeń w Mieście”, które znika, gdy nie ma zadań do przyjęcia. Kliknięcie powiadomienia (poza walką) otwiera tablicę ogłoszeń bezpośrednio nad bieżącym ekranem, bez przechodzenia do Miasta; po zamknięciu gracz zostaje tam, gdzie był. Przycisk **Odbierz nagrodę** świeci i pulsuje, dopóki nagroda czeka na odebranie (logika w `js/quests.js`).
4. **Przygoda** zawiera sklep, podgląd przeciwnika, walkę i dziennik. Po zwycięstwie przycisk „Kontynuuj” rozpoczyna kolejną rundę. HP, wyposażenie, plecak i postęp rozwoju przechodzą dalej. Odwiedziny w Mieście nie zużywają rundy ani nie odnawiają ofert.

5. Śmierć otwiera ekran **Koniec gry** z wynikiem, rundą, poziomem i pozycją w rankingu globalnym. Stamtąd można otworzyć ranking albo zagrać ponownie od podania pseudonimu.

[Katalog świata](data/world.js) · [Lokacje](js/locations.js) · [Zadania](js/quests.js) · [Rundy i ekrany](js/game.js)

## Walka, statystyki i awans

- Gracz wykonuje swoją turę przed przeciwnikiem. Szybkość określa liczbę ataków w turze, a niewykorzystana część przechodzi na kolejną turę walki. Minimalna rozliczana szybkość to 0,25. Przeciwnicy domyślnie mają szybkość 1 i mogą zyskać szansę na krytyk przez efekt.
- Przebicie zmniejsza efektywny pancerz do minimum 0. Zwykły wzór ataku stosuje dolny próg 1 obrażenia po odjęciu pancerza, przed mnożnikiem obrażeń trafienia i redukcją otrzymywanych obrażeń. Krytyk mnoży obrażenia i zaokrągla je w dół przed pancerzem. Unik pomija trafienie i jego skutki.
- **Blok.** Szansa na blok wynosi bazowo 0% i najwyżej 75%. Siła bloku wynosi bazowo 50% i najwyżej 80%. Premie z przedmiotów, klasy, podklasy, umiejętności, przeciwników i efektów sumują się, a limity obowiązują po zsumowaniu. Rzut na blok następuje po uniku, krytyku, pancerzu i przebiciu, a przed redukcją otrzymywanych obrażeń (%). Udany blok zmniejsza obrażenia trafienia o siłę bloku. Zablokowane trafienie zadaje co najmniej 1 HP. Unik wyklucza blok, a tarcza nie jest wymagana. Blok działa bez limitu na turę, na zwykłe ataki, krytyki, dodatkowe ataki i kontrataki. Nie działa na odbicie, obrażenia okresowe ani bezpośrednie obrażenia z efektów. Zablokowany atak nadal jest trafieniem, więc uruchamia efekty trafienia i otrzymania obrażeń, leczenie przy trafieniu oraz odbicie. Gdy szansa wynosi 0%, gra nie losuje bloku. Walka pokazuje komunikat **BLOK** nad portretem broniącego się, a dziennik podaje zatrzymane obrażenia i siłę bloku. Limity edytuje Game Designer Studio w zakładce efektów („Zasady bloku”, pole `rules` w `data/effects.js`).
- Przywracanie zdrowia po trafieniu leczy do maksymalnego HP, także przy krytycznym, dodatkowym lub zabijającym trafieniu. Odbicie zadaje stałe obrażenia omijające pancerz. Obrażenia bezpośrednie z efektów i odbicie mogą podlegać redukcji otrzymywanych obrażeń. Dodatkowe ataki i kontrataki korzystają z reguł zwykłego trafienia, ale nie uruchamiają kolejnych dodatkowych ataków ani kontrataków. Gdy obie strony zginą przy tym samym rozliczeniu, gracz przegrywa.
- Zwycięstwo daje złoto, EXP i jednorazowe leczenie o wartość regeneracji, do limitu maksymalnego HP. Wymagane EXP to `50 × (poziom + 1)`. Nagroda za walkę to `50 + 5 × floor(poziom / 5)` plus bonus przeciwnika. Nadwyżka EXP zostaje, więc jedna walka może dać kilka poziomów.
- Po walce z awansem pojawia się jedno okno z osiągniętym poziomem i liczbą dostępnych punktów umiejętności, także po kilku awansach naraz. **Przejdź do koła** otwiera koło umiejętności, a jego zamknięcie wraca do wyniku walki bez ponownego okna. **Pomiń** zamyka okno i gra toczy się dalej.

**Barbarzyńca** zaczyna ze 120 HP, 0 pancerza, 10 obrażeń, szybkością 1, 5% szansy na krytyk, 150% obrażeń krytycznych, regeneracją 6 i 20 złota. Bonus złota, leczenie przy trafieniu, odbicie, przebicie i szansa na blok zaczynają od 0, a siła bloku od wartości bazowej 50%. Panel postaci pokazuje szansę i siłę bloku po limitach. Gra sumuje statystyki klasy, podklasy, odblokowanych umiejętności i założonych przedmiotów. Efekty mogą też dodawać premie warunkowe i trwałe, np. redukcję obrażeń lub minimalną szansę na krytyk.

[Walka](js/combat.js) · [Statystyki postaci](js/state.js) · [Reguły efektów](js/effect-rules.js) · [Skalowanie przeciwników](js/enemies.js) · [Awans](js/progression.js)

## Przeciwnicy i skalowanie

Gra losuje jednego przeciwnika z bieżącej kategorii. Kategorie powtarzają się w kolejności 1 → 2 → 3 i trzyma ją osobny licznik `state.enemyCategory`, niezależny od numeru rundy (rundy odpowiadają tylko za skalowanie i postęp). Po wygranej z kategorią 3 gra może dodać jedno dodatkowe starcie z kategorią 4 (patrz niżej); po nim cykl wraca do kategorii 1, więc sekwencje to 1 → 2 → 3 → 1 albo 1 → 2 → 3 → 4 → 1. Przeciwnik kategorii 4 nie przesuwa cyklu. Najpierw odrzucani są przeciwnicy, których minimalny poziom gracza (`minPlayerLevel`, domyślnie 1, edytowalny w Studio) jest wyższy niż poziom postaci, a potem losowanie jest równe dla pozostałych. Szanse liczą się dynamicznie. Przy poziomach 1–2 kategoria 3 ma Dzika, Byka i Krokodyla po 33,33%, a od poziomu 3 także Elfa Złodzieja po 25%. Każda runda po pierwszej dodaje 22% bazowego HP i 10% bazowych obrażeń danego przeciwnika. HP zaokrągla się w dół, obrażenia w górę. Nagroda rośnie o 1 złoto na każde dwie rundy po pierwszej. Przed walką gra pokazuje przeliczone statystyki i opis zdolności.

Panel **Następny przeciwnik** pokazuje portret w ozdobnej ramce (pełny obraz albo wycinek arkusza `assets/enemies.webp`), nazwę, wiersze HP, Obrażenia, Pancerz i Szybkość oraz zdolności. Kategoria przeciwnika nadal steruje losowaniem i skalowaniem, ale nie jest pokazywana graczowi, także w tytule walki. Pasek **Dodatkowe statystyki** pokazuje „Ilość: X” dla aktywnych statystyk poza tymi czterema (np. szansy na krytyk, obrażeń krytycznych, odbicia, przebicia pancerza, przywracania zdrowia, szansy i siły bloku), pomijając zera. Ramka otwiera się najechaniem kursorem albo dotknięciem. Bez dodatkowych statystyk pasek pokazuje „Brak” i się nie rozwija. Wartości liczy ta sama funkcja `battleStat`, którą używa walka, więc nowi przeciwnicy z Game Designer Studio są obsługiwani automatycznie. Panel nie zmienia mechaniki walki.

| Kategoria | Bazowe HP, obrażenia i złoto | Przeciwnicy |
| --- | --- | --- |
| 1 | 30 HP, 5 obrażeń, 5 złota | Nietoperz leczy 10 HP co czwarte własne trafienie. Henio ma 10% szansy na unik. |
| 2 | 45 HP, 7 obrażeń, 7 złota | Małpa ma 15% szansy na dodatkowy atak. Wieśniak ignoruje 2 pancerza. |
| 4 | 80 HP, 8 obrażeń, 20 złota | Ropucha Pucha (od poziomu 5) ma „Lepki język”: na początku walki obniża szybkość ataku gracza o 0,4 do końca walki (efekt niekumulujący się, minimum szybkości 0,25 jak wszędzie). Pojawia się tylko jako dodatkowe starcie, z szansą 10%. |
| 3 | 60 HP, 9 obrażeń, 10 złota | Dzik mnoży obrażenia pierwszego ataku ×2 przed pancerzem. BYK ma 3 pancerza. Krokodyl co 3. trafienie ogłusza gracza, pomijając jego atak (efekt „Ogłuszenie” przypisany w Studio). Elf Złodziej (od poziomu 3 gracza) ma 60 HP, 5 obrażeń, szybkość ataku 1,75 i 10 złota. Przy każdym nieuniknionym ataku ma 50% szansy ukraść 2 złota; gracz nie może mieć mniej niż 0 złota. Skradzione złoto przepada, nie zwiększa nagrody i nie wraca po wygranej. |

**Dodatkowe starcie z kategorią 4.** Po każdej wygranej z przeciwnikiem kategorii 3 (po rozliczeniu EXP, więc liczy się już nowy poziom) gra losuje raz. Każdy przeciwnik kategorii 4, który spełnia `minPlayerLevel`, ma własną szansę `spawnChance` (obecnie Ropucha Pucha 10%). Spośród trafionych wybiera równo jednego. Wynik jest zapamiętany do następnego przeciwnika, więc odświeżenie gry lub zmiana lokacji nie powtarza losowania. Dodatkowe starcie zwiększa numer rundy, ale nie zmienia cyklu. Po pokonaniu przeciwnika kategorii 4 cykl wraca do kategorii 1. Nagroda i skalowanie są standardowe. Ropucha ma 20 bazowego złota, czyli 10 więcej niż Dzik czy Byk na tej samej rundzie, przed premiami gracza. Nowe stworzenia kategorii 4 dodajesz w Game Designer Studio, ustawiając kategorię 4 i szansę pojawienia się.

Panel przeciwnika pokazuje osobny pasek dla każdej zdolności: wbudowanej zdolności przeciwnika z jego danych (np. „Wampiryzm”) oraz każdego efektu i modyfikatora przypisanego mu w Studio (np. „Ogłuszenie”). Najechanie, fokus albo kliknięcie rozwija pełny opis generowany z konfiguracji. „Brak zdolności specjalnych” pojawia się tylko, gdy przeciwnik nie ma żadnej (logika w `enemyAbilities`, `js/enemies.js`).

[Definicje przeciwników](data/world.js) · [Losowanie i wzory skalowania](js/enemies.js)

## Wyposażenie, plecak, sklep i rzadkość

- **Wyposażenie** ma sześć slotów w trzech kolumnach: górny rząd amulet, hełm, talizman; dolny lewa ręka, zbroja, prawa ręka. Puste sloty pokazują przygaszone szare ikony. Ramka rzadkości: pusty slot ciemnoszary, pospolity biały, niepospolity zielony, rzadki niebieski. Na slocie widać tylko ikonę i nazwę (oraz licznik stosu w plecaku). Najechanie pokazuje podpowiedź z rzadkością, statystykami, efektami specjalnymi, modyfikatorami zaawansowanymi i właściwościami. Te same dane są w menu kontekstowym. Kliknięcie (LPM) założonego przedmiotu przenosi go do plecaka, jeśli jest wolne miejsce; przy pełnym plecaku nic się nie zmienia. Broń dwuręczna zajmuje obie ręce i daje premie raz. Przy wymianie broni jednoręcznej można wybrać rękę. Broń dwuręczna wymaga miejsca na odkładane wyposażenie obu rąk.
- **Plecak** ma sześć pól w dwóch kolumnach i trzech rzędach. Mikstury tego samego typu się grupują (z licznikiem ×). Kliknięcie (LPM) przedmiotu w plecaku zakłada go do właściwego slotu, a zajęty slot zamienia się z nim miejscami; mikstura zostaje użyta na dotychczasowych zasadach. Prawy przycisk myszy (na telefonie długie przytrzymanie) otwiera menu kontekstowe: **Załóż** albo **Użyj** oraz **Sprzedaj** dla plecaka i **Zdejmij** dla wyposażenia. Kliknięcie poza menu je zamyka. Sprzedaż działa z plecaka, po jednej sztuce, za 50% bazowej ceny przy domyślnych ustawieniach, z zaokrągleniem w dół. Miksturę można wypić przed walką w Przygodzie, gdy brakuje HP. Przedmioty w plecaku nie dają premii wyposażenia.
- **Sklep** losuje domyślnie do pięciu różnych przedmiotów wyposażenia bez powtórzeń w ramach oferty. Osobne losowanie z szansą 40% może dodać miksturę jako szóstą ofertę. Mikstura kosztuje bazowo 8 złota i przywraca do 20 HP. Na rundę są dwa przelosowania po 3 złota. Przelosowanie uruchamia tylko przycisk **Przelosuj (pozostałe/limit)**; pod nim nieklikalna ramka pokazuje „Koszt X zł”. Limit i koszt pochodzą z ustawień sklepu w Game Designer Studio (`data/shop.js`).
- Cena zakupu to cena katalogowa pomnożona przez mnożnik zakupu (domyślnie ×1) i zaokrąglona do najbliższej liczby całkowitej. Złoto z walki obejmuje nagrodę przeciwnika oraz premie. Ułamkowa część premii złota z wyposażenia przechodzi na kolejne zwycięstwo.
- Zakup trafia do wolnego slotu albo do plecaka. Pełny plecak blokuje transakcję wymagającą wolnego pola. Etykiety pokazują zajętość, możliwość ulepszenia i posiadane egzemplarze. **UŻYWANY** i **W PLECAKU** porównują bazowe ID i mogą wystąpić razem. Najechanie na ofertę wyposażenia wyświetla porównanie z założonym przedmiotem. Zakupy, przelosowanie i zarządzanie wyposażeniem są zablokowane podczas walki.
- **Premie bloku** w aktualnym katalogu: Tarcza +15% szansy na blok, Kolczuga, Kolczasta Zbroja i Miecz +5%, Steel Helmet +10 p.p. siły bloku. Wersje niepospolite i rzadkie mają ×1,5 (Tarcza 22,5%, pozostałe 7,5%, Steel Helmet +15 p.p.). Ceny i pozostałe statystyki się nie zmieniły.
- **Pospolity** (biały) przechodzi na **niepospolity** (zielony) po zakupie kolejnej pospolitej sztuki o tym samym ID. Dodatnie statystyki rosną ×1,5, ujemne zostają na dotychczasowym poziomie. Dwie niepospolite sztuki automatycznie łączą się w jedną **rzadką** (niebieską), bez kolejnego mnożnika statystyk. Połączenie zachowuje w pierwszej kolejności egzemplarz założony. Sklep pomija przedmioty, które gracz ma już w rzadkiej wersji. Mikstura jest przedmiotem użytkowym.

[Przedmioty](data/items.js) · [Rzadkości i opisy](js/items.js) · [Plecak i wyposażenie](js/inventory.js) · [Ustawienia sklepu](data/shop.js) · [Generowanie ofert i zakupy](js/shop.js)

## Efekty specjalne i modyfikatory

Katalog zawiera 40 nazwanych efektów. Każdy z 32 przedmiotów wyposażenia ma przypisany efekt dla wersji rzadkiej. Żelazne ciernie i Mistrz ostrza zostają w bibliotece bez przypisania do przedmiotów. Pozostałe nazwane efekty są używane w kole Berserka. Modyfikatory zaawansowane mają niezależne wartości i liczniki, a obecny katalog ich przypisań jest pusty.

Oba typy korzystają z tego samego silnika. Reguły obsługują m.in. warunki HP, szanse, częstotliwość, kumulację, limity na walkę i rozgrywkę, leczenie, dodatkowe i pomijane ataki, trwałe premie oraz zmianę złota. Źródłem efektów mogą być założone przedmioty według rzadkości, klasa, podklasa, umiejętność i przeciwnik. Mikstura może uruchomić efekt przy użyciu lub przygotować go na najbliższą walkę. Efekty tymczasowe kończą się zgodnie z ustawioną regułą albo wraz z walką. Wybrane trwałe premie gracza obowiązują do końca rozgrywki również po zdjęciu przedmiotu.

Zdarzenia **Po zablokowaniu ataku przeciwnika** (`onBlock`) i **Po zablokowaniu własnego ataku przez przeciwnika** (`onBlocked`) działają dla obu stron. Akcja **Statystyka zależna od innej statystyki** dodaje stałą premię liczoną na bieżąco z aktualnej wartości innej statystyki, z opcjonalnym limitem. Premia nie kumuluje się trwale, a cykl statystyk jest zablokowany. Premia statystyki z resetem **Po trafieniu** obowiązuje do najbliższego skutecznego trafienia właściciela. W chwili wykorzystania gra pokazuje nazwę efektu nad portretem atakującego i zapisuje to w dzienniku.

| Rzadki efekt | Przedmiot | Działanie |
| --- | --- | --- |
| Żelazna garda | Kolczuga | Każdy punkt aktualnego pancerza daje +1 p.p. szansy na blok, najwyżej +20 p.p. Premia zmienia się razem z pancerzem. |
| Rozrywające kolce | Kolczasta Zbroja | Każde otrzymane trafienie daje +2 odbicia obrażeń do końca walki, najwyżej +10. |
| Riposta | Miecz | Po udanym bloku następne skuteczne trafienie zadaje +5 obrażeń bazowych. Premia nie kumuluje się, unik przeciwnika jej nie zużywa, a znika po wykorzystaniu lub z końcem walki. Walka pokazuje komunikat **RIPOSTA** nad portretem atakującego, a dziennik odnotowuje przygotowanie i wykorzystanie premii. |

**Ogłuszenie** to akcja „Pominięcie ataku” skierowana na przeciwnika: ogłuszony cel pomija swój następny atak. W Studio wybiera się tryb: co N skutecznych trafień (pole „Co ile skutecznych trafień”) albo X% szansy przy skutecznym trafieniu (pole „Szansa ogłuszenia”); walidacja nie pozwala łączyć trybów ani ustawić szansy 0%. Liczniki trafień zaczynają się od zera w każdej walce. Efekt można przypisać przedmiotom, klasom, podklasom, umiejętnościom i przeciwnikom. Dopóki ogłuszenie trwa, nad postacią lub przeciwnikiem krążą złote gwiazdki (`assets/ui/stun_stars.png`, animacja CSS), które znikają po pominiętym ataku albo z końcem walki.

Opisy w grze i w Studio powstają ze wspólnych reguł na podstawie aktualnych wartości. Można zastąpić je własnym tekstem. W panelu „Dodatkowe efekty” źródło jest oddzielone od opisu.

[Biblioteka efektów](data/effects.js) · [Modyfikatory zaawansowane](data/modifiers.js) · [Wykonanie](js/effects.js) · [Opisy i parametry](js/effect-rules.js)

## Podklasa i koło umiejętności

**Berserk** ma dwa pierścienie i cztery ścieżki. Zaczyna z 1 punktem i dostaje 1 za każdy poziom. Każda obecna umiejętność kosztuje 1 punkt i nie wymaga poziomu wyższego niż 1. Węzły wewnętrzne odblokowuje się bezpośrednio z centrum, a zewnętrzne wymagają odpowiadającego węzła wewnętrznego. Koło w grze rysuje wyłącznie linie zależności między węzłami: aktywne świecą i mienią się (animacja CSS/SVG), nieaktywne są przygaszone. Pierścienie są widoczne tylko w Studio jako pomoc przy układaniu węzłów. Portret podklasy ma złotą okrągłą ramkę `assets/ui/medallion_frame.png`, a nazwa podklasy leży w ozdobnym pasku na dolnej części portretu. Punkty wydaje się poza walką, po rozliczeniu awansu i nagród. Pod przyciskiem **Koło umiejętności** pulsuje klikalne powiadomienie w złotej ramce „X nowych punktów do wydania”, które otwiera koło bezpośrednio (z poprawną polską odmianą; dla jednego punktu „1 nowy punkt do wydania”). Pojawia się tylko, gdy punktów jest więcej niż zero, i od razu aktualizuje się po wydaniu punktu. Iskra `assets/items/skill_point_spark.png` ma animację w [`skill-wheel.css`](skill-wheel.css), ramka i puls pochodzą ze wspólnej klasy `.ui-alert` w [`style.css`](style.css), a tekst i widoczność z `js/skills.js`.

| Ścieżka | Wewnętrzny węzeł | Zewnętrzny węzeł |
| --- | --- | --- |
| Krew | Żądza krwi daje 2 HP po trafieniu | Krwawy trans leczy o dodatkowe 5 HP przy krytyku poniżej 50% własnego HP |
| Szał | Berserkerski szał zwiększa obrażenia o 20% poniżej 50% własnego HP | Nieokiełznana furia zwiększa szybkość o 0,5 poniżej 25% własnego HP |
| Zniszczenie | Brutalna siła daje +3 obrażeń i +2 przebicia | Egzekutor zwiększa obrażenia o 25% wobec przeciwnika poniżej 25% HP |
| Cierpienie | Pogarda dla bólu daje +1 obrażeń po otrzymanym trafieniu do końca walki, do +10 | Ostatni szał raz na walkę po przeżytym spadku poniżej 20% HP leczy o 15% maks. HP i daje +20% obrażeń do końca walki |

[Podklasy i koła](data/skills.js) · [Odblokowanie węzłów](js/skills.js)

## Ranking

Gra ma wyłącznie ranking globalny TOP 100 w Supabase. Po śmierci wynik trafia do kolejki wysyłki, która ponawia próbę po odzyskaniu połączenia, przy starcie gry i przy otwarciu rankingu. Ranking pokazuje klasę z podklasą, jeśli wynik ją zawiera. Za zwycięstwo gracz otrzymuje 100 pkt, za awans 50 pkt, a za aktualnie założony przedmiot niepospolity lub rzadki 25 pkt. Broń dwuręczna liczy się raz. Remisy rozstrzyga najpierw runda, a potem poziom.

Ekran końca gry pokazuje rzeczywistą pozycję wyniku w rankingu globalnym, także poza TOP 100, gdy serwer ją zwróci. Do tego czasu wyświetla stan wysyłki, oczekiwania na pozycję albo kolejki przy braku połączenia i nigdy nie podaje pozycji szacunkowej. W przeglądarce zapisywane są tylko pseudonim i niewysłane wyniki.

[Pseudonim i ekran końca gry](js/ranking.js) · [Klient rankingu globalnego](js/global-ranking.js) · [Supabase](supabase/README.md)

## Game Designer Studio

Na Windows lokalna gra uruchamia się przez `start-game.bat` pod adresem `127.0.0.1:8766`. Studio uruchamia się przez `tools/game-designer/start-designer.bat` pod adresem `127.0.0.1:8765`. Oba skrypty wymagają Node.js 20 lub nowszego.

| Obszar edycji | Dane i możliwości |
| --- | --- |
| Przedmioty | [`items.js`](data/items.js) — typy, ceny, statystyki, grafiki, podgląd rzadkości |
| Przeciwnicy, klasy, zadania, lokacje | [`world.js`](data/world.js) — skalowanie rundy, statystyki, zdolności przeciwników, nagrody, przypisania do lokacji |
| Podklasy i koła umiejętności | [`skills.js`](data/skills.js) — dostępność, punkty, grafiki, węzły, połączenia i wymagania, edytowalne układy pierścieni |
| Efekty specjalne i modyfikatory zaawansowane | [`effects.js`](data/effects.js) i [`modifiers.js`](data/modifiers.js) — wspólne reguły, zasady bloku oraz osobne wartości i przypisania modyfikatorów |
| Ustawienia sklepu | [`shop.js`](data/shop.js) — liczba ofert i przelosowań, szansa mikstury, ceny, dostępność i wagi |

Studio pracuje na szkicu i waliduje dane przed zapisem. Obsługuje import, eksport, kopie oraz przywracanie katalogów. Zapisane dane wczytuje odświeżona gra. Narzędzia Studio, instrukcja w `tools/game-designer/README.md` i kopie są lokalne. [Plan i ograniczenia](ROADMAP.md)

**Asset Studio** skanuje `assets/`, pokazuje miniatury, parametry i przypisania oraz importuje i przetwarza obrazy lokalnie. Przypisania grafik do przedmiotów, świata, podklas i umiejętności zapisuje w ich dotychczasowych katalogach. `data/assets.js` zawiera profile importu, metadane, ikony UI i efektów oraz opcjonalne animacje klas, podklas i przeciwników. Podgląd i gra współdzielą odtwarzacz z `js/sprite-animation.js`. Animacje reagują na przebieg walki i mają statyczną grafikę zastępczą. Audyt Studio uwzględnia też grafiki wskazane bezpośrednio w `index.html`, `style.css` i `skill-wheel.css`.

**Oprawa graficzna** korzysta ze wspólnego systemu w [`style.css`](style.css): każdy `<section>` dostaje ramkę i teksturę panelu, `.panel-banner` czerwono-złoty nagłówek, `.btn` i `.btn-main` przyciski pomocnicze i główne, a `.ui-alert` pulsujące powiadomienie. Grafiki leżą w `assets/ui/`. Wspólne tło `assets/backgrounds/game_bg_battlefield.webp` pokazuje się na wszystkich ekranach, także startowym. Konkretna lokacja może je nadpisać regułą `body[data-location="…"] {--scene-bg:url(…)}`, bo gra ustawia `data-location` przy każdej zmianie lokacji. Zasady stylu i wzorzec są w [ART_STYLE.md](ART_STYLE.md).

## Simulation Studio

[Simulation Studio](tools/simulation-studio/README.md) uruchamia pojedyncze walki na aktualnych katalogach z `data/`. Gra i Studio korzystają z tych samych faz walki, systemu efektów, skalowania przeciwników i rozliczenia nagród. Studio mierzy walki na ustalonych seedach poza bieżącą rozgrywką. Jednoczesna śmierć jest raportowana osobno, z rozliczeniem porażki zgodnym z grą. Wyniki Studio zapisują się w lokalnej historii narzędzia.

W trybie pełnej rozgrywki Studio korzysta również z funkcji wyboru postaci, handlu, plecaka, umiejętności, zadań i przejścia między rundami. Strategie wybierają akcje na podstawie bieżącego stanu i aktualnych ofert. Finaliści eksperymentów ewolucyjnych przechodzą oddzielną walidację. Kombinacje przedmiotów, efektów i umiejętności są kandydatami do kontrolowanych porównań. Wszystkie tryby są dostępne także z wiersza poleceń (`tools/simulation-studio/cli.cjs`), z raportami Markdown i JSON w `tools/simulation-studio/results/`.

Raporty zliczają próby bloku, udane bloki i obrażenia zatrzymane blokiem dla obu stron oraz aktywacje efektów gracza, w tym wykorzystanie premii „do następnego trafienia”. Strategia **Obrońca** preferuje szansę i siłę bloku, pancerz oraz efekty zależne od pancerza. Pozostałe strategie wyceniają blok wyżej przeciw silnym ciosom.

Kolekcjoner w Simulation Studio ocenia przyszłą wartość rzadkich przedmiotów. Plan zakupów uwzględnia istniejące kopie, koszt brakujących ofert i ryzyko starcia. Raport zlicza faktyczne połączenia z gry i zakończenia planów oraz pokazuje liczebność prób, gdy rzadkie efekty współwystępują lub aktywują się w tym samym starciu.

## Struktura projektu

| Ścieżka | Odpowiedzialność |
| --- | --- |
| [`index.html`](index.html), [`style.css`](style.css), [`skill-wheel.css`](skill-wheel.css) | Ekrany, kolejność ładowania skryptów oraz układ gry i koła |
| [`js/`](js/) | Mechaniki, stan rozgrywki i interfejs. `game.js` uruchamia grę, a `ui.js` wyświetla jej stan. |
| [`data/`](data/) | Katalogi współdzielone przez grę i Studio |
| [`assets/`](assets/) | Ikony, grafiki statyczne i arkusze klatek uporządkowane według kategorii |
| `tools/game-designer/`, `start-game.bat` | Lokalne edytory, walidatory, serwery i uruchamianie gry |
| [`tools/simulation-studio/`](tools/simulation-studio/) | Lokalne serie walk, benchmark workerów, testy zgodności i raporty |
| [`supabase/`](supabase/) | Migracje bazy i funkcja HTTP rankingu globalnego |
| [`tests/`](tests/) | Testy rozgrywki, efektów i rankingu |
