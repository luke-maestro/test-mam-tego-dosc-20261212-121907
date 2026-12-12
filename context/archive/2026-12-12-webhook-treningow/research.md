# Research: Punkt /webhook za flagą części

## Detailed Findings

### Worker (`src/index.js`)

- `fetch(request)` obsługuje tylko `/zdrowie` (200 `ok`) i `/` (lista), reszta to 404 „nie ma takiej strony” (`src/index.js:16-25`). Brak trasy `/webhook` i `/flaga-webhook-treningow` (W1–W3 do zbudowania).
- Worker nie przyjmuje drugiego argumentu `env`, więc dziś nie czyta `OBEJSCIE`. Trzeba dodać `fetch(request, env)`.
- Brak kodu ciasteczek, nagłówka `X-Obejscie` i parsowania JSON.
- `TRENINGI` jest stałą w pamięci (`src/index.js:4-7`), `strona()` jest czystą funkcją (`src/index.js:9`). Odpowiedź `/` po POST będzie taka sama, o ile POST nie dotyka `TRENINGI` (W2).
- `html()` w `src/odpowiedz.js:2` daje tylko odpowiedź HTML. Odpowiedzi tekstowe i JSON trzeba budować wprost, tak jak robi to `/zdrowie`.

### Sekret `OBEJSCIE` w środowisku

- Wdrożenia przekazują go jako `--var "OBEJSCIE:..."` (`.github/workflows/wgranie.yml:26`, `.github/workflows/start.yml:23`), więc na Cloudflare trafia do `env.OBEJSCIE`. `wlaczenie.yml` nie ustawia go sam (wdraża sprawdzoną wersję).
- Lokalnie `instancja(port, host, env)` przekazuje `env` do `worker.fetch(request, env)` (`narzedzia/lokalnie.js:16-17`). Uruchomienie wprost bierze `OBEJSCIE` z `process.env` (`narzedzia/lokalnie.js:30`).
- Pułapka: gdy `env.OBEJSCIE` jest `undefined` (np. test bez env albo uruchomienie lokalne bez zmiennej), porównanie `naglowek === env.OBEJSCIE` z brakującym nagłówkiem (`null`/`undefined`) nie może wpuszczać. Flaga ma wymagać niepustego sekretu.
- Wartość ciasteczka nie jest nigdzie określona. Link `/flaga-webhook-treningow` ma ustawić ciasteczko o stałej wartości (np. `webhook=1`). W3 wymaga, żeby „ciasteczko z inną wartością” dawało 404.

### Testy

- Jest tylko `test/strona.test.js`, który woła `worker.fetch(new Request(...))` bez `env` (`test/strona.test.js:11-15`). Nie ma `test/webhook.test.js` ani `test/na-zywo-webhook.test.js` (W1–W4).
- Wzór testu: import `worker` z `../src/index.js` i `worker.fetch(Request, env)`. Nazwy testów muszą pasować do wzorców z kryteriów: „webhook opis”, „webhook przyjmuje”, „webhook flaga”.

### Starter sprawdzenia na żywo

- `narzedzia/na_zywo.js` robi jedno sprawdzenie („strona”). Z `PORT` uruchamia `instancja` z losowym `OBEJSCIE` i tym samym w nagłówku `X-Obejscie`. Bez `PORT` sprawdza adres z `NA_ZYWO_ADRES` z nagłówkami z `NA_ZYWO_OBEJSCIE_NAGLOWEK`/`NA_ZYWO_OBEJSCIE` i `NA_ZYWO_CIASTECZKO` (`narzedzia/na_zywo.js:10-17`). Wynik idzie do pliku `NA_ZYWO_WYNIK` jako JSON (`narzedzia/na_zywo.js:30-33`).
- Brakuje `narzedzia/na_zywo_webhook.js` z dwoma nazwami sprawdzeń, `webhook-opis` i `webhook-przyjecie`. Brakuje też linii w `## Sprawdzenie na żywo` w `CLAUDE.md`, gdzie jest tylko `strona` (W4).
- Format pliku wyniku dla dwóch nazw w jednym starterze nie wynika z kodu. `na_zywo.js` zapisuje jeden obiekt z `wynik`. Plan musi ustalić, czy starter bierze nazwę sprawdzenia z argumentu/zmiennej, czy zapisuje wynik per nazwa. Wzór z linii „strona” to jedno polecenie na nazwę.
- Przed publikacją robot ma tylko nagłówek `X-Obejscie` (sekcja `## Wdrożenie`: `obejście ochrony: X-Obejscie obejscie`). Starter bez `PORT` dostaje nagłówek i ciasteczko od autopilota, więc obie ścieżki flagi działają.

### Dokumenty

- PRD: kroki 3 i 4 oraz FR-002 (`context/foundation/prd.md:21-32`) potwierdzają zachowanie i nazwy sprawdzeń. Roadmapa S-02 (`context/foundation/roadmap.md:43-52`) dodaje, że flagę usuwa osobna mała zmiana.
- `context/foundation/lessons.md` nie istnieje, więc nie ma lekcji do zastosowania. `change.md` odwołuje się do `docs/sesja/kawalek-intencja.md`, którego nie ma w repo (`docs/` nie istnieje), więc regułę flagi czytam tylko z `change.md`.
- Kształt treningu: `change.md` rozstrzyga JSON `{data, rodzaj, minuty}`. Walidacja i kod odpowiedzi dla złego JSON nie są określone (kryteria mówią tylko o 200 i 404).

## Code References

- `src/index.js:15-26` — jedyny handler `fetch(request)`, trasy `/zdrowie` i `/`, reszta 404.
- `src/index.js:4-7` — `TRENINGI`, stała w pamięci. Nie zmieniać przy POST.
- `src/odpowiedz.js:2` — `html()`, jedyny pomocnik odpowiedzi.
- `narzedzia/lokalnie.js:9-27` — `instancja(port, host, env)` przekazuje `env` do `worker.fetch` i obsługuje body POST.
- `narzedzia/na_zywo.js:10-34` — wzór startera: instancja lokalna z losowym `OBEJSCIE`, nagłówki, zapis wyniku.
- `.github/workflows/wgranie.yml:26` — `OBEJSCIE` jako `--var` Workera.
- `test/strona.test.js:11-15` — wzór testu `worker.fetch` (bez `env`).
- `context/foundation/prd.md:21-32` — scenariusz, nazwy sprawdzeń, FR-002.

## Architecture Insights

- Jeden plik Workera, ES modules, bez zależności. Trasy to `if (url.pathname === ...)`. Nowa trasa pasuje do tego wzoru, a flagę warto zrobić jedną małą funkcją (np. `maFlage(request, env)`), żeby zdjęcie flagi było jedną małą zmianą (usunięcie wywołania i funkcji).
- Kolejność w `fetch`: `/flaga-webhook-treningow` (ustawia ciasteczko, `Set-Cookie`, `HttpOnly`, `Secure`, `Path=/`), potem `/webhook` ze sprawdzeniem flagi. Bez flagi zwracać dokładnie to samo 404 co dla nieznanej strony, żeby nie ujawniać punktu.
- Obsługa metod: `GET` (opis), `POST` (potwierdzenie). Inne metody z flagą (np. 405) to decyzja planu, a bez flagi zawsze 404.
- Sekret tylko z `env.OBEJSCIE`; nie wpisywać go do kodu, testów ani repo (testy używają własnej wartości w `env`). Porównanie sekretu z odrzuceniem pustego.
- `Secure` na ciasteczku nie przeszkadza na produkcji (https). Lokalnie starter idzie przez nagłówek, więc ciasteczko nie jest potrzebne po http.
- Lokalna instancja i starter muszą przekazywać body POST. `instancja` już to robi.
- Zmiana `CLAUDE.md` dotyczy tylko `## Sprawdzenie na żywo`. Sekcje `## Wdrożenie`, `## Dostępy` i `## Zgody` zostają bez zmian (`change.md`, Ograniczenia).

## Wcześniejsze zmiany tego problemu

- brak

## Open Questions

- Wartość ciasteczka flagi i jego atrybuty (`Max-Age`, `Secure`, `HttpOnly`, `SameSite`) nie są zadane. Plan ma wybrać stałą wartość i opisać ją w teście „webhook flaga”.
- Zachowanie `POST /webhook` z flagą, ale z niepoprawnym JSON lub brakującymi polami (400?) oraz inne metody z flagą (405?). Kryteria tego nie opisują, więc plan musi to ustalić albo wprost pominąć.
- Format wyniku startera `na_zywo_webhook.js` dla dwóch nazw sprawdzeń (jedno polecenie z nazwą w argumencie, czy dwa pliki wyników) oraz brzmienie linii w `## Sprawdzenie na żywo`. Wzór z jednej linii „strona” tego nie rozstrzyga.
- Wywołanie `validate_change.py` z W5 jest poza repo i nie sprawdzałem go. Reguła 6 (zmienione pliki poza `context/` są w planie) wymaga, żeby plan wymienił `src/index.js`, `test/webhook.test.js`, `test/na-zywo-webhook.test.js`, `narzedzia/na_zywo_webhook.js` i `CLAUDE.md`.
