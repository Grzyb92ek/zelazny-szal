# Żelazny Szał — instrukcje dla Claude Code

@AGENTS.md

Ten plik zawiera tylko instrukcje specyficzne dla Claude Code. Wspólne zasady są w [AGENTS.md](AGENTS.md), który jest importowany powyżej.

## Rola Claude Code

- Programujesz kod, dane, testy i dokumentację. Grafiki zamawiasz wyłącznie u Codex CLI przez poniższą procedurę.

## Generowanie grafik przez Codex CLI

Skrypt [`tools/codex-imagegen.ps1`](tools/codex-imagegen.ps1) korzysta z logowania kontem ChatGPT. Nigdy nie używa płatnego API.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools\codex-imagegen.ps1 -Category items -Name nazwa_pliku -Subject "opis przedmiotu po angielsku"
```

- `-Category`: `items` → `assets/items/` (64 × 64, pixel art), `subclasses` → `assets/subclasses/`, `enemies` → `assets/enemies/`, `characters` → `assets/`, `backgrounds` → `assets/backgrounds/` (szeroka, nieprzezroczysta scena; `-Size` oznacza szerokość).
- `-Name`: nazwa pliku PNG (małe litery, cyfry, `_`). Istniejący plik zostaje nadpisany tylko z `-Force`.
- Opcjonalnie: `-Size` (0 = rozmiar oryginalny), `-Style pixel|painterly`, `-Model`.
- Codex pracuje w pustym folderze tymczasowym bez dostępu do kodu gry. Skrypt zapisuje pomniejszoną kopię z przezroczystością w assets, a oryginał zostaje w folderze tymczasowym (ścieżka jest w wyniku).
- Po wygenerowaniu obejrzyj grafikę obok istniejących (ciemna karta, skala sklepu).
- Podpięcie grafiki do przedmiotu (`image` w `js/items.js`) to zmiana kodu. Wykonuj ją tylko na polecenie użytkownika.
- Nie ustawiaj `OPENAI_API_KEY` ani nie konfiguruj płatnego API. Jeśli Codex zgłosi brak generowania obrazów, zgłoś to użytkownikowi i nie szukaj płatnej alternatywy.
