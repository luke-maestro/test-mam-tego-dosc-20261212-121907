// Sprawdzenie na żywo punktu /webhook według wzoru narzedzia/na_zywo.js.
// Pierwszy argument wybiera sprawdzenie: webhook-opis albo webhook-przyjecie. Z PORT starter uruchamia instancję
// Workera z losowym sekretem OBEJSCIE w jej środowisku i wysyła żądania bez żadnych nagłówków; bez PORT sprawdza
// NA_ZYWO_ADRES z nagłówkiem i ciasteczkiem ochrony z NA_ZYWO_*. Plik wyniku pod NA_ZYWO_WYNIK.
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { instancja } from "./lokalnie.js";

const nazwa = process.argv[2];
const lokalny = process.env.PORT ? randomUUID() : "";
const serwer = lokalny
  ? await instancja(process.env.PORT, process.env.HOST || "127.0.0.1", { OBEJSCIE: lokalny })
  : null;
const adres = process.env.NA_ZYWO_ADRES;
const naglowki = {};
if (process.env.NA_ZYWO_OBEJSCIE_NAGLOWEK) naglowki[process.env.NA_ZYWO_OBEJSCIE_NAGLOWEK] = process.env.NA_ZYWO_OBEJSCIE;
if (process.env.NA_ZYWO_CIASTECZKO) naglowki.cookie = process.env.NA_ZYWO_CIASTECZKO;
const TRENING = { data: "2026-12-11", rodzaj: "bieg", minuty: 40 };

async function opis() {
  const z = await fetch(new URL("/webhook", adres), { headers: naglowki });
  const tekst = await z.text();
  const dowod = `GET /webhook: HTTP ${z.status}`;
  if (z.status !== 200 || !tekst.includes("/webhook")) {
    return { wynik: "nie przeszło", powod: `GET odpowiada HTTP ${z.status} bez opisu /webhook`, dowod };
  }
  return { wynik: "przeszło", powod: "GET 200 z opisem /webhook", dowod };
}

async function przyjecie() {
  const lista = async () => (await fetch(new URL("/", adres), { headers: naglowki })).text();
  const przed = await lista();
  const z = await fetch(new URL("/webhook", adres), {
    method: "POST", headers: { ...naglowki, "content-type": "application/json" }, body: JSON.stringify(TRENING),
  });
  const odpowiedz = await z.json().catch(() => null);
  const po = await lista();
  const dowod = `POST /webhook: HTTP ${z.status}`;
  if (z.status !== 200 || !odpowiedz || odpowiedz.przyjete !== true) {
    return { wynik: "nie przeszło", powod: `POST odpowiada HTTP ${z.status} bez potwierdzenia`, dowod };
  }
  if (przed !== po) return { wynik: "nie przeszło", powod: "lista treningów zmieniła się po POST", dowod };
  return { wynik: "przeszło", powod: "POST 200 z potwierdzeniem, lista bez zmian", dowod };
}

const sprawdzenia = { "webhook-opis": opis, "webhook-przyjecie": przyjecie };
let wynik;
try {
  wynik = sprawdzenia[nazwa]
    ? await sprawdzenia[nazwa]()
    : { wynik: "nie przeszło", powod: `nieznana nazwa sprawdzenia: ${nazwa}`, dowod: "brak sprawdzenia" };
} catch (blad) {
  wynik = { wynik: "nie przeszło", powod: `brak odpowiedzi: ${blad.message}`, dowod: "webhook: brak odpowiedzi" };
}
writeFileSync(process.env.NA_ZYWO_WYNIK, JSON.stringify({
  ...wynik, ustawienia: "docelowe", atrapy: [], uslugi: [],
  sprzatanie: { usuniete: [], wynik: "nic nie tworzy" },
}));
if (serwer) serwer.close();
