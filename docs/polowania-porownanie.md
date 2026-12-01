# Polowania i tropienie — porównanie przed i po wdrożeniu

Wyniki poniżej pochodzą sprzed korekty stosowania filtra kategorii celu i podmiany karty w naturalnej puli IV.

Pomiar lokalny z 1.12.2026 w Simulation Studio (`campaign`, seed 2026, limit 40 rund, dziesięć strategii, identyczne seedy i strategie w każdym wariancie). Pierwszy przebieg miał **100 rozgrywek na strategię**. Wykrył istotne problemy (zbyt długie blokowanie przez polowania, których strategie nie mogły wykonać, oraz spadek dolnego decyla rundy), więc po poprawie oceny ryzyka w strategiach pomiar rozszerzono do **300 rozgrywek na strategię** (łącznie około 3000 rozgrywek na wariant). Dane poniżej pochodzą z serii 300.

Warianty:

- **Baza** — aktualna wersja bez polowań (HEAD `b03ef33`, wersja 1.8.1, czyste wyeksportowane drzewo, jej własny kod i dane).
- **Bez polowań** — kod po wdrożeniu z danymi, w których wszystkie dziesięć polowań jest wyłączonych. To kontrola: oddziela wpływ samej zmiany losowania kontraktów (wagi grup rodzajów 35/30/20) od wpływu polowań.
- **Z polowaniami** — kod po wdrożeniu i docelowa zawartość.

**Kontrola integracji.** Zadania i polowania losują z osobnego, zapisanego strumienia, więc nie zużywają losowań walk i sklepu (test `enemy-paths`: dodatkowa pula IV w 3338 z 10000 przejść po III, dokładnie jak przed zmianą). Przebiegi mogą się jednak różnić, bo gracz podejmuje inne decyzje, gdy zmienia się zawartość tablicy. Wyniki „bez polowań” różnią się jednak od bazy, bo zmieniło się losowanie kontraktów: pule są budowane z trzech grup rodzajów według wag, więc trafia do nich więcej prób bojowych i dostaw (średnio 7,35 zamiast 6,88 przyjętych i 6,72 zamiast 6,26 ukończonych zadań na grę) i rośnie liczba punktów z zadań. Różnica „z polowaniami” względem „bez polowań” to właściwy efekt polowań.

Rozrzut pojedynczej gry jest duży (odchylenie standardowe rundy około 9), więc przy 300 grach różnice średniej rundy poniżej około ±1 mieszczą się w szumie. Wiarygodniejsze są liczniki zdarzeń i rozkłady (dolny decyl, zgony do wybranej rundy).

## Wyniki rozgrywek (300 × 10 strategii)

| Strategia | Śr. runda: baza | bez polowań | z polowaniami | Δ vs baza | Mediana (b / bp / z) | P10 (b / bp / z) | Poziom (b / bp / z) | Zgony % (b / bp / z) | Limit rund (b / bp / z) |
|---|---:|---:|---:|---:|---|---|---|---|---|
| Losowa | 6,89 | 6,94 | 7,08 | +0,19 | 6 / 6 / 6 | 5 / 5 / 5 | 3,25 / 3,26 / 3,27 | 100% / 100% / 100% | 0 / 0 / 0 |
| Zbalansowana | 21,14 | 21,23 | 21,59 | +0,44 | 20 / 20 / 22 | 12 / 12 / 10 | 6,42 / 6,5 / 6,56 | 99,7% / 99,7% / 99% | 1 / 1 / 3 |
| Ofensywna | 14,31 | 14,36 | 14,19 | -0,12 | 13 / 13 / 12 | 6 / 6 / 6 | 5,13 / 5,13 / 5,14 | 100% / 99,7% / 100% | 0 / 1 / 0 |
| Defensywna | 26,12 | 26,54 | 26,26 | +0,14 | 27 / 27.5 / 27 | 13 / 13 / 13 | 7,12 / 7,23 / 7,13 | 94,7% / 94,3% / 93,3% | 16 / 17 / 20 |
| Berserker | 20,09 | 20,32 | 19,69 | -0,4 | 19 / 19.5 / 19 | 13 / 12 / 10 | 6,31 / 6,34 / 6,26 | 100% / 100% / 99,7% | 0 / 0 / 1 |
| Wampir | 26,5 | 26,45 | 26,04 | -0,46 | 26.5 / 26.5 / 27 | 13 / 13 / 10 | 7,17 / 7,19 / 7,21 | 90,7% / 86,7% / 88% | 28 / 40 / 36 |
| Ciernie | 25,04 | 25,21 | 25,13 | +0,09 | 25 / 25 / 26 | 13 / 13 / 12 | 6,99 / 7,04 / 7,08 | 98,6% / 96,8% / 95,8% | 4 / 9 / 12 |
| Obrońca | 33,29 | 33,17 | 32,14 | -1,15 | 38 / 38 / 37.5 | 16 / 15 / 10 | 8,09 / 8,12 / 8,08 | 64,3% / 62,7% / 68,3% | 107 / 112 / 95 |
| Ekonomiczna | 17,48 | 17,04 | 17,43 | -0,05 | 18 / 17 / 17 | 9 / 9 / 9 | 5,89 / 5,88 / 5,93 | 100% / 100% / 100% | 0 / 0 / 0 |
| Kolekcjoner | 34,19 | 34,78 | 34,61 | +0,43 | 38.5 / 40 / 40 | 22 / 22 / 23 | 8,34 / 8,41 / 8,57 | 56,7% / 50,7% / 51% | 130 / 148 / 147 |

„b / bp / z” to baza, bez polowań, z polowaniami. Limit rund to rozgrywki zakończone w rundzie 40.

**Wniosek.** Średnia runda zmienia się o od −1,15 (Obrońca) do +0,44 (Zbalansowana), czyli w granicach szumu. Wyraźniejszy jest wzorzec dolnego decyla: P10 spada z 12–13 do 10 u Zbalansowanej, Berserkera i Wampira oraz z 15–16 do 10 u Obrońcy (Ciernie 13 → 12, pozostałe bez zmian). Do rundy 10 kończy się 17,6% rozgrywek bez polowań i 21,0% z polowaniami (524 z 2980 → 628 z 2988 zgonów), do rundy 15 odpowiednio 958 → 996, a do rundy 20 1420 → 1433. Polowania zwiększają więc ryzyko wczesnej śmierci o około 3,4 p.p., ale prawie nie zmieniają przebiegu dłuższych rozgrywek.

## Ekonomia, poziomy i punkty

| Strategia | Wariant | Przyjęte / gra | Ukończone / gra | EXP z zadań / gra | Pkt ogólne / gra | Pkt podklasy / gra | Poziomy z EXP zadań / gra | Złoto netto / gra | Starcia IV / gra | Wszystkie starcia / gra |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Losowa | baza | 5,05 | 2,19 | 107,1 | 0,71 | 0 | 0,21 | -16 | 0,01 | 6,9 |
| Losowa | bez polowań | 5,1 | 2,26 | 111,3 | 0,75 | 0 | 0,19 | -16,3 | 0 | 6,9 |
| Losowa | z polowaniami | 5,6 | 1,87 | 96,2 | 0,46 | 0 | 0,21 | -16,3 | 0,01 | 7,1 |
| Zbalansowana | baza | 6,82 | 6,54 | 249,8 | 3,72 | 0,21 | 0,83 | -24,5 | 1,19 | 21,1 |
| Zbalansowana | bez polowań | 7,38 | 7,06 | 264,5 | 4,06 | 0,27 | 0,93 | -24,3 | 1,18 | 21,2 |
| Zbalansowana | z polowaniami | 7,16 | 6,56 | 252,3 | 3,66 | 0,11 | 0,94 | -25,8 | 1,37 | 21,7 |
| Ofensywna | baza | 5,89 | 5,2 | 203,5 | 2,86 | 0,12 | 0,65 | -17,7 | 0,48 | 14,3 |
| Ofensywna | bez polowań | 6,07 | 5,4 | 201 | 3,05 | 0,17 | 0,7 | -17,5 | 0,55 | 14,4 |
| Ofensywna | z polowaniami | 5,85 | 5,06 | 212,4 | 2,51 | 0,08 | 0,84 | -20,1 | 0,61 | 14,2 |
| Defensywna | baza | 6,43 | 6,2 | 240,2 | 3,67 | 0 | 0,75 | -23,1 | 1,68 | 26,1 |
| Defensywna | bez polowań | 6,9 | 6,62 | 257,5 | 3,92 | 0 | 0,87 | -21,9 | 1,64 | 26,5 |
| Defensywna | z polowaniami | 6,68 | 6,17 | 224,3 | 3,67 | 0 | 0,76 | -24,3 | 1,97 | 26,3 |
| Berserker | baza | 6,82 | 6,55 | 260,8 | 3,57 | 0,26 | 0,83 | -24,3 | 1,05 | 20,1 |
| Berserker | bez polowań | 7,11 | 6,85 | 262,2 | 3,82 | 0,3 | 0,97 | -24,2 | 1,12 | 20,3 |
| Berserker | z polowaniami | 6,74 | 6,18 | 255 | 3,25 | 0,09 | 0,99 | -25,4 | 1,08 | 19,7 |
| Wampir | baza | 7,23 | 6,89 | 245,8 | 3,95 | 0,36 | 0,8 | -27,5 | 1,78 | 26,5 |
| Wampir | bez polowań | 7,87 | 7,46 | 256,3 | 4,37 | 0,44 | 0,88 | -26,6 | 1,74 | 26,5 |
| Wampir | z polowaniami | 7,8 | 7,1 | 252,3 | 4,1 | 0,23 | 1 | -26,9 | 1,98 | 26 |
| Ciernie | baza | 7,8 | 7,35 | 259,9 | 4,32 | 0,31 | 0,86 | -20,9 | 1,55 | 26,3 |
| Ciernie | bez polowań | 8,51 | 8,03 | 278,2 | 4,76 | 0,42 | 0,99 | -19,7 | 1,56 | 26,4 |
| Ciernie | z polowaniami | 7,91 | 7,15 | 258 | 4,11 | 0,2 | 0,98 | -23,5 | 1,78 | 25,8 |
| Obrońca | baza | 8,07 | 7,69 | 246,2 | 4,61 | 0,52 | 0,86 | -17,7 | 2,32 | 33,3 |
| Obrońca | bez polowań | 8,75 | 8,36 | 269 | 4,96 | 0,66 | 0,98 | -17,5 | 2,42 | 33,2 |
| Obrońca | z polowaniami | 8,75 | 8,02 | 241,8 | 4,92 | 0,46 | 0,94 | -20,5 | 2,41 | 32,1 |
| Ekonomiczna | baza | 6,33 | 5,9 | 247,3 | 3,21 | 0,09 | 0,71 | -33,2 | 0,87 | 17,5 |
| Ekonomiczna | bez polowań | 6,63 | 6,21 | 258,9 | 3,35 | 0,15 | 0,76 | -32,7 | 0,85 | 17 |
| Ekonomiczna | z polowaniami | 6,42 | 5,79 | 254,8 | 2,87 | 0,09 | 0,63 | -32,7 | 0,96 | 17,4 |
| Kolekcjoner | baza | 8,41 | 8,11 | 264,7 | 4,8 | 0,6 | 0,87 | -19,9 | 2,37 | 34,2 |
| Kolekcjoner | bez polowań | 9,19 | 8,98 | 279,2 | 5,4 | 0,78 | 0,94 | -19,6 | 2,49 | 34,8 |
| Kolekcjoner | z polowaniami | 9,62 | 8,93 | 276,8 | 5,43 | 0,56 | 1,13 | -23,8 | 2,84 | 34,6 |

„EXP z zadań” to EXP z nagród zadań, „Poziomy z EXP zadań” to poziomy zdobyte dzięki niemu. Złoto netto to nagrody w złocie minus złoto oddane w dostawach. Żadne polowanie nie daje złota. Złoto netto z zadań jest o 1–4 zł na grę niższe niż bez polowań (np. Kolekcjoner −19,6 → −23,8), czyli strategie oddają więcej złota w dostawach, niż odzyskują z nagród.

## Punkty obu kół i dodatkowe starcia IV

| Strategia | Pkt ogólne + podklasy z zadań / gra: baza | bez polowań | z polowaniami | z tego z polowań | Starcia IV / gra: baza | bez polowań | z polowaniami | Wymuszone pule IV / gra |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Losowa | 0,71 | 0,75 | 0,46 | 0 | 0,01 | 0 | 0,01 | 0,02 |
| Zbalansowana | 3,93 | 4,33 | 3,77 | 0,56 | 1,19 | 1,18 | 1,37 | 0,69 |
| Ofensywna | 2,98 | 3,22 | 2,59 | 0,27 | 0,48 | 0,55 | 0,61 | 0,3 |
| Defensywna | 3,67 | 3,92 | 3,67 | 0,55 | 1,68 | 1,64 | 1,97 | 0,84 |
| Berserker | 3,83 | 4,12 | 3,34 | 0,41 | 1,05 | 1,12 | 1,08 | 0,57 |
| Wampir | 4,32 | 4,81 | 4,32 | 1,07 | 1,78 | 1,74 | 1,98 | 0,92 |
| Ciernie | 4,63 | 5,18 | 4,31 | 0,82 | 1,55 | 1,56 | 1,78 | 0,85 |
| Obrońca | 5,13 | 5,62 | 5,38 | 1,63 | 2,32 | 2,42 | 2,41 | 1,07 |
| Ekonomiczna | 3,3 | 3,5 | 2,96 | 0,27 | 0,87 | 0,85 | 0,96 | 0,45 |
| Kolekcjoner | 5,4 | 6,17 | 5,99 | 1,86 | 2,37 | 2,49 | 2,84 | 1,29 |
| **Średnia ze strategii** | 3,79 | 4,16 | 3,68 | 0,74 | 1,33 | 1,36 | 1,5 | 0,7 |

**Kumulacja punktów.** Średnio z zadań wpada 3,79 punktu obu kół na grę w bazie, 4,16 bez polowań i 3,68 z polowaniami. Polowania dają około 0,74 punktu na grę (od 0 do 1,9 zależnie od strategii), ale zajmują miejsce w puli i w slocie zadań bojowych, więc część punktów z prób bojowych i dostaw przepada: łączna liczba punktów nie rośnie względem bazy. Punkty podklasy z zadań spadają (np. Kolekcjoner 0,78 → 0,56), prawdopodobnie dlatego, że polowania wypierają z puli i ze slotu zadania dające punkt podklasy (Gniew Croma, Próba potępionych, Ofiara dla Croma), a z polowań punkt podklasy daje tylko Wielkie polowanie.

**Dodatkowe starcia IV.** Średnio 1,33 starcia IV na grę w bazie, 1,36 bez polowań i 1,50 z polowaniami (+0,14, około +10%). Pula IV nadal powstaje najwyżej raz po zwycięstwie nad III i zawsze kończy się powrotem do kategorii I, więc nie ma dodatkowych cykli. „Wymuszone pule IV” liczą także podmianę karty IV w puli naturalnej. Żaden przebieg nie miał więcej starć IV niż III (test `test-quests.cjs`). Możliwość farmienia ogranicza jednorazowość definicji (każdą można ukończyć raz) i to, że wymuszona karta IV zajmuje miejsce naturalnej, a nie dodaje drugiej.

## Polowania według strategii

| Strategia | Przyjęte polowania / gra | Ukończone / gra | % ukończenia | Porzucone / gra | Rzuty tropienia / gra | Wymuszone / gra | Naturalne / gra | Wybrany cel | Pominięty cel | % śmierci w polowaniu | Rundy blokady / gra | Rundy blokady kontraktu / gra | Postęp: zwykli / niepospolici / rzadcy |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Losowa | 0,9 | 0 | 0% | 0,8 | 0,12 | 0,04 | 0,18 | 28 | 37 | 18,4% | 3 | 2,8 | 18 / 3 / 1 |
| Zbalansowana | 1 | 0,57 | 57,2% | 0,03 | 3,31 | 1,51 | 0,26 | 317 | 211 | 5,7% | 12,9 | 7,3 | 8 / 133 / 175 |
| Ofensywna | 0,59 | 0,35 | 59% | 0 | 1,41 | 0,64 | 0,4 | 260 | 63 | 7,1% | 7,5 | 5,7 | 87 / 97 / 69 |
| Defensywna | 0,78 | 0,55 | 71,2% | 0,06 | 1,82 | 0,85 | 0,02 | 171 | 88 | 3% | 11,3 | 6,3 | 2 / 167 / 2 |
| Berserker | 0,9 | 0,46 | 51,1% | 0,02 | 2,47 | 1,08 | 0,24 | 251 | 153 | 7,2% | 11,1 | 7 | 37 / 127 / 85 |
| Wampir | 1,58 | 1,11 | 70,2% | 0,06 | 5,63 | 2,57 | 0,54 | 683 | 250 | 3,7% | 16,9 | 9,3 | 23 / 194 / 457 |
| Ciernie | 1,37 | 0,82 | 60,1% | 0,07 | 5,28 | 2,36 | 0,44 | 500 | 309 | 4,4% | 16,9 | 9,8 | 19 / 165 / 311 |
| Obrońca | 2,05 | 1,67 | 81,3% | 0,06 | 8,43 | 3,91 | 0,89 | 1103 | 335 | 1,8% | 21,7 | 11,8 | 31 / 259 / 812 |
| Ekonomiczna | 0,58 | 0,27 | 47,4% | 0,01 | 1,91 | 0,83 | 0,08 | 141 | 131 | 7% | 8,9 | 5,8 | 4 / 73 / 64 |
| Kolekcjoner | 2,39 | 1,92 | 80,2% | 0,08 | 9,52 | 4,35 | 0,92 | 1226 | 362 | 1,3% | 24,8 | 14,5 | 31 / 307 / 884 |

„Rzuty tropienia”, „Wymuszone” i „Naturalne” to odpowiednio osobne rzuty, cele podmienione w puli oraz cele, które pojawiły się naturalnie (pula zawierała zgodną kartę, więc rzut nie był wykonywany). „Wybrany cel” i „Pominięty cel” liczą wybory ścieżki, gdy w puli była oznaczona karta. „Rundy blokady” to suma rund, w których slot zadań bojowych albo kontraktu losowego był zajęty (zadania mogą się nakładać); „kontraktu” to tylko kontrakty losowe. Ostatnia kolumna to postęp według rzadkości pokonanych przeciwników. Strategia Losowa zachowuje się przypadkowo (przyjmuje i porzuca oferty bez oceny).

## Polowania według definicji

| Polowanie | Pojawiło się | Przyjęte | % wyboru | Ukończone | % ukończenia | Porzucone | W toku na końcu | Rzuty / udane | Wymuszone | Naturalne | Wybrany / pominięty cel | Walki | % śmierci | Śr. rund blokady |
|---|---:|---:|---:|---:|---:|---:|---:|---|---:|---:|---|---:|---:|---:|
| Łowy na bestie | 5643 | 109 | 1,9% | 13 | 11,9% | 87 | 9 | 6 / 1 | 1 | 83 | 69 / 20 | 94 | 9,6% | 0,8 |
| Krwawe żniwa | 2678 | 6 | 0,2% | 0 | 0% | 5 | 1 | 2 / 1 | 1 | 7 | 1 / 4 | 6 | 16,7% | 1,5 |
| Plaga dzików | 2503 | 7 | 0,3% | 0 | 0% | 6 | 1 | 0 / 0 | 0 | 0 | 0 / 0 | 4 | 25% | 1 |
| Wielkie polowanie | 1468 | 373 | 25,4% | 195 | 52,3% | 0 | 177 | 2238 / 1037 | 1037 | 128 | 772 / 397 | 2437 | 5,5% | 6,3 |
| Święta krucjata | 2523 | 41 | 1,6% | 20 | 48,8% | 8 | 13 | 112 / 46 | 46 | 94 | 129 / 16 | 215 | 6% | 5 |
| Łowca | 1571 | 833 | 53% | 545 | 65,4% | 9 | 277 | 4716 / 2153 | 2153 | 652 | 1958 / 867 | 5525 | 4,4% | 6,4 |
| Głowa Minotaura | 1601 | 51 | 3,2% | 20 | 39,2% | 28 | 2 | 181 / 79 | 79 | 0 | 20 / 52 | 577 | 0,3% | 11,9 |
| Rzadki Dzik | 2392 | 81 | 3,4% | 71 | 87,7% | 7 | 3 | 128 / 74 | 74 | 0 | 71 / 3 | 355 | 0,8% | 4,3 |
| Postrach bagien | 2435 | 1905 | 78,2% | 1330 | 69,8% | 203 | 370 | 3905 / 1769 | 1769 | 7 | 1344 / 423 | 11158 | 3,3% | 5,8 |
| Bagienne łowy | 1602 | 221 | 13,8% | 115 | 52% | 3 | 100 | 619 / 255 | 255 | 216 | 316 / 157 | 2120 | 3,7% | 9,5 |

## Ryzyko wariantów, w tym rzadki Minotaur

| Wariant | Ranga | Starcia (bez / z polowaniami) | % porażek bez polowań | % porażek z polowaniami |
|---|---|---|---:|---:|
| Minotaur | common | 1075 / 817 | 53,5% | 59,1% |
| Minotaur | uncommon | 226 / 177 | 59,3% | 68,4% |
| Minotaur | rare | 69 / 53 | 76,8% | 43,4% |
| Ropucha Pucha | common | 1049 / 812 | 12,3% | 15,9% |
| Ropucha Pucha | uncommon | 209 / 1573 | 12,9% | 3,3% |
| Ropucha Pucha | rare | 64 / 69 | 31,3% | 20,3% |
| Demon z Beczką | common | 1085 / 790 | 18,2% | 21% |
| Demon z Beczką | uncommon | 200 / 151 | 23% | 19,2% |
| Demon z Beczką | rare | 61 / 40 | 41% | 32,5% |
| Krokodyl | common | 2497 / 2470 | 5,6% | 6,8% |
| Krokodyl | uncommon | 464 / 550 | 8,8% | 9,5% |
| Krokodyl | rare | 120 / 208 | 15,8% | 5,8% |
| Niedźwiedź | common | 2399 / 2303 | 3,9% | 5,5% |
| Niedźwiedź | uncommon | 534 / 508 | 7,1% | 5,7% |
| Niedźwiedź | rare | 123 / 212 | 15,4% | 10,8% |
| Dzik | common | 2314 / 2332 | 8,7% | 9,9% |
| Dzik | uncommon | 515 / 515 | 9,9% | 14% |
| Dzik | rare | 121 / 293 | 17,4% | 8,9% |
| BYK | common | 2439 / 2362 | 4,1% | 5,5% |
| BYK | uncommon | 463 / 487 | 4,5% | 5,7% |
| BYK | rare | 115 / 207 | 13% | 6,3% |
| Duch | common | 2443 / 2307 | 6,7% | 8,2% |
| Duch | uncommon | 496 / 495 | 8,9% | 11,1% |
| Duch | rare | 143 / 183 | 19,6% | 10,9% |
| Elf Złodziej | common | 2079 / 2006 | 1,4% | 1,5% |
| Elf Złodziej | uncommon | 415 / 409 | 2,9% | 2,4% |
| Elf Złodziej | rare | 93 / 203 | 1,1% | 1% |
| Ork | common | 2533 / 2485 | 3,8% | 4,6% |
| Ork | uncommon | 513 / 521 | 6,8% | 8,1% |
| Ork | rare | 113 / 118 | 18,6% | 9,3% |

Łącznie polowań:  {"runs":2988,"accepted":3627,"completed":2309,"abandoned":356}

Procent porażek liczony ze wszystkich starć danego wariantu przez wszystkie strategie. Rzadki Minotaur ma 76,8% porażek bez polowań, a w polowaniach 43,4% tylko dlatego, że strategie podejmują go wybiórczo (przy niskim ryzyku): to efekt doboru, nie łatwiejszy przeciwnik. Zwykły Minotaur ma 53,5% porażek, niepospolity 59,3%.

## Wnioski i problemy

1. **Rzadki Minotaur (Głowa Minotaura) jest dla większości strategii nie do wykonania.** Zadanie wybrano w 3,2% ofert (51 z 1601), ukończono 20, porzucono 28, a oznaczonego celu 20 razy użyto i 52 razy pominięto. W pierwszym przebiegu 100 gier (przed poprawką strategii, które przyjmowały je bez oceny ryzyka) było przyjmowane w 39% ofert, ukończone tylko w 6%, a średnio blokowało slot przez 11,4 rundy. Po poprawce strategie przyjmują je rzadko, ale to samo wyjaśnia niskie ukończenie. Wymaga on pokonania rzadkiego Minotaura z dwiema premiami przy 77% porażek bazowych.
2. **Wczesne zgony rosną o około 3,4 p.p. do rundy 10.** Przyrost porażek jest rozłożony na przeciwników III: zwykły Niedźwiedź (+33 porażki na 2980 rozgrywek), Dzik (+31), BYK (+29), Krokodyl (+28), Duch (+27) i Ork (+19), a także niepospolity Dzik (+21) i niepospolita Ropucha Pucha (+25). Polowania zmieniają wybór karty (oznaczona zamiast pierwszej) i dokładają starcia z wymuszonymi wariantami, więc strategie częściej walczą z kartami, których w bazie nie wybierały; porażki z Minotaurem i Demonem z Beczką spadają (−92 i −32 u zwykłych), bo wymuszona Ropucha zastępuje kartę IV. Śmiertelność w czasie polowań to od 1,3% (Kolekcjoner) do 7,2% (Berserker); dla Ofensywnej 7,1%, a dla przypadkowej strategii 18,4%.
3. **Blokowanie slotu jest długie.** Suma rund, w których slot zadań bojowych lub kontraktu jest zajęty, to od 7,5 (Ofensywna) do 24,8 (Kolekcjoner) rundy na grę (strategia Losowa 3), z czego same kontrakty losowe zajmują 5,7–14,5 rundy (Losowa 2,8). Najdłuższe jest Głowa Minotaura (średnio 11,9 rundy od przyjęcia do końca) i Bagienne łowy (9,5). Polowanie nie ma limitu czasu, a w sztucznych strategiach porzuca się je dopiero po `huntPatience` rundach bez postępu.
4. **Cztery polowania są prawie nigdy nie wybierane.** Krwawe żniwa (6 z 2678 ofert), Plaga dzików (7 z 2503), Święta krucjata (41 z 2523) i Łowy na bestie (109 z 5643) są oceniane jako nieopłacalne: 100–150 EXP albo punkt ogólny za sześć, pięć albo trzy zwycięstwa nad konkretnym rodzajem, a Plaga dzików wymaga trzech niepospolitych dzików z tą samą premią. Łowy na bestie porzucono w 87 z 109 przyjęć.
5. **Najlepiej działają polowania na rzadkie cele i na jednego konkretnego przeciwnika.** Rzadki Dzik kończy się w 87,7% przyjęć, Postrach bagien w 69,8%, Łowca w 65,4%, Wielkie polowanie w 52,3%. Tropienie spełnia swoje zadanie: dla Wielkiego polowania wykonano 2238 rzutów, z których 1037 (46%) podmieniło kartę na rzadką bestię, przy sekwencji 35% → 100%.
6. **Brak kumulacji punktów i brak farmienia IV** (patrz wyżej): polowania nie zwiększają łącznej liczby punktów z zadań względem bazy, a IV rośnie o około 10%.
7. **Nowa zawartość nie psuje przebiegu poza wczesnymi zgonami.** Średnia runda, poziom i liczba rozgrywek kończących się limitem rund zmieniają się w granicach szumu. Kolekcjoner i Defensywna kończą limitem rund o 17 i 4 gry częściej niż w bazie, Obrońca o 12 rzadziej.

## Proponowane korekty (niewprowadzone)

Nagrody, progresja, statystyki przeciwników i wyposażenie nie zostały zmienione. Propozycje do decyzji:

1. **Głowa Minotaura:** obniżyć wymaganie do jednej premii albo podnieść nagrodę (np. dodatkowy punkt koła), albo dopuścić również niepospolitego Minotaura. Przy obecnych 77% porażek bazowych zadanie jest właściwie zarezerwowane dla silnych buildów.
2. **Krwawe żniwa, Plaga dzików, Święta krucjata, Łowy na bestie:** podnieść nagrodę (np. Krwawe żniwa 1 punkt i 100 EXP, Plaga dzików 1 punkt) albo zmniejszyć liczbę zwycięstw; obecnie prawie nikt ich nie przyjmuje. Plaga dzików wymaga dodatkowo trzech zgodnych premii, więc rzadko się domyka.
3. **Wczesne zgony:** rozważyć podniesienie minimalnego poziomu Plagi dzików i Rzadkiego Dzika z 3 na 4 albo obniżenie ich nagrody. Poziom 3 ma najmniej zapasu na rzadkiego dzika z dwiema premiami.
4. **Blokowanie:** rozważyć limit czasu polowań albo zwolnienie slotu po N rundach bez postępu, bo gracz może zablokować kontrakty przez kilkanaście rund. Porzucenie jest dostępne od razu i nie niszczy puli.
5. **Kategoria IV:** jeśli +10% starć IV jest za dużo, można obniżyć szanse tropienia dla IV albo wyłączyć integrację `huntCategoryFour`. Wyłączenie uczyniłoby jednak Postrach bagien i Głowę Minotaura osiągalnymi wyłącznie z naturalnych 13%.
6. **Punkty podklasy:** polowania dają ich mało (jedno Wielkie polowanie), a wypierają próby z punktem podklasy. Jeśli ma ich nie ubywać, drugie polowanie z punktem podklasy wyrówna bilans.

## Ograniczenia pomiaru

- Strategie Simulation Studio to heurystyki (wybór kart, ocena ryzyka, przyjmowanie ofert), a nie gracze. Wyniki opisują ich zachowanie, nie wszystkich graczy. Parametry polowań (`huntFocus` 2, `huntSafety` 0,7, `huntPatience` 18, ostrożniejsza Defensywna) były dobrane po pierwszym przebiegu i wpływają na liczby przyjęć i porzuceń.
- Jeden build startowy (Barbarzyńca, Berserk) i limit 40 rund. Limit rund ucina najdłuższe rozgrywki, więc średnia runda strategii kończących limitem (Kolekcjoner, Obrońca) jest ograniczona.
- Przy 300 grach na strategię różnice średniej rundy poniżej około ±1 są nieistotne statystycznie. Wartości procentowe zgonów i zdarzeń mają mniejszy rozrzut niż średnia runda.
- „Blokowanie” liczy rundy od przyjęcia, więc zadania wykonane natychmiast liczą się jako zerowe, a zadanie w toku na końcu rozgrywki jako zablokowane do ostatniej rundy.

Pełne raporty (Markdown i JSON) są w lokalnym katalogu wyników Simulation Studio. Polecenia: `node tools/simulation-studio/cli.cjs campaign --count 300 --seed 2026 --max-rounds 40 --strategies random,balanced,offensive,defensive,berserker,vampire,thorns,guardian,economy,collector` dla wariantu z polowaniami oraz to samo na czystym drzewie `b03ef33` (baza) i z `SIMULATION_STUDIO_DATA_DIR` wskazującym dane z wyłączonymi polowaniami (kontrola).
