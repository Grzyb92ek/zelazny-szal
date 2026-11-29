# Simulation Studio – raport walk

## Metadane

- Stan **Zakończona**. Wersja gry **1.7.1**. Data 29 lis 2026, 17:47:13 CET.
- Kod `434467b0dfbd5b602e9713d7436d8caf17a6351a6edc34d79792cf7331cffa54` (baza Git `ee0176e446c9c1929b33fcc42331ad90f2ae417e`). Katalogi `2991b9a274a78f6ea3aecde271cd1115c17ceb6fa1d62d03da3fb0ac1a35f1c0`.
- Postać **Barbarzyńca / Berserk**, poziom 4, 230 EXP, 55 początkowego HP.
- Wyposażenie Lewa ręka – Berserkerski sztylet (Rzadki), Prawa ręka – Tarcza (Rzadki), Zbroja – Kolczuga (Rzadki), Hełm – Bone Helmet (Rzadki), Amulet – Amulet krwi (Rzadki), Talizman – Sakiewka (Rzadki).
- Umiejętności Żądza krwi, Krwawy trans, Brutalna siła, Pogarda dla bólu.
- Przeciwnik **Krokodyl**, kategoria 3, runda 20, po skalowaniu 310 HP i 27 obrażeń.
- Seed bazowy **12345**. Limit 2000 tur i 50 000 zdarzeń na walkę.
- Sprzęt 13th Gen Intel(R) Core(TM) i9-13900K, 32 wątków, 65 294,98 MiB RAM, Node.js v20.11.1.
- Zlecone walki 10 000. Workery 24.

## Wyniki pomiaru

- Zwycięstwa 6092 · Porażki 3908 · Jednoczesna śmierć 0 · Przekroczony limit tur 0 · Przekroczony limit zdarzeń 0 · Błędy silnika 0 · Nieprawidłowe statystyki 0 · Walki przerwane w trakcie 0 · Nierozstrzygnięte 0 · Nieuruchomione 0.
- Wygrane 60,92% z walk doprowadzonych do końca (jednoczesna śmierć jest w mianowniku).
- Tury: średnia 7,28, mediana 7, P05 7, P90 8, P95 8, P99 8.

| Pozostałe HP | Średnia | Minimum | Maksimum |
| --- | --- | --- | --- |
| Gracz | 11,29 | 0 | 64 |
| Przeciwnik | 12,7 | 0 | 43,75 |

| Zdarzenia bojowe | Gracz | Przeciwnik |
| --- | --- | --- |
| Próby ataku | 133 425 | 68 056 |
| Pominięte ataki | 19 631 | 0 |
| Trafienia | 113 794 | 68 056 |
| Trafienia krytyczne | 7218 | 0 |
| Własne uniki | 0 | 0 |
| Dodatkowe ataki wbudowane | 0 | 0 |
| Dodatkowe ataki z efektów | 0 | 0 |
| Kontrataki po otrzymaniu obrażeń | 9408 | 0 |
| Otrzymane ogłuszenia | 19 777 | 0 |
| Ataki ignorujące pancerz | 0 | 0 |
| Obrażenia zadane | 2 972 980 | 908 005,5 |
| Obrażenia zatrzymane przez pancerz celu | 0 | 782 935 |
| Obrażenia odzyskane dzięki przebiciu | 0 | 0 |
| Suma efektywnego pancerza celu na trafienie | 0 | 918 756 |
| Suma punktów przebicia na trafienie | 227 588 | 0 |
| Przywrócone HP | 470 921 | 0 |
| Odbite obrażenia | 457 125 | 0 |

### Efekty i źródła

| Strona | Źródło | Efekt | Aktywacje | Wykonane próby ataku | Warstwy i warunki | Zmierzony wkład |
| --- | --- | --- | --- | --- | --- | --- |
| Przeciwnik | Przeciwnik: Krokodyl | Ogłuszenie | 19 777 | 0 | — | — |
| Gracz | Przedmiot: Bone Helmet | Moc umarłych | 6092 | 0 | — | Δ maks. HP 18 276 |
| Gracz | Przedmiot: Kolczuga | Żelazne ciernie | 68 056 | 0 | — | Δ wartość odbicia 459 378 |
| Gracz | Przedmiot: Sakiewka | Chciwość | 1175 | 0 | — | Δ mnożnik nagrody 1175 |
| Gracz | Przedmiot: Berserkerski sztylet | Szał bojowy | 7218 | 0 | dodano 5113, koniec walki 5113, skumulowano 2105 | Szybkość (dodano) 511,3, Szybkość (koniec walki) 721,8, Szybkość (skumulowano) 210,5 |
| Gracz | Przedmiot: Tarcza | Kontratak | 9553 | 9408 | — | — |
| Gracz | Umiejętność: Krwawy trans | Krwawy trans | 7218 | 0 | — | Δ HP 36 090 |
| Gracz | Umiejętność: Pogarda dla bólu | Pogarda dla bólu | 64 148 | 0 | dodano 10 000, koniec walki 10 000, skumulowano 54 148 | Obrażenia (dodano) 10 000, Obrażenia (koniec walki) 64 148, Obrażenia (skumulowano) 54 148 |

### Nagrody i trwałe efekty

- Złoto 167 141.
- Złoto z sakiewki (przed mnożnikiem) 24 368.
- EXP 304 600.
- Trwały przyrost maks. HP 18 276.
- Zdobyte poziomy 6092.
- Zdobyte punkty umiejętności 6092.
- Trwałe warstwy statystyk 0.

## Anomalie

- Brak anomalii zaobserwowanych w tej serii.
- Test `fight()` i trybu headless porównał 372 walk. Rozbieżności: 0.
- Szczegółowy ślad walki #17, seed `12361`; pominięte wpisy 0.

## Wydajność

- Obliczenia i agregacja 0,78 s. Z uruchomieniem puli 0,83 s.
- 12 798,22 walk/s i 232 735,68 ataków/s. Rozliczono 181 850 ataków i 2 209 373 zdarzeń budżetu.
- RSS procesu 1368,91 MiB w szczycie, 299,28 MiB na początku pomiaru.

Długość, końcowe HP i nagrody obejmują walki doprowadzone do końca. Zdarzenia bojowe obejmują też częściowe przebiegi z limitów i zatrzymania. Wkład efektów pokazuje bezpośrednie zmiany HP, parametrów i warstw. Wpływ pancerza i przebicia obliczono dla tego samego trafienia z uwzględnieniem limitu HP celu.
