<!-- PLAN-REVIEW-REPORT -->
# Plan Review: Punkt /webhook za flagą części Implementation Plan

- **Plan**: context/changes/webhook-treningow/plan.md
- **Mode**: Deep
- **Date**: 2026-12-12
- **Verdict**: REVISE
- **Findings**: 0 critical, 2 warnings, 2 observations

## Grounding

Grounding: 6/6 istniejących ścieżek ✓ (`src/index.js`, `src/odpowiedz.js`, `narzedzia/lokalnie.js`, `narzedzia/na_zywo.js`, `test/strona.test.js`, `CLAUDE.md`), symbole ✓ (`instancja`, `TRENINGI`, test „punkt zdrowia odpowiada ok”, `NA_ZYWO_*`); nowe pliki planu nie istnieją, jak ma być; ścieżka `validate_change.py` w kryterium 2.3 ✗ (F1). Skany Step 1: `--rules 10`, `--rules 4`, `--rules 9` przeszły; Progress↔Phase zgodne (4+3 kryteria ↔ 1.1–1.4, 2.1–2.3); granice piramidy bez naruszeń (nic nie instaluje, nie kosztuje, nic nie wychodzi poza serwer).

Najmniejsza zmiana (Step 1): Worker dostaje `env`, funkcję flagi (ciasteczko `webhook-flaga=tak` albo `X-Obejscie` równy niepustemu `env.OBEJSCIE`), link `/flaga-webhook-treningow` i `/webhook` (GET opis, POST potwierdzenie bez zapisu), a bez flagi to samo 404 co nieznana strona; testy W1–W3; starter z dwiema nazwami, jego test i dwie linie w `## Sprawdzenie na żywo` (W4). Lean Execution: plan jest bliski tej najmniejszej zmiany; poza nią tylko szczegóły walidacji POST i obsługa 405 (F2).

## Findings

### F1 — Kryterium 2.3 wskazuje nieistniejący `validate_change.py`

- **Severity**: ⚠️ WARNING
- **Location**: Phase 2 — Success Criteria, „Changed files outside `context/` are in the plan” (Progress 2.3)
- **Detail**: Plan zastępuje nieistniejącą ścieżkę z `change.md` (W5) inną, ale też nieistniejącą: `/tmp/…/publikacja-flaga/stan/skille-krokow/8a2b46c8906cf141/.claude/skills/impl-review/scripts/validate_change.py` (`ls`: No such file; w `skille-krokow/` jest tylko `f430e8d41e93732b`). Folder kroku jest też przypisany do jednego przebiegu kroku, więc nie nadaje się na stałe polecenie w planie. Plan twierdzi w Current State Analysis, że „istnieje wersja w skillu kroku”, ale dla tej ścieżki to nieprawda. Kryterium 2.3 nie przejdzie przy budowie. Istnieje stała kopia: `/tmp/przebieg-rozmowy-4z44cwqw/grupa-1/kopia/skills/impl-review/scripts/validate_change.py` (`--rules 6` przechodzi na niej dla tej zmiany).
- **Fix**: Zamienić ścieżkę w kryterium 2.3 (Phase 2 i jego opis w Current State Analysis / „Decyzje planu”) na ścieżkę Factory `/tmp/przebieg-rozmowy-4z44cwqw/grupa-1/kopia/skills/impl-review/scripts/validate_change.py`; treść kryterium (reguła 6) bez zmian.
  - Intent: within
- **Decision**: AUTO-FIX (normalne używanie): kryterium 2.3 wskazuje nieistniejący `validate_change.py`, więc nie przejdzie przy budowie, a poprawka (ścieżka Factory w planie, treść reguły 6 bez zmian) mieści się w intencji i nie dotyka ścieżek chronionych.

### F2 — Walidacja pól POST i 405 ponad najmniejszą zmianę

- **Severity**: ⚠️ WARNING
- **Location**: „Decyzje planu” (wiersze „Metody z flagą”, „Walidacja POST”), Phase 1 pkt 1 i 2
- **Detail**: W2 wymaga: POST z flagą i treningiem w JSON → 200 z potwierdzeniem; bez flagi 404. Plan dodaje ponad to: sprawdzanie formatu `data` (`RRRR-MM-DD`), `rodzaj` niepusty, `minuty` dodatnia liczba całkowita, 400 z `{blad}` oraz 405 z `Allow: GET, POST` dla innych metod. Żadne kryterium ani zdarzenie, w którym mniejsza wersja zawiodła, tego nie wymaga (zasady budowy, pkt 10), a każda gałąź to kod i testy do utrzymania w punkcie, który ma zniknąć za flagą. Ludzka decyzja z `change.md` mówi tylko o kształcie `{data, rodzaj, minuty}`.
- **Fix**: Zostawić 400 tylko dla treści, która nie jest JSON-em z trzema polami (`data`, `rodzaj`, `minuty` obecne), bez sprawdzania formatu dat i liczb; usunąć gałąź 405 (inne metody z flagą dostają to samo 404 co nieznana strona); zaktualizować wiersze „Decyzje planu”, opis testów (bez „inna metoda (405)”) i linie w `## Pytania do człowieka` o 400/405 (zostaje 400 dla złego kształtu).
  - Intent: within
- **Decision**: AUTO-FIX (da się mniej): sprawdzanie formatu dat i liczb oraz gałąź 405 to kod ponad kryteria W1–W3, które dalej przejdą z samym 400 dla złego kształtu (brak `data`, `rodzaj` albo `minuty`), a decyzja o kształcie treningu to decyzja agenta, więc nie trafia na bramkę 1.

### F3 — Starter i jego test: kruche miejsca wzoru `na_zywo.js`

- **Severity**: 👁 OBSERVATION
- **Location**: Phase 2 pkt 1 i 3 (starter, test startera)
- **Detail**: Wzór `narzedzia/na_zywo.js` ma `await instancja(...)` poza `try` (`na_zywo.js:11-13`), a `serwer.close()` na końcu poza `finally` (`na_zywo.js:34`). Skopiowany wprost zostawia serwer otwarty, gdy zapis wyniku się nie uda. Starter zawsze kończy z kodem 0, więc test musi czytać plik wyniku, nie kod wyjścia. Test startera dziedziczy środowisko procesu: odziedziczone `NA_ZYWO_CIASTECZKO`, `NA_ZYWO_OBEJSCIE_NAGLOWEK` albo `HOST` zmieniłyby wynik sprawdzenia „bez flagi”.
- **Fix**: Przy budowie: `finally` zamykający serwer, każda odpowiedź doczytana `.text()`, test startera z czystym środowiskiem (bez `NA_ZYWO_*` i `HOST` poza ustawianymi).
- **Decision**: AUTO-SKIP (przypadek szczególny): zamknięcie serwera w `finally` i czyste środowisko testu startera dotyczą porażki zapisu wyniku albo odziedziczonych zmiennych `NA_ZYWO_*`, których normalna ścieżka z `change.md` nie zawiera, a przy błędzie proces i tak kończy się wyjątkiem.

### F4 — Zdjęcie flagi dotknie też testów i startera

- **Severity**: 👁 OBSERVATION
- **Location**: Overview / „Co usuwa albo zastępuje”, „Kształt kodu flagi”
- **Detail**: Plan mówi, że zdjęcie flagi to „usunięcie wywołania i funkcji”. Testy „bez flagi → 404” w `test/webhook.test.js` i sprawdzenie 404 w starterze też trzeba będzie wtedy zmienić. To zadanie osobnej zmiany, nie tej.
- **Fix**: Brak zmiany planu; osobna zmiana usuwająca flagę uwzględnia testy i starter.
- **Decision**: AUTO-SKIP (styl): to uwaga o opisie zdjęcia flagi, bez zmiany planu, bo testy i starter zmieni osobna zmiana usuwająca flagę.
