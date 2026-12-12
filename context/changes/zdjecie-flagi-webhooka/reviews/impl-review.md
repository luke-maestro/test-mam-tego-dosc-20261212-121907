<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Zdjęcie flagi części z /webhook

- **Plan**: context/changes/zdjecie-flagi-webhooka/plan.md
- **Scope**: Phase 1–2 of 2
- **Date**: 2026-12-12
- **Verdict**: APPROVED
- **Findings**: 0 critical, 0 warnings, 4 observations

Dodatkowe punkty przeglądu: (1) sekrety w CI — gałąź nie dodaje ani nie zmienia żadnego pliku w `.github/workflows/` ani w `context/changes/zdjecie-flagi-webhooka/chronione/.github/workflows/` (`git diff --name-only a2741054^ HEAD -- .github` puste), punkt nie dotyczy tej zmiany; (2) migracje bazy — gałąź nie dodaje migracji (aplikacja nie ma bazy), punkt nie dotyczy tej zmiany.

Sprawdzenie kryteriów: `node --test` (pełny zestaw) przyjęte z O7 (`runs/2026-12-12-124407-goal-implement.md`), commit 9f5713b; `node --test test/na-zywo-webhook.test.js` przyjęte z O5, commit 9f5713b; `grep -c "flag.* części" CLAUDE.md` → 0 (exit 1, zgodnie z planem); `validate_change.py … --rules 6` → OK. Części uruchamiające testy webhooka z filtrem nazw (Z1, Z2, Z3, kryteria 1.1 i 1.2) bez przebiegu w tym kroku: bramka przed scaleniem; pełny zestaw z O7 obejmuje `test/webhook.test.js` i `test/strona.test.js` na tym samym drzewie poza `context/`. Kryteria Z1–Z5 spełnione według diffu (`src/index.js` bez `x-obejscie`, `set-cookie` i trasy flagi, `test/webhook.test.js:20-72`).

## Findings

### F1 — Dokumenty foundation dalej opisują flagę w kodzie

- **Severity**: 👁 OBSERVATION
- **Location**: context/foundation/infrastructure.md:6, context/foundation/test-plan.md:15
- **Detail**: `infrastructure.md` pisze „flaga w kodzie (jednorazowy link ustawiający ciasteczko)”, a `test-plan.md` opisuje test „treść za flagą widoczna bez ciasteczka”. Kodu ani testu już nie ma. Poza zakresem `change.md` (plan-review F4 to już odnotował).
- **Fix**: Zaktualizować oba dokumenty osobną zmianą dokumentów.
- **Decision**: AUTO-SKIP (styl): `infrastructure.md` i `test-plan.md` mają nieaktualny opis flagi, ale to tylko opis w dokumentach poza zakresem `change.md`; poprawka pójdzie osobną zmianą dokumentów.

### F2 — CLAUDE.md:22 mówi, że startery wysyłają X-Obejscie

- **Severity**: 👁 OBSERVATION
- **Location**: CLAUDE.md:22
- **Detail**: Linia mówi, że startery z `PORT` ustawiają `X-Obejscie`; po zmianie robi tak tylko `narzedzia/na_zywo.js`, a `narzedzia/na_zywo_webhook.js` na instancji lokalnej wysyła żądania bez nagłówków. Plan zostawia tę linię celowo (`## Uruchomienie lokalne` bez zmian), więc to tylko nieścisłość opisu.
- **Fix**: Doprecyzować zdanie w osobnej zmianie instrukcji projektu.
- **Decision**: AUTO-SKIP (styl): `CLAUDE.md:22` jest nieprecyzyjną linią opisu i nie psuje żadnego kryterium; plan i Ograniczenia ograniczają zmianę `CLAUDE.md` do wstępu.

### F3 — Opis w planie i zmiana prd.md rozjeżdżają się z planem

- **Severity**: 👁 OBSERVATION
- **Location**: context/changes/zdjecie-flagi-webhooka/plan.md:153, context/foundation/prd.md
- **Detail**: Wiersz Progress 2.2 ma tytuł „`grep -c "flag"` zwraca 0”, a faktyczne kryterium po poprawce plan-review to `grep -c "flag.* części"` (ścieżka sekretu w `CLAUDE.md:28` zawiera `publikacja-flaga`). Ponadto `context/foundation/prd.md` (kroki 3 i 4) zmienił commit intencji, a plan go nie wymienia; treść zgadza się z krokami 3 i 4 w `change.md`.
- **Fix**: Dopisać jedno zdanie w `## Plan Changes` albo zostawić; bez zmian w kodzie.
- **Decision**: AUTO-SKIP (styl): rozbieżność dotyczy tylko opisu planu (tytuł wiersza Progress 2.2, niewymieniona zmiana `prd.md` zgodna z krokami 3 i 4 w `change.md`); kod i kryteria Z1–Z5 przechodzą.

### F4 — POST /webhook nie waliduje typów ani zakresów pól

- **Severity**: 👁 OBSERVATION
- **Location**: src/index.js (funkcja `webhook`)
- **Detail**: Sprawdzane jest tylko `!== undefined`; zachowanie pochodzi z S-02 i zmiana nie dotyka `webhook()`. Punkt jest teraz otwarty, ale niczego nie zapisuje (model zagrożenia „nie chroni przed nadużyciem otwartego punktu”).
- **Example**: `{"data":null,"rodzaj":5,"minuty":-1}` → odpowiedź 200 z `przyjete: true`; intencja i kryteria Z2 tego nie rozstrzygają.
- **Fix**: Dodać walidację typów w osobnej zmianie, gdy punkt zacznie zapisywać dane.
- **Decision**: AUTO-SKIP (przypadek szczególny): brak walidacji typów to zachowanie z S-02, którego zmiana nie dotyka; punkt niczego nie zapisuje, a model zagrożenia wprost nie chroni przed nadużyciem otwartego punktu.
