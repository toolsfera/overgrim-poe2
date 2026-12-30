import {
  computed,
  nextTick,
  ref,
  watch,
  type ComponentPublicInstance,
} from "vue";
import {
  isActOpen,
  isCharacterOpen,
  progressAt,
} from "../../../core/lore/unlock";
import { gameLocale } from "../../game-names";
import { useExtI18n } from "../../i18n";
import { campaignLive as live } from "../../reference/campaign-live";
import { loreState as state } from "../lore-store";
import type { useSpoilerGate } from "../spoiler-gate";
import type { useLoreProgress } from "./use-lore-progress";

/** Valor da aba do primeiro jogo; os atos usam o próprio número. */
export const POE1 = 0;

export type LoreAct = ReturnType<typeof useLoreActs>["acts"]["value"][number];
export type LoreCharacter = LoreAct["met"][number];

/** Os atos já recortados pelo que se alcançou, o ato escolhido e o que a IA pode ver. */
export function useLoreActs(
  story: ReturnType<typeof useLoreProgress>,
  gate: ReturnType<typeof useSpoilerGate>,
) {
  const { t } = useExtI18n();
  const { lore, campaign, areas, areaName, text, progress, effectiveProgress } =
    story;

  const hereIndex = computed(() =>
    live.areaId ? progressAt(areas.value, live.areaId).index : -1,
  );

  const acts = computed(() => {
    if (!lore.value || !campaign.value) return [];
    const p = progress.value;
    const portuguese = gameLocale() === "pt";
    return lore.value.acts.map((act) => {
      const characters = lore
        .value!.characters.filter((c) => c.act === act.act)
        .map((c) => {
          const index = c.area
            ? areas.value.findIndex((a) => a.id === c.area)
            : -1;
          const area = areas.value[index];
          return {
            ...c,
            shown: (portuguese && c.namePt) || c.name,
            open: isCharacterOpen(areas.value, c, p),
            index,
            areaName: area ? areaName(area.id, area.name) : "",
            here: index >= 0 && index === hereIndex.value,
          };
        });
      const met = characters.filter((c) => c.open);
      const unmet = characters
        .filter((c) => !c.open)
        .sort((a, b) => a.index - b.index);
      const places = lore
        .value!.places.filter(
          (place) =>
            place.act === act.act && isCharacterOpen(areas.value, place, p),
        )
        .flatMap((place) => {
          const index = areas.value.findIndex((a) => a.id === place.area);
          const area = areas.value[index];
          if (!area) return [];
          return {
            ...place,
            name: areaName(area.id, area.name),
            here: index === hereIndex.value,
          };
        });
      return {
        ...act,
        open: isActOpen(act.act, p),
        places,
        met,
        groups: (["npc", "boss"] as const)
          .map((kind) => ({
            kind,
            list: met.filter((c) => c.kind === kind),
          }))
          .filter((group) => group.list.length),
        locked: unmet.length,
        nextArea: unmet.find((c) => c.areaName)?.areaName ?? "",
      };
    });
  });

  /** Sem escolha, abre no ato em que o personagem está. */
  const picked = ref<number | null>(null);
  const act = computed(() => {
    const wanted = picked.value ?? Math.max(1, effectiveProgress.value.act);
    return acts.value.find((a) => a.act === wanted) ?? acts.value[0];
  });
  /** O primeiro jogo é contado até o final: também é spoiler. */
  function pickAct(wanted: number) {
    if (wanted === POE1) gate.ask("poe1", () => (picked.value = POE1));
    else picked.value = wanted;
  }
  function showAll(on: boolean) {
    if (on) gate.ask("all", () => (state.spoilers = true));
    else state.spoilers = false;
  }
  /** Quem se enfrenta ou encontra na área em que o personagem está. */
  const hereNow = computed(() => act.value?.met.find((c) => c.here));
  const poe1 = computed(() => picked.value === POE1);
  const full = computed(() => state.depth === "full");
  /** Os capítulos. O nome de um ato que ainda não se alcançou também é spoiler. */
  const stages = computed(() => [
    {
      value: POE1,
      label: t("lore.poe1.tab"),
      note: t("lore.poe1.chapter"),
      hint: t("lore.poe1.tab_hint"),
    },
    ...acts.value.map((a) => ({
      value: a.act,
      label: t("lore.limit_act", [a.act]),
      note: a.open ? text(a.title) : t("lore.chapter_locked"),
      icon: a.open ? undefined : ("lock" as const),
      off: !a.open,
    })),
  ]);
  const depths = computed(() =>
    (["quick", "full"] as const).map((value) => ({
      value,
      label: t(`lore.depth.${value}`),
      icon: value === "quick" ? ("lightning" as const) : ("book" as const),
      hint: t(`lore.depth.${value}_hint`),
    })),
  );

  const aiContext = computed(() => {
    const visible = acts.value.filter((a) => a.open);
    if (!visible.length) return null;
    return {
      unlockedActs: visible.map((a) => ({
        act: a.act,
        title: text(a.title),
        summary: text(a.summary),
        details: a.details && text(a.details),
        places: a.places.map((place) => ({
          name: place.name,
          about: text(place.text),
        })),
        characters: a.met.map((c) => ({
          name: c.shown,
          role: text(c.role),
          summary: text(c.summary),
          details: c.details && text(c.details),
          presentInCurrentArea: c.here,
        })),
      })),
    };
  });

  const cards = new Map<string, Element>();
  function setCardRef(
    id: string,
    el: Element | ComponentPublicInstance | null,
  ) {
    if (el instanceof Element) cards.set(id, el);
    else cards.delete(id);
  }

  /** A campanha agora pede para abrir num personagem: vai ao ato dele e rola até ele. */
  watch(
    () => [state.focus, acts.value.length] as const,
    ([focus]) => {
      const wanted = lore.value?.characters.find((c) => c.id === focus);
      if (!wanted || !acts.value.length) return;
      picked.value = wanted.act;
      nextTick(() => {
        cards.get(focus)?.scrollIntoView({ block: "center" });
        state.focus = "";
      }).catch(() => undefined);
    },
    { immediate: true },
  );

  return {
    acts,
    act,
    hereNow,
    poe1,
    full,
    stages,
    depths,
    aiContext,
    pickAct,
    showAll,
    setCardRef,
  };
}
