// @ts-check
/** Avisos oficiais que um robô consegue ler, e a lista do que ler à mão. */
const STEAM =
  "https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=2694490&count=20&maxlength=0&feeds=steam_community_announcements";

/** As notas oficiais não abrem para robô; estes sites as recontam. Um que sair do ar é só trocar aqui. */
export const READING = [
  {
    name: "Gamertag Mythras, próximos patches",
    url: "https://gamertagmythras.com/blog/path-of-exile-2/path-of-exile-2-next-patch",
    how: "resume cada hotfix com data; abre para robô",
  },
  {
    name: "Gamertag Mythras, notas da versão",
    url: "https://gamertagmythras.com/blog/path-of-exile-2/path-of-exile-2-1-0-patch-notes",
    how: "lista as mudanças por assunto; o endereço muda a cada versão grande",
  },
  {
    name: "PoE2DB",
    url: "https://poe2db.tw/us/Quest",
    how: "missões e recompensas dos arquivos do jogo; troque `us` por `pt` para o nome em português",
  },
  {
    name: "Site oficial",
    url: "https://pathofexile2.com/community",
    how: "a palavra final; só abre num navegador de verdade",
  },
];

/** Tira a marcação da Steam e encurta: o relatório precisa caber na leitura de uma IA. */
export const steamText = (/** @type {string} */ text, limit = 6000) => {
  const clean = text
    .replace(/\[img\][\s\S]*?\[\/img\]/gi, "")
    .replace(/\[\/?[a-z0-9*]+(?:=[^\]]*)?[^\]]*\]/gi, "")
    .replace(/\{STEAM_CLAN_IMAGE\}\S*/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return clean.length > limit ? `${clean.slice(0, limit)}…` : clean;
};

export async function steamNews(/** @type {string} */ since) {
  const response = await fetch(STEAM, { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`Steam: HTTP ${response.status}`);
  const { appnews } = /** @type {any} */ (await response.json());
  return appnews.newsitems
    .map((/** @type {any} */ item) => ({
      title: String(item.title),
      date: new Date(item.date * 1000).toISOString().slice(0, 10),
      url: String(item.url),
      text: steamText(String(item.contents)),
    }))
    .filter((/** @type {{ date: string }} */ item) => item.date > since);
}
