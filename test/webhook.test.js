import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";

const ADRES = "https://przyklad.invalid";
const ENV = { OBEJSCIE: "sekret-testowy" };
const NAGLOWEK = { "x-obejscie": ENV.OBEJSCIE };
const CIASTECZKO = { cookie: "webhook-flaga=tak" };
const TRENING = { data: "2026-12-11", rodzaj: "bieg", minuty: 40 };

function zadanie(sciezka, { metoda = "GET", naglowki = {}, cialo } = {}) {
  return new Request(ADRES + sciezka, { method: metoda, headers: naglowki, body: cialo });
}

function wyslij(naglowki, cialo) {
  return worker.fetch(
    zadanie("/webhook", { metoda: "POST", naglowki: { "content-type": "application/json", ...naglowki }, cialo }),
    ENV,
  );
}

test("webhook opis z nagłówkiem obejścia: 200 z opisem punktu", async () => {
  const odpowiedz = await worker.fetch(zadanie("/webhook", { naglowki: NAGLOWEK }), ENV);
  assert.equal(odpowiedz.status, 200);
  assert.match(await odpowiedz.text(), /^\/webhook/);
});

test("webhook opis z ciasteczkiem flagi: 200 z opisem punktu", async () => {
  const odpowiedz = await worker.fetch(zadanie("/webhook", { naglowki: CIASTECZKO }), ENV);
  assert.equal(odpowiedz.status, 200);
  assert.match(await odpowiedz.text(), /\/webhook/);
});

test("webhook opis bez flagi: to samo 404 co nieznana strona", async () => {
  const nieznana = await worker.fetch(zadanie("/nie-ma-mnie"), ENV);
  const odpowiedz = await worker.fetch(zadanie("/webhook"), ENV);
  assert.equal(odpowiedz.status, 404);
  assert.equal(await odpowiedz.text(), await nieznana.text());
});

test("webhook opis ze złym sekretem: 404", async () => {
  const odpowiedz = await worker.fetch(zadanie("/webhook", { naglowki: { "x-obejscie": "zly" } }), ENV);
  assert.equal(odpowiedz.status, 404);
});

test("webhook opis bez env.OBEJSCIE nie wpuszcza (ani pustym, ani brakującym nagłówkiem)", async () => {
  for (const env of [undefined, {}, { OBEJSCIE: "" }]) {
    for (const naglowki of [{}, { "x-obejscie": "" }, { "x-obejscie": "undefined" }]) {
      const odpowiedz = await worker.fetch(zadanie("/webhook", { naglowki }), env);
      assert.equal(odpowiedz.status, 404);
    }
  }
});

test("webhook przyjmuje poprawny trening: 200 z potwierdzeniem, strona / bez zmian", async () => {
  const przed = await (await worker.fetch(zadanie("/"), ENV)).text();
  const odpowiedz = await wyslij(NAGLOWEK, JSON.stringify(TRENING));
  assert.equal(odpowiedz.status, 200);
  assert.deepEqual(await odpowiedz.json(), { przyjete: true, trening: TRENING });
  const po = await (await worker.fetch(zadanie("/"), ENV)).text();
  assert.equal(po, przed);
});

test("webhook przyjmuje z ciasteczkiem flagi", async () => {
  const odpowiedz = await wyslij(CIASTECZKO, JSON.stringify(TRENING));
  assert.equal(odpowiedz.status, 200);
});

test("webhook przyjmuje bez flagi: 404, strona / bez zmian", async () => {
  const przed = await (await worker.fetch(zadanie("/"), ENV)).text();
  const odpowiedz = await wyslij({}, JSON.stringify(TRENING));
  assert.equal(odpowiedz.status, 404);
  assert.equal(await (await worker.fetch(zadanie("/"), ENV)).text(), przed);
});

test("webhook przyjmuje zły JSON albo brak pola: 400 z błędem", async () => {
  const przypadki = [
    "to nie jest json",
    JSON.stringify({ data: "2026-12-11", rodzaj: "bieg" }),
    JSON.stringify({ rodzaj: "bieg", minuty: 40 }),
    JSON.stringify(null),
  ];
  for (const cialo of przypadki) {
    const odpowiedz = await wyslij(NAGLOWEK, cialo);
    assert.equal(odpowiedz.status, 400);
    assert.equal(typeof (await odpowiedz.json()).blad, "string");
  }
});

test("webhook przyjmuje inne metody niż GET i POST: to samo 404 co nieznana strona", async () => {
  const nieznana = await worker.fetch(zadanie("/nie-ma-mnie"), ENV);
  const odpowiedz = await worker.fetch(zadanie("/webhook", { metoda: "DELETE", naglowki: NAGLOWEK }), ENV);
  assert.equal(odpowiedz.status, 404);
  assert.equal(await odpowiedz.text(), await nieznana.text());
});

test("webhook flaga: link ustawia ciasteczko flagi bez żadnej flagi w zapytaniu", async () => {
  const odpowiedz = await worker.fetch(zadanie("/flaga-webhook-treningow"), ENV);
  assert.equal(odpowiedz.status, 200);
  const ciasteczko = odpowiedz.headers.get("set-cookie");
  assert.match(ciasteczko, /^webhook-flaga=tak;/);
  assert.match(ciasteczko, /HttpOnly/);
  assert.match(ciasteczko, /Secure/);
});

test("webhook flaga: z ciasteczkiem z linku /webhook działa, z inną wartością daje 404", async () => {
  const odpowiedz = await worker.fetch(zadanie("/flaga-webhook-treningow"), ENV);
  const ciasteczko = odpowiedz.headers.get("set-cookie").split(";")[0];
  const z = await worker.fetch(zadanie("/webhook", { naglowki: { cookie: ciasteczko } }), ENV);
  assert.equal(z.status, 200);
  for (const inne of ["webhook-flaga=nie", "webhook-flaga=", "inne=tak"]) {
    const bez = await worker.fetch(zadanie("/webhook", { naglowki: { cookie: inne } }), ENV);
    assert.equal(bez.status, 404);
  }
});
