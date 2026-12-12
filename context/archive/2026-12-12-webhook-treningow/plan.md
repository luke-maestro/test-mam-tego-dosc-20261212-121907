# Punkt /webhook za flagą części Implementation Plan

## Overview

Worker dostaje punkt `/webhook` (GET: opis, POST: potwierdzenie treningu bez zapisu) schowany za flagą części: ciasteczkiem ustawianym linkiem `/flaga-webhook-treningow` albo nagłówkiem `X-Obejscie` równym sekretowi `OBEJSCIE` z `env`. Do tego starter sprawdzenia na żywo z dwiema nazwami, `webhook-opis` i `webhook-przyjecie`. Problem i kryteria są w `change.md`.

**Co usuwa albo zastępuje.** Nic, bo żaden istniejący mechanizm nie obsługuje `/webhook` ani flagi części; strona `/` i `/zdrowie` zostają bez zmian. Flaga jest tymczasowa i ma ją zdjąć osobna mała zmiana z roadmapy, więc kod flagi trzymam w jednym bloku, który ta zmiana usunie.

## Części

- Worker (trasy i flaga) — `src/index.js`
- Testy Workera — `test/webhook.test.js`
- Starter sprawdzenia na żywo — `narzedzia/na_zywo_webhook.js`, `test/na-zywo-webhook.test.js`, sekcja `## Sprawdzenie na żywo` w `CLAUDE.md`

Zmienia układ: nie

## Current State Analysis

Stan kodu opisuje `research.md` (sekcje „Worker”, „Sekret `OBEJSCIE` w środowisku”, „Starter sprawdzenia na żywo”). Czego research nie mówi, a plan ustalił z kodu:

- `narzedzia/lokalnie.js:16-17` przekazuje `env` do `worker.fetch(request, env)` i przepuszcza treść POST oraz nagłówki, więc lokalna instancja nie wymaga zmian.
- `narzedzia/na_zywo.js` jest wzorem startera; zostaje nietknięty (zmiana kodu dotyczy `src/index.js` i nowych plików).
- `validate_change.py` z W5 jest wywoływany w `change.md` pod ścieżką, której nie ma (`publikacja-flaga/skille/...`); stała kopia jest w folderze Factory (`/tmp/przebieg-rozmowy-4z44cwqw/grupa-1/kopia/skills/impl-review/scripts/validate_change.py`).

## Desired End State

- `GET /webhook` z flagą: 200, tekst z opisem punktu. `POST /webhook` z flagą i poprawnym JSON `{data, rodzaj, minuty}`: 200, JSON z potwierdzeniem. Bez flagi każda metoda: to samo 404 co nieznana strona.
- `GET /flaga-webhook-treningow` ustawia ciasteczko flagi; z nim `/webhook` działa jak z flagą, bez niego albo z inną wartością: 404.
- `/` i `/zdrowie` bez zmian, `TRENINGI` nietknięte przez POST.
- `node narzedzia/na_zywo_webhook.js webhook-opis` i `... webhook-przyjecie` zapisują wynik `przeszło` na instancji lokalnej.
- Weryfikacja: `node --test` przechodzi w całości.

### Key Discoveries:

- `src/index.js:15-26` — jeden handler `fetch(request)`; trzeba dodać drugi argument `env`.
- `narzedzia/na_zywo.js:30-33` — plik wyniku to jeden obiekt JSON; wzór linii „strona” to jedno polecenie na nazwę sprawdzenia.
- `test/strona.test.js:11-15` — testy wołają `worker.fetch(new Request(...))` bez `env`, więc `env` musi mieć wartość domyślną.

## Decyzje planu

| Decyzja | Wybór | Uzasadnienie |
|---|---|---|
| Ciasteczko flagi | `webhook-flaga=tak; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=86400`; flaga wpuszcza tylko dokładną wartość `tak` | Open Question z research; stała wartość spełnia W3 („inna wartość daje 404”), a doba wystarcza robotowi i zegarkowi do sprawdzenia przed zdjęciem flagi. |
| Nagłówek obejścia | `X-Obejscie` równy niepustemu `env.OBEJSCIE`; brak `env` albo pusty sekret nigdy nie wpuszcza | Pułapka z research: `undefined === undefined` nie może otworzyć punktu. |
| Odpowiedź linku flagi | 200, tekst „flaga ustawiona”, z `Set-Cookie`; link nie wymaga flagi | W3: link jest sposobem wejścia, a model zagrożenia (`change.md`) zakłada, że znający link ma dostęp. |
| Bez flagi | Ta sama odpowiedź co nieznana strona (wspólna funkcja 404) dla każdej metody | Punkt nie może się ujawniać; research, Architecture Insights. |
| Metody z flagą | GET → opis, POST → potwierdzenie, inne → to samo 404 co nieznana strona | Open Question z research; kryteria milczą, a osobna gałąź 405 to kod ponad kryteria (plan-review F2). |
| Walidacja POST | Treść, która nie jest JSON-em z obecnymi polami `data`, `rodzaj`, `minuty` → 400 z JSON `{blad}`; formatu dat i typów liczb nie sprawdzamy; nic nie jest zapisywane | Open Question z research; zegarek ma dostać jasne „nie przyjęto” dla złego kształtu, a reszta walidacji to kod ponad kryteria (plan-review F2). |
| Potwierdzenie | 200 `application/json`: `{"przyjete":true,"trening":{data,rodzaj,minuty}}` | Wartości odesłane z żądania, bez dotykania `TRENINGI` (W2: `/` po wysłaniu taka sama). |
| Opis punktu | `text/plain`, zaczyna się od `/webhook`, mówi: POST z JSON `{data, rodzaj, minuty}`, odpowiedź 200 z potwierdzeniem, trening nie jest zapisywany | W1 i starter sprawdzają, że odpowiedź zawiera `/webhook`. |
| Kształt kodu flagi | Funkcja `maFlage(request, env)` plus jeden blok tras `/flaga-webhook-treningow` i `/webhook` w `fetch` | Zdjęcie flagi ma być małą zmianą: usunięcie wywołania i funkcji. |
| Format startera | Jeden plik, nazwa sprawdzenia w pierwszym argumencie; każda nazwa to jedno polecenie w `## Sprawdzenie na żywo` i jeden plik wyniku w `NA_ZYWO_WYNIK` (jak linia „strona”) | Open Question z research; zgodne ze wzorem „jedno polecenie na nazwę”, bez zmiany formatu pliku wyniku. |
| Sprawdzenie „bez flagi” w starterze | Zapytanie bez nagłówka obejścia i bez ciasteczka musi dać 404; flaga w zapytaniach z flagą jak w `na_zywo.js` (lokalnie `X-Obejscie` z losowym sekretem, na żywo nagłówek i ciasteczko z `NA_ZYWO_*`) | Stan końcowy ze `change.md`: „z flagą 200, bez flagi 404”. |
| Test startera | `test/na-zywo-webhook.test.js` czyta polecenia obu nazw z `## Sprawdzenie na żywo` w `CLAUDE.md`, uruchamia je z wolnym `PORT` i tymczasowym `NA_ZYWO_WYNIK` i sprawdza `przeszło` | W4 wymaga linii w CLAUDE.md i wyniku na instancji lokalnej; jeden test obu sprawdza oba. |
| Ścieżka `validate_change.py` w W5 | Kryterium planu używa istniejącej ścieżki Factory `/tmp/przebieg-rozmowy-4z44cwqw/grupa-1/kopia/skills/impl-review/scripts/validate_change.py`, nie ścieżki z `change.md` | Ścieżka z `change.md` nie istnieje; treść kryterium (reguła 6) zostaje ta sama, więc nie zmieniam kryteriów. |
| Pytania do człowieka | Brak | Zmieniane pliki to pliki aplikacji, nie ścieżki z `docs/zgoda-czlowieka.md`; brak płatnych przebiegów i wysyłki danych; `## Wdrożenie`, `## Dostępy`, `## Zgody` zostają bez zmian. |

## What We're NOT Doing

- Zapisu treningu z webhooka ani dodawania go do listy; `TRENINGI` pozostaje stałą.
- Zdejmowania flagi części (osobna mała zmiana po sprawdzeniu na produkcji).
- Uwierzytelniania zegarka poza flagą części.
- Zmiany `src/odpowiedz.js`, `narzedzia/lokalnie.js`, `narzedzia/na_zywo.js`, workflowów i sekcji `## Wdrożenie`, `## Dostępy`, `## Zgody`.
- Nowych zależności i testów w przeglądarce (aplikacja nie ma tu ekranów).

## Implementation Approach

Faza 1 buduje Worker razem z testami jednostkowymi `worker.fetch` (W1–W3). Faza 2 dodaje starter, jego test i linie w `CLAUDE.md` (W4) i zamyka zmianę pełnym zestawem testów (W5). Sekret jest tylko w `env`; testy używają własnej wartości w `env`.

## Critical Implementation Details

Kolejność w `fetch`: najpierw `/zdrowie` i `/`, potem `/flaga-webhook-treningow`, potem `/webhook`; reszta 404. Test „webhook przyjmuje” porównuje treść odpowiedzi `/` przed i po POST. `env` ma wartość domyślną `{}`, żeby `test/strona.test.js` działał bez zmian.

## Phase 1: Punkt /webhook i flaga części w Workerze

**Criteria**: W1, W2, W3

### Overview

Worker rozpoznaje flagę, obsługuje link flagi oraz GET i POST na `/webhook`; bez flagi `/webhook` jest nieodróżnialne od nieistniejącej strony.

### Changes Required:

#### 1. Trasy i flaga w Workerze

**File**: `src/index.js`

**Intent**: Dodać do `fetch` drugi argument `env`, link flagi, `/webhook` (GET/POST; inne metody jak 404) i funkcję flagi według „Decyzje planu”. Odpowiedź bez flagi to to samo 404 co dla nieznanej strony.

**Contract**: `fetch(request, env = {})`; funkcja `maFlage(request, env)` zwraca prawdę dla ciasteczka `webhook-flaga=tak` albo nagłówka `X-Obejscie` równego niepustemu `env.OBEJSCIE`; trasa `/flaga-webhook-treningow` ustawia ciasteczko `Set-Cookie` z atrybutami z „Decyzje planu”; `/zdrowie`, `/` i `TRENINGI` bez zmian.

#### 2. Testy Workera

**File**: `test/webhook.test.js`

**Intent**: Testy `worker.fetch(Request, env)` z własnym sekretem w `env`, w trzech grupach nazwanych tak, by pasowały do wzorców kryteriów: „webhook opis …” (W1), „webhook przyjmuje …” (W2), „webhook flaga …” (W3). Grupy pokrywają: z nagłówkiem i z ciasteczkiem, bez flagi (404), zły sekret, brak `env.OBEJSCIE` (nie wpuszcza), POST poprawny, POST zły JSON albo brak pola (400), `/` identyczne przed i po POST, link flagi ustawia ciasteczko, inna wartość ciasteczka daje 404.

**Contract**: Pliki testów: `test/webhook.test.js`; nazwy testów zaczynają się od „webhook opis”, „webhook przyjmuje” albo „webhook flaga”.

### Success Criteria:

#### Automated Verification:

- Cases „webhook opis” pass and run: `node --test --test-name-pattern="webhook opis" test/webhook.test.js`
- Cases „webhook przyjmuje” pass and run: `node --test --test-name-pattern="webhook przyjmuje" test/webhook.test.js`
- Cases „webhook flaga” pass and run: `node --test --test-name-pattern="webhook flaga" test/webhook.test.js`
- Existing page cases still pass: `node --test --test-name-pattern="punkt zdrowia" test/strona.test.js`

#### Manual Verification:

(none)

---

## Phase 2: Starter sprawdzenia na żywo i zamknięcie zmiany

**Criteria**: W4, W5

### Overview

Starter z dwiema nazwami sprawdzeń, linie w `CLAUDE.md`, test startera na instancji lokalnej i pełny zestaw testów.

### Changes Required:

#### 1. Starter

**File**: `narzedzia/na_zywo_webhook.js`

**Intent**: Wzorem `narzedzia/na_zywo.js`: z `PORT` uruchomić `instancja` z losowym `OBEJSCIE` w środowisku i w nagłówku `X-Obejscie`, bez `PORT` sprawdzać `NA_ZYWO_ADRES` z nagłówkiem i ciasteczkiem z `NA_ZYWO_*`. Pierwszy argument wybiera sprawdzenie: `webhook-opis` (GET z flagą → 200 z opisem; GET bez flagi → 404) albo `webhook-przyjecie` (POST z flagą i treningiem → 200 z potwierdzeniem; lista `/` przed i po taka sama). Nieznana nazwa daje wynik `nie przeszło` z powodem.

**Contract**: Plik wyniku w `NA_ZYWO_WYNIK` w tym samym kształcie co `narzedzia/na_zywo.js` (`wynik`, `powod`, `ustawienia`, `atrapy`, `uslugi`, `dowod`, `sprzatanie` z „nic nie tworzy”); serwer lokalny zamykany na końcu.

#### 2. Linie sprawdzenia na żywo

**File**: `CLAUDE.md`

**Intent**: W sekcji `## Sprawdzenie na żywo` dopisać dwie linie w formacie linii „strona”: `- webhook-opis: \`node narzedzia/na_zywo_webhook.js webhook-opis\`` i `- webhook-przyjecie: \`node narzedzia/na_zywo_webhook.js webhook-przyjecie\``. Pozostałe sekcje bez zmian.

**Contract**: Dotyczy tylko sekcji `## Sprawdzenie na żywo`.

#### 3. Test startera

**File**: `test/na-zywo-webhook.test.js`

**Intent**: Dla obu nazw czyta polecenie z `## Sprawdzenie na żywo` w `CLAUDE.md`, uruchamia je z wolnym `PORT` i plikiem `NA_ZYWO_WYNIK` w katalogu tymczasowym oraz `NA_ZYWO_ADRES` na ten port, i sprawdza, że wynik to `przeszło`; test sprawdza też, że linie obu nazw istnieją.

**Contract**: Brak zależności; `node:child_process`, `node:fs`, `node:net`.

### Success Criteria:

#### Automated Verification:

- Starter passes for both names on the local instance: `node --test test/na-zywo-webhook.test.js`
- Full suite passes: `node --test`
- Changed files outside `context/` are in the plan: `python3 /tmp/przebieg-rozmowy-4z44cwqw/grupa-1/kopia/skills/impl-review/scripts/validate_change.py webhook-treningow --rules 6`

#### Manual Verification:

(none)

---

## Plan Changes

> Append-only. One entry per departure from the plan, written in the same commit as the phase. See `references/progress-format.md`.

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles. See `references/progress-format.md`.

### Phase 1: Punkt /webhook i flaga części w Workerze

#### Automated

- [x] 1.1 Cases „webhook opis” pass and run — 737f281
- [x] 1.2 Cases „webhook przyjmuje” pass and run — 737f281
- [x] 1.3 Cases „webhook flaga” pass and run — 737f281
- [x] 1.4 Existing page cases still pass — 737f281

### Phase 2: Starter sprawdzenia na żywo i zamknięcie zmiany

#### Automated

- [x] 2.1 Starter passes for both names on the local instance — f36cb70
- [x] 2.2 Full suite passes — f36cb70
- [x] 2.3 Changed files outside `context/` are in the plan — f36cb70
