# Simulation Studio – benchmark

## Metadane

- Stan **Zakończona**. Wersja gry **1.7.1**. Data 29 lis 2026, 17:45:11 CET.
- Kod `434467b0dfbd5b602e9713d7436d8caf17a6351a6edc34d79792cf7331cffa54` (baza Git `ee0176e446c9c1929b33fcc42331ad90f2ae417e`). Katalogi `2991b9a274a78f6ea3aecde271cd1115c17ceb6fa1d62d03da3fb0ac1a35f1c0`.
- Postać **Barbarzyńca / Berserk**, poziom 4, 230 EXP, 55 początkowego HP.
- Wyposażenie Lewa ręka – Berserkerski sztylet (Rzadki), Prawa ręka – Tarcza (Rzadki), Zbroja – Kolczuga (Rzadki), Hełm – Bone Helmet (Rzadki), Amulet – Amulet krwi (Rzadki), Talizman – Sakiewka (Rzadki).
- Umiejętności Żądza krwi, Krwawy trans, Brutalna siła, Pogarda dla bólu.
- Przeciwnik **Krokodyl**, kategoria 3, runda 20, po skalowaniu 310 HP i 27 obrażeń.
- Seed bazowy **12345**. Limit 2000 tur i 50 000 zdarzeń na walkę.
- Sprzęt 13th Gen Intel(R) Core(TM) i9-13900K, 32 wątków, 65 294,98 MiB RAM, Node.js v20.11.1.
- 30 000 walk na pomiar, 3 pomiary, rozgrzewka 128 walk na worker.

## Wyniki pomiaru

| Workery | Mediana s | Walki/s | Ataki/s | Względem 1 | Szczyt RSS | Błędy | Przerwane | Różnice agregatów |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 16,11 | 1862,53 | 33 875,23 | 1 | 139,03 MiB | 0 | 0 | 0 |
| 4 | 4,27 | 7025,28 | 127 774,1 | 3,77 | 364,94 MiB | 0 | 0 | 0 |
| 8 | 2,29 | 13 112,66 | 238 489,94 | 7,04 | 688,57 MiB | 0 | 0 | 0 |
| 16 | 1,63 | 18 380,12 | 334 293,25 | 9,87 | 1191,68 MiB | 0 | 0 | 0 |
| 20 | 1,59 | 18 871,09 | 343 223,07 | 10,13 | 1492,07 MiB | 0 | 0 | 0 |
| 24 | 1,57 | 19 126,26 | 347 863,89 | 10,27 | 1792,58 MiB | 0 | 0 | 0 |
| 28 | 1,7 | 17 686,53 | 321 678,5 | 9,5 | 2153,09 MiB | 0 | 0 | 0 |
| 32 | 1,71 | 17 564,26 | 319 454,62 | 9,43 | 2509,53 MiB | 0 | 0 | 0 |

Najkrótsza zmierzona mediana: **24 workerów**.


Pomiar obejmuje walki, komunikację z pulą i agregację. RSS mierzy cały proces Node.js wraz z workerami. Pomiary używają tych samych seedów.

## Zgodność

Test `fight()` i trybu headless porównał 372 walk. Rozbieżności: 0.
