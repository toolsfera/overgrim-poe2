// @ts-check
/** As versões mais novas lá fora: a do jogo (RePoE) e a do Exiled Exchange 2. */
// @ts-expect-error a extensão .ts é do Node, não do TypeScript daqui
import * as gameData from "../../../../../../ipc/ext/game-data.ts";
// @ts-expect-error a extensão .ts é do Node, não do TypeScript daqui
import * as brand from "../../../../../../ipc/ext/brand.ts";
import { currentManifest } from "./manifest.mjs";

const TIMEOUT_MS = 20_000;

export async function latest() {
  const url = "https://repoe-fork.github.io/poe2/version.txt";
  const response = await fetch(url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  const exported = (await response.text()).trim();
  if (!/^\d+(\.\d+){2,5}$/.test(exported))
    throw new Error(`versão estranha: ${exported.slice(0, 60)}`);
  return {
    export: exported,
    game: gameData.gameVersionFromExport(exported, currentManifest()),
  };
}

/** Compara "1.0.9" com "1.0.10" número a número. */
export function newerThan(/** @type {string} */ a, /** @type {string} */ b) {
  return a.localeCompare(b, "en", { numeric: true }) > 0;
}

/**
 * O EE2 traz nomes e stats dos itens; juntar a versão nova dele é trabalho de merge, à mão.
 * `missing` vem da mais antiga para a mais nova.
 */
export async function upstreamVersions() {
  /** @type {string} */
  const ours = brand.UPSTREAM_VERSION;
  const response = await fetch(
    "https://api.github.com/repos/Kvan7/exiled-exchange-2/releases?per_page=50",
    { signal: AbortSignal.timeout(TIMEOUT_MS) },
  );
  if (!response.ok) throw new Error(`GitHub: HTTP ${response.status}`);
  const releases = /** @type {any[]} */ (await response.json());
  const versions = releases
    .filter((release) => !release.draft && !release.prerelease)
    .map((release) => String(release.tag_name).replace(/^v/, ""))
    .filter((version) => /^\d+(\.\d+)+$/.test(version))
    .sort((a, b) => (newerThan(a, b) ? 1 : -1));
  if (!versions.length) throw new Error("GitHub: nenhuma versão publicada");
  return {
    ours,
    latest: versions[versions.length - 1],
    missing: versions.filter((version) => newerThan(version, ours)),
  };
}

/** A frase do relatório de patch. */
export async function upstream() {
  try {
    const { ours, latest: theirs, missing } = await upstreamVersions();
    return missing.length
      ? `O nosso é o ${ours} e o deles é o ${theirs}. Item novo só ganha nome depois do merge.`
      : `Em dia (${theirs}).`;
  } catch (e) {
    return `Não deu para conferir: ${/** @type {Error} */ (e).message}`;
  }
}
