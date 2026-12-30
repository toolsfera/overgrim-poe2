import { computed, reactive, ref, shallowRef, watch } from "vue";
import type { GameDataStatus } from "@ipc/ext/game-data";
import {
  gameAhead,
  gameDataNotice,
  type GameDataNotice,
} from "../../core/game-data/notice";
import {
  applyGameData,
  checkGameData,
  fetchGameData,
} from "../../adapters/host/game-data-client";
import {
  loadGameDataSeen,
  saveGameDataSeen,
} from "../../adapters/storage/game-data-seen";
import { defineExtStore } from "../stores/define-ext-store";

/** Reler a versão instalada custa pouco, mas não precisa ser a cada abertura do overlay. */
const REFRESH_MS = 10 * 60 * 1000;

let askedAt = 0;
const store = defineExtStore("game-data", {
  scope: "app",
  state: () => ({
    gameData: shallowRef<GameDataStatus | null>(null),
    gameDataBusy: ref(false),
    seen: reactive(loadGameDataSeen()),
  }),
  onReset: () => {
    askedAt = 0;
  },
});
const { seen } = store;
export const { gameData, gameDataBusy } = store;

export const currentNotice = computed(() =>
  gameData.value ? gameDataNotice(gameData.value, seen) : null,
);

/**
 * Os dados são de antes do último patch. Não some ao dispensar a faixa: quem gasta orbe por um tier
 * precisa ver isso na tela em que decide.
 */
export const staleGameData = computed(() => {
  const game = gameData.value && gameAhead(gameData.value);
  return game ? { game, data: gameData.value!.using.game } : null;
});

export async function refreshGameData(force = false): Promise<void> {
  if (!force && Date.now() - askedAt < REFRESH_MS) {
    return;
  }

  askedAt = Date.now();
  setStatus(await fetchGameData());
}

function setStatus(status: GameDataStatus | null) {
  if (!status) {
    return;
  }

  gameData.value = status;

  // Na primeira vez não há "antes" para comparar.
  if (!seen.builtAt && status.using.builtAt) {
    remember(status.using.builtAt);
  }
}

function remember(builtAt: string) {
  seen.builtAt = builtAt;
  saveGameDataSeen(seen);
}

export async function searchGameData(): Promise<void> {
  if (gameDataBusy.value) {
    return;
  }

  gameDataBusy.value = true;

  try {
    setStatus(await checkGameData());
  } finally {
    gameDataBusy.value = false;
  }
}

/** As telas guardam os dados que já leram: só recarregando todas passam a ver os novos. */
export async function useNewGameData(): Promise<void> {
  const status = await applyGameData();

  if (status && !status.ready) {
    location.reload();
  }
}

export function dismissNotice(): void {
  const notice = currentNotice.value;

  if (!notice) {
    return;
  }

  seen.dismissed = [...seen.dismissed, notice.key];

  if (notice.kind === "updated") {
    remember(notice.data.builtAt);
  } else {
    saveGameDataSeen(seen);
  }
}

/** O texto principal do aviso, igual na faixa e no canto da tela. */
export function noticeTitle(
  notice: GameDataNotice,
  t: (key: string, args: unknown[]) => string,
): string {
  return notice.kind === "behind"
    ? t("game_data.behind.title", [notice.game, notice.data.game])
    : t(`game_data.${notice.kind}.title`, [notice.data.game]);
}

/**
 * Ligado uma vez, com o overlay: olha ao abrir o app e cada vez que o overlay aparece. `announce` conta
 * cada aviso uma vez por sessão, para quem está sem o painel na tela.
 */
export function watchGameData(
  isOpen: () => boolean,
  announce: (notice: GameDataNotice) => void,
): void {
  let told = "";
  watch([isOpen, currentNotice], ([open, notice]) => {
    if (!open || !notice || notice.key === told) {
      return;
    }

    told = notice.key;
    announce(notice);
  });
  refreshGameData(true).catch(() => undefined);
  watch(isOpen, (open) => {
    if (open) {
      refreshGameData().catch(() => undefined);
    }
  });
}

/** Para as fotos e os testes de tela. */
export function setGameDataForPreview(
  status: GameDataStatus,
  builtAt = "",
): void {
  seen.builtAt = builtAt;
  seen.dismissed = [];
  gameData.value = status;
}
