# Żelazny Szał — instrukcje dla Claude Code

@AGENTS.md

Wspólne zasady są w AGENTS.md (importowanym wyżej). Tu tylko instrukcje specyficzne dla Claude Code.

## Grafiki przez Codex CLI

Zamawiaj wyłącznie przez [`tools/codex-imagegen.ps1`](tools/codex-imagegen.ps1) (logowanie kontem ChatGPT, nigdy płatne API):

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools\codex-imagegen.ps1 -Category items -Name nazwa_pliku -Subject "opis po angielsku"
```

- `-Category`: `items` → `assets/items/` (64×64, pixel art), `subclasses` → `assets/subclasses/`, `enemies` → `assets/enemies/`, `characters` → `assets/`, `backgrounds` → `assets/backgrounds/` (szeroka, nieprzezroczysta; `-Size` = szerokość), `ui` → `assets/ui/` (`-Size` = dłuższy bok).
- `-Name`: PNG (małe litery, cyfry, `_`); nadpisanie tylko z `-Force`. Opcje: `-Size` (0 = oryginał), `-Style pixel|painterly`, `-Opaque`, `-Model`.
- Codex pracuje w pustym folderze tymczasowym bez dostępu do kodu. W `assets` ląduje pomniejszona kopia z przezroczystością, oryginał zostaje w folderze tymczasowym (ścieżka w wyniku).
- Po wygenerowaniu porównaj grafikę z istniejącymi (ciemna karta, skala sklepu).
- Przypisanie grafiki wykonuj przez GDS CLI i tylko na zgodę użytkownika; wygenerowanie jej nie jest zgodą. Gdy CLI nie obsługuje operacji lub GDS jest niedostępny, zgłoś to.
- Nie ustawiaj `OPENAI_API_KEY`. Jeśli Codex nie generuje obrazów, zgłoś to i nie szukaj płatnej alternatywy.
