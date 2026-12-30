import {
  isTradeHost,
  TRADE_LOGIN_ROUTE,
  type TradeHost,
} from "../../../../ipc/ext/trade-login";
import { HttpError, type Route } from "../http/router";

/** `open` termina quando a janela de login fecha. */
export function tradeLoginRoutes(
  open: (host: TradeHost) => Promise<void>,
): Route[] {
  return [
    {
      method: "POST",
      path: TRADE_LOGIN_ROUTE,
      handle: async ({ url }) => {
        const host = url.searchParams.get("host");

        if (!isTradeHost(host)) {
          throw new HttpError(400, "invalid-host");
        }

        await open(host);
        return { ok: true };
      },
    },
  ];
}
