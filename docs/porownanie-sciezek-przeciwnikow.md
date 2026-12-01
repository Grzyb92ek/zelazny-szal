# Porównanie rozgrywek przed i po ścieżkach przeciwników

Techniczna notatka z testu, który towarzyszył wdrożeniu ścieżek, klasyfikacji i rzadkości przeciwników (wersja robocza po 1.8.1). Każdy wiersz to 100 pełnych rozgrywek tej strategii (Barbarzyńca · Berserk, limit 40 rund, profil `economical`) na tych samych seedach (bazowy 12345, seed rozgrywki `i` = bazowy + i − 1). Raporty pochodzą z Simulation Studio (`campaign`), a porównania z poleceniem `sim` GDS CLI. Seedy są wspólne, ale pula ścieżek zużywa dodatkowe losowania, więc przebiegi po zmianie nie są identyczne z poprzednimi i różnice rzędu ±1 rundy leżą w granicach błędu (odchylenie standardowe średniej rundy na strategię wynosi ok. 0,8).

## Przed zmianą (kod i dane sprzed ścieżek)

| Strategia | Śr. runda | Mediana | P10 | P90 | Śr. poziom | Śr. punkty | Złoto z walki na spotkanie |
|---|---|---|---|---|---|---|---|
| Zbalansowana | 23.23 | 24 | 14 | 33 | 5.91 | 2590 | 13.93 |
| Ofensywna | 15.63 | 15 | 6 | 24 | 4.66 | 1737 | 14.06 |
| Defensywna | 27.60 | 27 | 18 | 39 | 6.53 | 3068 | 14.55 |
| Berserker | 21.64 | 22 | 14 | 29 | 5.65 | 2418 | 13.13 |
| Ekonomiczna | 19.45 | 21 | 9 | 27 | 5.27 | 2174 | 23.32 |
| Wampir | 26.95 | 27 | 16 | 37 | 6.48 | 3006 | 14.78 |

## Po zmianie, domyślny wybór (pierwsza opcja puli)

| Strategia | Śr. runda | Mediana | P10 | P90 | Śr. poziom | Śr. punkty | Złoto z walki na spotkanie |
|---|---|---|---|---|---|---|---|
| Zbalansowana | 23.13 | 24 | 14 | 33 | 6.05 | 2588 | 14.43 |
| Ofensywna | 16.94 | 15 | 9 | 27 | 4.94 | 1889 | 15.40 |
| Defensywna | 26.31 | 25.5 | 18 | 35 | 6.57 | 2939 | 14.74 |
| Berserker | 22.20 | 21 | 15 | 30 | 5.92 | 2490 | 14.04 |
| Ekonomiczna | 19.20 | 20 | 9 | 27 | 5.35 | 2154 | 24.15 |
| Wampir | 26.29 | 27 | 18 | 34 | 6.58 | 2944 | 15.50 |

## Po zmianie: 1 ścieżka i tylko zwykli (kontrola zgodności z poprzednią grą)

| Strategia | Śr. runda | Mediana | P10 | P90 | Śr. poziom | Śr. punkty | Złoto z walki na spotkanie |
|---|---|---|---|---|---|---|---|
| Zbalansowana | 24.28 | 25 | 15 | 32 | 6.11 | 2711 | 13.81 |
| Ofensywna | 16.01 | 15 | 8 | 25 | 4.61 | 1773 | 14.40 |
| Defensywna | 27.19 | 27 | 16 | 38 | 6.47 | 3022 | 14.46 |
| Berserker | 21.50 | 21 | 15 | 28 | 5.69 | 2409 | 13.12 |
| Ekonomiczna | 18.80 | 19.5 | 9 | 27 | 5.19 | 2105 | 23.09 |
| Wampir | 26.14 | 27 | 15 | 35 | 6.31 | 2912 | 14.49 |

## Po zmianie: 3 ścieżki i tylko zwykli (sama struktura puli)

| Strategia | Śr. runda | Mediana | P10 | P90 | Śr. poziom | Śr. punkty | Złoto z walki na spotkanie |
|---|---|---|---|---|---|---|---|
| Zbalansowana | 24.33 | 26.5 | 15 | 33 | 6.09 | 2713 | 13.82 |
| Ofensywna | 17.05 | 16 | 8 | 27 | 4.90 | 1898 | 15.16 |
| Defensywna | 27.84 | 28.5 | 18 | 36 | 6.64 | 3097 | 14.40 |
| Berserker | 21.54 | 21 | 15 | 29 | 5.68 | 2411 | 12.84 |
| Ekonomiczna | 18.69 | 19 | 9 | 27 | 5.16 | 2093 | 23.45 |
| Wampir | 27.19 | 27 | 18 | 37 | 6.52 | 3026 | 14.63 |

## Średnia ze wszystkich sześciu strategii

| Wariant | Śr. runda | Śr. poziom | Złoto z walki na spotkanie |
|---|---|---|---|
| Przed zmianą (kod i dane sprzed ścieżek) | 22.42 | 5.75 | 15.63 |
| Po zmianie, domyślny wybór (pierwsza opcja puli) | 22.34 | 5.90 | 16.38 |
| Po zmianie: 1 ścieżka i tylko zwykli (kontrola zgodności z poprzednią grą) | 22.32 | 5.73 | 15.56 |
| Po zmianie: 3 ścieżki i tylko zwykli (sama struktura puli) | 22.77 | 5.83 | 15.72 |

## Rzadkości w rozgrywkach po zmianie (sześć strategii, domyślny wybór)

| Ranga | Pokazane w puli | Wybrane | Starcia | Odsetek porażek | Śr. złoto | Śr. EXP |
|---|---|---|---|---|---|---|
| zwykły | 27 297 | 10 577 | 10 683 | 4,02% | 15,47 | 49,9 |
| niepospolity | 6 411 | 2 146 | 2 183 | 5,50% | 18,45 | 61,7 |
| rzadki | 1 599 | 532 | 541 | 9,24% | 20,25 | 71,0 |

Pule miały 2 opcje w 4 458 rundach i 3 opcje w 8 797 rundach (kategorie 1 i 2 mają po dwóch przeciwników, więc zwykle dają dwie opcje; kategoria 3 od poziomu 3 ma czterech). Udział pokazanych rzadkości (77% / 18% / 4%) jest nieco przesunięty względem rzutów 80/16/4, bo miejsce bez wolnego zwykłego przeciwnika zostaje puste, a rzadkość nie jest wymuszana. Starcia z rodzajami: bestie 7 914 (5,6% porażek), ludzie 2 190 (2,1%), humanoidy 3 151 (1,4%), monstra 152 (42,1%, Ropucha Pucha jako dodatkowe starcie).

## Wpływ wyboru ścieżek (100 rozgrywek na wiersz)

Parametry strategii: **ostrożny** `pathRisk 5, pathFit 1`, **łowca** `pathReward 5, pathRarity 3`, **unikaj** `pathRarity −10`. Wiersze „domyślnie” to strategie bez preferencji (pierwsza opcja puli) z drugiej tabeli.

| Preset | Wybór | Śr. runda | Mediana | P10 | P90 | Śr. poziom | Złoto z walki na spotkanie |
|---|---|---|---|---|---|---|---|
| Zbalansowana | domyślnie | 23.13 | 24 | 14 | 33 | 6.05 | 14.43 |
| Zbalansowana | ostrożny | 26.66 | 27 | 17 | 35 | 6.54 | 15.11 |
| Zbalansowana | łowca | 23.06 | 24 | 14 | 30 | 6.40 | 15.41 |
| Zbalansowana | unikaj | 24.14 | 24 | 15 | 33 | 6.06 | 13.90 |
| Ofensywna | domyślnie | 16.94 | 15 | 9 | 27 | 4.94 | 15.40 |
| Ofensywna | ostrożny | 17.89 | 17.5 | 9 | 27 | 5.06 | 15.22 |
| Ofensywna | łowca | 16.68 | 16.5 | 6 | 26 | 5.14 | 16.69 |
| Ofensywna | unikaj | 16.34 | 16 | 9 | 25 | 4.76 | 14.28 |
| Defensywna | domyślnie | 26.31 | 25.5 | 18 | 35 | 6.57 | 14.74 |
| Defensywna | ostrożny | 29.12 | 30 | 19 | 40 | 6.88 | 15.48 |
| Defensywna | łowca | 26.86 | 27 | 16 | 37 | 6.93 | 16.59 |
| Defensywna | unikaj | 27.30 | 27 | 21 | 36 | 6.59 | 14.15 |
| Berserker | domyślnie | 22.20 | 21 | 15 | 30 | 5.92 | 14.04 |
| Berserker | ostrożny | 23.47 | 23 | 17 | 31 | 6.00 | 13.99 |
| Berserker | łowca | 21.36 | 21 | 12 | 29 | 6.04 | 14.87 |
| Berserker | unikaj | 21.44 | 22 | 15 | 27 | 5.67 | 12.95 |

## Wnioski

- **Zgodność z poprzednią grą.** Jedna ścieżka i same zwykłe warianty dają wyniki statystycznie takie jak przed zmianą (średnia runda 22,32 wobec 22,42, poziom 5,73 wobec 5,75, złoto 15,56 wobec 15,63).
- **Sama pula ścieżek** (3 opcje, zwykli, bez preferencji) nie pogarsza przeżywalności (średnia runda 22,77).
- **Pełna zmiana z domyślnym wyborem** (pierwsza opcja puli, czyli bez świadomego wyboru) zostawia przeżywalność bez zmian (średnia runda 22,34 wobec 22,42, w granicach błędu) i podnosi złoto z walki o ok. 5% (16,38 wobec 15,63), a poziom o 0,15. To zgodne z średnim mnożnikiem nagród 1,06 (0,80 × 1 + 0,16 × 1,25 + 0,04 × 1,5). Ekonomia, kupowane przedmioty i tempo rozwoju zmieniają się więc tylko przez nagrody.
- **Rzadkość kosztuje przeżywalność:** odsetek porażek rośnie z 4,0% (zwykły) przez 5,5% (niepospolity) do 9,2% (rzadki), a nagroda wzrasta o ok. 19% i 31% w złocie oraz 24% i 42% w EXP względem zwykłego (mnożniki ×1,25 i ×1,5 na podstawie, więc różnice zależą też od rundy i premii gracza).
- **Świadomy wybór ścieżki ma realny wpływ.** Wariant „ostrożny” wydłuża rozgrywkę (Zbalansowana +3,5 rundy, Defensywna +2,8, Berserker +1,3, Ofensywna +0,9). Wariant „łowca” zwiększa złoto z walki o 6–13% (Zbalansowana +6,8%, Ofensywna +8,4%, Defensywna +12,6%, Berserker +5,9%) przy porównywalnym przeżyciu i wyższym poziomie. „Unikaj” obniża złoto o 4–8%. Strategie bez parametrów ścieżek zachowują dotychczasowe zachowanie (pierwsza opcja).
- **Zakres testu.** Jedna klasa i podklasa (Barbarzyńca · Berserk), sześć strategii, 100 rozgrywek na wiersz, limit 40 rund. Nie badano balansu liczbowych wartości premii ani mnożników; test nie zmienia pozostałego balansu gry. Wynik przed zmianą pochodzi z tego samego drzewa roboczego bezpośrednio przed zmianami kodu.

## Odtworzenie

```powershell
node tools/simulation-studio/cli.cjs campaign --count 100 --seed 12345 --profile economical --strategies balanced,offensive,defensive,berserker,economy,vampire --max-rounds 40 --json
node tools/game-designer/cli.cjs sim --file zmiany.json -- campaign --count 100 --seed 12345 --profile economical --strategies balanced,offensive,defensive,berserker,economy,vampire --max-rounds 40
```

`zmiany.json` z poleceniem `sim` ustawia `enemy-settings` `pathCount` na 1 oraz `enemy-ranks` `chance` na 100/0/0 (wariant „1 ścieżka i tylko zwykli”) albo tylko szanse rang (wariant „3 ścieżki i tylko zwykli”). Strategie wyboru ścieżek podaje się przez `--strategies-file` (pola `params.pathRisk`, `pathFit`, `pathRarity`, `pathReward`).
