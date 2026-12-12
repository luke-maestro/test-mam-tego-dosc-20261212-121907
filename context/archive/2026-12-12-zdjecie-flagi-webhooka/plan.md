# Zdjęcie flagi części z /webhook Implementation Plan

## Overview

Usuwamy z Workera blok flagi części (ciasteczko, link `/flaga-webhook-treningow`, sprawdzanie nagłówka obejścia dla `/webhook`), tak żeby `/webhook` odpowiadał każdemu, a potem poprawiamy testy, starter sprawdzenia na żywo i wstęp `CLAUDE.md`, które zakładają flagę. Problem i kryteria Z1–Z5 są w `change.md`, mapa kodu w `research.md`.

**Co usuwa albo zastępuje.** Usuwa tymczasową flagę części z S-02: stałą `CIASTECZKO_FLAGI`, funkcję `maFlage`, `trasaFlagi` z linkiem `/flaga-webhook-treningow` i bramkę przed `/webhook` w `src/index.js`, testy „webhook flaga” i testy 404 bez flagi, oczekiwanie 404 bez flagi w `narzedzia/na_zywo_webhook.js` oraz zdanie o fladze części we wstępie `CLAUDE.md`. `webhook()` i `OPIS_WEBHOOKA` zostają bez zmian.

## Części

- Worker (`src/index.js`) — blok flagi i wywołanie `trasaFlagi` w `fetch`, `/webhook` wpada wprost do `webhook()`
- Testy webhooka (`test/webhook.test.js`) — przepisane na punkt otwarty, plus test „webhook bez flagi”
- Starter sprawdzenia na żywo (`narzedzia/na_zywo_webhook.js`) — bez zakładania flagi
- Instrukcja projektu (`CLAUDE.md`) — wstęp bez zdania o fladze

Zmienia układ: nie

## Current State Analysis

Cały kod flagi leży w jednym bloku `src/index.js:19-65`, jedyną bramką jest `src/index.js:62`, a `fetch` woła `trasaFlagi` w :76-77 (`research.md`, „Worker”). Testy z :22-115 `test/webhook.test.js` zakładają flagę, a `opis()` w starterze (`narzedzia/na_zywo_webhook.js:29-31`) wymaga 404 bez flagi, więc po zmianie Workera starter i jego test (`test/na-zywo-webhook.test.js`) przestają przechodzić do czasu poprawki startera. `narzedzia/lokalnie.js` nie sprawdza `OBEJSCIE` samodzielnie, tylko przekazuje je do Workera (`narzedzia/lokalnie.js:9-17`), więc po zdjęciu flagi lokalna instancja odpowiada na `/webhook` bez żadnych nagłówków.

## Desired End State

`GET /webhook` daje każdemu 200 z opisem, `POST` z `data`, `rodzaj`, `minuty` 200 z potwierdzeniem, zły JSON 400, inna metoda 404, link `/flaga-webhook-treningow` odpowiada jak każda nieznana strona (404, bez `set-cookie`), `/` i `/zdrowie` bez zmian. Starter zapisuje `przeszło` dla `webhook-opis` i `webhook-przyjecie` na instancji lokalnej, `node --test` przechodzi w całości, a we wstępie `CLAUDE.md` nie ma słowa o fladze części.

### Key Discoveries:

- `src/index.js:62` — jedyna bramka `maFlage`; po jej usunięciu `webhook(request)` jest osiągalny wprost.
- `.github/workflows/wgranie.yml:25-26` i `start.yml:22-23` przekazują `OBEJSCIE` jako `--var` i zostają: zmiennej nie ruszamy (Ograniczenia w `change.md`), tylko Worker jej już nie czyta.
- `CLAUDE.md:3` to jedyne miejsce w pliku z wzmianką o fladze części (podciąg „flag” jest jeszcze w ścieżce sekretu w `## Dostępy`, :28, która zostaje); linia :22 o `OBEJSCIE` i `X-Obejscie` dotyczy ochrony pierwszej publikacji i zostaje.

## Decyzje planu

| Decyzja | Wybór | Uzasadnienie |
|---|---|---|
| Czy `opis()` w starterze zostawia drugie żądanie bez nagłówków (Open Questions 1) | Na instancji lokalnej (`PORT`) starter wysyła na `/webhook` i `/` żądania bez żadnych nagłówków i wymaga 200; pod adresem zdalnym wysyła jedno żądanie z nagłówkami ochrony (`naglowki`), bez drugiego | Lokalna instancja nie ma ochrony adresu, więc brak nagłówków bezpośrednio dowodzi „odpowiada każdemu”, a pod adresem z ochroną żądanie bez nagłówka obejścia dostałoby odmowę ochrony, nie odpowiedź Workera |
| Czy usunąć `env = {}` z `fetch` (Open Questions 2) | Zostaje bez zmian | `narzedzia/lokalnie.js` i testy wywołują `fetch` z `env`, a usunięcie parametru nic nie daje |
| Czy zmieniać `test/na-zywo-webhook.test.js` | Bez zmian | Z4 wskazuje ten plik jako sprawdzenie; test nie zakłada flagi, zaczyna przechodzić po poprawce startera |
| Czy dodać test, który szuka słów we wstępie `CLAUDE.md` | Nie; Z3 w części o `CLAUDE.md` sprawdza kryterium Automated z `grep` i przegląd kodu | Test szukający słów w tekście instrukcji jest testem słów, którego plan nie dodaje; test na kod Workera (brak `x-obejscie`, `webhook-flaga` w `src/index.js`) jest dozwolony, bo sprawdza kod |
| Ścieżka skryptu `validate_change.py` w Z5 | Kryterium używa ścieżki z folderu Factory `/tmp/przebieg-rozmowy-4z44cwqw/grupa-1/kopia/skills/impl-review/scripts/validate_change.py` | Ścieżka z `change.md` (`publikacja-flaga/skille/...`) i ścieżka `.../skille-krokow/8a2b46c8906cf141/...` nie istnieją na tej maszynie (`ls`); skrypt leży w folderze Factory. Sprawdzenie (reguła 6) to to samo, zmienia się tylko miejsce skryptu |
| Kolejność faz | Faza 1: Worker i testy webhooka; faza 2: starter, `CLAUDE.md`, pełny zestaw | Faza 1 łamie `test/na-zywo-webhook.test.js` do czasu poprawki startera, więc pełny zestaw stoi dopiero w fazie 2 |

## What We're NOT Doing

- Zapisu treningu z webhooka ani dodawania go do listy; `webhook()` i `OPIS_WEBHOOKA` bez zmian.
- Uwierzytelniania zegarka i zdejmowania ochrony pierwszej publikacji (adres wersji i produkcji dalej chroni obejście ochrony poza Workerem).
- Zmian w `## Wdrożenie`, `## Dostępy`, `## Zgody`, workflow (`.github/workflows/`), `narzedzia/lokalnie.js`, `narzedzia/na_zywo.js`, `test/strona.test.js` i `test/na-zywo-webhook.test.js`.
- Usuwania parametru `env` z `fetch`.

## Implementation Approach

Najpierw Worker razem z testami webhooka (jedna fala, bo testy opisują nowe zachowanie), potem starter i `CLAUDE.md`, na końcu pełny zestaw. Zmiana jest usunięciem z zachowaniem: nic poza bramką, linkiem, ciasteczkiem i sprawdzaniem nagłówka nie znika.

## Critical Implementation Details

Link flagi ma wpaść w ostatnie `nieMaStrony()` w `fetch`, więc test porównuje jego odpowiedź (status, treść i brak `set-cookie`) z odpowiedzią nieznanej strony. Nazwy testów muszą pasować do wzorców z kryteriów („webhook opis”, „webhook przyjmuje”, „webhook bez flagi”) i żaden test pod tymi nazwami nie może zakładać flagi; filtr `--test-name-pattern` bez dopasowania kończy się kodem 0, więc kryteria faz wymieniają testy, które mają się uruchomić.

## Phase 1: Worker i testy webhooka bez flagi

**Criteria**: Z1, Z2, Z3

### Overview

Zdejmujemy kod flagi z Workera i przepisujemy `test/webhook.test.js` na punkt otwarty dla każdego.

### Changes Required:

#### 1. Worker

**File**: `src/index.js`

**Intent**: Usunąć blok flagi (`CIASTECZKO_FLAGI`, `maFlage`, `trasaFlagi`, komentarze graniczne) i wywołać `webhook(request)` w `fetch` dla ścieżki `/webhook` bez żadnych warunków. `OPIS_WEBHOOKA` i `webhook` zostają bez zmian.

**Contract**: Kolejność tras w `fetch`: `/zdrowie`, `/`, `/webhook`, reszta `nieMaStrony()`. `/flaga-webhook-treningow` nie ma trasy i daje to samo 404 co nieznana strona; kod `src/index.js` nie czyta `env.OBEJSCIE` ani nagłówka `x-obejscie` i nie ustawia `set-cookie`. Parametr `env = {}` w `fetch` zostaje.

#### 2. Testy webhooka

**File**: `test/webhook.test.js`

**Intent**: Przepisać testy tak, żeby opisywały punkt otwarty: usunąć testy zakładające flagę (opis z nagłówkiem/ciasteczkiem jako warunek, 404 bez flagi, zły sekret, brak `env.OBEJSCIE`, „webhook flaga” z linkiem i ciasteczkiem) i usunąć stałe `NAGLOWEK`, `CIASTECZKO` z użycia jako warunku wpuszczenia.

**Contract**: Testy po zmianie, z nazwami zaczynającymi się od wzorców kryteriów:
- „webhook opis …”: `GET /webhook` bez ciasteczka, bez nagłówka i bez `env` (też z `env` z `OBEJSCIE`) daje 200 z tekstem zaczynającym się od `/webhook`.
- „webhook przyjmuje …”: poprawny POST bez ciasteczka i bez nagłówka daje 200 z `{przyjete: true, trening}` a strona `/` przed i po ma tę samą treść; zły JSON i brak pola (te same cztery przypadki co dotąd) dają 400 z `blad` jako tekstem; metoda inna niż GET i POST daje to samo 404 co nieznana strona.
- „webhook bez flagi …”: link `/flaga-webhook-treningow` daje to samo 404 co nieznana strona i nie ma `set-cookie`; `/webhook` z `env.OBEJSCIE` i ze złym nagłówkiem `x-obejscie` oraz z obcym ciasteczkiem nadal daje 200 (kod niczego nie sprawdza); tekst `src/index.js` nie zawiera `x-obejscie`, `webhook-flaga` ani `flaga-webhook-treningow`.

### Success Criteria:

#### Automated Verification:

- Przypadki webhooka przechodzą: `node --test --test-name-pattern="webhook opis|webhook przyjmuje|webhook bez flagi" test/webhook.test.js` (w wyniku muszą się uruchomić testy „webhook opis”, „webhook przyjmuje” i „webhook bez flagi”)
- Strona i zdrowie bez zmian: `node --test test/strona.test.js`

---

## Phase 2: Starter na żywo, wstęp CLAUDE.md i pełny zestaw

**Criteria**: Z4, Z5

### Overview

Starter przestaje zakładać flagę, wstęp `CLAUDE.md` przestaje o niej mówić, a pełny zestaw potwierdza całość.

### Changes Required:

#### 1. Starter sprawdzenia na żywo

**File**: `narzedzia/na_zywo_webhook.js`

**Intent**: `opis()` i `przyjecie()` przestają zakładać flagę części: bez drugiego żądania wymagającego 404, bez słów „z flagą” i „bez flagi” w `powod` i `dowod`, nagłówek i komentarz wstępny bez flagi. Na instancji lokalnej żądania na `/webhook` i `/` idą bez żadnych nagłówków (dowód „każdemu”), a pod adresem zdalnym z `naglowki` ochrony publikacji (`NA_ZYWO_OBEJSCIE_NAGLOWEK`, `NA_ZYWO_CIASTECZKO`).

**Contract**: Zostaje: wybór sprawdzenia po `process.argv[2]` (`webhook-opis`, `webhook-przyjecie`), uruchomienie `instancja` z `OBEJSCIE` w środowisku przy `PORT`, plik wyniku pod `NA_ZYWO_WYNIK` o tych samych polach. `webhook-opis` przechodzi, gdy GET `/webhook` daje 200 z tekstem zawierającym `/webhook`; `webhook-przyjecie` przechodzi, gdy POST z `data`, `rodzaj`, `minuty` daje 200 z `przyjete === true`, a lista na `/` jest taka sama przed i po.

#### 2. Wstęp instrukcji projektu

**File**: `CLAUDE.md`

**Intent**: Usunąć ostatnie zdanie wstępu (linia 3) o webhooku za flagą części i polu „flaga części”; reszta pliku, w tym linia o `OBEJSCIE` w `## Uruchomienie lokalne`, `## Dostępy`, `## Sprawdzenie na żywo` i `## Wdrożenie`, bez zmian.

**Contract**: Wstęp kończy się na zdaniu o `Wymagania: ... infrastructure.md.`; żadna wzmianka o fladze części nie zostaje w pliku (ścieżka sekretu w `## Dostępy` zawiera `publikacja-flaga` i zostaje bez zmian).

### Success Criteria:

#### Automated Verification:

- Starter przechodzi na instancji lokalnej: `node --test test/na-zywo-webhook.test.js` (oba testy „na zywo webhook-opis…” i „na zywo webhook-przyjecie…” muszą się uruchomić)
- `CLAUDE.md` bez flagi części: `grep -c "flag.* części" CLAUDE.md` zwraca 0 (kod wyjścia 1 z liczbą 0); nie `grep -c "flag"`, bo ścieżka sekretu w `## Dostępy` zawiera `publikacja-flaga`
- Pełny zestaw i zmienione pliki w planie: `node --test && python3 /tmp/przebieg-rozmowy-4z44cwqw/grupa-1/kopia/skills/impl-review/scripts/validate_change.py zdjecie-flagi-webhooka --rules 6`

---

## Plan Changes

> Append-only. One entry per departure from the plan, written in the same commit as the phase. See `references/progress-format.md`.

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles. See `references/progress-format.md`.

### Phase 1: Worker i testy webhooka bez flagi

#### Automated

- [x] 1.1 Przypadki webhooka przechodzą (`webhook opis`, `webhook przyjmuje`, `webhook bez flagi`) — 2bc8b71
- [x] 1.2 Strona i zdrowie bez zmian (`test/strona.test.js`) — 2bc8b71

### Phase 2: Starter na żywo, wstęp CLAUDE.md i pełny zestaw

#### Automated

- [x] 2.1 Starter przechodzi na instancji lokalnej (`test/na-zywo-webhook.test.js`) — 9f5713b
- [x] 2.2 `CLAUDE.md` bez flagi (`grep -c "flag"` zwraca 0) — 9f5713b
- [x] 2.3 Pełny zestaw i zmienione pliki w planie (`node --test` i `validate_change.py --rules 6`) — 9f5713b
