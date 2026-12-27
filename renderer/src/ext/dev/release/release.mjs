// @ts-check
/**
 * Prepara uma versão e escreve as notas dela. O passo a passo está em DEVELOPING.md.
 *
 *   node renderer/src/ext/dev/release/release.mjs prepare 0.2.0
 *     sobe a versão em main/package.json e fecha com ela o "Unreleased" do CHANGELOG e o news/next.json
 *     para se alguma captura do site estiver velha (ver dev/showcase/captures.mjs)
 *   node renderer/src/ext/dev/release/release.mjs check
 *     a versão do package.json está fechada: no lock, no CHANGELOG e nas novidades do site
 *   node renderer/src/ext/dev/release/release.mjs notes [arquivo com os hashes]
 *     as notas da versão atual, em português e inglês, tiradas de news/ (é o addon-release.yml que usa)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
// @ts-expect-error a extensão .ts é do Node, não do TypeScript daqui
import * as brand from "../../../../../ipc/ext/brand.ts";
import { staleCaptures } from "../showcase/captures.mjs";
import { closeNews, readNews } from "./news.mjs";

const REPO = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../../..",
);
const CHANGELOG = path.join(REPO, "CHANGELOG.md");
const PACKAGE = path.join(REPO, "main/package.json");
const LOCK = path.join(REPO, "main/package-lock.json");
const OPEN = "Unreleased";
const NEWS = path.join(path.dirname(fileURLToPath(import.meta.url)), "news");
/** Imagem, e não emoji: o Windows mostra a bandeira em emoji como duas letras. */
const flag = (/** @type {"pt" | "en"} */ lang) =>
  `<img src="${brand.APP_REPO_URL}/raw/main/.github/images/flag-${lang}.png" width="22" alt="">`;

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

/**
 * As notas da release: o que mudou e qual arquivo baixar, primeiro em português e depois em inglês, e como conferir.
 * Sem um dos idiomas, `readNews` recusa.
 */
export function releaseNotes(
  /** @type {any} */ json,
  /** @type {string} */ version,
  /** @type {string} */ hashes = "",
  virusTotal = false,
) {
  const { title, changes } = readNews(json);
  const setup = `\`Overgrim-PoE2-Setup-${version}.exe\``;
  const portable = `\`Overgrim-PoE2-Portable-${version}.exe\``;
  const changelog = `${brand.APP_REPO_URL}/blob/v${version}/CHANGELOG.md`;
  const list = (/** @type {string[]} */ items) =>
    items.map((item) => `- ${item}`).join("\n");
  const files = hashes
    .trim()
    .split("\n")
    .map((line) => /^([0-9a-f]{64})\s+\*?(.+)$/.exec(line.trim()))
    .filter((match) => match !== null)
    .map(([, hash, file]) => ({ hash, file }));
  return [
    `## ${flag("pt")} Português`,
    `**${title.pt}**`,
    list(changes.map(({ pt }) => pt)),
    "**Baixar**",
    list([
      `${setup}: instala e se atualiza sozinho. **É o da maioria.**`,
      `${portable}: abre sem instalar.`,
      "Já tem instalado? O app se atualiza sozinho.",
      `[Lista completa do que mudou](${changelog}), em inglês.`,
    ]),
    `## ${flag("en")} English`,
    `**${title.en}**`,
    list(changes.map(({ en }) => en)),
    "**Download**",
    list([
      `${setup}: installs and updates itself. **Most people want this one.**`,
      `${portable}: runs without installing.`,
      "Already installed? The app updates itself.",
      `[Everything that changed](${changelog}).`,
    ]),
    files.length &&
      `## Conferir / Verify: SHA-256${virusTotal ? " + VirusTotal" : ""}\n\n${list(
        files.map(
          ({ hash, file }) =>
            `\`${file}\`: \`${hash}\`${virusTotal ? ` ([VirusTotal](https://www.virustotal.com/gui/file/${hash}))` : ""}`,
        ),
      )}`,
  ]
    .filter(Boolean)
    .join("\n\n")
    .concat("\n");
}

/** O que falta para a versão do `package.json` estar fechada; lista vazia quando está tudo certo. */
export function openEnds() {
  const version = currentVersion();
  const lock = JSON.parse(read(LOCK));
  return [
    lock.version === version && lock.packages[""].version === version
      ? ""
      : `main/package-lock.json não está na ${version}`,
    sectionOf(read(CHANGELOG), version)
      ? ""
      : `o CHANGELOG não tem a ${version}`,
    fs.existsSync(path.join(NEWS, `${version}.json`))
      ? ""
      : `falta news/${version}.json`,
  ].filter(Boolean);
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
  const stale = staleCaptures();
  if (stale.length)
    throw new Error(
      `As capturas do site mostram telas antigas: ${stale.join(", ")}. Refaça e rode captures.mjs mark.`,
    );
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
  else if (command === "check") {
    const missing = openEnds();
    if (missing.length)
      throw new Error(
        `Versão mudada à mão? Use o \`prepare\`. ${missing.join("; ")}.`,
      );
    console.log(`Versão ${currentVersion()} fechada.`);
  } else if (command === "notes")
    process.stdout.write(
      releaseNotes(
        JSON.parse(read(path.join(NEWS, `${currentVersion()}.json`))),
        currentVersion(),
        value ? read(value) : "",
        process.env.VT_LINKS === "true",
      ),
    );
  else
    throw new Error(
      "Use: prepare <versão>, check ou notes [arquivo com os hashes]",
    );
}
