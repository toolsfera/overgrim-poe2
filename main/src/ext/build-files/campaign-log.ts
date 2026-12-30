import {
  campaignLines,
  type CampaignLogResponse,
} from "../../../../ipc/ext/campaign-log";
import { readLogTail, type LogConfig } from "./log-tail";

/** Uma campanha inteira cabe em poucos MB; o limite só protege de um log de anos. */
const TAIL_BYTES = 32 * 1024 * 1024;

/** As linhas da campanha no fim do `Client.txt`, para saber o que já foi feito. */
export async function readCampaignLog(
  config: LogConfig,
): Promise<CampaignLogResponse> {
  const tail = await readLogTail(config, TAIL_BYTES);

  if (!tail.ok || !tail.enabled) {
    return tail;
  }

  return { ok: true, enabled: true, lines: campaignLines(tail.text) };
}
