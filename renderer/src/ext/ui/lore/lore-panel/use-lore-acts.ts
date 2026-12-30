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
    if (!lore.value || !campaign.value) {
      return [];
    }

    const currentProgress = progress.value;
    const portuguese = gameLocale() === "pt";
    return lore.value.acts.map((act) => {
      const characters = lore
        .value!.characters.filter((character) => character.act === act.act)
        .map((character) => {
          const index = character.area
            ? areas.value.findIndex((area) => area.id === character.area)
            : -1;
          const area = areas.value[index];
          return {
            ...character,
            shown: (portuguese && character.namePt) || character.name,
            open: isCharacterOpen(areas.value, character, currentProgress),
            index,
            areaName: area ? areaName(area.id, area.name) : "",
            here: index >= 0 && index === hereIndex.value,
          };
        });
      const met = characters.filter((character) => character.open);
      const unmet = characters
        .filter((character) => !character.open)
        .sort((left, right) => left.index - right.index);
      const places = lore
        .value!.places.filter(
          (place) =>
            place.act === act.act &&
            isCharacterOpen(areas.value, place, currentProgress),
        )
        .flatMap((place) => {
          const index = areas.value.findIndex((area) => area.id === place.area);
          const area = areas.value[index];

          if (!area) {
            return [];
          }

          return {
            ...place,
            name: areaName(area.id, area.name),
            here: index === hereIndex.value,
          };
        });
      return {
        ...act,
        open: isActOpen(act.act, currentProgress),
        places,
        met,
        groups: (["npc", "boss"] as const)
          .map((kind) => ({
            kind,
            list: met.filter((character) => character.kind === kind),
          }))
          .filter((group) => group.list.length),
        locked: unmet.length,
        nextArea: unmet.find((character) => character.areaName)?.areaName ?? "",
      };
    });
  });

  /** Sem escolha, abre no ato em que o personagem está. */
  const picked = ref<number | null>(null);
  const act = computed(() => {
    const wanted = picked.value ?? Math.max(1, effectiveProgress.value.act);
    return acts.value.find((act) => act.act === wanted) ?? acts.value[0];
  });

  /** O primeiro jogo é contado até o final: também é spoiler. */
  function pickAct(wanted: number) {
    if (wanted === POE1) {
      gate.ask("poe1", () => (picked.value = POE1));
    } else {
      picked.value = wanted;
    }
  }

  function showAll(enabled: boolean) {
    if (enabled) {
      gate.ask("all", () => (state.spoilers = true));
    } else {
      state.spoilers = false;
    }
  }

  /** Quem se enfrenta ou encontra na área em que o personagem está. */
  const hereNow = computed(() =>
    act.value?.met.find((character) => character.here),
  );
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
    ...acts.value.map((act) => ({
      value: act.act,
      label: t("lore.limit_act", [act.act]),
      note: act.open ? text(act.title) : t("lore.chapter_locked"),
      icon: act.open ? undefined : ("lock" as const),
      off: !act.open,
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
    const visible = acts.value.filter((act) => act.open);

    if (!visible.length) {
      return null;
    }

    return {
      unlockedActs: visible.map((left) => ({
        act: left.act,
        title: text(left.title),
        summary: text(left.summary),
        details: left.details && text(left.details),
        places: left.places.map((place) => ({
          name: place.name,
          about: text(place.text),
        })),
        characters: left.met.map((character) => ({
          name: character.shown,
          role: text(character.role),
          summary: text(character.summary),
          details: character.details && text(character.details),
          presentInCurrentArea: character.here,
        })),
      })),
    };
  });

  const cards = new Map<string, Element>();

  function setCardRef(
    id: string,
    el: Element | ComponentPublicInstance | null,
  ) {
    if (el instanceof Element) {
      cards.set(id, el);
    } else {
      cards.delete(id);
    }
  }

  /** A campanha agora pede para abrir num personagem: vai ao ato dele e rola até ele. */
  watch(
    () => [state.focus, acts.value.length] as const,
    ([focus]) => {
      const wanted = lore.value?.characters.find(
        (character) => character.id === focus,
      );

      if (!wanted || !acts.value.length) {
        return;
      }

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
