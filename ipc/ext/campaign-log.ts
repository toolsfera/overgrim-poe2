/**
 * O que o `Client.txt` já contou da campanha antes de o app abrir: áreas, subidas de nível,
 * mortes, recompensas e as falas dos chefes. O chat global, o comercial e os sussurros ficam de fora.
 */
export const CAMPAIGN_LOG_ROUTE = "/ext-api/campaign-log";

export type CampaignLogResponse =
  | { ok: true; enabled: false }
  | { ok: true; enabled: true; lines: string[] }
  | { ok: false; error: "log-not-found" | "read-failed" };

/** Área nova, mensagem do sistema (`] : …`) ou fala (`] Nome: …`), nunca chat com prefixo. */
const WANTED =
  /\[INFO Client \d+\] (?::|[^\s:@#$%&[<][^:]{0,60}: )|\] Generating level \d+ area "/;
/** Avisos do motor com cara de fala. */
const NOISE = /\] (?:Tile hash|Doodad hash|Enumerated |Connect|Successfully )/;

export function campaignLines(logText: string): string[] {
  return logText
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => WANTED.test(line) && !NOISE.test(line));
}
