# Blok — porównanie przed i po zmianach

Pomiar lokalny z 29.11.2026, wykonany w Simulation Studio. Konfiguracja bazowa to kopia kodu i katalogów sprzed wprowadzenia bloku, uruchomiona tym samym CLI na identycznych seedach. To obserwacje do dalszych porównań, a nie ocena balansu.

## Pełne rozgrywki

Seed 777, 300 rozgrywek na strategię, limit 40 rund. Strategia Obrońca powstała razem z blokiem, więc ma wyłącznie wynik po zmianach. Część różnic wynika z tego, że autonomiczni gracze wyceniają teraz szansę i siłę bloku przy zakupach.

| Strategia | Śr. runda przed | Śr. runda po | Mediana przed | Mediana po | P10 przed | P10 po | Limit 40 przed | Limit 40 po | Bloki / próby po | Zatrzymane blokiem po |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Zbalansowana | 22,13 | 23,17 | 24 | 24 | 9 | 9 | 0 | 1 | 1426 / 9786 | 9185,83 |
| Ofensywna | 16,83 | 17,36 | 15 | 18 | 6 | 6 | 0 | 0 | 357 / 3009 | 2010,5 |
| Defensywna | 21,35 | 23,73 | 24 | 26 | 9 | 9 | 0 | 2 | 3773 / 18606 | 23 078 |
| Berserker | 22,23 | 22,9 | 24 | 24 | 14 | 15 | 1 | 1 | 447 / 4593 | 3051,2 |
| Wampir | 24,6 | 25,37 | 24 | 27 | 12 | 12 | 6 | 7 | 1552 / 11881 | 11 222,27 |
| Ciernie | 21,68 | 23,31 | 24 | 26,5 | 9 | 9 | 0 | 0 | 3603 / 18622 | 20 312,8 |
| Kolekcjoner | 36,7 | 37 | 39 | 39 | 30 | 30 | 138 | 146 | 2641 / 14910 | 22 705,82 |
| Obrońca | — | 33,99 | — | 36 | — | 30 | — | 32 | 14874 / 46365 | 89 236,92 |

Rzadkie efekty Żelazna garda i Riposta aktywowały się głównie u Kolekcjonera (Żelazna garda 458 walk, Riposta 282 aktywacje i 282 wykorzystania premii), bo zwykłe strategie rzadko składają rzadki przedmiot. Najlepsze buildy Obrońcy łączą Tarczę, Kolczugę, Steel Helmet i Kamień szybkości, ze średnią osiągniętą rundą 36–38.

## Pojedyncze walki: buildy pancerne, cierniowe, szybkościowe i hybrydy

Barbarzyńca / Berserk na poziomie 4, z umiejętnościami Żądza krwi, Krwawy trans, Brutalna siła i Pogarda dla bólu. Wszystkie przedmioty rzadkie, pełne HP, seed 4242, 2000 walk na scenariusz. Kolumny „Otrzymane” i „Odbite” to suma ze wszystkich walk.

| Build | Wyposażenie |
|---|---|
| Pancerny | Miecz, Tarcza, Kolczuga, Steel Helmet, Amulet regeneracji, Szczęśliwa kość |
| Cierniowy | Tarcza, Żelazny topór, Kolczasta Zbroja, Cierniowa Korona, Amulet z Kości, Sakiewka |
| Szybkościowy | 2 × Berserkerski sztylet, Skórzana zbroja, Hood, Amulet szału, Kamień szybkości |
| Pancerz + ciernie | Miecz, Tarcza, Kolczasta Zbroja, Steel Helmet, Amulet z Kości, Szczęśliwa kość |
| Szybkość + blok | Miecz, Berserkerski sztylet, Kolczuga, Hood, Amulet szału, Kamień szybkości |
| Ciernie + szybkość | Berserkerski sztylet, Tarcza, Kolczasta Zbroja, Cierniowa Korona, Amulet z Kości, Kamień szybkości |

### Runda 40

| Build | Przeciwnik | Wygrane przed | Wygrane po | Śr. HP przed | Śr. HP po | Otrzymane przed | Otrzymane po | Bloki / próby | Zatrzymane blokiem | Odbite przed | Odbite po |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Pancerny | bull | 0,2% | 57,9% | 0 | 21,7 | 441 739,3 | 450 291,6 | 16567 / 29543 | 245 371,4 | 191 678,5 | 0 |
| Pancerny | crocodile | 0% | 14,7% | 0 | 5,1 | 427 027 | 456 026,6 | 17409 / 30752 | 245 743,1 | 187 036,8 | 0 |
| Cierniowy | bull | 0% | 0,3% | 0 | 0 | 251 710 | 260 459 | 3114 / 10192 | 43 303 | 161 456 | 264 342,5 |
| Cierniowy | crocodile | 0% | 0% | 0 | 0 | 247 036 | 255 391 | 3028 / 10047 | 41 666,5 | 160 308 | 258 829 |
| Szybkościowy | bull | 90,9% | 90,9% | 51,6 | 51,6 | 254 100 | 254 100 | 0 / 0 | 0 | 0 | 0 |
| Szybkościowy | crocodile | 83,9% | 83,9% | 42,9 | 42,9 | 269 764 | 269 764 | 0 / 0 | 0 | 0 | 0 |
| Pancerz + ciernie | bull | 0,2% | 59,7% | 0 | 17,2 | 381 058,5 | 368 223,9 | 7479 / 19901 | 114 790,3 | 133 320 | 246 622,5 |
| Pancerz + ciernie | crocodile | 0% | 34,7% | 0 | 8,9 | 364 164 | 373 992,3 | 7716 / 20658 | 114 260,8 | 123 328 | 257 782,5 |
| Szybkość + blok | bull | 86,1% | 88,4% | 33,3 | 27,6 | 261 553 | 285 328,5 | 1729 / 8231 | 33 385,5 | 20 057,5 | 0 |
| Szybkość + blok | crocodile | 28,9% | 61,1% | 6,1 | 20,8 | 299 865 | 287 516 | 1772 / 8400 | 33 114,5 | 23 592 | 0 |
| Ciernie + szybkość | bull | 0,4% | 45,6% | 0,1 | 12 | 297 438 | 290 301,5 | 3135 / 10772 | 47 315 | 210 274 | 268 400,5 |
| Ciernie + szybkość | crocodile | 0,1% | 44,2% | 0 | 11,9 | 293 224 | 285 120,5 | 3094 / 10627 | 46 457,5 | 210 257,5 | 266 887 |

### Runda 20

| Build | Przeciwnik | Wygrane przed | Wygrane po | Śr. HP przed | Śr. HP po | Otrzymane przed | Otrzymane po | Bloki / próby | Zatrzymane blokiem | Odbite przed | Odbite po |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Pancerny | bull | 100% | 100% | 87,1 | 105,9 | 154 098 | 126 374,3 | 10071 / 18595 | 68 723,2 | 120 785 | 0 |
| Pancerny | crocodile | 100% | 100% | 78,4 | 95 | 167 944 | 144 990,9 | 11751 / 21553 | 79 625,6 | 136 965,8 | 0 |
| Cierniowy | bull | 100% | 100% | 61,2 | 73,5 | 151 978 | 126 398,5 | 3081 / 10206 | 22 485,5 | 133 187,5 | 146 776 |
| Cierniowy | crocodile | 100% | 100% | 54 | 67,4 | 163 402 | 135 988,5 | 3345 / 11023 | 24 333,5 | 165 032 | 170 064,5 |
| Szybkościowy | bull | 100% | 100% | 114,7 | 114,7 | 86 736 | 86 736 | 0 / 0 | 0 | 0 | 0 |
| Szybkościowy | crocodile | 100% | 100% | 114,7 | 114,7 | 86 736 | 86 736 | 0 / 0 | 0 | 0 | 0 |
| Pancerz + ciernie | bull | 100% | 100% | 79,7 | 96,8 | 144 394 | 109 978,2 | 4814 / 12777 | 35 679,8 | 101 262,3 | 140 877 |
| Pancerz + ciernie | crocodile | 100% | 100% | 73,2 | 91 | 154 535 | 117 908,2 | 5208 / 13822 | 38 225,9 | 113 989,3 | 157 970,5 |
| Szybkość + blok | bull | 100% | 100% | 103,6 | 105,7 | 84 000 | 85 459,5 | 973 / 4556 | 10 216,5 | 12 000 | 0 |
| Szybkość + blok | crocodile | 100% | 100% | 103,6 | 105,7 | 84 000 | 85 459,5 | 973 / 4556 | 10 216,5 | 12 000 | 0 |
| Ciernie + szybkość | bull | 100% | 100% | 88,9 | 96,9 | 112 526 | 93 844,5 | 2129 / 7401 | 15 769,5 | 85 124,5 | 98 696 |
| Ciernie + szybkość | crocodile | 100% | 100% | 86,5 | 94,7 | 114 458 | 96 098,5 | 2201 / 7598 | 16 273,5 | 86 884,5 | 101 472,5 |

## Wnioski z pomiaru

- Build szybkościowy bez premii bloku daje identyczne wyniki przed i po zmianach. Przy szansie 0% gra nie losuje bloku, więc sekwencja losowań i dotychczasowe walki się nie zmieniają.
- Buildy pancerne i hybrydy z Tarczą zyskują najwięcej. Na rundzie 40 Pancerny wygrywa z Bykiem w 57,9% walk zamiast 0,2%, a Pancerz + ciernie w 59,7%. Utrata Żelaznych cierni zeruje odbicie buildu pancernego, ale blok z nawiązką to rekompensuje.
- Rozrywające kolce (+2 zamiast +1) zwiększają odbicie czystego buildu cierniowego o 3–64% zależnie od scenariusza. Czysty build cierniowy nadal przegrywa na rundzie 40.
- W buildzie Szybkość + blok Kolczuga traci Żelazne ciernie. Przeciw Bykowi to wydłuża walkę i zwiększa otrzymane obrażenia, mimo bloków.
