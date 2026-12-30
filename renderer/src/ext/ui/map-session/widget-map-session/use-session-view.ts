import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import {
  sessionTotals,
  type MapVisit,
  type SessionCurrency,
} from "../../../core/reference/map-session";
import { intlLocale, useExtI18n } from "../../i18n";
import {
  mapSessions,
  recordManualMap,
  recordSessionValue,
  startMapSession,
} from "../map-session-store";

export function duration(ms: number) {
  return [
    Math.floor(ms / 3_600_000),
    Math.floor(ms / 60_000) % 60,
    Math.floor(ms / 1000) % 60,
  ]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");
}

/** A sessão em andamento vista pela janela: relógio, contas e o que está digitado. */
export function useSessionView() {
  const { t, locale } = useExtI18n();
  const currency = ref<SessionCurrency>("exalted");
  const manualMap = ref("");
  const manualOpen = ref(false);
  const amount = ref<number | string>("");
  const validAmount = computed(
    () =>
      typeof amount.value === "number" &&
      Number.isFinite(amount.value) &&
      amount.value > 0,
  );
  const session = computed(() => mapSessions.value.active);
  const currentMap = computed(() =>
    session.value?.maps.find((map) => map.id === session.value?.segment?.mapId),
  );
  const visits = computed(() => [...(session.value?.maps ?? [])].reverse());
  const now = ref(Date.now());
  const totals = computed(() =>
    session.value ? sessionTotals(session.value, now.value) : null,
  );
  const inMapsPct = computed(() =>
    totals.value && totals.value.duration > 0
      ? Math.min(100, (totals.value.timeInMaps / totals.value.duration) * 100)
      : 0,
  );
  const netPerHour = computed(() =>
    totals.value && totals.value.duration >= 60_000
      ? totals.value.net / (totals.value.duration / 3_600_000)
      : null,
  );

  /** Tempo do mapa, incluindo o trecho em andamento (atualiza a cada segundo). */
  function visitTime(map: MapVisit) {
    const seg = session.value?.segment;
    return (
      map.duration +
      (seg && seg.mapId === map.id ? Math.max(0, now.value - seg.since) : 0)
    );
  }

  let timer: ReturnType<typeof setInterval> | undefined;
  onMounted(() => {
    timer = setInterval(() => {
      now.value = Date.now();
    }, 1000);
  });
  onBeforeUnmount(() => clearInterval(timer));

  const numericFormat = computed(
    () =>
      new Intl.NumberFormat(intlLocale(locale.value), {
        maximumFractionDigits: 2,
      }),
  );
  const number = (value: number) => numericFormat.value.format(value);

  function start() {
    now.value = Date.now();
    startMapSession(currency.value);
  }

  function startManual() {
    recordManualMap(manualMap.value || t("map_session.untitled"));
    manualMap.value = "";
    manualOpen.value = false;
  }

  function addValue(field: "loot" | "cost") {
    if (!validAmount.value) {
      return;
    }

    recordSessionValue(field, Number(amount.value));
    amount.value = "";
  }

  return {
    session,
    currentMap,
    visits,
    totals,
    inMapsPct,
    netPerHour,
    visitTime,
    number,
    currency,
    manualMap,
    manualOpen,
    amount,
    validAmount,
    start,
    startManual,
    addValue,
  };
}
