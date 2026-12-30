/**
 * Sites que guardam código do Path of Building 2, com o endereço do código puro, como no PoB2
 * (`src/Modules/BuildSiteTools.lua`). O main só libera estes caminhos no proxy. Site novo entra depois
 * de testado com um link de verdade; a tela só cita os que têm guia ou personagem.
 */
export interface BuildSite {
  id: string;
  label: string;
  /** Link copiado do site; o primeiro grupo é o id da build. */
  link: RegExp;
  host: string;
  path: (id: string) => string;
  /** Caminho do código puro, para o proxy conferir. */
  allowed: RegExp;
}

const ID_PATTERN = "[\\w-]+";

export const BUILD_SITES: readonly BuildSite[] = [
  {
    id: "maxroll",
    label: "Maxroll",
    link: new RegExp(`^https?://maxroll\\.gg/poe2/pob/(${ID_PATTERN})`),
    host: "maxroll.gg",
    path: (id) => `/poe2/api/pob/${id}`,
    allowed: new RegExp(`^/poe2/api/pob/${ID_PATTERN}$`),
  },
  {
    id: "poe-ninja",
    label: "poe.ninja",
    link: new RegExp(
      `^https?://(?:poe2?\\.ninja)/(?:poe2/)?pob/(${ID_PATTERN})`,
    ),
    host: "poe.ninja",
    path: (id) => `/poe2/pob/raw/${id}`,
    allowed: new RegExp(`^/poe2/pob/raw/${ID_PATTERN}$`),
  },
  {
    id: "pobbin",
    label: "pobb.in",
    link: new RegExp(`^https?://pobb\\.in/(?:pob/)?(${ID_PATTERN})`),
    host: "pobb.in",
    path: (id) => `/pob/${id}`,
    allowed: new RegExp(`^/pob/${ID_PATTERN}$`),
  },
];

/** O pedido `/proxy/<host>/<caminho>` baixa um código de build de um site da lista? */
export function isBuildDownload(proxyUrl: string): boolean {
  const match = /^\/proxy\/([^/]+)(\/[^?#]*)$/.exec(proxyUrl);
  return (
    !!match &&
    BUILD_SITES.some(
      (site) => site.host === match[1] && site.allowed.test(match[2]),
    )
  );
}
