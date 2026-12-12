import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import worker from "../src/index.js";

const ADRES = "https://przyklad.invalid";
const ENV = { OBEJSCIE: "sekret-testowy" };
const TRENING = { data: "2026-12-11", rodzaj: "bieg", minuty: 40 };

function zadanie(sciezka, { metoda = "GET", naglowki = {}, cialo } = {}) {
  return new Request(ADRES + sciezka, { method: metoda, headers: naglowki, body: cialo });
}

function wyslij(cialo, naglowki = {}) {
  return worker.fetch(
    zadanie("/webhook", { metoda: "POST", naglowki: { "content-type": "application/json", ...naglowki }, cialo }),
  );
}

test("webhook opis bez ciasteczka i bez nagłówka: 200 z opisem punktu", async () => {
  for (const env of [undefined, ENV]) {
    const odpowiedz = await worker.fetch(zadanie("/webhook"), env);
    assert.equal(odpowiedz.status, 200);
    assert.match(await odpowiedz.text(), /^\/webhook/);
  }
});

test("webhook przyjmuje poprawny trening bez ciasteczka i bez nagłówka: 200 z potwierdzeniem, strona / bez zmian", async () => {
  const przed = await (await worker.fetch(zadanie("/"))).text();
  const odpowiedz = await wyslij(JSON.stringify(TRENING));
  assert.equal(odpowiedz.status, 200);
  assert.deepEqual(await odpowiedz.json(), { przyjete: true, trening: TRENING });
  const po = await (await worker.fetch(zadanie("/"))).text();
  assert.equal(po, przed);
});

test("webhook przyjmuje zły JSON albo brak pola: 400 z błędem", async () => {
  const przypadki = [
    "to nie jest json",
    JSON.stringify({ data: "2026-12-11", rodzaj: "bieg" }),
    JSON.stringify({ rodzaj: "bieg", minuty: 40 }),
    JSON.stringify(null),
  ];
  for (const cialo of przypadki) {
    const odpowiedz = await wyslij(cialo);
    assert.equal(odpowiedz.status, 400);
    assert.equal(typeof (await odpowiedz.json()).blad, "string");
  }
});

test("webhook przyjmuje inne metody niż GET i POST: to samo 404 co nieznana strona", async () => {
  const nieznana = await worker.fetch(zadanie("/nie-ma-mnie"));
  const odpowiedz = await worker.fetch(zadanie("/webhook", { metoda: "DELETE" }));
  assert.equal(odpowiedz.status, 404);
  assert.equal(await odpowiedz.text(), await nieznana.text());
});

test("webhook bez flagi: link flagi to to samo 404 co nieznana strona, bez set-cookie", async () => {
  const nieznana = await worker.fetch(zadanie("/nie-ma-mnie"), ENV);
  const odpowiedz = await worker.fetch(zadanie("/flaga-webhook-treningow"), ENV);
  assert.equal(odpowiedz.status, 404);
  assert.equal(await odpowiedz.text(), await nieznana.text());
  assert.equal(odpowiedz.headers.get("set-cookie"), null);
});

test("webhook bez flagi: zły nagłówek x-obejscie i obce ciasteczko nie zmieniają odpowiedzi 200", async () => {
  const naglowki = { "x-obejscie": "zly", cookie: "inne=tak" };
  const odpowiedz = await worker.fetch(zadanie("/webhook", { naglowki }), ENV);
  assert.equal(odpowiedz.status, 200);
});

test("webhook bez flagi: kod Workera nie zawiera nagłówka obejścia ani flagi", async () => {
  const kod = await readFile(new URL("../src/index.js", import.meta.url), "utf8");
  for (const slowo of ["x-obejscie", "webhook-flaga", "flaga-webhook-treningow"]) {
    assert.ok(!kod.includes(slowo), `src/index.js zawiera ${slowo}`);
  }
});
