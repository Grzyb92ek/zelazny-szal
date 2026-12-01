# Simulation Studio

Lokalne narzędzie do powtarzalnych pojedynczych walk, pełnych rozgrywek i odkrywania buildów w Żelaznym Szale. Wymaga Node.js 20 lub nowszego. Korzysta z CPU i bibliotek standardowych Node.js.

## Uruchomienie

Na Windowsie otwórz `start-simulator.bat`. Serwer wybierze wolny port na `127.0.0.1` i otworzy panel. Adres jest też wypisany w terminalu. Serwer można uruchomić poleceniem `node tools/simulation-studio/server.cjs` z katalogu gry.

Wybierz konfigurację, uruchom serię i obserwuj liczby przetworzonych i rozstrzygniętych walk. Zatrzymanie zachowuje częściowy raport. Panel pobiera aktualną listę z katalogów po otwarciu i po wybraniu **Odśwież katalogi**. Każde nowe zadanie ponownie odczytuje pliki zapisane przez Game Designer Studio i używa własnej migawki przez cały czas pracy.

Profil oszczędny używa 25% dostępnych wątków, zbalansowany 50%, wydajny około 62,5%, a maksymalny wszystkich wykrytych wątków. Profil ręczny umożliwia ustawienie liczby od 1 do liczby dostępnych wątków. Profil automatyczny korzysta z najszybszego pełnego pomiaru zapisanego przez ostatni ukończony benchmark na tym sprzęcie i wersji Node.js. Benchmark mierzy bieżący build. Wynik najlepiej oddaje wydajność przy tym zestawie efektów, rundzie i przeciwniku.

## Wiersz poleceń (bez interfejsu graficznego)

Uruchamiaj z katalogu gry. CLI korzysta z tego samego silnika, workerów i walidacji co panel. Każdy parametr panelu jest dostępny w pliku JSON (`config`, `evolution`, `benchmark`), a najczęstsze także jako flagi. Pomoc: `node tools/simulation-studio/cli.cjs help`.

### Polecenia

| Polecenie | Działanie |
| --- | --- |
| `simulate` lub `fight [plik.json] [prefiks]` | Seria pojedynczych walk jednego buildu z wybranym przeciwnikiem |
| `campaign [plik.json] [prefiks]` | Pełne rozgrywki dla 1–16 strategii na tym samym zakresie seedów |
| `evolution [plik.json] [prefiks]` | Odkrywanie buildów z walidacją finalistów na rozłącznych seedach |
| `resume ID [prefiks] [pokolenia]` | Wznowienie lub wydłużenie eksperymentu (`--more N`) |
| `compare [plik.json] [prefiks]` | Warianty walk lub rozgrywek na identycznych seedach, z różnicą względem pierwszego wariantu |
| `benchmark`, `campaign-benchmark [plik.json]` | Pomiar workerów i zapis profilu automatycznego |
| `catalog [--json]` | Identyfikatory klas, podklas, pasywek, przeciwników, przedmiotów, miejsc, umiejętności, efektów i strategii |
| `defaults [fight\|campaign\|evolution\|compare\|benchmark]` | Szablon pliku JSON z wartościami domyślnymi |
| `last [md\|json\|path]` | Ostatni raport z katalogu wyników |
| `reports`, `show ID [format]` | Historia panelu i eksport raportu (`md`, `txt`, `ai`, `json`, `csv`, `trace`, `strategies`) |
| `experiments`, `experiment ID` | Lista eksperymentów ewolucji i pełny zapis jednego z nich |

### Parametry

Najpierw wczytywany jest plik JSON (`--config` albo pierwszy argument), potem flagi w kolejności podania.

| Flaga | Pole JSON |
| --- | --- |
| `--seed`, `--count`, `--profile`, `--workers` (ustawia profil `manual`) | `config.seed`, `config.count`, `config.profile`, `config.workers` |
| `--class`, `--subclass`, `--passive`, `--level`, `--exp`, `--hp`, `--gold` | `config.classId`, `subclassId`, `passiveId`, `level`, `exp`, `hp`, `gold` (`none` = brak, czyli domyślne złoto klasy) |
| `--enemy-rank`, `--enemy-bonuses a,b` | `config.enemyRank` (domyślnie `common`), `config.enemyBonuses` (jawne dodatkowe statystyki wariantu, np. `armor,hpPercent`; bez losowania, wartości z puli rangi) |
| `--enemy`, `--round`, `--skills a,b`, `--general-skills a,b`, `--gear miejsce=przedmiot[:rzadkość]` lub `miejsce=none` | `config.enemyId`, `round`, `skills` (koło podklasy), `generalSkills` (koło ogólne), `gear` |
| `--start-general a,a,b`, `--start-subclass x` | `config.opening.general`, `config.opening.subclass` w pełnych rozgrywkach i ewolucji |

Powtórzenie identyfikatora na liście umiejętności oznacza kolejną rangę węzła (np. `--general-skills krzepa,krzepa,mocny-cios`). Pule punktów obu kół wynikają z poziomu i ustawień w `data/skills.js`.
| `--max-turns`, `--max-events`, `--trace N` | `config.maxTurns`, `maxEvents`, `logIndex` i `traceIndex` |
| `--strategies a,b`, `--strategies-file plik`, `--max-rounds`, `--max-actions`, `--min-group` | `config.strategies`, `maxRounds`, `maxActions`, `minGroup` |
| `--population`, `--generations`, `--runs`, `--holdout`, `--finalists`, `--elites`, `--mutation-chance`, `--mutation-power`, `--fresh-rate` | `evolution.*` |
| `--bench-count`, `--bench-repeats`, `--bench-warmup` | `benchmark.count`, `repeats`, `warmup` |
| `--mode fight\|campaign`, `--enemies a,b\|all`, `--variants-file plik` | `mode`, `enemies`, `variants` w `compare` |
| `--set ścieżka=wartość` | Dowolne pole, np. `--set config.round=20`; wartość jest czytana jako JSON. Złożone obiekty wygodniej podać w pliku |
| `--out prefiks` | Dodatkowe pliki `md`, `txt`, `ai.md`, `json`, `csv`, `trace.json`, `strategies.json` |
| `--json`, `--quiet` | Wynik jako JSON na stdout albo brak podsumowania |

Strategie przyjmują nazwy wzorców (`catalog`) albo obiekty `{"preset":"balanced","params":{...}}`, również z pliku eksportu odkrytych strategii. W `compare` każdy wariant ma `label` i opcjonalny `config`, który nadpisuje pola bazowej konfiguracji. Seed i liczba prób są wspólne, więc wariant nie może ich zmieniać. W trybie `fight` warianty są krzyżowane z listą `enemies`.

Kody wyjścia: `0` zakończono, `1` błąd obliczeń, `2` błędne polecenie lub konfiguracja, `130` zatrzymanie (`Ctrl+C` zachowuje częściowy raport).

### Raporty

Każde uruchomienie zapisuje `ID.md` i `ID.json` w `tools/simulation-studio/results/` oraz nadpisuje `latest.md`, `latest.json` i `latest.txt` (ID i ścieżki). Katalog można zmienić zmienną `SIMULATION_STUDIO_RESULTS`. Raporty symulacji trafiają też do historii panelu w `.local/`. Oba katalogi są lokalne i pominięte w Git.

Plik JSON zawiera `summary` (najważniejsze liczby), `coverage` i `report` (pełny eksport). `coverage` wymienia każdego przeciwnika, przedmiot, umiejętność i efekt z katalogu, także nieobserwowane, z polem `observed`. W pełnych rozgrywkach są tam starcia i porażki, zdolności przeciwników, statystyki przedmiotów według rzadkości, wyniki umiejętności i aktywacje efektów, łącznie i dla każdej strategii lub finalisty. `report.results.synergies.full` zawiera wszystkie kombinacje z próbą co najmniej `minGroup`, bez obcięcia do rankingu z Markdown, a `report.results.skills` pełną tabelę umiejętności.

### Przykłady

```powershell
node tools/simulation-studio/cli.cjs fight --class barbarian --enemy crocodile --round 20 --level 4 --gear left=dagger:rare --count 5000
node tools/simulation-studio/cli.cjs simulate tools/simulation-studio/examples/konfiguracja.json --seed 777 --profile economical
node tools/simulation-studio/cli.cjs campaign --strategies balanced,collector,guardian --count 500 --max-rounds 40 --json
node tools/simulation-studio/cli.cjs evolution tools/simulation-studio/examples/etap-ii-ewolucja.json --generations 3
node tools/simulation-studio/cli.cjs compare --enemies all --count 2000 --variants-file tools/simulation-studio/examples/warianty-walk.json
node tools/simulation-studio/cli.cjs compare --mode campaign --strategies balanced --count 300 --variants-file tools/simulation-studio/examples/warianty-rozgrywek.json
node tools/simulation-studio/cli.cjs last md
```

Testy: `node tools/simulation-studio/test.cjs`, `node tools/simulation-studio/test-campaign.cjs` i `node tools/simulation-studio/test-cli.cjs` oraz `node tools/simulation-studio/test-economy.cjs` (rozliczenie złota i kradzieży).

Raport efektów podaje liczbę aktywacji i liczbę walk z co najmniej jedną aktywacją. Zdarzenie kwalifikuje się po przejściu filtrów, warunków i limitów, przed rzutem szansy i wykonaniem akcji. Dla efektu ciągłego okazją jest bojowy odczyt statystyki przy spełnionym warunku, a aktywacją jest początek działania. Wbudowane zdolności z samą telemetrią aktywacji mogą nie mieć licznika okazji.

Wkład efektu obejmuje bezpośrednio zmierzone zmiany, m.in. utracone HP i faktycznie przywrócone HP. Efektywne leczenie pomija nadmiar ponad maksymalne HP. Przy Wielkim gniewie suma premii szybkości dotyczy odczytów bojowych. Raport Rage podaje próby ataku rozpoczęte z aktywnymi kumulacjami oraz sumę tych kumulacji dla wszystkich takich prób.

### Dla agentów AI

1. Sprawdź identyfikatory poleceniem `catalog --json`, a szablon konfiguracji poleceniem `defaults TRYB`.
2. Uruchamiaj z `--json`. Na stdout dostaniesz podsumowanie i ścieżki `files.md` oraz `files.json`. Postęp i komunikaty błędów są na stderr.
3. Do porównań używaj `compare` albo `campaign` z kilkoma strategiami. Oba tryby używają tych samych seedów dla każdego wariantu.
4. Zaczynaj od małych prób i profilu `economical`. Zwiększaj `--count` dopiero po sprawdzeniu konfiguracji. Duże serie uruchamiaj w tle.
5. Czytaj `summary` i potrzebne sekcje `coverage` zamiast całego `report`. Raport opisuje obserwacje i nie ocenia balansu.
6. CLI nie zmienia danych gry, nie korzysta z sieci ani płatnych API. Zmiany balansu wprowadza się w Game Designer Studio lub przez jego CLI (`tools/game-designer/CLI.md`).
7. Zmienna `SIMULATION_STUDIO_DATA_DIR` wskazuje katalog z plikami `*.js`, które zastępują `data/` w symulacji. Z niej korzysta `node tools/game-designer/cli.cjs sim`, porównując wyniki przed zmianą i po niej na tych samych seedach.

## Rozliczenie złota

Raporty walk (`results.economy`), pełnych rozgrywek i odkrywania buildów (`goldLedger`) zawierają osobne rozliczenie złota: stan początkowy i końcowy, przychody (nagrody), straty (kradzieże i wydatki), próby i udane kradzieże, puste kradzieże (gracz bez złota), skradzione złoto ogółem oraz średnio na spotkanie. W walkach początek + przychody − straty = koniec. Pozycja „inne” obejmuje zmiany złota z efektów. Złoto początkowe pojedynczej walki ustawia pole „Początkowe złoto” w panelu albo `--gold` w CLI (puste = domyślne dla klasy). Rozliczenie opiera się na wspólnych licznikach raportu walki (`stolen`, `stealAttempts`, `stealSuccesses`), więc obejmuje każdego przeciwnika z efektem ekonomicznym. Nagrody punktowe przeciwnika (`generalPoints`, `subclassPoints`) są częścią raportu walki i sekcji „Nagrody”; „Zdobyte punkty umiejętności” obejmuje awanse i te nagrody.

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

Przed pierwszą walką strategie wydają osobno punkty ogólne i punkty podklasy. Aktualny katalog daje 5 punktów ogólnych i 1 punkt wybranej podklasy. Pola **Zakupy startowe** w panelu i flagi CLI przyjmują identyfikatory w kolejności zakupu. Każde powtórzenie kupuje następną rangę. Strategia uzupełnia pozostały budżet legalnymi zakupami. W JSON można podać wspólne `config.opening` lub nadpisać poszczególne pule przez `params.opening`. Pusta lista pozwala strategii wybrać całe otwarcie danej puli. `catalog --json` pokazuje koła, koszty rang, połączenia i wymagania.

Edytor przyjmuje tablicę JSON z polem `preset` i opcjonalnym obiektem `params`. **Pokaż parametry wzorca** wstawia parametry strategii. `weights` waży statystyki, a `effects` identyfikatory lub akcje efektów. `startSkills` waży rangi otwarcia, a `skills` ustala preferencje dalszego rozwoju i domyślne preferencje otwarcia. Kluczem może być identyfikator węzła, `koło/węzeł` lub `koło/węzeł:ranga`, np. `general/og-celnosc:2`. `skillHorizon` określa, na ile poziomów do przodu strategia ocenia cele. Wartość 0 wyłącza planowanie dalszej ścieżki. Plan porównuje koszt brakujących rang i wybiera pierwszy legalny krok lub zachowuje punkty na droższą rangę. Awans oraz nagrody z zadań i przeciwników zasilają pule według reguł gry.

Wybór ścieżki przeciwnika (pula do trzech kart) regulują parametry strategii `pathRisk` (unikanie ryzyka: oczekiwane straty HP), `pathFit` (zgodność z buildem: przebicie pancerza, pancerz kontra obrażenia, szybkość), `pathRarity` (preferencja rzadkości, wartość ujemna jej unika) i `pathReward` (złoto i EXP). Wynik to ważona suma; remis i wszystkie wagi równe 0 oznaczają pierwszą opcję puli. Strategia losowa losuje opcję. Strategia dostaje te same wartości walki, które gracz widzi na kartach. Pojedyncza walka (`fight`) testuje konkretnego przeciwnika: `--enemy` wybiera ID, a `--enemy-rank` i `--enemy-bonuses` ustawiają rangę i konkretne premie (zarezerwowane rangi są odrzucane). Raport pełnych rozgrywek zawiera tabele rzadkości (pokazane, wybrane, wyniki, średnie nagrody), rodzajów, dodatkowych statystyk i liczby opcji w puli, a pokrycie katalogu klasyfikację przeciwników (rodzaj, ranga, znaczniki). Zasady generowania są wspólne z grą (`js/enemy-rules.js`).

`synergy` określa wpływ wyposażenia, efektów aktywnych w obu kołach i premii podklasy na wybór inwestycji. `savings` waży koszt utraconych Odsetek i premii zależnych od złota. Strategie używają aktualnych cen i dostępnych przelosowań sklepu, a przy pilnej potrzebie przeżycia obniżają priorytet oszczędzania. Parametry są w [strategy.cjs](strategy.cjs).

W trybie **Odkrywanie buildów** wybrane strategie służą jako punkty wyjścia. Każde pokolenie ocenia konfiguracje na stałej próbie. Selekcja uwzględnia średnią, medianę, P10, rozrzut i ukończenie rundy limitu. Krzyżowanie i mutacje zmieniają preferencje poszczególnych rang otwarcia i dalszej ścieżki oraz parametry ekonomii i synergii. Potomstwo może odziedziczyć podane zakupy startowe lub wybrać otwarcie na podstawie wag. Finaliści są sprawdzani na rozłącznej próbie seedów. Plik eksperymentu zapisuje się po każdym pełnym pokoleniu. Przerwane pokolenie zaczyna się ponownie przy wznowieniu. Ukończony eksperyment można wydłużyć o dodatkowe pokolenia. Wznowienie wymaga tych samych skrótów kodu i katalogów. Eksport odkrytych strategii można wczytać w edytorze lub przez `--strategies-file`.

Raporty synergii uwzględniają liczebność, rundę nabycia i czas wyposażenia. Dłużej żyjące postacie mają więcej okazji do zakupów. Zaobserwowane zależności wymagają testów kontrolowanych. Ustawiony limit ogranicza obserwowany wynik. Opcjonalny ślad zachowuje do 800 zmian stanu dla wskazanego numeru rozgrywki w każdej strategii. Pozostałe wyniki agreguje pula workerów. Limity decyzji, tur i zdarzeń oraz kontrola inwentarza i złota zapisują anomalie z seedami.

Raport pełnych rozgrywek zawiera konfiguracje przed pierwszą walką, liczbę rozgrywek i średnie wyniki każdego otwarcia, zakupy rang oraz starcia rozegrane na danej randze. Bilans punktów rozróżnia start, awans, konkretne zadania i przeciwników, wydatki oraz pozostałe punkty. Raport pokazuje pary węzłów obu kół, połączenia węzłów z podklasą i wyposażeniem oraz aktywacje z identyfikatorem źródła. Wypłacone odsetki są częścią nagrody z walki i mają osobną pozycję informacyjną. Markdown pokazuje najczęstsze konfiguracje i rangi. Eksport JSON zachowuje pełne zestawienia dla każdej strategii i finalisty.

```powershell
node tools/simulation-studio/test-campaign.cjs
node tools/simulation-studio/cli.cjs campaign --count 6 --workers 2 --max-rounds 16 --strategies balanced,economy --start-general og-chciwosc,og-szczescie-hazardzisty,og-odsetki,og-szczescie-hazardzisty,og-targowanie --start-subclass zadza-krwi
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

## Zadania w pełnych rozgrywkach

Zadania działają na tym samym kodzie co gra (`js/quests.js`). Rozgrywka ma osobny, odtwarzalny strumień losowań zadań wynikający z seedu, więc ten sam seed daje te same pule i nagrody, a losowania walk i sklepu się nie zmieniają. Strategie podejmują decyzje o zadaniach w `quest-strategy.cjs`: odbiór nagrody zawsze (z wyborem najlepszego przedmiotu), dostawa po przyjęciu, przyjęcie lub pominięcie oferty według wartości nagrody pomniejszonej o koszt alternatywny dostawy albo ryzyko próby oraz porzucenie utkniętej dostawy. Parametry strategii (zakresy w `strategy.cjs`):

| Parametr | Wpływ na decyzje |
| --- | --- |
| `questRisk` (0–1) | Chęć wejścia w utrudnienia prób; niższe wartości mnożą koszt utrudnień i wymagają wyższego HP |
| `questReward` (0–3) | Waga wartości nagród (EXP, punkty obu kół, złoto, mikstury, przedmioty). 0 oznacza pomijanie ofert |
| `questCost` (0–3) | Waga kosztu alternatywnego dostaw złota i mikstur |
| `questReserve` (0–100) | Złoto, które ma zostać po dostawie |
| `huntFocus` (0–10) | Waga realizacji celu polowania przy wyborze ścieżki: oznaczona karta zyskuje wartość nagrody na jedno zwycięstwo. 0 oznacza ignorowanie oznaczeń |
| `huntSafety` (0–3) | Najwyższe ryzyko walki z celem (oczekiwana strata HP w stosunku do HP). Powyżej progu strategia pomija oznaczoną kartę i nie przyjmuje polowania, którego najłatwiejszy cel go przekracza |
| `huntPatience` (1–80) | Liczba rund, po których strategia porzuca polowanie, w którym zrobiła mniej niż połowę postępu |

Strategie oparte na ocenie porzucają dostępny do porzucenia kontrakt dostawy po 14 rundach, jeśli nadal brakuje złota lub mikstur. Losowa może wybrać porzucenie wśród innych dostępnych akcji wcześniej. Polowania z własną sekwencją i tropieniem w każdej kategorii używają ustawień `goal.tracking` z katalogu gry. Raport odróżnia podmiany poza kategorią puli od starć rozegranych na etapie IV i podaje średnią liczbę wygranych od przyjęcia do ukończenia polowania. Eksport `quests` zawiera również `activeAtDeath`, liczbę zgonów z danym zadaniem w toku.

Polowania i tropienie używają kodu gry (`js/quests.js`, `js/quest-rules.js`): Studio nie ma własnego algorytmu tropienia, a test `test-quests.cjs` pilnuje, żeby go nie powielać. Strategia ocenia polowanie po wartości nagrody, groźności pozostałych walk (ranga, kategoria, wymagane premie) i ryzyku najłatwiejszego zgodnego przeciwnika wyliczonym z własnych statystyk (`assessEnemy`). Raport zawiera sekcję „Polowania i tropienie”: rzuty tropienia (udane), cele wymuszone i naturalne, wybory i pominięcia celu, postęp według rzadkości pokonanych przeciwników, ukończenia i porzucenia, czas blokowania slotu zadań i kontraktów, walki i śmierci w polowaniach, dodatkowe starcia IV oraz ryzyko wariantów przeciwników (np. rzadki Minotaur). Wpływ na poziom, ekonomię i punkty obu kół pokazuje tabela „Zadania”. Porównanie z wersją bez polowań: [docs/polowania-porownanie.md](../../docs/polowania-porownanie.md).

Raport pełnych rozgrywek ma sekcję „Zadania”: dla każdego zadania liczbę pojawień, wyborów (i procent wyboru), ukończeń, odebranych nagród, porzuceń, ofert, które przepadły, zadań w toku na końcu rozgrywki, zadań pominiętych, walk i śmierci w próbie oraz EXP, złoto netto, punkty obu kół i poziomy z nagród. Podsumowanie pokazuje to samo na rozgrywkę. Pokrycie katalogu (`coverage`) zawiera listę zadań, a JSON i CSV tabelę `quests`. Porównanie z grą bez zadań (`SIMULATION_STUDIO_DATA_DIR` ze skopiowanym katalogiem, w którym zadania są wyłączone) opisuje [docs/zadania-porownanie.md](../../docs/zadania-porownanie.md). Test: `node tools/simulation-studio/test-quests.cjs`.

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
