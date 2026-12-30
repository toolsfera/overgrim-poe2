import { fitPieces } from "./fit-pieces";

/** Medidas das abas em rem, como no estilo de DockTabs.vue: com o vão até a próxima. */
const ICON_REM = 3.36;
const NAMED_REM = 16.2;
const GROUP_GAP_REM = 0.75;
/** Com mais abas que isto, só a ativa mostra o nome. */
const MAX_NAMED = 3;

export interface TabFit<T> {
  /** De quem cabe o nome; as outras ficam no ícone. */
  named: "all" | "active" | "none";
  /** `rest` são as que só aparecem com o mouse em cima. */
  groups: Array<{ face: T[]; rest: T[] }>;
  /** Tão estreito que nem uma de cada grupo cabe: aí elas descem para outra linha. */
  wraps: boolean;
}

/**
 * As abas numa linha só. Quando falta espaço, primeiro sai o nome da ativa, que a própria janela já
 * mostra; depois, as que sobram de cada grupo. A ativa nunca some.
 */
export function fitTabs<T extends { wmId: number }>(
  groups: ReadonlyArray<readonly T[]>,
  widthRem: number,
  active: number | null,
): TabFit<T> {
  const total = groups.reduce((sum, group) => sum + group.length, 0);
  const free = widthRem - Math.max(0, groups.length - 1) * GROUP_GAP_REM;
  const whole = (named: TabFit<T>["named"]): TabFit<T> => ({
    named,
    groups: groups.map((group) => ({ face: [...group], rest: [] })),
    wraps: false,
  });

  if (total <= MAX_NAMED && total * NAMED_REM <= free) {
    return whole("all");
  }

  if (NAMED_REM + (total - 1) * ICON_REM <= free) {
    return whole("active");
  }

  const room = Math.floor(free / ICON_REM);

  if (total <= room) {
    return whole("none");
  }

  const fitted = fitPieces(
    groups.map((group) =>
      group.map((tab) => ({ id: String(tab.wmId), worn: false, tab })),
    ),
    room,
    active === null ? [] : [String(active)],
  );
  const tabs = (list: Array<{ tab: T }>) => list.map(({ tab }) => tab);
  return {
    named: "none",
    groups: fitted.map(({ face, rest }) => ({
      face: tabs(face),
      rest: tabs(rest),
    })),
    wraps: groups.length > room,
  };
}
