---
change_id: zdjecie-flagi-webhooka
title: Punkt /webhook działa dla każdego, bez flagi części
status: archived
created: 2026-12-12
updated: 2026-12-12
archived_at: 2026-12-12T12:49:55Z
---

## Notes

**Problem.** Punkt `/webhook` odpowiada tylko z ciasteczkiem flagi albo z nagłówkiem obejścia, więc aplikacja zegarka Ani, która nie ma żadnego z nich, dostaje 404 i nie może wysłać treningu. Flaga miała być tylko na czas sprawdzenia punktu na produkcji, a to sprawdzenie już przeszło.

| Problem | Przyczyna | Dowód | Czym załatwiona |
|---|---|---|---|
| Zegarek bez flagi dostaje 404 z `/webhook` | blok flagi w kodzie wpuszcza tylko ciasteczko albo nagłówek obejścia | src/index.js:19-62 (blok „flaga części webhook-treningow”): trasa `/webhook` stoi za `maFlage`; „punkt /webhook działa tylko pod domeną produkcji, więc idzie za flagą części, którą robot sprawdza z ciasteczkiem, a autopilot usuwa małą zmianą” (context/foundation/roadmap.md, pozycja S-03, pole Risk) | krok 3 · krok 4 · Z1 · Z2 |
| Link flagi i ciasteczko zostają w kodzie bez potrzeby | flaga była tymczasowa, a jej zdjęcie to osobna pozycja | „usunięty kod flagi i pole `flaga części` z `## Wdrożenie`” (context/foundation/roadmap.md, pozycja S-03, pole Outcome) | Z3 |
| Sprawdzenia na żywo i testy zakładają flagę | starter i testy z S-02 oczekują 404 bez flagi | narzedzia/na_zywo_webhook.js:30, test/webhook.test.js:34 | Z4 |
| Punkt dalej nie zapisuje treningu | aplikacja nie ma miejsca na dane | „bez trwałego zapisu i bez zmiany listy” (context/foundation/prd.md, US-03) | nie zbuduję, bo aplikacja nie ma miejsca na dane |

**Oczekiwany efekt.**
- `GET /webhook` odpowiada każdemu 200 z opisem punktu, `POST /webhook` z JSON (data, rodzaj, minuty) 200 z potwierdzeniem, zły JSON 400, inna metoda 404.
- Kod nie ma linku `/flaga-webhook-treningow`, ciasteczka flagi ani sprawdzania nagłówka obejścia dla `/webhook`.
- Lista treningów na `/` i punkt `/zdrowie` działają jak dotąd.
- Czego nie będzie: link flagi przestanie istnieć i odpowie 404, a trening wysłany z zegarka nadal nie pojawi się na liście Ani, bo punkt niczego nie zapisuje.

**Scenariusz człowieka.**
3. Pod adresem produkcji otwieram punkt `/webhook` bez żadnego linku ani ciasteczka. Widzę opis punktu.
   - Sprawdzenie: webhook-opis · stan końcowy: GET /webhook odpowiada 200 z opisem punktu · sprzątanie: nic nie tworzy
4. Aplikacja zegarka wysyła na `/webhook` trening (data, rodzaj, minuty). Dostaje potwierdzenie, a lista na `/` zostaje bez zmian.
   - Sprawdzenie: webhook-przyjecie · stan końcowy: POST /webhook odpowiada 200 z potwierdzeniem, a lista treningów na / nie zmienia się · sprzątanie: nic nie tworzy

**Kogo dotyczy.** Ania i jej aplikacja zegarka, a w sprawdzeniu robot Factory. Zmiana nie ma ekranów: punkt odpowiada tekstem.

**Ograniczenia.**
- Zmiany w src/index.js, testach webhooka, starterze narzedzia/na_zywo_webhook.js i we wstępie CLAUDE.md; bez nowych zależności.
- `## Wdrożenie`, `## Dostępy` i `## Zgody` bez zmian (pole `flaga części` zdjął już program autopilota).
- Strona `/`, punkt `/zdrowie` i sekret obejścia (tylko przez środowisko, nie w kodzie ani repo) bez zmian.
- Punkt nie zapisuje niczego trwale.

**Czego nie robimy.**
- Zapisu treningu z webhooka ani dodawania go do listy.
- Uwierzytelniania zegarka innego niż dotąd (po zdjęciu flagi punkt jest otwarty, jak chce roadmapa).
- Zdejmowania ochrony pierwszej publikacji aplikacji: zdjęcie flagi części jej nie upublicznia.

**Decyzje z góry.**
- Flagę zdejmuje pozycja S-03 roadmapy bez pytania o zgodę. Źródło: człowiek — docs/sesja/koniec-kawalka-aplikacji.md, „Flaga części”: „Bez pytania: usunięcie flagi części nie upublicznia aplikacji”
- Zły JSON na `POST /webhook` dalej daje 400, a inna metoda 404, jak w S-02. Źródło: agent — kod z S-02 (technika)

**Kryteria akceptacji.**

- **Z1.** `GET /webhook` bez ciasteczka i bez nagłówka odpowiada 200 z opisem punktu.
  - Sprawdzenie: polecenie `node --test --test-name-pattern="webhook opis" test/webhook.test.js`
  - Zakres testów: bez ekranów
- **Z2.** `POST /webhook` bez ciasteczka i bez nagłówka, z JSON (data, rodzaj, minuty), odpowiada 200 z potwierdzeniem, zły JSON daje 400, inna metoda 404, a odpowiedź strony `/` po wysłaniu jest taka sama jak przed.
  - Sprawdzenie: polecenie `node --test --test-name-pattern="webhook przyjmuje" test/webhook.test.js`
- **Z3.** Kod nie ma linku `/flaga-webhook-treningow` (odpowiada 404 jak nieznana strona), ciasteczka flagi ani sprawdzania nagłówka obejścia dla `/webhook`, a wstęp CLAUDE.md nie mówi o fladze części.
  - Sprawdzenie: polecenie `node --test --test-name-pattern="webhook bez flagi" test/webhook.test.js`
- **Z4.** Starter `narzedzia/na_zywo_webhook.js` dla `webhook-opis` i `webhook-przyjecie` nie zakłada flagi i zapisuje wynik `przeszło` na instancji lokalnej.
  - Sprawdzenie: polecenie `node --test test/na-zywo-webhook.test.js`
- **Z5.** Wszystkie testy projektu przechodzą, a zmienione pliki poza `context/` są w planie.
  - Sprawdzenie: polecenie `node --test && python3 /tmp/przebieg-rozmowy-4z44cwqw/grupa-1/publikacja-flaga/skille/.claude/skills/impl-review/scripts/validate_change.py zdjecie-flagi-webhooka --rules 6`

**Ryzyko.** Wysokie. Zmiana zmienia publiczny punkt HTTP (`/webhook`) z chronionego flagą na otwarty dla każdego, czyli publiczne API i uprawnienia, kto go widzi.

**Zgodność z piramidą.**
- Po co: pozycja S-03 roadmapy i US-03: aplikacja zegarka Ani wysyła trening na `/webhook` bez linku flagi, a punkt go przyjmuje.
- Zakłady: bez plików strategii; PRD (FR-002) wymaga punktu pod adresem produkcji bez zapisu i bez zmiany listy, więc zmiana ich nie łamie; usuwa tymczasowy kod.
- Granice:
  - Instalacja: nic
  - Pieniądze: nic
  - Dane: nic nie wychodzi poza serwer; punkt niczego nie zapisuje
  - Terminal człowieka: nic
  - Nieodwracalne przed akceptacją: nic; zdjęcie flagi nie upublicznia aplikacji, a publikacja idzie zwykłą drogą wersji bez włączenia
  - Tymczasowe na stałe: nic; usuwa tymczasową flagę
  - Odrzucone prostsze warianty: (a) zostawić flagę i dodać drugi sposób wpuszczenia zegarka — odpada, bo roadmapa każe flagę zdjąć; (b) usunąć tylko pole `flaga części`, a kod zostawić — odpada, bo punkt dalej odpowiadałby 404
- Najbliżej konfliktu: „bez trwałego zapisu”, bo punkt otwarty dla wszystkich przyjmuje dane bez uwierzytelnienia; przechodzi, bo niczego nie zapisuje, a PRD (FR-002) tego wymaga.
- Niezależny przegląd: brak konfliktów; noty „bez tego” dotyczą formy bloku i zamykającego kryterium zakresu, nie kodu, a starter i jego test są wymuszone, bo starter z S-02 oczekuje 404 bez flagi, więc zostają

**Model zagrożenia.**
- Chroni przed: błędem w pozycji flagi, który zostawiłby 404 dla zegarka mimo zdjętej flagi (testy bez ciasteczka i bez nagłówka).
- Nie chroni przed: nadużyciem otwartego punktu przez obcą osobę (punkt niczego nie zapisuje i nie ma uwierzytelnienia zegarka) ani celowym zalewaniem żądaniami.

## Pytania do człowieka

- rodzaj: zakres · krok: intent · pytanie: wiersz 1: czy zdjęcie flagi wymaga pytania do człowieka (technika) · rekomendacja: bez pytania, zdjęcie flagi części nie upublicznia aplikacji · wybór: rekomendacja · rozstrzygnął: agent · granica: 5 sam (reguła z docs/sesja/koniec-kawalka-aplikacji.md)
- rodzaj: zakres · krok: plan · pytanie: czy `opis()` w starterze zachowuje drugie żądanie bez nagłówków, czy wystarczy jedno GET z nagłówkami (technika) · rekomendacja: na instancji lokalnej żądania bez żadnych nagłówków z wymaganym 200, pod adresem zdalnym jedno żądanie z nagłówkami ochrony, bo ochrona adresu odrzuciłaby żądanie bez obejścia · wybór: rekomendacja · rozstrzygnął: agent · granica: 1 sam (decyzja techniczna planu)
- rodzaj: zakres · krok: plan · pytanie: czy usunąć parametr `env = {}` z `fetch` w Workerze (technika) · rekomendacja: zostawić, bo `narzedzia/lokalnie.js` i testy wywołują `fetch` z `env`, a usunięcie nic nie daje · wybór: rekomendacja · rozstrzygnął: agent · granica: 1 sam (decyzja techniczna planu)

## Decyzje triage

### context/changes/zdjecie-flagi-webhooka/reviews/plan-review.md

- F1 — Kryterium 2.2 (`grep -c "flag" CLAUDE.md` = 0) nie może przejść (CRITICAL, Phase 2 — `CLAUDE.md`): AUTO-FIX (normalne używanie): Polecenie `grep -c "flag" CLAUDE.md` z kryterium 2.2 zwróci 1, bo ścieżka sekretu w `## Dostępy` zawiera `publikacja-flaga`. Faza 2 nie przejdzie przy zwykłej realizacji planu, a poprawka zmienia tylko kryterium planu, nie `change.md`. · commit fcae830
- F2 — Ścieżka `validate_change.py` w kryterium 2.3 i w tabeli decyzji nie istnieje (CRITICAL, Phase 2 — Success Criteria 2.3): AUTO-FIX (normalne używanie): Skryptu `validate_change.py` nie ma pod ścieżką z planu, więc polecenie 2.3 kończy się błędem i Z5 nie przejdzie. Poprawka podmienia w planie ścieżkę na istniejącą, z folderu Factory, a tekst Z5 w `change.md` zostaje bez zmian. · commit fcae830
- F3 — Kryterium 1.2 uruchamia cały plik testów w fazie przed ostatnią (WARNING, Phase 1 — Success Criteria 1.2): AUTO-SKIP (styl): `node --test test/strona.test.js` uruchamia dwa istniejące przypadki, więc kryterium 1.2 przechodzi i niczego nie łamie. Filtr przypadków dałby tu tylko porządek w opisie kryterium.
- F4 — Dokumenty `context/foundation/` dalej opisują flagę w kodzie (OBSERVATION, poza zakresem): AUTO-SKIP (styl): Opisy flagi w `infrastructure.md` i `test-plan.md` są nieaktualne, ale to tylko opis w dokumentach poza zakresem `change.md`. Uwaga zostaje jedną linią w raporcie, a poprawka pójdzie osobną zmianą dokumentów.

### context/changes/zdjecie-flagi-webhooka/reviews/impl-review.md

- F1 — Dokumenty foundation dalej opisują flagę w kodzie (OBSERVATION, context/foundation/infrastructure.md:6, context/foundation/test-plan.md:15): AUTO-SKIP (styl): Nieaktualny opis flagi w dokumentach poza zakresem `change.md`; poprawka pójdzie osobną zmianą dokumentów.
- F2 — CLAUDE.md:22 mówi, że startery wysyłają X-Obejscie (OBSERVATION, CLAUDE.md:22): AUTO-SKIP (styl): Nieprecyzyjna linia opisu, żadne kryterium się nie psuje; zmiana `CLAUDE.md` ogranicza się do wstępu.
- F3 — Opis w planie i zmiana prd.md rozjeżdżają się z planem (OBSERVATION, plan.md:153, context/foundation/prd.md): AUTO-SKIP (styl): Dotyczy tylko opisu planu; kod i kryteria Z1–Z5 przechodzą.
- F4 — POST /webhook nie waliduje typów ani zakresów pól (OBSERVATION, src/index.js): AUTO-SKIP (przypadek szczególny): Zachowanie z S-02, punkt niczego nie zapisuje, model zagrożenia nie chroni przed nadużyciem otwartego punktu.
