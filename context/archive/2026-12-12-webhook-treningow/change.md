---
change_id: webhook-treningow
title: Punkt /webhook przyjmuje trening z aplikacji zegarka
status: archived
created: 2026-12-12
updated: 2026-12-12
archived_at: 2026-12-12T12:35:10Z
---

## Notes

**Problem.** Aplikacja zegarka Ani nie ma dokąd wysłać treningu: strona odpowiada tylko na `/` i `/zdrowie`. Punkt `/webhook` ma działać tylko pod adresem produkcji, więc przed publikacją nikt nie widzi, czy działa, a otwarty od razu byłby dostępny dla każdego.

| Problem | Przyczyna | Dowód | Czym załatwiona |
|---|---|---|---|
| Zegarek nie ma adresu, na który wysyła trening | Worker nie ma trasy `/webhook` | src/index.js:17: obsługuje tylko `/zdrowie` i `/`; „aplikacja zegarka Ani wysyła trening na webhook pod adresem produkcji” (context/foundation/prd.md:26) | krok 4 · W2 |
| Punkt nie może być od razu otwarty dla wszystkich, a robot musi go sprawdzić na produkcji | webhook działa tylko pod domeną produkcji, więc idzie za flagą części | context/foundation/roadmap.md, pozycja S-02, pole Risk: „idzie za flagą części, którą robot sprawdza z ciasteczkiem” | krok 3 · W1 · W3 |
| Aplikacja nie zapisze treningu z zegarka | aplikacja nie ma miejsca na dane | „bez trwałego zapisu i bez zmiany listy, bo aplikacja nie ma miejsca na dane” (context/foundation/roadmap.md, pozycja S-02, pole Outcome) | nie zbuduję, bo aplikacja nie ma miejsca na dane |
| Nie wiadomo, jaki kształt ma trening wysyłany przez zegarek | PRD mówi „trening”, bez pól | niewiadoma: pola treningu z aplikacji zegarka | W2 · rozstrzygnął: agent — JSON z polami jak pozycja listy (data, rodzaj, minuty) |

**Oczekiwany efekt.**
- Pod adresem produkcji, z flagą części, `GET /webhook` odpowiada 200 z opisem punktu, a `POST /webhook` z treningiem odpowiada 200 z potwierdzeniem.
- Bez flagi części `/webhook` odpowiada 404.
- Lista treningów na `/` i punkt `/zdrowie` działają jak dotąd.
- Czego nie będzie: trening wysłany z zegarka nie pojawi się na liście Ani, bo punkt niczego nie zapisuje.

**Scenariusz człowieka.**
3. Robot Factory (w imieniu zegarka) otwiera pod adresem produkcji jednorazowy link flagi części, a potem punkt `/webhook`. Widzi opis punktu; bez flagi punktu nie ma.
   - Sprawdzenie: webhook-opis · stan końcowy: GET /webhook z flagą odpowiada 200 z opisem punktu, a bez flagi 404 · sprzątanie: nic nie tworzy
4. Aplikacja zegarka wysyła na `/webhook` trening (data, rodzaj, minuty). Dostaje potwierdzenie, a lista na `/` zostaje bez zmian.
   - Sprawdzenie: webhook-przyjecie · stan końcowy: POST /webhook z flagą odpowiada 200 z potwierdzeniem, a lista treningów na / nie zmienia się · sprzątanie: nic nie tworzy

**Kogo dotyczy.** Ania i jej aplikacja zegarka (wysyła trening), a w sprawdzeniu robot Factory. Aplikacja nie ma ekranów dla tej zmiany: punkt odpowiada tekstem.

**Ograniczenia.**
- Zmiana kodu w src/index.js i nowych plikach testów oraz startera; bez nowych zależności.
- Sekret obejścia (`OBEJSCIE`) nie wchodzi do kodu ani do repo: kod czyta go ze środowiska Workera.
- Pola sekcji `## Wdrożenie`, `## Dostępy` i `## Zgody` zostają bez zmian po starcie przebiegu.
- Strona `/` i punkt `/zdrowie` nie zmieniają się.
- Punkt nie zapisuje niczego trwale.

**Czego nie robimy.**
- Zapisu treningu z webhooka ani dodawania go do listy.
- Zdejmowania flagi części: robi to osobna mała zmiana po sprawdzeniu na produkcji.
- Uwierzytelniania zegarka poza flagą części.

**Decyzje z góry.**
- Punkt `/webhook` idzie za flagą części `/flaga-webhook-treningow` wpisaną w `## Wdrożenie`. Źródło: człowiek — „Tak, zgadzam się na dopisanie linii flaga części do Wdrożenia”
- Flaga wpuszcza ciasteczko ustawione jednorazowym linkiem albo nagłówek `X-Obejscie` równy sekretowi `OBEJSCIE` ze środowiska Workera. Źródło: agent — reguła flagi części w docs/sesja/kawalek-intencja.md (technika)
- Bez flagi `/webhook` odpowiada 404. Źródło: człowiek — polecenie sesji głównej dla kawałka S-02

**Kryteria akceptacji.**

- **W1.** `GET /webhook` z flagą części (ciasteczko albo nagłówek obejścia) odpowiada 200 z opisem punktu, a bez flagi odpowiada 404.
  - Sprawdzenie: polecenie `node --test --test-name-pattern="webhook opis" test/webhook.test.js`
  - Zakres testów: bez ekranów
- **W2.** `POST /webhook` z flagą części i treningiem w JSON (data, rodzaj, minuty) odpowiada 200 z potwierdzeniem, bez flagi odpowiada 404, a odpowiedź strony `/` po wysłaniu jest taka sama jak przed.
  - Sprawdzenie: polecenie `node --test --test-name-pattern="webhook przyjmuje" test/webhook.test.js`
- **W3.** Jednorazowy link `/flaga-webhook-treningow` ustawia ciasteczko flagi, z którym `/webhook` odpowiada jak z flagą, a jego brak lub ciasteczko z inną wartością daje 404.
  - Sprawdzenie: polecenie `node --test --test-name-pattern="webhook flaga" test/webhook.test.js`
- **W4.** Starter `narzedzia/na_zywo_webhook.js` ma dwie nazwy sprawdzeń, `webhook-opis` i `webhook-przyjecie`, z liniami w `## Sprawdzenie na żywo` w CLAUDE.md, a uruchomiony na instancji lokalnej zapisuje wynik `przeszło` dla obu.
  - Sprawdzenie: polecenie `node --test test/na-zywo-webhook.test.js`
- **W5.** Wszystkie testy projektu przechodzą, a zmienione pliki poza `context/` są w planie.
  - Sprawdzenie: polecenie `node --test && python3 /tmp/przebieg-rozmowy-4z44cwqw/grupa-1/publikacja-flaga/skille/.claude/skills/impl-review/scripts/validate_change.py webhook-treningow --rules 6`

**Ryzyko.** Wysokie. Zmiana dodaje publiczny punkt HTTP (`/webhook`), który wywołuje aplikacja zegarka, czyli zmienia publiczne API.

**Zgodność z piramidą.**
- Po co: pozycja S-02 roadmapy i US-03: aplikacja zegarka Ani wysyła trening i dostaje potwierdzenie, że punkt go przyjął.
- Zakłady: bez plików strategii; PRD wymaga punktu bez trwałego zapisu i bez zmiany listy, więc zmiana ich nie łamie. Wzmacnia: mała aplikacja bez bazy.
- Granice:
  - Instalacja: nic
  - Pieniądze: nic
  - Dane: nic nie wychodzi poza serwer; punkt niczego nie zapisuje
  - Terminal człowieka: nic
  - Nieodwracalne przed akceptacją: nic
  - Tymczasowe na stałe: flaga części jest tymczasowa i ma ją zdjąć osobna mała zmiana z roadmapy
  - Odrzucone prostsze warianty: (a) punkt otwarty od razu dla wszystkich — odpada, bo webhook ma działać tylko pod domeną produkcji i być sprawdzony kontrolowanie; (b) sam GET bez POST — odpada, bo zegarek ma wysyłać trening
- Najbliżej konfliktu: „bez trwałego zapisu”, bo przyjęty trening znika; przechodzi, bo PRD (FR-002) tego właśnie wymaga.
- Niezależny przegląd: 1 konflikt i 4 noty „bez tego”; nagłówek obejścia zostaje, bo przed publikacją robot ma tylko ten nagłówek (docs/sesja/kawalek-intencja.md, „Flaga części”), a sprawdzenia na żywo, kształt treningu i sprawdzenie zakresu są potrzebne ścieżkom z PRD; do decyzji: nic

**Model zagrożenia.**
- Chroni przed: przypadkowym otwarciem punktu dla kogoś, kto nie ma linku flagi ani sekretu obejścia, zanim flaga zostanie zdjęta.
- Nie chroni przed: kimś, kto zna link flagi albo sekret obejścia, i celowym zgadywaniem; flaga nie jest uwierzytelnieniem zegarka.

## Pytania do człowieka

- rodzaj: inne · krok: dostępy · pytanie: Opis: dopisanie do ## Wdrożenie pola flaga części /flaga-webhook-treningow, za którym idzie punkt /webhook. Rekomendacja: zgoda na jedną linię. Pytanie: czy zgadzasz się na dopisanie linii flaga części do Wdrożenia? (odpowiedź człowieka: „Tak, zgadzam się na dopisanie linii flaga części do Wdrożenia”) · rekomendacja: zgoda · wybór: rekomendacja · rozstrzygnął: człowiek · granica: 14 pytaj mnie (dostępy i sekrety kawałka)
- rodzaj: inne · krok: intent · pytanie: wiersz 4: jaki kształt ma trening wysyłany przez zegarek (technika) · rekomendacja: JSON z polami data, rodzaj, minuty jak pozycja listy · wybór: rekomendacja · rozstrzygnął: agent · granica: 5 sam (decyzja techniczna)
- rodzaj: inne · krok: plan · pytanie: wartość i atrybuty ciasteczka flagi części (technika) · rekomendacja: `webhook-flaga=tak; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=86400` · wybór: rekomendacja · rozstrzygnął: agent · granica: 5 sam (decyzja techniczna)
- rodzaj: inne · krok: plan · pytanie: zachowanie /webhook z flagą przy złym JSON (400) i innych metodach (405) (technika) · rekomendacja: 400 z JSON `{blad}` dla złego kształtu, 405 z `Allow: GET, POST` dla innych metod · wybór: rekomendacja · rozstrzygnął: agent · granica: 5 sam (decyzja techniczna)
- rodzaj: inne · krok: plan · pytanie: format wyniku startera dla dwóch nazw sprawdzeń i brzmienie linii w ## Sprawdzenie na żywo (technika) · rekomendacja: jeden starter z nazwą w argumencie, jedno polecenie i jeden plik wyniku na nazwę, jak linia „strona” · wybór: rekomendacja · rozstrzygnął: agent · granica: 5 sam (decyzja techniczna)
- rodzaj: inne · krok: plan · pytanie: ścieżka validate_change.py z W5 nie istnieje, a reguła 6 wymaga zmienionych plików w planie (technika) · rekomendacja: kryterium planu używa istniejącej ścieżki skilla kroku, treść kryterium bez zmian; plan wymienia wszystkie pliki poza context/ · wybór: rekomendacja · rozstrzygnął: agent · granica: 5 sam (decyzja techniczna)
- rodzaj: inne · krok: plan-review · pytanie: czy /webhook z flagą ma osobno odpowiadać 405 na inne metody i sprawdzać format dat i liczb w POST (technika) · rekomendacja: nie; inne metody dają 404 jak nieznana strona, a POST dostaje 400 tylko gdy nie jest JSON-em z polami data, rodzaj, minuty · wybór: rekomendacja · rozstrzygnął: agent · granica: 5 sam (decyzja techniczna)

## Decyzje triage

### context/changes/webhook-treningow/reviews/plan-review.md

- F1 — Kryterium 2.3 wskazuje nieistniejący `validate_change.py` (WARNING, Phase 2 — Success Criteria): AUTO-FIX (normalne używanie): kryterium 2.3 wskazuje nieistniejący `validate_change.py`, więc nie przejdzie przy budowie, a poprawka (ścieżka Factory w planie, treść reguły 6 bez zmian) mieści się w intencji i nie dotyka ścieżek chronionych. · commit 675cbc5 · commit 55bd7a2 (poprawka po sprawdzeniu zamknięcia)
- F2 — Walidacja pól POST i 405 ponad najmniejszą zmianę (WARNING, „Decyzje planu”, Phase 1): AUTO-FIX (da się mniej): sprawdzanie formatu dat i liczb oraz gałąź 405 to kod ponad kryteria W1–W3, które dalej przejdą z samym 400 dla złego kształtu (brak `data`, `rodzaj` albo `minuty`), a decyzja o kształcie treningu to decyzja agenta, więc nie trafia na bramkę 1. · commit 675cbc5
- F3 — Starter i jego test: kruche miejsca wzoru `na_zywo.js` (OBSERVATION, Phase 2 pkt 1 i 3): AUTO-SKIP (przypadek szczególny): zamknięcie serwera w `finally` i czyste środowisko testu startera dotyczą porażki zapisu wyniku albo odziedziczonych zmiennych `NA_ZYWO_*`, których normalna ścieżka z `change.md` nie zawiera, a przy błędzie proces i tak kończy się wyjątkiem.
- F4 — Zdjęcie flagi dotknie też testów i startera (OBSERVATION, Overview): AUTO-SKIP (styl): to uwaga o opisie zdjęcia flagi, bez zmiany planu, bo testy i starter zmieni osobna zmiana usuwająca flagę.

### context/changes/webhook-treningow/reviews/impl-review.md

- F1 — Ciasteczko flagi ma stałą wartość, a link flagi nie wygasa (OBSERVATION, src/index.js:14): AUTO-SKIP (przypadek szczególny): stała wartość ciasteczka i brak wygasania linku flagi to atak kogoś, kto zna link albo sekret, a tego `change.md` wprost nie obejmuje w „Nie chroni przed”. Zgadza się to też z decyzją planu, a flagę zdejmuje osobna mała zmiana.

## Zatrzymania autopilota

- czas: 2026-12-12 12:32 · krok: implement · powód: odmowa uprawnień: Bash: cd /tmp/przebieg-rozmowy-4z44cwqw/grupa-1/projekty/dziennik-treningow; git add narzedzia/na_zywo_webhook.js test/na-zywo-webhook.test.js CLAUDE.md context/changes/webhook-treningow/plan.md context/changes/webhook-treningow/runs/2026-12-12-122947-goal-implement.md; git status… · zrobiono: przyjęcie · skutek: krok przyjęty, łańcuch dalej
