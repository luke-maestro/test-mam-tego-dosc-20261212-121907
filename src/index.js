// Dziennik treningów: strona z listą treningów Ani i punkt zdrowia. Worker na Cloudflare Workers.
import { html } from "./odpowiedz.js";

export const TRENINGI = [
  { data: "2026-12-08", rodzaj: "bieg", minuty: 32 },
  { data: "2026-12-10", rodzaj: "rower", minuty: 55 },
];

export function strona(treningi) {
  const wiersze = treningi.map((t) => `<li>${t.data} · ${t.rodzaj} · ${t.minuty} min</li>`).join("");
  return `<!doctype html><html lang="pl"><meta charset="utf-8"><title>Dziennik treningów</title>` +
    `<h1>Dziennik treningów</h1><ul id="treningi">${wiersze}</ul></html>`;
}

function nieMaStrony() {
  return new Response("nie ma takiej strony", { status: 404 });
}

const OPIS_WEBHOOKA =
  "/webhook: punkt dla aplikacji zegarka. POST z JSON {data, rodzaj, minuty} odpowiada 200 " +
  "z potwierdzeniem treningu. Trening nie jest zapisywany.";

async function webhook(request) {
  const tekst = { "content-type": "text/plain; charset=utf-8" };
  if (request.method === "GET") return new Response(OPIS_WEBHOOKA, { headers: tekst });
  if (request.method !== "POST") return nieMaStrony();
  const json = { "content-type": "application/json; charset=utf-8" };
  let dane;
  try {
    dane = await request.json();
  } catch {
    dane = null;
  }
  const poprawne = dane !== null && typeof dane === "object" &&
    ["data", "rodzaj", "minuty"].every((pole) => dane[pole] !== undefined);
  if (!poprawne) {
    return new Response(JSON.stringify({ blad: "oczekiwany JSON z polami data, rodzaj, minuty" }), { status: 400, headers: json });
  }
  const { data, rodzaj, minuty } = dane;
  return new Response(JSON.stringify({ przyjete: true, trening: { data, rodzaj, minuty } }), { headers: json });
}

export default {
  async fetch(request, env = {}) {
    const url = new URL(request.url);
    if (url.pathname === "/zdrowie") {
      return new Response("ok", { headers: { "content-type": "text/plain; charset=utf-8" } });
    }
    if (url.pathname === "/") {
      return html(strona(TRENINGI));
    }
    if (url.pathname === "/webhook") {
      return webhook(request);
    }
    return nieMaStrony();
  },
};
