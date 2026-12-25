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
  /** Os dados novos só servem numa versão mais nova do app. */
  | { kind: "app"; key: string; data: GameDataVersion }
  /** O jogo está numa versão que os dados ainda não conhecem. */
  | { kind: "behind"; key: string; data: GameDataVersion; game: string };

/**
 * A versão do jogo quando ela passou à frente dos dados. Vale a que a pessoa tem instalada; sem saber
 * qual é, a última que saiu.
 */
export function gameAhead(status: GameDataStatus): string | null {
  const game = status.installed ?? status.latest;
  return game && compareGameVersions(game, status.using.game) > 0 ? game : null;
}

/** O aviso que vale agora, um só: primeiro o que a pessoa pode resolver com um clique. */
export function gameDataNotice(
  status: GameDataStatus,
  seen: GameDataSeen,
): GameDataNotice | null {
  const { using, ready, needsApp } = status;
  const game = gameAhead(status);
  const notices: (GameDataNotice | null)[] = [
    ready && { kind: "ready", key: `ready:${ready.builtAt}`, data: ready },
    needsApp ? { kind: "app", key: `app:${using.game}`, data: using } : null,
    seen.builtAt && using.builtAt > seen.builtAt
      ? { kind: "updated", key: `updated:${using.builtAt}`, data: using }
      : null,
    game ? { kind: "behind", key: `behind:${game}`, data: using, game } : null,
  ];
  return (
    notices.find((notice) => notice && !seen.dismissed.includes(notice.key)) ??
    null
  );
}
