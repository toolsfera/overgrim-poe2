/**
 * Contrato das rotas que abrem e fecham o Path of Building (PoE2) instalado.
 * GET: situação. POST open/close: age e devolve a situação nova.
 */
export const POB_APP_ROUTE = "/ext-api/pob-app";
export const POB_APP_OPEN_ROUTE = "/ext-api/pob-app/open";
export const POB_APP_CLOSE_ROUTE = "/ext-api/pob-app/close";

export type PobAppResponse =
  | {
      ok: true;
      /** Executável achado; `null` se o PoB não está instalado nos lugares conhecidos. */
      exe: string | null;
      running: boolean;
    }
  | {
      ok: false;
      error: "not-found" | "unsupported" | "failed";
      detail?: string;
    };
