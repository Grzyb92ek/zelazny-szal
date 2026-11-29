# Żelazny Szał

Przeglądarkowy fantasy autobattler. Wersja bazowa: 1.0.16 z PlayDrop; migracja do osobnych plików bez zamierzonej zmiany rozgrywki.

Uruchamianie: otwórz index.html w przeglądarce lub użyj GitHub Pages (Settings → Pages → Deploy from a branch → main / root). Nie potrzeba npm ani budowania.

## Pliki

- index.html — struktura ekranów i kolejność skryptów.
- style.css — wygląd.
- js/items.js — katalog i ulepszanie przedmiotów.
- js/enemies.js — przeciwnicy i skalowanie.
- js/classes.js — klasy i pasywki.
- js/art.js — pikselowe SVG.
- js/state.js — stan i statystyki postaci.
- js/ranking.js — pseudonim, ekran startowy i ekran końca gry.
- js/global-ranking.js — ranking globalny i kolejka wysyłki wyników.
- js/shop.js — sklep, ekwipunek, mikstury.
- js/progression.js — doświadczenie i awans.
- js/combat.js — walka.
- js/ui.js — renderowanie ekranów.
- js/locations.js — dane lokacji, dostępne przejścia oraz wyświetlanie menu głównego, Miasta i Przygody.
- js/quests.js — tablica ogłoszeń, dziennik zadań i odbiór nagród.
- js/game.js — inicjalizacja i przechodzenie między rundami.

Skrypty klasyczne współdzielą zakres globalny. Nie zmieniaj kolejności ładowania bez sprawdzenia zależności.

PlayDrop: https://www.playdrop.ai/@grzyb92ek/iron-fury-autobattler

Zasady dalszego rozwoju: AGENTS.md. Testy: node tests/smoke.cjs, node tests/effects.cjs, node tests/global-ranking.mjs (Node.js, bez zależności).
