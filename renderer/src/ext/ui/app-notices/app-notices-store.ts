import { computed, ref, shallowRef, watch } from "vue";
import type { AppNotice, AppNoticeLevel } from "@ipc/ext/app-notices";
import { fetchAppNotices } from "../../adapters/host/app-notices-client";
import {
  loadDismissedNotices,
  saveDismissedNotices,
} from "../../adapters/storage/app-notices-dismissed";

const REFRESH_MS = 30 * 60 * 1000;
const ORDER: AppNoticeLevel[] = ["urgent", "attention", "info"];

const notices = shallowRef<AppNotice[]>([]);
const dismissed = ref(loadDismissedNotices());

/** Um por vez, o mais urgente primeiro. */
export const currentAppNotice = computed(
  () =>
    notices.value
      .filter(({ id }) => !dismissed.value.includes(id))
      .sort((a, b) => ORDER.indexOf(a.level) - ORDER.indexOf(b.level))[0] ??
    null,
);

let askedAt = 0;
async function refresh(): Promise<void> {
  if (Date.now() - askedAt < REFRESH_MS) return;
  askedAt = Date.now();
  notices.value = await fetchAppNotices();
}

export function dismissAppNotice(): void {
  const notice = currentAppNotice.value;
  if (!notice) return;
  dismissed.value = [...dismissed.value, notice.id];
  saveDismissedNotices(dismissed.value);
}

/** Ligado uma vez, com o overlay. `announce` conta cada aviso uma vez por sessão. */
export function watchAppNotices(
  isOpen: () => boolean,
  announce: (notice: AppNotice) => void,
): void {
  let told = "";
  watch([isOpen, currentAppNotice], ([open, notice]) => {
    if (!open || !notice || notice.id === told) return;
    told = notice.id;
    announce(notice);
  });
  refresh().catch(() => undefined);
  watch(isOpen, (open) => {
    if (open) refresh().catch(() => undefined);
  });
}

/** Para as fotos e os testes de tela. */
export function setAppNoticesForPreview(list: AppNotice[]): void {
  dismissed.value = [];
  notices.value = list;
}
