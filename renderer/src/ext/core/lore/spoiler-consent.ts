/** O que se pediu para abrir: a campanha toda, o primeiro jogo ou até um ato. */
export type SpoilerScope = "all" | "poe1" | number;

/** Uma confirmação de spoiler: o que a pessoa abriu, quando e em que versão do app. */
export interface SpoilerConsent {
  scope: SpoilerScope;
  /** Data e hora em ISO. */
  at: string;
  app: string;
}

/** O ato mais adiantado que a pessoa confirmou abrir (0 = nenhum). */
export function confirmedAct(consents: readonly SpoilerConsent[]): number {
  return Math.max(
    0,
    ...consents.map(({ scope }) => (typeof scope === "number" ? scope : 0)),
  );
}

/** A confirmação que já vale para isto. Quem abriu a campanha toda não confirma ato por ato. */
export function consentFor(
  consents: readonly SpoilerConsent[],
  wanted: SpoilerScope,
): SpoilerConsent | undefined {
  return consents.find(
    ({ scope }) =>
      scope === wanted ||
      (typeof wanted === "number" &&
        (scope === "all" || (typeof scope === "number" && scope >= wanted))),
  );
}
