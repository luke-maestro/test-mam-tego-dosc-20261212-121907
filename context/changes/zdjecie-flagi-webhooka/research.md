# Research: zdjęcie flagi części z /webhook

`context/foundation/lessons.md` nie istnieje, więc żadnej lekcji nie czytałem. Sekcja „Czego nie wiem” w `**Uwagi ze szkicu.**` nie występuje, więc nie uruchamiałem sub-agenta.

## Detailed Findings

### Worker (`src/index.js`)

- Cały kod flagi jest w jednym bloku z komentarzami granicznymi, `src/index.js:19-65`: stała `CIASTECZKO_FLAGI` (:20), `maFlage` (:22-27), opis `OPIS_WEBHOOKA` (:29-31), `webhook` (:33-51) i `trasaFlagi` (:53-64).
- Tylko `CIASTECZKO_FLAGI`, `maFlage` i trasa linku w `trasaFlagi` są kodem flagi. `OPIS_WEBHOOKA` i `webhook` są właściwym punktem: GET daje opis, POST z `data`, `rodzaj` i `minuty` daje 200 z `{przyjete, trening}`, zły JSON lub brak pola daje 400, inna metoda daje 404 (`nieMaStrony`). Te kryteria z „Oczekiwany efekt” już spełnia. Brakuje tylko tego, żeby były osiągalne bez flagi.
- Jedyna bramka to `src/index.js:62`: `/webhook && maFlage(...)`. Link `/flaga-webhook-treningow` jest w :54-61.
- `fetch` wywołuje `trasaFlagi(request, env, url)` w :76-77 po `/zdrowie` i `/`. Po zdjęciu flagi `fetch` ma wywoływać `webhook(request)` dla `/webhook` bezpośrednio, a link flagi ma wpaść w `nieMaStrony()`.
- Parametr `env = {}` w `fetch` (:68) służył tylko flagi. `env.OBEJSCIE` nie jest już czytany nigdzie w kodzie poza `maFlage`. Strona `/` i `/zdrowie` nie czytają `env`.

### Testy webhooka (`test/webhook.test.js`)

- Nazwy testów pasują do wzorców z kryteriów. Prefiks „webhook opis” dotyczy Z1, „webhook przyjmuje” dotyczy Z2, a „webhook flaga” dotyczy starego W3. Z3 wymaga nowego wzorca „webhook bez flagi”, którego jeszcze nie ma.
- Do przepisania lub usunięcia są testy zakładające flagę:
  - :22-26 i :28-32: opis z nagłówkiem lub ciasteczkiem. Po zmianie opis ma działać bez nich.
  - :34-39: „webhook opis bez flagi: 404”, czyli odwrotność Z1.
  - :41-53: zły sekret i brak `env.OBEJSCIE` dają 404. Zdejmowane razem z flagą.
  - :55-62: „webhook przyjmuje poprawny trening” używa `NAGLOWEK`. Z2 wymaga wersji bez nagłówka. Porównanie strony `/` przed i po POST już tam jest.
  - :64-67 i :69-74: „z ciasteczkiem” i „bez flagi: 404”. Drugi test jest odwrotnością Z2.
  - :76-88: 400 dla złego JSON używa `NAGLOWEK`. Po zmianie ma działać bez nagłówka.
  - :90-95: inna metoda daje 404. Używa `NAGLOWEK`.
  - :97-115: dwa testy „webhook flaga” (link ustawia ciasteczko). Znikają, a w ich miejsce wchodzi test „webhook bez flagi”: link daje 404 jak nieznana strona, a odpowiedź nie ma `set-cookie`.
- Wzorce z Z1 i Z2 dopasowują się też do starych nazw, więc po zmianie żaden test pasujący do wzorca nie może zakładać flagi.

### Starter sprawdzenia na żywo (`narzedzia/na_zywo_webhook.js`) i jego test

- `opis()` (:20-33) wysyła GET z nagłówkami flagi, drugie GET bez i wymaga 404 (:29-31). Po zdjęciu flagi to sprawdzenie zawsze da „nie przeszło”, bo bez flagi jest 200 (Z4).
- `przyjecie()` (:35-49) czyta listę i wysyła POST z nagłówkami flagi, a w `powod` i `dowod` używa słowa „z flagą”. Logika przyjęcia (200, `przyjete === true`, lista bez zmian) jest dobra, zostaje do czyszczenia nagłówków i opisów.
- Nagłówek (:1-4) i linie :12-17 opisują flagę: `OBEJSCIE` w instancji lokalnej, `X-Obejscie`, ciasteczko z `NA_ZYWO_*`. `NA_ZYWO_OBEJSCIE_NAGLOWEK` i `NA_ZYWO_CIASTECZKO` wzorem `narzedzia/na_zywo.js:12-17` dotyczą ochrony pierwszej publikacji. Przy sprawdzaniu wersji pod adresem z ochroną (`adres wersji`, `obejście ochrony` w `## Wdrożenie`) nagłówek obejścia ochrony nadal jest potrzebny, bo ochrona całego adresu zostaje. Czyli `naglowki` w starterze nie można wyrzucić bez reszty, trzeba tylko przestać zakładać flagę części i oczekiwać 404 bez niej.
- `test/na-zywo-webhook.test.js:24-40` uruchamia oba sprawdzenia na instancji lokalnej, z poleceń z `## Sprawdzenie na żywo` w CLAUDE.md, i wymaga `wynik === "przeszło"`. Test nie zakłada flagi, ale po zdjęciu flagi przechodzi tylko po poprawce startera. Z4 wskazuje ten plik bez zmian testu, więc sam test może zostać.

### CLAUDE.md

- Wstęp (`CLAUDE.md:3`) mówi o fladze części: „Punkt webhooka ... idzie za flagą części (pole „flaga części”) do małej zmiany, która ją usuwa”. Z3 wymaga, żeby wstęp o fladze nie mówił. To zdanie jest do usunięcia lub przepisania.
- `## Wdrożenie` nie ma już pola `flaga części` (zdjęte w `a274105`), więc nic do zdjęcia tam.
- Linia :22 o `OBEJSCIE` i `X-Obejscie` w starterach dotyczy ochrony pierwszej publikacji i zostaje. `## Wdrożenie` i `## Dostępy` bez zmian (Ograniczenia).

### Sekret `OBEJSCIE` poza kodem flagi

- `.github/workflows/wgranie.yml:25-26` i `start.yml:22-23` przekazują `OBEJSCIE` jako `--var`. `narzedzia/lokalnie.js:2,30` i `narzedzia/na_zywo.js:12-16` też go używają. Ochrona pierwszej publikacji działa poza Workerem (adres z ochroną), więc te miejsca zostają.
- Po zdjęciu flagi sekret nie jest czytany w `src/index.js`, ale zmiennej w workflow nie wolno ruszać (Ograniczenia: „sekret obejścia ... bez zmian”).

## Code References

- `src/index.js:19-65` — blok flagi do usunięcia (z wyjątkiem `OPIS_WEBHOOKA` i `webhook`, które zostają)
- `src/index.js:62` — jedyna bramka `maFlage` przed `/webhook`
- `src/index.js:54-61` — link `/flaga-webhook-treningow` z `Set-Cookie`
- `src/index.js:68-78` — `fetch(request, env = {})`; miejsce na bezpośrednią trasę `/webhook`
- `test/webhook.test.js:22-115` — testy zakładające flagę, do przepisania
- `narzedzia/na_zywo_webhook.js:20-33` — `opis()` wymaga 404 bez flagi, do zmiany
- `narzedzia/na_zywo_webhook.js:35-49` — `przyjecie()` do oczyszczenia z „z flagą”
- `test/na-zywo-webhook.test.js:24-40` — test startera (Z4), bez zmian
- `CLAUDE.md:3` — wstęp o fladze części (Z3)
- `.github/workflows/wgranie.yml:25-26` — `OBEJSCIE` jako `--var`, zostaje

## Architecture Insights

- Zmiana jest usunięciem z zachowaniem: `webhook()` i `OPIS_WEBHOOKA` zostają bez zmian, a znika tylko bramka, link, ciasteczko i `maFlage`. Plan z S-02 trzymał flagę w jednym bloku właśnie po to.
- Kolejność tras w `fetch`: `/zdrowie`, `/`, `/webhook`, reszta 404. Link flagi ma wpaść w ostatnie 404, więc test Z3 powinien porównać jego odpowiedź z odpowiedzią nieznanej strony.
- Testy wywołują `worker.fetch(Request, env)`. Po zdjęciu flagi nie potrzebują `ENV` ani nagłówków. Przynajmniej jeden test powinien przekazać `env` z `OBEJSCIE` i nagłówek obejścia, żeby wykazać, że kod go nie sprawdza i niczego nie zmienia (Z3: brak sprawdzania nagłówka dla `/webhook`).
- Nazwy testów muszą pasować do wzorców z kryteriów: „webhook opis” (Z1), „webhook przyjmuje” (Z2), „webhook bez flagi” (Z3). Wzorzec `--test-name-pattern` dopasowuje się do podciągu, więc stare testy „webhook flaga” nie mogą zostać pod nazwą pasującą do Z1/Z2 w wersji zakładającej flagę.
- Starter musi dalej wysyłać `naglowki` ochrony (obejście ochrony publikacji, ciasteczko autopilota), ale już nie wymagać 404 bez nich dla `/webhook`. Sprawdzenie „bez flagi” w `opis()` można zastąpić tym, że GET bez żadnych nagłówków też daje 200, albo zostawić jedno GET z `naglowki`. To decyzja planu.
- Z5 wymaga, żeby zmienione pliki poza `context/` były w planie: `src/index.js`, `test/webhook.test.js`, `narzedzia/na_zywo_webhook.js`, `CLAUDE.md` (z Ograniczeń).

## Wcześniejsze zmiany tego problemu

- `webhook-treningow` (`context/archive/2026-12-12-webhook-treningow/`) — dodała `/webhook` za flagą części i starter `na_zywo_webhook.js`; zdjęcie flagi odłożyła na osobną małą zmianę (ta). To nie jest nieudana próba tego samego problemu, więc reguła 9 (dwie zmiany) nie dotyczy.

## Open Questions

- Czy `opis()` w starterze ma zachować drugie żądanie bez nagłówków (sprawdzenie, że 200 jest dla każdego), czy wystarczy jedno GET z `naglowki`? Kod nie rozstrzyga; Z4 mówi tylko „nie zakłada flagi”. Rekomendacja: zostawić oba żądania i wymagać 200 w obu, bo to bezpośrednio pokrywa „odpowiada każdemu”. Przy sprawdzeniu pod adresem z ochroną drugie GET bez nagłówka obejścia dostałoby odmowę ochrony, więc trzeba to rozstrzygnąć w planie.
- Czy usunąć `env = {}` z `fetch`? Po zdjęciu flagi nic go nie czyta, ale `test/strona.test.js` i `narzedzia/lokalnie.js` wywołują `fetch` z `env`, więc bezpieczniej zostawić.
