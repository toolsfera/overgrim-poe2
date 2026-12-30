import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { AppConfig } from "../../adapters/ee2/config";
import { loadCastles } from "../../adapters/host/public-market";
import { factionCounts } from "../../core/tools/castle-map";
import type { Castle, CastleSnapshot } from "../../core/tools/public-market";
import { useSort } from "../composables/sort";
import type { IconName } from "../icons/icons";
import { formatNumber, intlLocale, useExtI18n } from "../i18n";

export type Flag = "UnderAttack" | "BloodMoon";
export const FLAGS: readonly Flag[] = ["UnderAttack", "BloodMoon"];
export const FLAG_ICONS: Record<Flag, IconName> = {
  UnderAttack: "fire",
  BloodMoon: "moon",
};
const PAGE = 20;

export function flagsOf(castle: Castle): Flag[] {
  return FLAGS.filter((flag) => castle.flags?.[flag]);
}

/** Os castelos da liga: a busca no mercado público, os filtros, a ordem e o escolhido. */
export function useCastles() {
  const { t, locale } = useExtI18n();
  const league = ref(AppConfig().leagueId ?? "");
  const faction = ref("");
  const status = ref<"" | Flag>("");
  const query = ref("");
  const busy = ref(false);
  const error = ref("");
  const limit = ref(PAGE);
  const selectedId = ref<number | null>(null);
  const snapshot = ref<CastleSnapshot | null>(null);
  let controller: AbortController | undefined;

  const all = computed(() => snapshot.value?.data ?? []);
  const byIndex = computed(() => new Map(all.value.map((c) => [c.index, c])));
  /** Sem escolha, o que está para mudar de dono; sem nenhum, o maior. */
  const selected = computed(
    () =>
      (selectedId.value === null
        ? undefined
        : byIndex.value.get(selectedId.value)) ??
      all.value.find((c) => c.flags?.UnderAttack) ??
      sorted.value[0],
  );
  const facts = computed(() => {
    const castle = selected.value;
    if (!castle) return [];
    const label = (key: string) => t(`tools_new.castles.${key}`);
    return [
      { label: label("owner"), value: castle.account || label("unclaimed") },
      { label: label("strength"), value: strength(castle) },
      {
        label: label("commanders"),
        value: formatNumber(castle.commanders, locale.value),
      },
      {
        label: label("captured"),
        value: castle.captured ? ago(castle.captured) : undefined,
      },
    ];
  });
  const neighbors = computed(() =>
    (selected.value?.adjacent_castle_indices ?? []).flatMap(
      (id) => byIndex.value.get(id) ?? [],
    ),
  );
  const factions = computed(() => factionCounts(all.value));
  const flagCount = computed(() => ({
    UnderAttack: all.value.filter((c) => c.flags?.UnderAttack).length,
    BloodMoon: all.value.filter((c) => c.flags?.BloodMoon).length,
  }));
  const shown = computed(() => {
    const wanted = query.value.toLowerCase();
    return all.value.filter(
      (c) =>
        (!faction.value || c.faction === faction.value) &&
        (!status.value || c.flags?.[status.value]) &&
        (!wanted || c.account?.toLowerCase().includes(wanted)),
    );
  });
  const visible = computed(() => new Set(shown.value.map((c) => c.index)));

  const { sort, sorted, sortBy, ariaSort } = useSort(
    shown,
    {
      faction: { value: (c) => c.faction },
      owner: { value: (c) => c.account?.toLowerCase() },
      // O mais fraco primeiro: é o que dá para tomar.
      strength: { value: (c) => c.relative_strength, first: "asc" },
      commanders: { value: (c) => c.commanders, first: "desc" },
    },
    { key: "commanders", direction: "desc" },
  );

  const updated = computed(() => {
    const date = new Date(snapshot.value?.updated ?? "");
    return Number.isFinite(date.getTime())
      ? new Intl.DateTimeFormat(intlLocale(locale.value), {
          dateStyle: "short",
          timeStyle: "short",
        }).format(date)
      : t("tools_new.castles.unknown_time");
  });

  /** "há 3 horas", na maior unidade que cabe. */
  function ago(iso: string | null | undefined): string {
    const minutes = (Date.parse(iso ?? "") - Date.now()) / 60_000;
    if (!Number.isFinite(minutes)) return t("tools_new.castles.unknown_time");
    const format = new Intl.RelativeTimeFormat(intlLocale(locale.value), {
      numeric: "auto",
    });
    if (minutes > -60) return format.format(Math.round(minutes), "minute");
    if (minutes > -60 * 24)
      return format.format(Math.round(minutes / 60), "hour");
    return format.format(Math.round(minutes / 60 / 24), "day");
  }

  watch([faction, status, query], () => (limit.value = PAGE));
  function strength(castle: Castle) {
    return `${formatNumber(Math.round(castle.relative_strength * 100), locale.value)}%`;
  }
  function flagName(flag: Flag) {
    return t(`tools_new.castles.${flag === "UnderAttack" ? "attack" : "moon"}`);
  }
  function describe(castle: Castle): string {
    return [
      `#${castle.index} ${castle.faction}`,
      castle.account || t("tools_new.castles.unclaimed"),
      ...flagsOf(castle).map(flagName),
    ].join("\n");
  }

  async function refresh() {
    if (!league.value || busy.value) return;
    const request = new AbortController();
    controller = request;
    busy.value = true;
    error.value = "";
    try {
      snapshot.value = await loadCastles(league.value, request.signal);
      if (!factions.value.some((f) => f.faction === faction.value))
        faction.value = "";
      if (status.value && !flagCount.value[status.value]) status.value = "";
    } catch (e) {
      if (!request.signal.aborted) error.value = String(e);
    } finally {
      busy.value = false;
    }
  }

  onMounted(refresh);
  onBeforeUnmount(() => controller?.abort());

  return {
    league,
    faction,
    status,
    query,
    busy,
    error,
    limit,
    selectedId,
    snapshot,
    all,
    selected,
    facts,
    neighbors,
    factions,
    flagCount,
    shown,
    visible,
    sort,
    sorted,
    sortBy,
    ariaSort,
    updated,
    ago,
    strength,
    flagName,
    describe,
    refresh,
  };
}
