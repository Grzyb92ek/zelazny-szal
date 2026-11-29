# Simulation Studio · pełne rozgrywki

- Zakończono. Żelazny Szał 1.7.1, 29 lis 2026, 18:22:19.
- Postać Barbarzyńca / Berserk, seed bazowy 12345, limit 40 rund, 16 workerów.
- Kod dc05fc88a60312f0cc13f33d464aeb8dbb5f0b7a20f7188c8cde0cde9c4c412f (Git ee0176e446c9c1929b33fcc42331ad90f2ae417e). Katalogi 2991b9a274a78f6ea3aecde271cd1115c17ceb6fa1d62d03da3fb0ac1a35f1c0.

## Porównanie strategii

| Strategia | Próba | Śr. runda | Mediana | P10 | Maksimum | Limit rund | Runda 10 | Runda 20 | Śr. poziom | Śr. punktacja |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Losowa | 1000 | 7,01 | 6 | 4 | 24 | 0 | 11,2% | 0,7% | 2,88 | 700,83 |
| Zbalansowana | 1000 | 22,22 | 23 | 9 | 40 | 1 | 89,7% | 66,5% | 5,76 | 2475,35 |
| Ofensywna | 1000 | 16,97 | 17 | 6 | 40 | 1 | 71,2% | 39% | 4,83 | 1875,5 |
| Defensywna | 1000 | 21,21 | 24 | 9 | 39 | 0 | 86,3% | 62% | 5,59 | 2358,35 |
| Berserker | 1000 | 22,05 | 23 | 12 | 39 | 0 | 94,4% | 69,1% | 5,79 | 2463,6 |
| Wampir | 1000 | 24,23 | 24 | 12 | 40 | 13 | 92,5% | 71,6% | 6,06 | 2698,65 |
| Ciernie | 1000 | 20,88 | 21 | 9 | 39 | 0 | 89,2% | 58,5% | 5,55 | 2325,18 |
| Ekonomiczna | 1000 | 16,96 | 18 | 9 | 36 | 0 | 85,2% | 38% | 4,89 | 1893,75 |

### Wyniki i ekonomia

- Zakończone 8000, maksimum 40, potyczki 151 533.
- Śmierć 7985 · Limit rund 15 · Przerwane 0 · Nieuruchomione 0.
- Runda śmierci (n=7985), średnia 18,9, mediana 20, P10 6, P90 30, P95 33.
- Osiągnięta runda (n=8000), średnia 18,94, mediana 20, P10 6, P90 30, P95 33.
- Poziom (n=8000), średnia 5,17, mediana 5, P10 3, P90 7, P95 7.
- Punktacja (n=8000), średnia 2098,9, mediana 2225, P10 625, P90 3350, P95 3650.
- Progi rund 5 → 97,65% (7812/8000) · 10 → 77,46% (6197/8000) · 15 → 67,81% (5425/8000) · 20 → 50,68% (4054/8000) · 30 → 15,02% (1202/8000) · 50 → 0% (0/8000).
- Zdobyte złoto 2 055 931 · Wydane złoto 1 270 706 · Złoto na końcu 945 225 · Nagrody w złocie 1 964 230 · Złoto ze sprzedaży 15 601 · Złoto z zadań 76 100 · Wydatki na zakupy 1 211 411 · Wydatki na losowania 59 295 · Zakupy 133 405 · Sprzedaże 3206 · Założenia z plecaka 16 875 · Zdjęcia 0 · Ulepszenia do niepospolitego 41 683 · Połączenia do rzadkiego 913 · Przelosowania 19 765 · Użyte mikstury 35 075 · Przyjęte zadania 8000 · Rozliczone zadania 7610 · Odblokowane umiejętności 41 200.

### Przeciwnicy

| Przeciwnik | Kategoria | Starcia | Wygrane | Porażki | Odsetek porażek |
| --- | --- | --- | --- | --- | --- |
| Dzik | 3 | 16 582 | 13 492 | 3090 | 18,63% |
| Krokodyl | 3 | 16 627 | 14 382 | 2245 | 13,5% |
| BYK | 3 | 16 589 | 15 069 | 1520 | 9,16% |
| Małpa | 2 | 25 591 | 25 073 | 518 | 2,02% |
| Wieśniak | 2 | 25 201 | 24 725 | 476 | 1,89% |
| Henio | 1 | 25 706 | 25 631 | 75 | 0,29% |
| Nietoperz | 1 | 25 237 | 25 176 | 61 | 0,24% |

### Rundy i kategorie o największej liczbie porażek

| Runda | Kategoria | Starcia | Porażki | Odsetek |
| --- | --- | --- | --- | --- |
| 24 | 3 | 3076 | 1022 | 33,22% |
| 18 | 3 | 4835 | 773 | 15,99% |
| 21 | 3 | 3950 | 759 | 19,22% |
| 27 | 3 | 1971 | 707 | 35,87% |
| 6 | 3 | 7610 | 657 | 8,63% |
| 30 | 3 | 1202 | 621 | 51,66% |
| 9 | 3 | 6817 | 620 | 9,09% |
| 12 | 3 | 6102 | 551 | 9,03% |
| 15 | 3 | 5425 | 480 | 8,85% |
| 33 | 3 | 545 | 342 | 62,75% |

### Zdolności i efekty odnotowane w przegranych walkach

| Przeciwnik | Zdolność lub efekt | Starcia z obserwacją | Porażki |
| --- | --- | --- | --- |
| Dzik | Szarża | 16 582 | 3090 |
| Dzik | Szarża | 16 582 | 3090 |
| BYK | Gruba skóra | 16 589 | 1520 |
| Krokodyl | Ogłuszenie | 12 442 | 1401 |
| Małpa | Dodatkowy atak | 25 591 | 518 |
| Wieśniak | Przebicie | 25 201 | 476 |
| Małpa | Dodatkowy atak | 8740 | 292 |
| Henio | Unik | 25 706 | 75 |
| Nietoperz | Wampiryzm | 25 237 | 61 |
| Henio | Unik | 8439 | 44 |

### Przedmioty najczęściej kupowane

| Przedmiot | Rzadkość | Oferty | Zakupy | Sprzedaże | Założenia | Ulepszenia | Próba użycia | Śr. runda |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Mikstura lecząca | cons | 68 121 | 35 575 | 89 | 0 | 0 | 0 | — |
| Kamień szybkości | common | 27 073 | 7448 | 71 | 4083 | 0 | 4054 | 23,04 |
| Żelazny topór | common | 25 276 | 6925 | 27 | 3681 | 0 | 2654 | 26,22 |
| Skórzana zbroja | common | 27 055 | 6335 | 113 | 3516 | 0 | 3492 | 21,98 |
| Amulet szału | common | 26 381 | 6212 | 73 | 3545 | 0 | 3503 | 20,06 |
| Hood | common | 27 142 | 5324 | 39 | 2926 | 0 | 2891 | 20,92 |
| Amulet z Kości | common | 26 737 | 4650 | 50 | 2576 | 0 | 2554 | 21,24 |
| Berserkerski sztylet | common | 26 652 | 4033 | 130 | 2280 | 0 | 2047 | 26,93 |
| Cierniowa Korona | common | 26 765 | 3962 | 46 | 2204 | 0 | 2179 | 20 |
| Sakiewka | common | 26 410 | 3961 | 58 | 2301 | 0 | 2287 | 17,86 |

### Rzadkość i moment zdobycia

| Rzadkość | Obserwacje przedmiot × rozgrywka | Śr. osiągnięta runda |
| --- | --- | --- |
| common | 53 502 | 20,65 |
| uncommon | 34 249 | 23,09 |
| rare | 912 | 27,26 |

| Przedmiot | Rzadkość | Runda zdobycia | Próba | Śr. rundy użycia | Śr. wynik |
| --- | --- | --- | --- | --- | --- |
| Hood | common | 1–4 | 1870 | 6,59 | 20,16 |
| Kamień szybkości | common | 5–9 | 1779 | 5,56 | 22,8 |
| Skórzana zbroja | common | 1–4 | 1752 | 6,66 | 21,66 |
| Żelazny topór | common | 1–4 | 1677 | 9,28 | 26,14 |
| Tunika | common | 1–4 | 1634 | 4,44 | 19,74 |
| Amulet szału | common | 1–4 | 1475 | 7,03 | 19,24 |
| Kamień szybkości | common | 1–4 | 1401 | 7,57 | 22,47 |
| Amulet szału | common | 5–9 | 1387 | 4,87 | 19,88 |
| Dwuręczny młot | common | 1–4 | 1327 | 6,7 | 14,69 |
| Cierniowa Korona | common | 1–4 | 1295 | 5,4 | 19,19 |

### Najczęstsze ścieżki rozwoju

| Kolejność odblokowania | Próba | Śr. runda |
| --- | --- | --- |
| brutalna-sila → zadza-krwi → egzekutor | 247 | 7,95 |
| brutalna-sila → zadza-krwi → berserkerski-szal | 208 | 7,78 |
| brutalna-sila → zadza-krwi → krwawy-trans | 119 | 7,8 |
| brutalna-sila → zadza-krwi → egzekutor → berserkerski-szal | 117 | 12,2 |
| brutalna-sila → zadza-krwi → berserkerski-szal → egzekutor | 113 | 12,29 |
| brutalna-sila → zadza-krwi → pogarda-dla-bolu | 113 | 7,81 |
| brutalna-sila → zadza-krwi → egzekutor → berserkerski-szal → pogarda-dla-bolu | 101 | 17,08 |
| brutalna-sila → zadza-krwi → egzekutor → berserkerski-szal → krwawy-trans | 94 | 17,26 |
| brutalna-sila → zadza-krwi | 93 | 4,22 |
| brutalna-sila → zadza-krwi → berserkerski-szal → egzekutor → nieokielznana-furia | 85 | 17,01 |

### Kandydaci do kontrolowanych testów

Minimalna próba 10 rozgrywek. Obserwacje są korelacjami i zależą od strategii, momentu zdobycia oraz liczby przeżytych rund.

| Grupa | Obserwacja | Próba | Śr. pierwsza runda | Śr. rundy użycia | Śr. osiągnięta runda |
| --- | --- | --- | --- | --- | --- |
| Pary przedmiotów | Amulet krwi [nieposp.] + Berserkerski sztylet [nieposp.] | 169 | 13,35 | 15,62 | 32,5 |
| Pary przedmiotów | Berserkerski sztylet [nieposp.] + Talizman Czaszki [nieposp.] | 360 | 15,21 | 16,98 | 32,04 |
| Pary przedmiotów | Berserkerski sztylet [nieposp.] + Talizman Czaszki [posp.] | 224 | 9,95 | 4,5 | 31,45 |
| Pary przedmiotów | Berserkerski sztylet [posp.] + Talizman Czaszki [nieposp.] | 169 | 12,08 | 4,2 | 31,38 |
| Trójki przedmiotów | Amulet krwi [posp.] + Berserkerski sztylet [nieposp.] + Talizman Czaszki [nieposp.] | 35 | 10,74 | 5,4 | 34,63 |
| Trójki przedmiotów | Amulet krwi [nieposp.] + Berserkerski sztylet [nieposp.] + Skórzana zbroja [nieposp.] | 86 | 17,05 | 16,31 | 34,62 |
| Trójki przedmiotów | Amulet krwi [nieposp.] + Berserkerski sztylet [nieposp.] + Talizman Czaszki [nieposp.] | 82 | 16,29 | 18,6 | 34,57 |
| Trójki przedmiotów | Amulet krwi [nieposp.] + Berserkerski sztylet [nieposp.] + Hood [nieposp.] | 67 | 16,03 | 17,01 | 34,52 |
| Przedmioty i umiejętności | Berserkerski sztylet [nieposp.] + Ostatni szał | 757 | 22,19 | 10,3 | 31,61 |
| Przedmioty i umiejętności | Berserkerski sztylet [rzadki] + Ostatni szał | 29 | 22,59 | 9,69 | 31,28 |
| Przedmioty i umiejętności | Amulet krwi [nieposp.] + Ostatni szał | 192 | 21,16 | 9,52 | 30,9 |
| Przedmioty i umiejętności | Żelazny topór [nieposp.] + Ostatni szał | 793 | 21,29 | 9,09 | 30,47 |
| Pary efektów | Nieokiełznana furia + Ostatni szał | 600 | 27,85 | 5,1 | 31,95 |
| Pary efektów | Ostatni szał + Szał bojowy | 29 | 22,59 | 9,69 | 31,28 |
| Pary efektów | Nieokiełznana furia + Szał bojowy | 43 | 23,42 | 7,67 | 30,09 |
| Pary efektów | Ostatni szał + Rozłupanie | 353 | 22,4 | 8,61 | 30,02 |
| Zestawy wyposażenia | Amulet krwi [nieposp.] + Berserkerski sztylet [nieposp.] + Żelazny topór [nieposp.] + Talizman Czaszki [nieposp.] + Hood [nieposp.] + Skórzana zbroja [nieposp.] | 15 | 20,67 | 18,27 | 37,93 |
| Zestawy wyposażenia | Amulet krwi [nieposp.] + Bone Helmet [nieposp.] + Berserkerski sztylet [nieposp.] + Żelazny topór [nieposp.] + Talizman Czaszki [nieposp.] + Skórzana zbroja [nieposp.] | 11 | 21,64 | 16,09 | 36,73 |
| Zestawy wyposażenia | Amulet szału [nieposp.] + Berserkerski sztylet [nieposp.] + Żelazny topór [nieposp.] + Talizman Czaszki [nieposp.] + Hood [nieposp.] + Skórzana zbroja [nieposp.] | 24 | 20,17 | 13,42 | 34,04 |
| Zestawy wyposażenia | Berserkerski sztylet [posp.] + Żelazny topór [posp.] + Talizman Czaszki [posp.] | 13 | 3 | 1 | 33,77 |
| Rzadko obserwowane zestawy | Amulet krwi [nieposp.] + Berserkerski sztylet [nieposp.] + Żelazny topór [nieposp.] + Talizman Czaszki [nieposp.] + Hood [nieposp.] + Skórzana zbroja [nieposp.] | 15 | 20,67 | 18,27 | 37,93 |
| Rzadko obserwowane zestawy | Amulet krwi [nieposp.] + Bone Helmet [nieposp.] + Berserkerski sztylet [nieposp.] + Żelazny topór [nieposp.] + Talizman Czaszki [nieposp.] + Skórzana zbroja [nieposp.] | 11 | 21,64 | 16,09 | 36,73 |
| Rzadko obserwowane zestawy | Amulet szału [nieposp.] + Berserkerski sztylet [nieposp.] + Żelazny topór [nieposp.] + Talizman Czaszki [nieposp.] + Hood [nieposp.] + Skórzana zbroja [nieposp.] | 24 | 20,17 | 13,42 | 34,04 |
| Rzadko obserwowane zestawy | Berserkerski sztylet [posp.] + Żelazny topór [posp.] + Talizman Czaszki [posp.] | 13 | 3 | 1 | 33,77 |
| Zestawy o wysokiej rundzie | Amulet krwi [nieposp.] + Berserkerski sztylet [nieposp.] + Żelazny topór [nieposp.] + Talizman Czaszki [nieposp.] + Hood [nieposp.] + Skórzana zbroja [nieposp.] | 15 | 20,67 | 18,27 | 37,93 |
| Zestawy o wysokiej rundzie | Amulet krwi [nieposp.] + Bone Helmet [nieposp.] + Berserkerski sztylet [nieposp.] + Żelazny topór [nieposp.] + Talizman Czaszki [nieposp.] + Skórzana zbroja [nieposp.] | 11 | 21,64 | 16,09 | 36,73 |
| Zestawy o wysokiej rundzie | Amulet szału [nieposp.] + Berserkerski sztylet [nieposp.] + Żelazny topór [nieposp.] + Talizman Czaszki [nieposp.] + Hood [nieposp.] + Skórzana zbroja [nieposp.] | 24 | 20,17 | 13,42 | 34,04 |
| Zestawy o wysokiej rundzie | Berserkerski sztylet [posp.] + Żelazny topór [posp.] + Talizman Czaszki [posp.] | 13 | 3 | 1 | 33,77 |
| Przedmioty związane z niższą rundą | Kolczasta Maczuga | 935 | 2,45 | 4,89 | 10,64 |
| Przedmioty związane z niższą rundą | Amulet Croma | 249 | 4,18 | 3,35 | 12,51 |
| Przedmioty związane z niższą rundą | Kolczasta Maczuga | 481 | 7,07 | 6,17 | 12,53 |
| Przedmioty związane z niższą rundą | Amulet Croma | 47 | 7,64 | 8,45 | 15,09 |

### Anomalie

Brak zaobserwowanych anomalii.

Test zgodności pełnej gry na tej wersji porównał 36 rozgrywek. Brak rozbieżności.

## Wydajność

10,93 s, 731,98 rozgrywek/s, szczyt RSS 1082,28 MiB.
