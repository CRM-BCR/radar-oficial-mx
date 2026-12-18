// Corre en GitHub Actions cuando alguien toca "Buscar" en el Radar.
// Lee los comunicados oficiales de gob.mx, aplica las reglas y guarda data/radar.json.
import { createRequire } from "node:module";
import { readFile, writeFile } from "node:fs/promises";
const require = createRequire(import.meta.url);
const Motor = require("./motor.js");

const SALIDA = new URL("../data/radar.json", import.meta.url);
const HEADERS = {
  js: { Accept: "text/javascript, application/javascript, */*;q=0.1", "X-Requested-With": "XMLHttpRequest" },
  html: { Accept: "text/html,application/xhtml+xml,*/*;q=0.8" },
};

async function fetchText(url, modo) {
  if (!/^https:\/\/([a-z0-9-]+\.)*gob\.mx\//i.test(url)) throw new Error("solo fuentes .gob.mx");
  for (let intento = 1; intento <= 3; intento++) {
    try {
      const r = await fetch(url, {
        headers: { "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
          "Accept-Language": "es-MX,es;q=0.9", ...HEADERS[modo] },
        signal: AbortSignal.timeout(25000),
      });
      if (!r.ok) throw new Error("HTTP " + r.status);
      return await r.text();
    } catch (e) {
      if (intento === 3) throw e;
      await new Promise(res => setTimeout(res, 1500 * intento));
    }
  }
}

let prev = [];
try { prev = JSON.parse(await readFile(SALIDA, "utf8")).items || []; } catch {}

const t0 = Date.now();
const r = await Motor.buscar({ fetchText, prev, progreso: m => console.log(m) });
r.generado = new Date().toISOString();
r.duracion_s = Math.round((Date.now() - t0) / 1000);
r.run = process.env.GITHUB_RUN_ID || "";
r.quien = process.env.RADAR_QUIEN || "";
await writeFile(SALIDA, JSON.stringify(r, null, 1) + "\n");
console.log(`Listo: ${r.items.length} hallazgos en ${r.duracion_s} s.`);
console.table(r.fuentes);
if (!r.fuentes.some(f => f.ok)) { console.error("Ninguna fuente respondió."); process.exit(1); }
