import { computed, ref } from "vue";
import type { CampaignData } from "../../../core/reference/areas";
import type { SightsByArea } from "../../../core/reference/area-sights";
import type { LoreData } from "../../../core/lore/lore";
import type { LocalizedText } from "../../../core/waystone/types";
import {
  ALL_PROGRESS,
  furtherProgress,
  NO_PROGRESS,
  progressAt,
  progressForLevel,
  progressThroughAct,
  type LoreProgress,
} from "../../../core/lore/unlock";
import {
  loadAreaSights,
  loadCampaign,
  loadLore,
} from "../../../adapters/ext-data/load-crafting-data";
import { selectedBuild } from "../../build-checker/selected-build";
import { intlLocale, localize, useExtI18n } from "../../i18n";
import { logOn } from "../../missing/game-log";
import {
  campaignLive as live,
  loadCampaignHistory,
} from "../../reference/campaign-live";
import { loreState as state } from "../lore-store";
import type { useSpoilerGate } from "../spoiler-gate";

/** Os dados da história e até onde ela está aberta para este personagem. */
export function useLoreProgress(gate: ReturnType<typeof useSpoilerGate>) {
  const { t, locale } = useExtI18n();
  const { openedThrough } = gate;
  const lore = ref<LoreData | null>(null);
  const campaign = ref<CampaignData | null>(null);
  const areaNames = ref<SightsByArea>(new Map());
  const error = ref<string | null>(null);

  if (!live.seen && !live.areaId) {
    loadCampaignHistory();
  }

  Promise.all([loadLore(), loadCampaign()])
    .then(([loreResult, campaignResult]) => {
      if (loreResult.isErr()) {
        error.value = loreResult.error;
      } else if (campaignResult.isErr()) {
        error.value = campaignResult.error;
      } else {
        lore.value = loreResult.value;
        campaign.value = campaignResult.value;
      }
    })
    .catch((failure: unknown) => (error.value = String(failure)));
  // Só os nomes traduzidos das áreas: sem eles fica o nome em inglês.
  loadAreaSights()
    .then((result) => {
      if (result.isOk()) {
        areaNames.value = result.value;
      }
    })
    .catch(() => undefined);

  const text = (text: LocalizedText) => localize(text, locale.value);
  const areas = computed(() => campaign.value?.areas ?? []);

  /** Nome da área no idioma da tela. */
  function areaName(id: string, fallback: string): string {
    const names = areaNames.value.get(id)?.name;
    return names ? text(names) : fallback;
  }

  /** A área mais adiantada que o log viu para este personagem (ou a atual, se for mais longe). */
  const logProgress = computed((): LoreProgress =>
    furtherProgress(
      progressAt(
        areas.value,
        live.furthest[live.charName] ?? live.furthest[""],
      ),
      progressAt(areas.value, live.areaId),
    ),
  );
  const fallbackLevel = computed(
    () => live.charLevel || selectedBuild.value?.character.level || 0,
  );
  const levelProgress = computed((): LoreProgress =>
    logProgress.value.index >= 0
      ? NO_PROGRESS
      : progressForLevel(areas.value, fallbackLevel.value),
  );
  const effectiveProgress = computed((): LoreProgress =>
    furtherProgress(logProgress.value, levelProgress.value),
  );
  const progress = computed((): LoreProgress => {
    if (state.spoilers) {
      return ALL_PROGRESS;
    }

    return openedThrough.value
      ? furtherProgress(
          effectiveProgress.value,
          progressThroughAct(areas.value, openedThrough.value),
        )
      : effectiveProgress.value;
  });

  const when = (date: string) =>
    new Intl.DateTimeFormat(intlLocale(locale.value), {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(date));
  const limitHint = computed(() => {
    if (state.spoilers) {
      const consent = gate.consentOf("all");
      return [
        t("lore.hint_spoilers"),
        consent && t("lore.spoiler.confirmed", [when(consent.at)]),
      ]
        .filter(Boolean)
        .join(" ");
    }

    if (logProgress.value.index >= 0 || openedThrough.value) {
      const reached = areas.value[progress.value.index];

      if (reached) {
        return t("lore.hint_reached", [areaName(reached.id, reached.name)]);
      }
    }

    if (levelProgress.value.index >= 0) {
      return t("lore.hint_by_level", {
        level: fallbackLevel.value,
        act: levelProgress.value.act,
      });
    }

    return logOn.value ? t("lore.hint_waiting") : t("lore.hint_log_off");
  });

  return {
    lore,
    campaign,
    error,
    areas,
    areaName,
    text,
    progress,
    effectiveProgress,
    limitHint,
  };
}
