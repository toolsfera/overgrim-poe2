// @ts-check
/**
 * Prepara uma versão e escreve as notas dela. O passo a passo está em DEVELOPING.md.
 *
 *   node renderer/src/ext/dev/release/release.mjs prepare 0.2.0
 *     sobe a versão em main/package.json e fecha com ela o "Unreleased" do CHANGELOG e o news/next.json
 *   node renderer/src/ext/dev/release/release.mjs notes [arquivo com os hashes]
 *     as notas da versão atual, em Markdown (é o addon-release.yml que usa)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { closeNews } from "./news.mjs";

const REPO = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../../..",
);
const CHANGELOG = path.join(REPO, "CHANGELOG.md");
const PACKAGE = path.join(REPO, "main/package.json");
const LOCK = path.join(REPO, "main/package-lock.json");
const OPEN = "Unreleased";
/** Acima disto, a lista completa vai recolhida e as notas mostram só o resumo. */
const LONG = 40;

const VERSION = /^\d+\.\d+\.\d+$/;
const isNewer = (/** @type {string} */ a, /** @type {string} */ b) => {
  const [x, y] = [a, b].map((v) => v.split(".").map(Number));
  const at = x.findIndex((part, i) => part !== y[i]);
  return at >= 0 && x[at] > y[at];
};

/** O texto de uma versão no CHANGELOG, sem o título; `null` se ela não estiver lá. */
export function sectionOf(
  /** @type {string} */ changelog,
  /** @type {string} */ name,
) {
  const parts = changelog.replace(/\r\n/g, "\n").split(/^## /m).slice(1);
  const found = parts.find((part) => part.split("\n", 1)[0].trim() === name);
  return found === undefined
    ? null
    : found.slice(found.indexOf("\n") + 1).trim();
}

/** Dá o nome da versão ao que estava em aberto e abre uma seção vazia em cima. */
export function closeOpenSection(
  /** @type {string} */ changelog,
  /** @type {string} */ version,
) {
  if (sectionOf(changelog, version) !== null)
    throw new Error(`O CHANGELOG já tem a versão ${version}.`);
  if (!sectionOf(changelog, OPEN))
    throw new Error(`Nada em "${OPEN}" no CHANGELOG: escreva o que mudou.`);
  return changelog.replace(/^## Unreleased$/m, `## ${OPEN}\n\n## ${version}`);
}

/** As notas da release: o que mudou, qual arquivo baixar e como conferir. */
export function releaseNotes(
  /** @type {string} */ changelog,
  /** @type {string} */ version,
  /** @type {string} */ hashes = "",
  virusTotal = false,
) {
  const text = sectionOf(changelog, version) || sectionOf(changelog, OPEN);
  if (!text) throw new Error(`O CHANGELOG não diz o que mudou na ${version}.`);
  const at = text.search(/^### /m);
  const summary = (at < 0 ? text : text.slice(0, at)).trim();
  const list = at < 0 ? "" : text.slice(at).trim();
  const long = !!summary && list.split("\n").length > LONG;
  const files = hashes
    .trim()
    .split("\n")
    .map((line) => /^([0-9a-f]{64})\s+\*?(.+)$/.exec(line.trim()))
    .filter((match) => match !== null)
    .map(([, hash, file]) => ({ hash, file }));
  return [
    summary,
    long
      ? `<details><summary>Everything in this version</summary>\n\n${list}\n\n</details>`
      : list,
    `## Download / Baixar

| File / Arquivo | |
| --- | --- |
| \`Overgrim-PoE2-Setup-${version}.exe\` | Installs and updates itself. **Most people want this one.** / Instala e se atualiza sozinho. **É o da maioria.** |
| \`Overgrim-PoE2-Portable-${version}.exe\` | Runs without installing. / Abre sem instalar. |

Already installed? The app updates itself. The other files are for that update and for checking the download.
Já tem instalado? O app se atualiza sozinho. Os outros arquivos servem para essa atualização e para conferir.`,
    files.length &&
      `<details><summary>SHA-256${virusTotal ? " + VirusTotal" : ""}</summary>\n\n${files
        .map(
          ({ hash, file }) =>
            `- \`${file}\`: \`${hash}\`${virusTotal ? ` ([VirusTotal](https://www.virustotal.com/gui/file/${hash}))` : ""}`,
        )
        .join("\n")}\n\n</details>`,
  ]
    .filter(Boolean)
    .join("\n\n")
    .concat("\n");
}

const read = (/** @type {string} */ file) => fs.readFileSync(file, "utf8");
const currentVersion = () =>
  /** @type {string} */ (JSON.parse(read(PACKAGE)).version);

function prepare(/** @type {string} */ version) {
  if (!VERSION.test(version ?? ""))
    throw new Error("Diga a versão com três números, como 0.2.0.");
  const now = currentVersion();
  if (version !== now && !isNewer(version, now))
    throw new Error(`A versão atual é ${now}: a nova precisa ser maior.`);
  const changelog = closeOpenSection(read(CHANGELOG), version);
  const nameNews = closeNews(version);
  for (const file of [PACKAGE, LOCK]) {
    const json = JSON.parse(read(file));
    json.version = version;
    if (json.packages) json.packages[""].version = version;
    fs.writeFileSync(file, `${JSON.stringify(json, null, 2)}\n`);
  }
  fs.writeFileSync(CHANGELOG, changelog);
  nameNews();
  console.log(
    `Versão ${version} pronta. Confira o CHANGELOG, faça o commit e o push, e rode o Addon Release no GitHub.`,
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [command, value] = process.argv.slice(2);
  if (command === "prepare") prepare(value);
  else if (command === "notes")
    process.stdout.write(
      releaseNotes(
        read(CHANGELOG),
        currentVersion(),
        value ? read(value) : "",
        !!process.env.VT_KEY,
      ),
    );
  else
    throw new Error("Use: prepare <versão> ou notes [arquivo com os hashes]");
}
