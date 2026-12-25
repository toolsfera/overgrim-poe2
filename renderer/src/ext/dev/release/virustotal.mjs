// @ts-check
/**
 * Manda os executáveis de uma versão já publicada ao VirusTotal, espera a análise e conta o resultado. Quem roda:
 * `.github/workflows/virustotal.yml`. O que entra lá fica acessível a outras pessoas: nunca rode num rascunho.
 *
 *   node renderer/src/ext/dev/release/virustotal.mjs <pasta com os .exe> <notas da release> <saída>
 *
 * Na saída ficam `notas.md`, com o resultado ao lado de cada arquivo, e `alerta.md`, só se algum antivírus acusou.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";

/** @typedef {{ file: string, hash: string, flagged: string[], total: number }} Verdict */

const API = "https://www.virustotal.com/api/v3";
/** A chave gratuita aceita 4 pedidos por minuto. */
const GAP_MS = 16_000;
const GIVE_UP_MS = 25 * 60 * 1000;
/** Os que não deram opinião não entram na conta. */
const SILENT = new Set([
  "type-unsupported",
  "timeout",
  "confirmed-timeout",
  "failure",
]);
const ACCUSES = new Set(["malicious", "suspicious"]);

export const linkOf = (/** @type {string} */ hash) =>
  `https://www.virustotal.com/gui/file/${hash}`;

/** @returns {Verdict} */
export function verdictOf(
  /** @type {string} */ file,
  /** @type {string} */ hash,
  /** @type {Record<string, { category: string, engine_name?: string, result?: string | null }>} */ results,
) {
  const opinions = Object.entries(results).filter(
    ([, { category }]) => !SILENT.has(category),
  );
  if (!opinions.length) throw new Error(`${file}: a análise veio vazia`);
  return {
    file,
    hash,
    total: opinions.length,
    flagged: opinions
      .filter(([, { category }]) => ACCUSES.has(category))
      .map(([name, { result }]) => (result ? `${name} (${result})` : name)),
  };
}

/** Troca o link simples das notas pelo link com o resultado. Rodar de novo atualiza o número. */
export function annotate(
  /** @type {string} */ notes,
  /** @type {Verdict[]} */ verdicts,
) {
  return verdicts.reduce(
    (text, { hash, flagged, total }) =>
      text.replace(
        new RegExp(
          `\\[VirusTotal[^\\]]*\\]\\(${linkOf(hash).replaceAll(".", "\\.")}\\)`,
        ),
        `[VirusTotal: ${flagged.length}/${total}](${linkOf(hash)})`,
      ),
    notes,
  );
}

/** Texto da issue, ou vazio quando ninguém acusou. */
export function alertOf(/** @type {Verdict[]} */ verdicts) {
  const bad = verdicts.filter(({ flagged }) => flagged.length);
  if (!bad.length) return "";
  return [
    "Antivírus acusaram a versão publicada. Um ou dois costumam ser engano com programa sem assinatura digital; vários, ou um dos grandes, pedem atenção antes de divulgar.",
    ...bad.map(
      ({ file, hash, flagged, total }) =>
        `**[${file}](${linkOf(hash)})**: ${flagged.length} de ${total}\n${flagged.map((name) => `- ${name}`).join("\n")}`,
    ),
    "Se for engano, peça a revisão ao antivírus citado.",
  ].join("\n\n");
}

/** Um pedido por vez, no ritmo que a chave aceita. */
export function pacedClient(
  /** @type {string} */ key,
  /** @type {typeof globalThis.fetch} */ ask = fetch,
  gapMs = GAP_MS,
) {
  let nextAt = 0;
  return async (
    /** @type {string} */ url,
    /** @type {RequestInit} */ init = {},
  ) => {
    await sleep(Math.max(0, nextAt - Date.now()));
    nextAt = Date.now() + gapMs;
    const response = await ask(url, { ...init, headers: { "x-apikey": key } });
    if (!response.ok) throw new Error(`VirusTotal: HTTP ${response.status}`);
    return /** @type {Promise<any>} */ (response.json());
  };
}

async function main() {
  const [folder, notesFile, out] = process.argv.slice(2);
  const key = process.env.VT_KEY;
  if (!folder || !notesFile || !out)
    throw new Error("Use: <pasta> <notas> <saída>");
  if (!key) throw new Error("Falta VT_KEY.");
  const request = pacedClient(key);
  const files = fs.readdirSync(folder).filter((name) => name.endsWith(".exe"));
  if (!files.length) throw new Error(`Nenhum .exe em ${folder}`);

  /** @type {{ file: string, hash: string, id: string }[]} */
  const sent = [];
  for (const file of files) {
    const full = path.join(folder, file);
    const hash = createHash("sha256")
      .update(fs.readFileSync(full))
      .digest("hex");
    // Acima de 32 MB o envio pede um endereço próprio, que vale uma vez.
    const { data: url } = await request(`${API}/files/upload_url`);
    const body = new FormData();
    body.append("file", await fs.openAsBlob(full), file);
    const { data } = await request(url, { method: "POST", body });
    sent.push({ file, hash, id: data.id });
    console.log(`Enviado: ${file}`);
  }

  /** @type {Verdict[]} */
  const verdicts = [];
  const deadline = Date.now() + GIVE_UP_MS;
  while (verdicts.length < sent.length) {
    if (Date.now() > deadline) throw new Error("A análise demorou demais.");
    const { file, hash, id } = sent[verdicts.length];
    const { data } = await request(`${API}/analyses/${id}`);
    if (data.attributes.status !== "completed") continue;
    const verdict = verdictOf(file, hash, data.attributes.results);
    verdicts.push(verdict);
    console.log(`${file}: ${verdict.flagged.length} de ${verdict.total}`);
  }

  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(
    path.join(out, "notas.md"),
    annotate(fs.readFileSync(notesFile, "utf8"), verdicts),
  );
  const alert = alertOf(verdicts);
  if (alert) fs.writeFileSync(path.join(out, "alerta.md"), `${alert}\n`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  main().catch((e) => {
    console.error(/** @type {Error} */ (e).message);
    process.exitCode = 1;
  });
