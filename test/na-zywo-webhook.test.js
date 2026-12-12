import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

const claude = readFileSync(new URL("../CLAUDE.md", import.meta.url), "utf8");
const sekcja = claude.split("## Sprawdzenie na żywo")[1]?.split(/\n## /)[0] ?? "";

function polecenie(nazwa) {
  return sekcja.match(new RegExp(`^- ${nazwa}: \`([^\`]+)\``, "m"))?.[1];
}

async function wolnyPort() {
  const serwer = createServer();
  await new Promise((gotowe) => serwer.listen(0, "127.0.0.1", gotowe));
  const { port } = serwer.address();
  await new Promise((gotowe) => serwer.close(gotowe));
  return port;
}

for (const nazwa of ["webhook-opis", "webhook-przyjecie"]) {
  test(`na zywo ${nazwa} przechodzi na instancji lokalnej`, async () => {
    const linia = polecenie(nazwa);
    assert.ok(linia, `brak linii ${nazwa} w sekcji Sprawdzenie na żywo`);
    const [program, ...argumenty] = linia.split(" ");
    assert.equal(program, "node");
    const port = await wolnyPort();
    const plik = join(mkdtempSync(join(tmpdir(), "na-zywo-")), "wynik.json");
    const proces = spawnSync(process.execPath, argumenty, {
      cwd: new URL("..", import.meta.url),
      env: { ...process.env, PORT: String(port), NA_ZYWO_ADRES: `http://127.0.0.1:${port}`, NA_ZYWO_WYNIK: plik },
      encoding: "utf8",
    });
    assert.equal(proces.status, 0, proces.stderr);
    assert.equal(JSON.parse(readFileSync(plik, "utf8")).wynik, "przeszło");
  });
}
