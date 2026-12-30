/**
 * Contrato das rotas que abrem e fecham o Path of Building (PoE2) instalado.
 * GET: situação. POST open/close: age e devolve a situação nova.
 */
export const POB_APP_ROUTE = "/ext-api/pob-app";
export const POB_APP_OPEN_ROUTE = "/ext-api/pob-app/open";
export const POB_APP_CLOSE_ROUTE = "/ext-api/pob-app/close";
/** Query do open: ignora a espera entre duas atualizações. */
export const POB_APP_FORCE_PARAM = "force";

/** Quando o open também atualizou o personagem. */
export type PobSync =
  | { state: "done" }
  | { state: "rate-limited"; retryInSec: number }
  | { state: "failed"; detail?: string };

export type PobAppResponse =
  | {
      ok: true;
      /** Executável achado; `null` se o PoB não está instalado nos lugares conhecidos. */
      exe: string | null;
      running: boolean;
      /** Ausente quando o open só abriu o PoB. */
      sync?: PobSync;
    }
  | {
      ok: false;
      error: "not-found" | "unsupported" | "failed";
      detail?: string;
    };
