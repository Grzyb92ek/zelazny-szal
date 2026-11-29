# Simulation Studio – benchmark pełnych rozgrywek

## Metadane

- Stan **Zakończona**. Wersja gry **1.7.1**. Data 29 lis 2026, 18:21:35 CET.
- Kod `dc05fc88a60312f0cc13f33d464aeb8dbb5f0b7a20f7188c8cde0cde9c4c412f` (baza Git `ee0176e446c9c1929b33fcc42331ad90f2ae417e`). Katalogi `2991b9a274a78f6ea3aecde271cd1115c17ceb6fa1d62d03da3fb0ac1a35f1c0`.
- Postać **Barbarzyńca / Berserk**, strategia Zbalansowana, limit 40 rund.
- Seed bazowy **12345**. Limit 2000 tur i 50 000 zdarzeń na walkę.
- Sprzęt 13th Gen Intel(R) Core(TM) i9-13900K, 32 wątków, 65 294,98 MiB RAM, Node.js v20.11.1.
- 500 rozgrywek na pomiar, 3 pomiary, rozgrzewka 5 rozgrywek na worker.

## Wyniki pomiaru

| Workery | Mediana s | Rozgrywki/s | Ataki/s | Względem 1 | Szczyt RSS | Błędy | Przerwane | Różnice agregatów |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 6,42 | 77,89 | 13 678,48 | 1 | 151,49 MiB | 0 | 0 | 0 |
| 4 | 1,77 | 281,96 | 49 514,27 | 3,62 | 346,59 MiB | 0 | 0 | 0 |
| 8 | 1,03 | 486,13 | 85 367,03 | 6,24 | 568,04 MiB | 0 | 0 | 0 |
| 16 | 0,82 | 606,11 | 106 437,03 | 7,78 | 1035,23 MiB | 0 | 0 | 0 |
| 20 | 0,77 | 652,42 | 114 569,15 | 8,38 | 1230,14 MiB | 0 | 0 | 0 |
| 24 | 0,74 | 677,55 | 118 981,2 | 8,7 | 1380,8 MiB | 0 | 0 | 0 |
| 28 | 0,73 | 685,42 | 120 363,95 | 8,8 | 1539,86 MiB | 0 | 0 | 0 |
| 32 | 0,73 | 687,29 | 120 692,94 | 8,82 | 1719,11 MiB | 0 | 0 | 0 |

Najkrótsza zmierzona mediana: **32 workerów**.


Pomiar obejmuje walki, komunikację z pulą i agregację. RSS mierzy cały proces Node.js wraz z workerami. Pomiary używają tych samych seedów.

## Zgodność

Test `fight()` i trybu headless porównał 372 walk. Rozbieżności: 0.
