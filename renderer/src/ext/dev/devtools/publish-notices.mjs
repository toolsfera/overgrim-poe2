// @ts-check
/**
 * Copia os avisos do painel do site para o arquivo que o app baixa, depois de conferir com a mesma
 * regra do app. Quem roda: `.github/workflows/project-status.yml`.
 *
 *   node src/ext/dev/devtools/publish-notices.mjs <arquivo de saída> [endereço da API]
 *
 * Site fora do ar mantém o que já estava publicado; sem nada publicado, sai uma lista vazia.
 */
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import {
  APP_NOTICES_SCHEMA,
  readAppNotices,
  // @ts-expect-error a extensão .ts é do Node, não do TypeScript daqui
} from "../../../../../ipc/ext/app-notices.ts";
// @ts-expect-error a extensão .ts é do Node, não do TypeScript daqui
import * as brand from "../../../../../ipc/ext/brand.ts";

/** @returns {Promise<unknown[] | null>} */
async function noticesAt(
  /** @type {string} */ url,
  /** @type {typeof globalThis.fetch} */ ask,
) {
  try {
    const response = await ask(url, { signal: AbortSignal.timeout(20_000) });
    return response.ok
      ? readAppNotices(await response.json(), brand.PROJECT_URLS)
      : null;
  } catch {
    return null;
  }
}

export async function collectNotices(
  /** @type {string} */ siteUrl,
  /** @type {typeof globalThis.fetch} */ ask = fetch,
) {
  const fromSite = await noticesAt(siteUrl, ask);
  const notices = fromSite ?? (await noticesAt(brand.APP_NOTICES_URL, ask));
  return {
    fresh: fromSite !== null,
    file: { schema: APP_NOTICES_SCHEMA, notices: notices ?? [] },
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [out, url] = process.argv.slice(2);
  if (!out) throw new Error("Diga o arquivo de saída.");
  const { fresh, file } = await collectNotices(
    url || `${brand.APP_SITE_URL}/api/project/notices`,
  );
  fs.writeFileSync(out, `${JSON.stringify(file, null, 2)}\n`);
  console.log(
    `${file.notices.length} aviso(s), ${fresh ? "do site" : "do que já estava publicado: o site não respondeu"}.`,
  );
}
