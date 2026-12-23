import {
  compareGameVersions,
  type GameDataStatus,
  type GameDataVersion,
} from "@ipc/ext/game-data";

/** O que a pessoa já viu, guardado entre aberturas. */
export interface GameDataSeen {
  /** `builtAt` dos dados em uso na última vez; vazio na primeira. */
  builtAt: string;
  /** Avisos dispensados (`GameDataNotice.key`). */
  dismissed: string[];
}

export type GameDataNotice =
  /** Baixados, falta recarregar. */
  | { kind: "ready"; key: string; data: GameDataVersion }
  /** Trocaram desde a última abertura. */
  | { kind: "updated"; key: string; data: GameDataVersion }
  /** O jogo está numa versão que os dados ainda não conhecem. */
  | { kind: "behind"; key: string; data: GameDataVersion; installed: string };

/** O aviso que vale agora, um só: primeiro o que a pessoa pode resolver com um clique. */
export function gameDataNotice(
  status: GameDataStatus,
  seen: GameDataSeen,
): GameDataNotice | null {
  const { installed, using, ready } = status;
  const notices: (GameDataNotice | null)[] = [
    ready && { kind: "ready", key: `ready:${ready.builtAt}`, data: ready },
    seen.builtAt && using.builtAt > seen.builtAt
      ? { kind: "updated", key: `updated:${using.builtAt}`, data: using }
      : null,
    installed && compareGameVersions(installed, using.game) > 0
      ? { kind: "behind", key: `behind:${installed}`, data: using, installed }
      : null,
  ];
  return (
    notices.find((notice) => notice && !seen.dismissed.includes(notice.key)) ??
    null
  );
}
