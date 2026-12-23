/**
 * Sites que guardam código do Path of Building 2, com o endereço do código puro. A lista é a
 * mesma do PoB2 (`src/Modules/BuildSiteTools.lua`). O main só libera estes caminhos no proxy.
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

const ID = "[\\w-]+";

export const BUILD_SITES: readonly BuildSite[] = [
  {
    id: "maxroll",
    label: "Maxroll",
    link: new RegExp(`^https?://maxroll\\.gg/poe2/pob/(${ID})`),
    host: "maxroll.gg",
    path: (id) => `/poe2/api/pob/${id}`,
    allowed: new RegExp(`^/poe2/api/pob/${ID}$`),
  },
  {
    id: "poe-ninja",
    label: "poe.ninja",
    link: new RegExp(`^https?://(?:poe2?\\.ninja)/(?:poe2/)?pob/(${ID})`),
    host: "poe.ninja",
    path: (id) => `/poe2/pob/raw/${id}`,
    allowed: new RegExp(`^/poe2/pob/raw/${ID}$`),
  },
  {
    id: "pobbin",
    label: "pobb.in",
    link: new RegExp(`^https?://pobb\\.in/(?:pob/)?(${ID})`),
    host: "pobb.in",
    path: (id) => `/pob/${id}`,
    allowed: new RegExp(`^/pob/${ID}$`),
  },
  {
    id: "poe2db",
    label: "poe2db",
    link: new RegExp(`^https?://poe2db\\.tw/(?:\\w{2}/)?pob/(${ID})`),
    host: "poe2db.tw",
    path: (id) => `/pob/${id}/raw`,
    allowed: new RegExp(`^/pob/${ID}/raw$`),
  },
  {
    id: "pob-codes",
    label: "pob.codes",
    link: new RegExp(`^https?://pob\\.codes/b/(${ID})`),
    host: "api.pob.codes",
    path: (id) => `/${id}/raw`,
    allowed: new RegExp(`^/${ID}/raw$`),
  },
  {
    id: "pastebin",
    label: "Pastebin",
    link: /^https?:\/\/pastebin\.com\/(?:raw\/)?(\w+)/,
    host: "pastebin.com",
    path: (id) => `/raw/${id}`,
    allowed: /^\/raw\/\w+$/,
  },
  {
    id: "rentry",
    label: "Rentry",
    link: new RegExp(`^https?://rentry\\.co/(${ID})`),
    host: "rentry.co",
    path: (id) => `/paste/${id}/raw`,
    allowed: new RegExp(`^/paste/${ID}/raw$`),
  },
];

/** O pedido `/proxy/<host>/<caminho>` baixa um código de build de um site da lista? */
export function isBuildDownload(proxyUrl: string): boolean {
  const match = /^\/proxy\/([^/]+)(\/[^?#]*)$/.exec(proxyUrl);
  return (
    !!match &&
    BUILD_SITES.some((s) => s.host === match[1] && s.allowed.test(match[2]))
  );
}
