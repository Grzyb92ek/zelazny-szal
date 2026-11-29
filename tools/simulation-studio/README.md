# Simulation Studio

Lokalne narzędzie do powtarzalnych pojedynczych walk, pełnych rozgrywek i odkrywania buildów w Żelaznym Szale. Wymaga Node.js 20 lub nowszego. Korzysta z CPU i bibliotek standardowych Node.js.

## Uruchomienie

Na Windowsie otwórz `start-simulator.bat`. Serwer wybierze wolny port na `127.0.0.1` i otworzy panel. Adres jest też wypisany w terminalu. Serwer można uruchomić poleceniem `node tools/simulation-studio/server.cjs` z katalogu gry.

Wybierz konfigurację, uruchom serię i obserwuj liczby przetworzonych i rozstrzygniętych walk. Zatrzymanie zachowuje częściowy raport. Panel pobiera aktualną listę z katalogów po otwarciu i po wybraniu **Odśwież katalogi**. Każde nowe zadanie ponownie odczytuje pliki zapisane przez Game Designer Studio i używa własnej migawki przez cały czas pracy.

Profil oszczędny używa 25% dostępnych wątków, zbalansowany 50%, wydajny około 62,5%, a maksymalny wszystkich wykrytych wątków. Profil ręczny umożliwia ustawienie liczby od 1 do liczby dostępnych wątków. Profil automatyczny korzysta z najszybszego pełnego pomiaru zapisanego przez ostatni ukończony benchmark na tym sprzęcie i wersji Node.js. Benchmark mierzy bieżący build. Wynik najlepiej oddaje wydajność przy tym zestawie efektów, rundzie i przeciwniku.

## Polecenia lokalne

Uruchom z katalogu gry.

```powershell
node tools/simulation-studio/test.cjs
node tools/simulation-studio/cli.cjs benchmark tools/simulation-studio/examples/konfiguracja.json
node tools/simulation-studio/cli.cjs simulate tools/simulation-studio/examples/konfiguracja.json
```

Polecenie `simulate` lub `benchmark` przyjmuje opcjonalny plik JSON. Następny argument jest prefiksem plików eksportu na dysku. Ustaw `config.logIndex` na numer walki w serii, aby zapisać jej ślad. `Ctrl+C` zatrzymuje obliczenia. Raporty, wynik kalibracji i ostatni test zgodności są zapisywane w `tools/simulation-studio/.local/`. Historię można otwierać w panelu po ponownym uruchomieniu serwera.

## Mechanika i powtarzalność

- [`js/combat.js`](../../js/combat.js) realizuje sekwencję walki i rozliczenie nagród. [`js/effects.js`](../../js/effects.js) realizuje kolejkę zdarzeń, warunki, limity użyć i warstwy statystyk. Przeglądarka wykonuje tę sekwencję z animacją i opóźnieniami. Worker przechodzi ją synchronicznie w osobnym kontekście Node.js, bez modułów renderowania i rankingu.
- Worker buduje stan z aktualnych katalogów, reguł rozwijania umiejętności, rzadkości i skalowania przeciwnika. Walka zaczyna się z nowym stanem, a jej trwałe efekty są mierzone po rozliczeniu. Wybrany przeciwnik jest skalowany według rundy. Panel pozwala go użyć również poza kategorią normalnie losowaną w danej rundzie.
- Seed walki nr `i` to `(seed bazowy + i − 1) modulo 2³²`. Kolejność wykonania i podział na partie pozostają niezależne od losowań. Ten sam przypadek odtworzysz jako serię jednej walki, podając jego seed oraz ten sam build i katalogi.
- Limit tur liczy rozpoczęte tury. Limit zdarzeń liczy próby ataku i zdarzenia obsłużone przez kolejkę efektów. Osiągnięcie limitu zabezpiecza przed zbyt długim przebiegiem. Stan po jednoczesnej śmierci ma osobną kategorię i zachowuje rozliczenie porażki z gry. Długość, HP i nagrody obejmują walki rozliczone. Liczniki zdarzeń uwzględniają również częściowe przebiegi z zatrzymania i limitów.
- Blok jest rozliczany w tej samej funkcji co w grze. Raport walk podaje dla każdej strony próby bloku (trafienia przy szansie większej od 0), udane bloki i obrażenia zatrzymane blokiem. Wykorzystanie premii „do następnego trafienia”, np. Riposty, jest liczone w kolumnie warstw efektu. Raport pełnych rozgrywek zawiera łączne bloki obu stron i tabelę aktywacji efektów gracza. Strategia **Obrońca** służy do odkrywania buildów opartych na bloku.
- Dane efektów opisują bezpośrednie zmiany wskazanego źródła. Wpływ pancerza i przebicia jest liczony dla tego samego trafienia, z limitem HP celu. Raport podaje obserwacje bez oceny balansu. Ślad pojedynczej walki obejmuje do 25 000 wpisów i liczy dalsze wpisy. W anomaliach zapisuje do 12 najwcześniejszych seedów na kategorię wraz z całkowitą liczbą wystąpień.
- Benchmark rozgrzewa tę samą pulę, a pomiary porównują identyczny zakres seedów i skróty agregatów. Raport mierzy medianę czasu, walki i ataki na sekundę oraz szczyt RSS całego procesu Node.js. Pomiar obejmuje rozliczenia i komunikację z workerami. RSS uwzględnia współdzieloną pamięć procesu i wpływ wcześniejszych pomiarów na alokator.

## Pełne rozgrywki i odkrywanie buildów

Wybierz **Pełne rozgrywki**, zaznacz strategie i ustaw liczbę prób na strategię. Gracze rozpoczynają nową grę i korzystają z funkcji gry do handlu, podnoszenia rzadkości, zarządzania ekwipunkiem, rozwoju i zadań. Stan przenosi się między rundami. Osiągnięta runda to numer ostatniego rozpoczętego starcia. Zwycięstwo w rundzie limitu daje oddzielny wynik. Każda strategia dostaje ten sam zakres seedów. Osobne generatory odpowiadają za mechanikę i decyzje.

Na 32 dostępnych wątkach profil zbalansowany używa 16 workerów, a profil maksymalny z etapu I używa 24. Profil automatyczny dla kampanii korzysta z kalibracji pełnych rozgrywek. Pomiary pojedynczych walk mają własny zapis kalibracji.

Edytor przyjmuje tablicę JSON z polem `preset` i opcjonalnym obiektem `params`. **Pokaż parametry wzorca** wstawia edytowalną wersję strategii. `weights` waży statystyki, `effects` przyjmuje nazwę akcji efektu lub identyfikator efektu, a `skills` identyfikator węzła. Reguły ekonomii i ryzyka są w [strategy.cjs](strategy.cjs). Eksport odkrytych strategii można wczytać w tym samym edytorze.

W trybie **Odkrywanie buildów** wybrane strategie służą jako punkty wyjścia. Każde pokolenie ocenia konfiguracje na stałej próbie. Selekcja uwzględnia średnią, medianę, P10, rozrzut i ukończenie rundy limitu. Krzyżowanie i mutacje zmieniają parametry strategii, a losowe strategie uzupełniają populację. Finaliści są sprawdzani na rozłącznej próbie seedów. Plik eksperymentu zapisuje się po każdym pełnym pokoleniu. Przerwane pokolenie zaczyna się ponownie przy wznowieniu. Ukończony eksperyment można wydłużyć o dodatkowe pokolenia. Wznowienie wymaga tych samych skrótów kodu i katalogów.

Raporty synergii uwzględniają liczebność, rundę nabycia i czas wyposażenia. Dłużej żyjące postacie mają więcej okazji do zakupów. Zaobserwowane zależności wymagają testów kontrolowanych. Ustawiony limit ogranicza obserwowany wynik. Opcjonalny ślad zachowuje do 800 zmian stanu dla wskazanego numeru rozgrywki w każdej strategii. Pozostałe wyniki agreguje pula workerów. Limity decyzji, tur i zdarzeń oraz kontrola inwentarza i złota zapisują anomalie z seedami.

```powershell
node tools/simulation-studio/test-campaign.cjs
node tools/simulation-studio/cli.cjs campaign-benchmark tools/simulation-studio/examples/etap-ii-benchmark.json
node tools/simulation-studio/cli.cjs campaign tools/simulation-studio/examples/etap-ii-porownanie.json
node tools/simulation-studio/cli.cjs evolution tools/simulation-studio/examples/etap-ii-ewolucja.json
node tools/simulation-studio/cli.cjs resume IDENTYFIKATOR prefiks-eksportu 2
```

`campaign-runtime.js` steruje działaniami gry i odczytuje widoczny stan. `campaign-runner.cjs` uruchamia serie i ewolucję na puli z `runner.cjs`. Transport rankingu obsługuje przeglądarkowa gra. Wyniki i zapisy Studio są lokalne.

## Historyczny pomiar etapu I

Na i9-13900K i Node.js 20.11.1 konfiguracja z 24 workerami osiągnęła najkrótszą medianę w zmierzonym scenariuszu. Benchmark porównał osiem konfiguracji, każdą na trzech seriach po 30 000 walk. W serii 10 000 walk 1 i 24 workery dały te same agregaty oraz ślad wybranej walki. [Benchmark](examples/benchmark.md) · [Raport 10 000 walk](examples/raport-10000.md) · [Konfiguracja](examples/konfiguracja.json)

## Pomiary etapu II

Benchmark 500 pełnych rozgrywek na pomiar przy trzech powtórzeniach zapisał profil automatyczny z 32 workerami. Wyniki 24 i 28 workerów były bliskie. Porównanie ośmiu strategii użyło 1000 prób na strategię. Eksperyment ewolucyjny sprawdził czterech finalistów na 180 rozłącznych seedach na finalistę.

[Benchmark pełnych rozgrywek](examples/benchmark-pelne-rozgrywki.md) · [Porównanie strategii](examples/porownanie-strategii.md) · [Odkrywanie buildów](examples/odkrywanie-buildow.md) · [Strategie do wczytania](examples/odkrywanie-buildow.strategies.json)

## Planowanie rzadkich przedmiotów

W trybie **Pełne rozgrywki** wybierz **Kolekcjoner**. W pozostałych strategiach planowanie uruchamia parametr `rarePlanning` większy od zera. Wszystkie parametry z tabeli są dostępne w edytowalnych wzorcach JSON i w mutacjach oraz krzyżowaniu **Odkrywania buildów**. Funkcja oceny ewolucji nadal ocenia osiąganą rundę i stabilność wyników.

| Parametr | Wpływ na decyzje |
| --- | --- |
| `rarePlanning` | Siła preferencji planowanych zakupów oraz ograniczania ogólnych przelosowań |
| `rareSynergy` | Waga przewidywanej współpracy efektu z aktualnym wyposażeniem i umiejętnościami |
| `rareBudget` | Udział dostępnego złota ponad rezerwą, który można przeznaczyć na cel |
| `rarePatience` | Liczba rund bez postępu przed zakończeniem celu |
| `rareSearch` | Skłonność i limit wydatków na szukanie brakujących ofert |
| `rareMinHp` | Część maksymalnego HP, od której plan może działać przy bezpiecznym starciu |
| `rarePackSlots` | Preferowana wolna pojemność przed rozpoczęciem nowego celu |

Planer przelicza koszt brakujących kopii na podstawie bieżącego ekwipunku, plecaka i katalogu sklepu. Zwykły przedmiot wymaga czterech zakupów od zera, a przedmiot wystawiany w sklepie jako niepospolity dwóch. Zakup, promocję i połączenie realizują funkcje gry. Wycena uwzględnia docelowe wyposażenie, efekty, umiejętności oraz przybliżoną szansę z puli ofert. Plan chroni kopie przed sprzedażą i może ustąpić ważniejszym wydatkom, zagrożeniu lub lepszemu celowi.

Raport liczy faktycznie udane połączenia, w tym łączenia w przerwanych próbach. Średnie, odsetki i rozkłady dotyczą zakończonych rozgrywek. Rozkład pierwszej rundy obejmuje rozgrywki, w których powstał rzadki przedmiot. Dla par efektów raport pokazuje próbę ze wspólnym wyposażeniem i osobną próbę z obiema aktywacjami. Są to obserwacje do porównań kontrolowanych. Wrodzona zdolność przeciwnika ma jeden wpis ze starciami i aktywacjami.

Przykład CLI odtwarza lokalną walidację P24-16 i mierzy Kolekcjonera na tym samym zakresie 1000 seedów.

W wykonanej próbie P24-16 odtworzył 259 połączeń, a Kolekcjoner wykonał 4675. Średnia osiągnięta runda wyniosła odpowiednio 37,78 i 39,46, a P10 33 i 30. [Wyniki i raport celów](examples/porownanie-kolekcjoner.md) · [Konfiguracja odtworzenia](examples/konfiguracja-kolekcjoner.json)

```powershell
node tools/simulation-studio/cli.cjs campaign tools/simulation-studio/examples/konfiguracja-kolekcjoner.json
```
