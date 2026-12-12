<!-- PLAN-REVIEW-REPORT -->
# Plan Review: Zdjęcie flagi części z /webhook

- **Plan**: context/changes/zdjecie-flagi-webhooka/plan.md
- **Mode**: Deep
- **Date**: 2026-12-12
- **Verdict**: REVISE
- **Findings**: 2 critical, 1 warnings, 1 observations

## Grounding

Grounding: 6/6 ścieżek kodu ✓ (src/index.js, test/webhook.test.js, test/na-zywo-webhook.test.js, narzedzia/na_zywo_webhook.js, narzedzia/lokalnie.js, test/strona.test.js), symbole `CIASTECZKO_FLAGI`, `maFlage`, `trasaFlagi`, `OPIS_WEBHOOKA`, `webhook` ✓; 1 ścieżka skryptu z kryterium 2.3 ✗ (F2). Skany: rules 10, 4, 9 → OK; Progress↔Phase zgodne. Brak `context/foundation/lessons.md` i `limitations.md`.

Najmniejsza zmiana (z `change.md`): usunąć z `src/index.js` blok flagi tak, by `/webhook` szedł wprost do `webhook()`, przepisać testy webhooka na punkt otwarty, zdjąć założenie flagi ze startera `na_zywo_webhook.js` i zdanie o fladze z wstępu `CLAUDE.md`. Plan jest tej samej wielkości: żadnej fazy ani elementu ponad to (Lean Execution: bez uwag). Skan granic piramidy: żadna faza nie wychodzi poza `- Granice:`; paragraf `Kogo dotyczy.` nie ma części `Gdzie zmiana nie działa:`.

Weryfikacja w kodzie (podagent): poza czterema plikami planu nic nie używa `CIASTECZKO_FLAGI`, `maFlage`, `trasaFlagi`, `webhook-flaga`, `flaga-webhook-treningow`; `narzedzia/lokalnie.js`, `narzedzia/na_zywo.js`, `test/strona.test.js` i `test/na-zywo-webhook.test.js` nie zależą od 404 na `/webhook`; edycja linii 3 `CLAUDE.md` nie psuje parsowania sekcji `## Sprawdzenie na żywo`; `node --test` na niezmienionym repo: 16/16.

## Findings

### F1 — Kryterium 2.2 (`grep -c "flag" CLAUDE.md` = 0) nie może przejść

- **Severity**: ❌ CRITICAL
- **Location**: Phase 2 — `CLAUDE.md` (Contract i Success Criteria 2.2)
- **Detail**: Plan mówi „żadne słowo »flag« nie zostaje w pliku” i wymaga `grep -c "flag" CLAUDE.md` = 0. Poza linią 3 (do usunięcia) podciąg `flag` jest też w linii 28 sekcji `## Dostępy`: `obejscie: /tmp/.../publikacja-flaga/atrapy/sekrety-projektu/obejscie-ochrony`. Plan zabrania zmian w `## Dostępy`, więc po poprawce `grep -c` zwróci 1 i faza 2 nie przejdzie (a Z3 wymaga tylko, by wstęp nie mówił o fladze części).
- **Fix A ⭐ Recommended**: Zamienić kryterium 2.2 i zdanie w Contract na sprawdzenie wzmianki o fladze części, np. `grep -c "flag.* części" CLAUDE.md` zwraca 0 (kod wyjścia 1 z liczbą 0), i dopisać w Contract, że ścieżka sekretu w `## Dostępy` zawiera `publikacja-flaga` i zostaje.
  - Intent: within
- **Decision**: AUTO-FIX (normalne używanie): Polecenie `grep -c "flag" CLAUDE.md` z kryterium 2.2 zwróci 1, bo ścieżka sekretu w `## Dostępy` zawiera `publikacja-flaga`. Faza 2 nie przejdzie przy zwykłej realizacji planu, a poprawka zmienia tylko kryterium planu, nie `change.md`. (Option: Fix A)

### F2 — Ścieżka `validate_change.py` w kryterium 2.3 i w tabeli decyzji nie istnieje

- **Severity**: ❌ CRITICAL
- **Location**: Phase 2 — Success Criteria 2.3; „Decyzje planu”, wiersz „Ścieżka skryptu `validate_change.py` w Z5”
- **Detail**: Plan zastępuje ścieżkę z `change.md` (`.../publikacja-flaga/skille/...`) ścieżką `.../publikacja-flaga/stan/skille-krokow/8a2b46c8906cf141/.claude/skills/impl-review/scripts/validate_change.py` i twierdzi, że „ten sam skrypt leży pod podaną”. `ls` obu: „No such file or directory”. Skrypt jest pod `/tmp/przebieg-rozmowy-4z44cwqw/grupa-1/kopia/skills/impl-review/scripts/validate_change.py` (folder Factory). Polecenie 2.3 skończy się kodem 2, więc kryterium Z5 i faza 2 nie przejdą.
- **Fix A ⭐ Recommended**: W kryterium 2.3 i w wierszu tabeli podać ścieżkę z folderu Factory `/tmp/przebieg-rozmowy-4z44cwqw/grupa-1/kopia/skills/impl-review/scripts/validate_change.py` i poprawić uzasadnienie (obie wcześniejsze ścieżki nie istnieją). Sprawdzenie (reguła 6) zostaje to samo; tekst Z5 w `change.md` nie jest zmieniany.
  - Intent: within
- **Decision**: AUTO-FIX (normalne używanie): Skryptu `validate_change.py` nie ma pod ścieżką z planu, więc polecenie 2.3 kończy się błędem i Z5 nie przejdzie. Poprawka podmienia w planie ścieżkę na istniejącą, z folderu Factory, a tekst Z5 w `change.md` zostaje bez zmian. (Option: Fix A)

### F3 — Kryterium 1.2 uruchamia cały plik testów w fazie przed ostatnią

- **Severity**: ⚠️ WARNING
- **Location**: Phase 1 — Success Criteria 1.2
- **Detail**: `node --test test/strona.test.js` w fazie 1 (z dwóch) uruchamia cały plik bez nazwania przypadków. Faza przed ostatnią ma przechodzić kryteria z filtrem przypadków, który wymienia, co ma się uruchomić; pełny zestaw stoi dopiero w fazie 2. W pliku są dokładnie dwa przypadki: „strona pokazuje każdy trening” i „punkt zdrowia odpowiada ok”.
- **Fix A ⭐ Recommended**: Zamienić 1.2 na `node --test --test-name-pattern="strona pokazuje|punkt zdrowia" test/strona.test.js` z dopiskiem, że w wyniku muszą się uruchomić oba przypadki („strona pokazuje każdy trening”, „punkt zdrowia odpowiada ok”); tytuł wiersza Progress bez zmian.
  - Intent: within
- **Decision**: AUTO-SKIP (styl): `node --test test/strona.test.js` uruchamia dwa istniejące przypadki, więc kryterium 1.2 przechodzi i niczego nie łamie. Filtr przypadków dałby tu tylko porządek w opisie kryterium.

### F4 — Dokumenty `context/foundation/` dalej opisują flagę w kodzie

- **Severity**: 👁 OBSERVATION
- **Location**: Plan — poza zakresem (`context/foundation/infrastructure.md:6`, `context/foundation/test-plan.md:15`)
- **Detail**: `infrastructure.md:6` mówi „Ochrona pierwszej publikacji: flaga w kodzie (jednorazowy link ustawiający ciasteczko), bez Access”, a `test-plan.md:15` „Treść za flagą widoczna bez ciasteczka”. Po zmianie kod nie ma ani linku, ani ciasteczka. `change.md` ogranicza zmiany do czterech plików, więc plan ich nie rusza; opisy pozostaną nieaktualne do osobnej poprawki.
- **Fix**: Zostawić bez zmian w tej zmianie (granica `change.md`); poprawić oba opisy osobną drobną zmianą dokumentów.
- **Decision**: AUTO-SKIP (styl): Opisy flagi w `infrastructure.md` i `test-plan.md` są nieaktualne, ale to tylko opis w dokumentach poza zakresem `change.md`. Uwaga zostaje jedną linią w raporcie, a poprawka pójdzie osobną zmianą dokumentów.
