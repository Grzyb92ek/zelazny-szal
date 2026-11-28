# Żelazny Szał — instrukcje dla Claude Code

Obowiązują wszystkie zasady z [AGENTS.md](AGENTS.md). Reguły gry opisuje [GAME_DESIGN.md](GAME_DESIGN.md), a wymagania graficzne [ART_STYLE.md](ART_STYLE.md).

@AGENTS.md

## Podział pracy z Codex CLI

- Claude Code odpowiada za programowanie: kod, dane, testy i dokumentację.
- Codex CLI odpowiada wyłącznie za generowanie grafik. Wywołuj go tylko przez procedurę [`tools/codex-imagegen.ps1`](tools/codex-imagegen.ps1), która korzysta z logowania kontem ChatGPT i nigdy z płatnego API.
- Nie ustawiaj `OPENAI_API_KEY` ani nie konfiguruj płatnego API. Jeśli Codex zgłosi brak generowania obrazów, zgłoś to użytkownikowi i nie szukaj płatnej alternatywy.

### Jak wygenerować grafikę

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools\codex-imagegen.ps1 -Category items -Name nazwa_pliku -Subject "opis przedmiotu po angielsku"
```

- `-Category`: `items` → `assets/items/` (64 × 64, pixel art), `subclasses` → `assets/subclasses/`, `enemies` → `assets/enemies/`, `characters` → `assets/`.
- `-Name`: nazwa pliku PNG (małe litery, cyfry, `_`). Istniejący plik zostaje nadpisany tylko z `-Force`.
- Opcjonalnie: `-Size` (0 = rozmiar oryginalny), `-Style pixel|painterly`, `-Model`.
- Codex pracuje w pustym folderze tymczasowym i nie ma dostępu do kodu gry. Skrypt zapisuje pomniejszoną kopię z przezroczystością w assets, a oryginał zostawia w folderze tymczasowym (ścieżka w wyniku).
- Po wygenerowaniu obejrzyj grafikę obok istniejących (ciemna karta, skala sklepu). Podpięcie grafiki do przedmiotu (`image` w `js/items.js`) to zmiana kodu — wykonuj ją tylko na polecenie użytkownika.
