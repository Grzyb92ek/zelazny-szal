# Simulation Studio · odkrywanie buildów

- Zakończono. Żelazny Szał 1.7.1, 29 lis 2026, 18:22:30.
- Postać Barbarzyńca / Berserk, seed bazowy 98765, limit 40 rund, 16 workerów.
- Kod dc05fc88a60312f0cc13f33d464aeb8dbb5f0b7a20f7188c8cde0cde9c4c412f (Git ee0176e446c9c1929b33fcc42331ad90f2ae417e). Katalogi 2991b9a274a78f6ea3aecde271cd1115c17ceb6fa1d62d03da3fb0ac1a35f1c0.

- Trening od seedu 98765, walidacja od 2147582413. Próby w obu zbiorach są rozłączne.
- Populacja 12, pokolenia 5, próba treningowa 60 na strategię, próba walidacji 180 na finalistę.

## Pokolenia

| Pokolenie | Najlepsza strategia | Funkcja oceny | Śr. runda | P10 | Różnorodność |
| --- | --- | --- | --- | --- | --- |
| 1 | P0-01 | 19,12 | 22,55 | 12 | 0,08 |
| 2 | P1-11 | 23,23 | 29,02 | 9 | 0,05 |
| 3 | P2-07 | 24,12 | 30 | 9 | 0,06 |
| 4 | P3-10 | 27,49 | 29,82 | 24 | 0,05 |
| 5 | P4-09 | 29,26 | 31,77 | 24 | 0,05 |

## Walidacja na niezależnych seedach

| Strategia | Próba | Ocena treningowa | Ocena walidacyjna | Śr. runda | Mediana | P10 | Odch. std. | Limit |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P4-09 | 180 | 29,26 | 29,14 | 31,28 | 30 | 27 | 5,44 | 6 |
| P3-10 | 180 | 27,49 | 28,8 | 30,86 | 33 | 24 | 6,19 | 5 |
| P3-03 | 180 | 27,38 | 26,14 | 28,88 | 30 | 21 | 7,22 | 3 |
| P3-06 | 180 | 26,2 | 26,09 | 28,75 | 30 | 21 | 7,3 | 5 |

## Najlepsza zweryfikowana strategia

P4-09

- Najwyższe wagi speed 43,05 · healOnHit 10,3 · armorPenetration 2,32 · goldBonus 2,1 · damageReflect 2,07 · attackDamageBonus 1,88.
- Rezerwa 28,7, próg mikstury 55,21%, preferencja ulepszeń 2,91. Pełne parametry są w eksporcie JSON i pliku strategii.

### Wyniki i ekonomia

- Zakończone 180, maksimum 40, potyczki 5631.
- Śmierć 174 · Limit rund 6 · Przerwane 0 · Nieuruchomione 0.
- Runda śmierci (n=174), średnia 30,98, mediana 30, P10 27, P90 36, P95 39.
- Osiągnięta runda (n=180), średnia 31,28, mediana 30, P10 27, P90 36, P95 39.
- Poziom (n=180), średnia 7,13, mediana 7, P10 7, P90 8, P95 8.
- Punktacja (n=180), średnia 3471,81, mediana 3350, P10 3025, P90 4000, P95 4300.
- Progi rund 5 → 100% (180/180) · 10 → 98,33% (177/180) · 15 → 98,33% (177/180) · 20 → 98,33% (177/180) · 30 → 76,11% (137/180) · 50 → 0% (0/180).
- Zdobyte złoto 90 556 · Wydane złoto 51 025 · Złoto na końcu 43 131 · Nagrody w złocie 88 358 · Złoto ze sprzedaży 408 · Złoto z zadań 1790 · Wydatki na zakupy 40 294 · Wydatki na losowania 10 731 · Zakupy 4677 · Sprzedaże 79 · Założenia z plecaka 454 · Zdjęcia 0 · Ulepszenia do niepospolitego 1300 · Połączenia do rzadkiego 27 · Przelosowania 3577 · Użyte mikstury 1987 · Przyjęte zadania 180 · Rozliczone zadania 179 · Odblokowane umiejętności 1233.

### Przeciwnicy

| Przeciwnik | Kategoria | Starcia | Wygrane | Porażki | Odsetek porażek |
| --- | --- | --- | --- | --- | --- |
| Dzik | 3 | 663 | 582 | 81 | 12,22% |
| Krokodyl | 3 | 578 | 526 | 52 | 9% |
| BYK | 3 | 633 | 594 | 39 | 6,16% |
| Henio | 1 | 941 | 940 | 1 | 0,11% |
| Wieśniak | 2 | 972 | 971 | 1 | 0,1% |
| Nietoperz | 1 | 941 | 941 | 0 | 0% |
| Małpa | 2 | 903 | 903 | 0 | 0% |

### Rundy i kategorie o największej liczbie porażek

| Runda | Kategoria | Starcia | Porażki | Odsetek |
| --- | --- | --- | --- | --- |
| 30 | 3 | 137 | 52 | 37,96% |
| 33 | 3 | 85 | 34 | 40% |
| 36 | 3 | 51 | 33 | 64,71% |
| 27 | 3 | 163 | 26 | 15,95% |
| 24 | 3 | 176 | 12 | 6,82% |
| 39 | 3 | 18 | 12 | 66,67% |
| 6 | 3 | 179 | 2 | 1,12% |
| 21 | 3 | 177 | 1 | 0,56% |
| 25 | 1 | 164 | 1 | 0,61% |
| 5 | 2 | 180 | 1 | 0,56% |

### Zdolności i efekty odnotowane w przegranych walkach

| Przeciwnik | Zdolność lub efekt | Starcia z obserwacją | Porażki |
| --- | --- | --- | --- |
| Dzik | Szarża | 663 | 81 |
| Dzik | Szarża | 663 | 81 |
| BYK | Gruba skóra | 633 | 39 |
| Krokodyl | Ogłuszenie | 432 | 37 |
| Henio | Unik | 941 | 1 |
| Henio | Unik | 412 | 1 |
| Wieśniak | Przebicie | 972 | 1 |
| Nietoperz | Wampiryzm | 941 | 0 |
| Nietoperz | Wampiryzm | 17 | 0 |
| Małpa | Dodatkowy atak | 903 | 0 |

### Przedmioty najczęściej kupowane

| Przedmiot | Rzadkość | Oferty | Zakupy | Sprzedaże | Założenia | Ulepszenia | Próba użycia | Śr. runda |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Mikstura lecząca | cons | 3742 | 2018 | 0 | 0 | 0 | 0 | — |
| Kamień szybkości | common | 1450 | 269 | 3 | 136 | 0 | 136 | 31,29 |
| Hood | common | 1454 | 249 | 0 | 128 | 0 | 127 | 32,16 |
| Skórzana zbroja | common | 1434 | 234 | 0 | 117 | 0 | 117 | 31,98 |
| Berserkerski sztylet | common | 1232 | 215 | 0 | 108 | 0 | 82 | 34,5 |
| Amulet z Kości | common | 1408 | 196 | 1 | 99 | 0 | 98 | 31,6 |
| Tunika | common | 1435 | 166 | 0 | 83 | 0 | 83 | 31,25 |
| Żelazny topór | common | 1416 | 144 | 2 | 76 | 0 | 69 | 34,87 |
| Cierniowa Korona | common | 1468 | 141 | 0 | 71 | 0 | 71 | 30,77 |
| Łuk | common | 1444 | 138 | 0 | 70 | 0 | 68 | 28,99 |

### Rzadkość i moment zdobycia

| Rzadkość | Obserwacje przedmiot × rozgrywka | Śr. osiągnięta runda |
| --- | --- | --- |
| common | 1324 | 31,65 |
| uncommon | 1062 | 31,98 |
| rare | 27 | 34,85 |

| Przedmiot | Rzadkość | Runda zdobycia | Próba | Śr. rundy użycia | Śr. wynik |
| --- | --- | --- | --- | --- | --- |
| Kamień szybkości | common | 1–4 | 64 | 6,97 | 31,17 |
| Hood | common | 1–4 | 63 | 8,02 | 31,63 |
| Skórzana zbroja | common | 1–4 | 56 | 6,23 | 32,75 |
| Kamień szybkości | uncommon | 10–14 | 56 | 19,82 | 30,79 |
| Amulet krwi | common | 1–4 | 55 | 7,11 | 32,44 |
| Tunika | common | 1–4 | 53 | 5,85 | 31,55 |
| Kamień szybkości | common | 5–9 | 48 | 5,46 | 31,75 |
| Hood | uncommon | 5–9 | 46 | 25,22 | 31,93 |
| Łuk | common | 1–4 | 46 | 7,11 | 28,96 |
| Amulet z Kości | common | 1–4 | 42 | 7,95 | 31,67 |

### Najczęstsze ścieżki rozwoju

| Kolejność odblokowania | Próba | Śr. runda |
| --- | --- | --- |
| zadza-krwi → brutalna-sila → pogarda-dla-bolu → ostatni-szal → berserkerski-szal → nieokielznana-furia → krwawy-trans | 163 | 32,39 |
| zadza-krwi → brutalna-sila → pogarda-dla-bolu → ostatni-szal → berserkerski-szal → nieokielznana-furia | 14 | 23,86 |
| zadza-krwi → brutalna-sila → pogarda-dla-bolu | 2 | 6 |
| zadza-krwi → brutalna-sila | 1 | 5 |

### Kandydaci do kontrolowanych testów

Minimalna próba 6 rozgrywek. Obserwacje są korelacjami i zależą od strategii, momentu zdobycia oraz liczby przeżytych rund.

| Grupa | Obserwacja | Próba | Śr. pierwsza runda | Śr. rundy użycia | Śr. osiągnięta runda |
| --- | --- | --- | --- | --- | --- |
| Pary przedmiotów | Amulet krwi [nieposp.] + Berserkerski sztylet [posp.] | 15 | 11,8 | 4,27 | 37,53 |
| Pary przedmiotów | Żelazny topór [posp.] + Talizman Czaszki [nieposp.] | 12 | 9,58 | 5 | 37 |
| Pary przedmiotów | Amulet krwi [nieposp.] + Berserkerski sztylet [rzadki] | 7 | 15,57 | 22,43 | 37 |
| Pary przedmiotów | Berserkerski sztylet [rzadki] + Talizman Czaszki [nieposp.] | 9 | 15,22 | 19 | 36,89 |
| Trójki przedmiotów | Amulet krwi [nieposp.] + Berserkerski sztylet [posp.] + Talizman Czaszki [nieposp.] | 6 | 12,67 | 3 | 38,33 |
| Trójki przedmiotów | Berserkerski sztylet [rzadki] + Talizman Czaszki [nieposp.] + Hood [nieposp.] | 6 | 15 | 21 | 38,33 |
| Trójki przedmiotów | Amulet krwi [nieposp.] + Berserkerski sztylet [posp.] + Kamień szybkości [posp.] | 6 | 10 | 3,33 | 38,17 |
| Trójki przedmiotów | Amulet krwi [nieposp.] + Berserkerski sztylet [nieposp.] + Talizman Czaszki [nieposp.] | 7 | 14,29 | 10,43 | 38 |
| Przedmioty i umiejętności | Berserkerski sztylet [posp.] + Nieokiełznana furia | 7 | 21,14 | 2,57 | 36,57 |
| Przedmioty i umiejętności | Żelazny topór [posp.] + Berserkerski szał | 12 | 18 | 2,75 | 35,67 |
| Przedmioty i umiejętności | Tasak [nieposp.] + Berserkerski szał | 15 | 15,53 | 17,2 | 35,4 |
| Przedmioty i umiejętności | Berserkerski sztylet [rzadki] + Berserkerski szał | 25 | 17,24 | 19,12 | 35,36 |
| Pary efektów | Berserkerski szał + Szał bojowy | 25 | 17,24 | 19,12 | 35,36 |
| Pary efektów | Krwawy trans + Szał bojowy | 25 | 27 | 9,36 | 35,36 |
| Pary efektów | Nieokiełznana furia + Szał bojowy | 25 | 21,28 | 15,08 | 35,36 |
| Pary efektów | Ostatni szał + Szał bojowy | 25 | 16,24 | 20,12 | 35,36 |
| Zestawy wyposażenia | Berserkerski sztylet [nieposp.] + Żelazny topór [nieposp.] + Amulet z Kości [nieposp.] + Hood [nieposp.] + Skórzana zbroja [nieposp.] + Kamień szybkości [nieposp.] | 9 | 17,33 | 19,44 | 35,78 |
| Zestawy wyposażenia | Berserkerski sztylet [nieposp.] + Żelazny topór [nieposp.] + Tunika [nieposp.] + Amulet z Kości [nieposp.] + Hood [nieposp.] + Kamień szybkości [nieposp.] | 7 | 17,57 | 16 | 33,43 |
| Zestawy wyposażenia | Amulet krwi [nieposp.] + Hood [nieposp.] + Łuk [nieposp.] + Skórzana zbroja [nieposp.] + Kamień szybkości [nieposp.] | 6 | 16,67 | 15,67 | 31,5 |
| Zestawy wyposażenia | Amulet krwi [nieposp.] + Cierniowa Korona [nieposp.] + Łuk [nieposp.] + Skórzana zbroja [nieposp.] + Kamień szybkości [nieposp.] | 6 | 13,67 | 17,83 | 30,5 |
| Rzadko obserwowane zestawy | Berserkerski sztylet [nieposp.] + Żelazny topór [nieposp.] + Amulet z Kości [nieposp.] + Hood [nieposp.] + Skórzana zbroja [nieposp.] + Kamień szybkości [nieposp.] | 9 | 17,33 | 19,44 | 35,78 |
| Rzadko obserwowane zestawy | Berserkerski sztylet [nieposp.] + Żelazny topór [nieposp.] + Tunika [nieposp.] + Amulet z Kości [nieposp.] + Hood [nieposp.] + Kamień szybkości [nieposp.] | 7 | 17,57 | 16 | 33,43 |
| Rzadko obserwowane zestawy | Amulet krwi [nieposp.] + Hood [nieposp.] + Łuk [nieposp.] + Skórzana zbroja [nieposp.] + Kamień szybkości [nieposp.] | 6 | 16,67 | 15,67 | 31,5 |
| Zestawy o wysokiej rundzie | Berserkerski sztylet [nieposp.] + Żelazny topór [nieposp.] + Amulet z Kości [nieposp.] + Hood [nieposp.] + Skórzana zbroja [nieposp.] + Kamień szybkości [nieposp.] | 9 | 17,33 | 19,44 | 35,78 |
| Przedmioty związane z niższą rundą | Bone Armor | 18 | 5,28 | 5,72 | 28,22 |
| Przedmioty związane z niższą rundą | Łuk | 68 | 3,87 | 6,15 | 28,99 |
| Przedmioty związane z niższą rundą | Łuk | 69 | 10,12 | 19,93 | 29,04 |
| Przedmioty związane z niższą rundą | Katana | 29 | 8,31 | 20,28 | 29,21 |

### Anomalie

Brak zaobserwowanych anomalii.

Test zgodności pełnej gry na tej wersji porównał 36 rozgrywek. Brak rozbieżności.

## Wydajność

6,72 s, 642,66 rozgrywek/s, szczyt RSS 957,95 MiB.
