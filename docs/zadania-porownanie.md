# Zadania — porównanie przed i po integracji

Pomiar lokalny z 1.12.2026 w Simulation Studio (`campaign`, seed 2026, **100 rozgrywek na strategię**, limit 40 rund, te same seedy, wszystkie dziesięć strategii). „Przed” to aktualny kod (HEAD 3aef126) z jednym dawnym zadaniem (Zdobądź 3. poziom, 10 złota). „Po” to ten sam kod ze zintegrowanym systemem zadań (trzy zadania startowe, Podatek od krwi, kontrakty, próby, dostawy). Nie zmieniono balansu wyposażenia, przeciwników ani progresji punktowej obu kół, więc różnica pochodzi z nagród zadań i utrudnień prób. To obserwacje autonomicznych graczy, nie dowód balansu dla ludzi.

**Kontrola integracji.** Po integracji z katalogiem, w którym jest tylko dawne zadanie na 3. poziom, wynik jest identyczny z „przed” (rozkłady rund, poziomów i punktacji, rozstrzygnięcia, ekonomia, zakupy) dla 9 z 10 strategii. Wyjątek to strategia Losowa, która teraz przyjmuje oferty zadań losowo, a nie zawsze. Integracja nie zmienia więc dotychczasowych mechanik, losowań ani autozapisu.

## 100 rozgrywek na strategię

| Strategia | Śr. runda przed | Śr. runda po | Δ | Mediana przed | Mediana po | P10 przed | P10 po | Poziom przed | Poziom po | Przyjęte / gra | Ukończone / gra | EXP / gra | Punkty ogólne / gra | Punkty podklasy / gra | Złoto netto / gra |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Losowa | 7,8 | 7,09 | -0,71 | 6 | 6 | 5 | 5 | 3,1 | 3,29 | 5,1 | 2,2 | 110 | 0,71 | 0 | -16,2 |
| Zbalansowana | 21,38 | 20,94 | -0,44 | 22 | 19 | 13 | 12 | 5,71 | 6,39 | 6,8 | 6,6 | 252 | 3,74 | 0,24 | -24,9 |
| Ofensywna | 15,32 | 14,81 | -0,51 | 15,5 | 13 | 6 | 6 | 4,69 | 5,23 | 5,9 | 5,3 | 212 | 2,84 | 0,12 | -18,3 |
| Defensywna | 22,26 | 25,63 | 3,37 | 22 | 26 | 16 | 13 | 5,93 | 7,04 | 6,5 | 6,2 | 248 | 3,64 | 0 | -23,1 |
| Berserker | 20,54 | 20,46 | -0,08 | 21 | 19,5 | 15 | 12 | 5,7 | 6,39 | 7,1 | 6,7 | 267 | 3,61 | 0,32 | -25,5 |
| Wampir | 23,02 | 25,86 | 2,84 | 23 | 26 | 15 | 13 | 5,97 | 7,05 | 7,2 | 6,8 | 245 | 3,87 | 0,37 | -26,1 |
| Ciernie | 24,21 | 24,65 | 0,44 | 25 | 25 | 16 | 12 | 6,23 | 6,91 | 7,8 | 7,4 | 261 | 4,29 | 0,33 | -19,4 |
| Obrońca | 32,07 | 33,93 | 1,86 | 33 | 38 | 23 | 16 | 7,4 | 8,16 | 8,1 | 7,8 | 242 | 4,71 | 0,57 | -17,4 |
| Ekonomiczna | 17,35 | 17,54 | 0,19 | 18 | 18,5 | 9 | 9 | 5,02 | 5,89 | 6,4 | 5,8 | 247 | 3,17 | 0,08 | -31,7 |
| Kolekcjoner | 33,7 | 33,26 | -0,44 | 36 | 39 | 22 | 17 | 7,76 | 8,23 | 8,3 | 8 | 261 | 4,72 | 0,6 | -19,2 |

„Punkty” to punkty ogólne i podklasy z nagród zadań (osobne koła). „Złoto netto” to nagrody w złocie minus złoto oddane w dostawach.

## Zadania w rozgrywkach (100 × 10 strategii)

| Zadanie | Rodzaj | Sposób | Pojawiło się | Wybrane | % wyboru | Ukończone | Odebrane | Porzucone | Przepadło | W toku na końcu | Pominięte | Walki w próbie | Śmierci w próbie |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Początek drogi | level | starter | 1000 | 1000 | 100% | 981 | 981 | 0 | 0 | 19 | 0 | — | — |
| Pierwsze zlecenie | quests | starter | 1000 | 1000 | 100% | 891 | 891 | 0 | 0 | 109 | 0 | — | — |
| Próba odwagi | quests | starter | 1000 | 1000 | 100% | 872 | 872 | 0 | 0 | 128 | 0 | — | — |
| Abstynencja | trial | random | 623 | 277 | 44,5% | 225 | 225 | 0 | 279 | 52 | 67 | 1322 | 50 (3,8%) |
| Wściekłość bestii | trial | random | 427 | 277 | 64,9% | 233 | 233 | 0 | 90 | 43 | 60 | 779 | 40 (5,1%) |
| Klątwa krwi | trial | random | 873 | 741 | 84,9% | 699 | 699 | 0 | 99 | 42 | 33 | 2207 | 41 (1,9%) |
| Krucha stal | trial | random | 724 | 11 | 1,5% | 9 | 9 | 0 | 620 | 2 | 91 | 33 | 2 (6,1%) |
| Gniew Croma | trial | random | 424 | 272 | 64,2% | 241 | 241 | 0 | 102 | 31 | 50 | 272 | 31 (11,4%) |
| Wyczerpanie | trial | random | 1146 | 319 | 27,8% | 302 | 302 | 0 | 763 | 17 | 63 | 948 | 17 (1,8%) |
| Ociężałość | trial | random | 508 | 421 | 82,9% | 380 | 380 | 0 | 56 | 41 | 31 | 1224 | 38 (3,1%) |
| Żelazny głód | trial | random | 1280 | 240 | 18,8% | 220 | 220 | 0 | 940 | 20 | 100 | 710 | 20 (2,8%) |
| Próba potępionych | trial | random | 513 | 26 | 5,1% | 20 | 20 | 0 | 403 | 6 | 84 | 73 | 6 (8,2%) |
| Nienaturalna żywotność | trial | random | 758 | 19 | 2,5% | 16 | 16 | 0 | 616 | 3 | 120 | 54 | 3 (5,6%) |
| Osłabienie | trial | random | 549 | 446 | 81,2% | 409 | 409 | 0 | 63 | 37 | 40 | 1301 | 34 (2,6%) |
| Podatek od krwi | gold | level | 981 | 750 | 76,5% | 703 | 703 | 0 | 0 | 47 | 0 | — | — |
| Miejski podatek | gold | random | 3935 | 43 | 1,1% | 20 | 20 | 0 | 3538 | 23 | 352 | — | — |
| Złoto za wiedzę | gold | random | 2888 | 14 | 0,5% | 7 | 7 | 0 | 2496 | 7 | 374 | — | — |
| Cena potęgi | gold | random | 2 | 0 | 0% | 0 | 0 | 0 | 1 | 0 | 1 | — | — |
| Ofiara dla Croma | items | random | 313 | 0 | 0% | 0 | 0 | 0 | 231 | 0 | 82 | — | — |
| Polowy szpital | items | random | 2003 | 0 | 0% | 0 | 0 | 0 | 1708 | 0 | 295 | — | — |
| Zaopatrzenie medyka | items | random | 3509 | 12 | 0,3% | 0 | 0 | 0 | 3153 | 12 | 338 | — | — |

## Wnioski

- Po integracji zadania dają średnio 3–5 punktów ogólnych i do 0,6 punktu podklasy na rozgrywkę oraz 210–270 EXP. Efekt na średnią rundę jest zróżnicowany: wyraźnie dodatni u Defensywnej, Wampira i Obrońcy, bliski zera u Berserkera, Ekonomicznej i Cierni, lekko ujemny (do −0,7 rundy) u Zbalansowanej, Ofensywnej, Losowej i Kolekcjonera. Różnice w obrębie 100 rozgrywek bywają porównywalne z rozrzutem, więc dla pewniejszych wniosków warto użyć 300 rozgrywek. Wcześniejszy pomiar na starszej bazie (jedna pula punktów) dawał wyższy zysk, bo obecne strategie lepiej gospodarują już punktami z awansów.
- Próby są wybierane najczęściej, bo kosztują mało względem nagrody. Śmiertelność w próbach pokazuje tabela (kolumna „Śmierci w próbie”), a poziomy minimalne zostawiono bez zmian.
- Dostawy są dla autonomicznych graczy w większości nieopłacalne przy zadanych nagrodach: koszt alternatywny złota i mikstur przewyższa wartość nagrody. Podatek od krwi (zadanie poziomowe) jest wybierany często. Nagród ani cen nie zmieniano.
- Niezmienniki (najwyżej jeden aktywny kontrakt i jedno zadanie modyfikujące walkę, pule po każdym 3. zwycięstwie, spójna telemetria) sprawdza `tools/simulation-studio/test-quests.cjs` na 480 rozgrywkach, a zgodność przeglądarki i Studio `test-campaign.cjs`.

## Playtest w przeglądarce (aktualna gra 1.8.1)

Start nowej gry aktywuje trzy zadania startowe (punkty 5 + 1 bez zmian) i zapisuje stan. Trzy zwycięstwa tworzą pulę kontraktów z pulsującym powiadomieniem. Klątwa krwi pokazuje baner z liczbą walk nad kartami przeciwników, dziennik i walkę, a otrzymywane obrażenia rosną o 20% przez wspólną statystykę. Odświeżenie strony i „Kontynuuj grę” przywraca aktywną próbę, pulę i wygasłe oferty. Po trzech wygranych próba kończy się, nagroda czeka w dzienniku, a odbiór daje 1 punkt koła ogólnego i 50 EXP raz (drugie kliknięcie: „Nagroda została już odebrana”), bez zmiany punktów podklasy.
