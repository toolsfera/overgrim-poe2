import { computed, ref } from "vue";
import { useClientLog } from "../../adapters/ee2/client-log";
import { rewardKey, type CampaignData } from "../../core/reference/areas";
import { loadSights } from "../area/sights-store";
import { campaignStatus } from "../../core/reference/campaign-progress";
import { nextCampaignStop } from "../../core/reference/campaign-route";
import {
  loadCampaign,
  loadLore,
} from "../../adapters/ext-data/load-crafting-data";
import type { LoreData } from "../../core/lore/lore";
import { charactersAt } from "../../core/lore/unlock";
import { loreState } from "../lore/lore-store";
import { gameLocale } from "../game-names";
import { useExtI18n, intlLocale, localize } from "../i18n";
import { logOn } from "../missing/game-log";
import { useOpenWidget } from "../composables/use-open-widget";
import { buildSummary } from "../../core/ai/build-summary";
import { selectedBuild } from "../build-checker/selected-build";
import {
  campaignLive as live,
  setRewardTaken,
  takenSet,
} from "./campaign-live";
import { campaignState } from "./campaign-store";
import { useCampaignNames } from "./campaign-names";
import { campaignRouteMessages as routeMessages } from "./campaign-route-messages";

type CampaignNow = ReturnType<typeof useCampaignNow>;
export type CampaignNextStop = NonNullable<CampaignNow["nextStop"]["value"]>;
export type CampaignPendingReward = CampaignNow["pending"]["value"][number];

/** O que o log diz da campanha agora: a área, a experiência, as recompensas e a próxima parada. */
export function useCampaignNow() {
  const { t, locale } = useExtI18n();
  const { playerLevel } = useClientLog();
  const data = ref<CampaignData | null>(null);
  const error = ref<string | null>(null);
  const openGuide = useOpenWidget();

  loadCampaign()
    .then((result) =>
      result.match(
        (value) => (data.value = value),
        (reason) => (error.value = reason),
      ),
    )
    .catch((failure: unknown) => (error.value = String(failure)));

  const lore = ref<LoreData | null>(null);
  loadLore()
    .then((result) => {
      if (result.isOk()) {
        lore.value = result.value;
      }
    })
    .catch(() => undefined);
  /** Quem tem história na área em que o personagem está (o chefe que ele vai enfrentar). */
  const loreHere = computed(() =>
    data.value && lore.value && live.areaId
      ? charactersAt(data.value.areas, lore.value.characters, live.areaId)
      : [],
  );
  const loreNames = computed(() =>
    loreHere.value
      .map(
        (character) =>
          (gameLocale() === "pt" && character.namePt) || character.name,
      )
      .join(", "),
  );

  function openLore() {
    if (!openGuide || !loreHere.value.length) {
      return;
    }

    loreState.focus = loreHere.value[0].id;
    openGuide("ext-lore");
  }

  loadSights().catch(() => undefined);
  const { areaText, questText, bonusText } = useCampaignNames();

  const sourceBadge = computed(() => {
    if (!logOn.value) {
      return {
        tone: "muted" as const,
        label: t("reference.campaign.now.source_log_off"),
        hint: t("missing.log_gain.campaign"),
      };
    }

    if (live.source === "live") {
      return {
        tone: "good" as const,
        label: t("reference.campaign.now.source_live"),
        hint: undefined,
      };
    }

    if (live.source === "historical" && live.areaId) {
      return {
        tone: "muted" as const,
        label: t("reference.campaign.now.source_historical"),
        hint: t("reference.campaign.now.last_area"),
      };
    }

    return null;
  });

  const taken = computed(() => takenSet(live.charName));
  const status = computed(() => {
    const now = campaign();
    return now && { ...now, areaName: areaText(now.area) };
  });
  const campaign = () =>
    data.value && live.areaId
      ? campaignStatus(
          data.value,
          {
            areaId: live.areaId,
            areaLevel: live.areaLevel,
            charLevel: playerLevel.value,
          },
          taken.value,
        )
      : undefined;
  const awayFromCampaign = computed(
    () => live.zone.toLowerCase() !== live.areaId.toLowerCase(),
  );
  const number = computed(
    () =>
      new Intl.NumberFormat(intlLocale(locale.value), {
        maximumFractionDigits: 1,
      }),
  );
  const expFull = computed(() => (status.value?.exp ?? 100) >= 100);
  /** Perder até 10% não muda o que fazer: a cor e o aviso ficam para depois disso. */
  const expTone = computed(() => {
    const exp = status.value?.exp ?? 100;
    return exp >= 90 ? "ok" : exp >= 60 ? "low" : "bad";
  });
  const expText = computed(
    () => `${number.value.format(status.value?.exp ?? 100)}%`,
  );
  const gapText = computed(() => {
    const gap = status.value?.gap ?? 0;
    return gap > 0 ? `+${gap}` : String(gap);
  });
  const actProgress = computed(() => {
    const { takenInAct = 0, totalInAct = 0 } = status.value ?? {};
    return totalInAct ? takenInAct / totalInAct : 0;
  });

  const expHint = computed(() =>
    t(
      (status.value?.gap ?? 0) > 0
        ? "reference.campaign.now.too_high"
        : "reference.campaign.now.too_low",
    ),
  );

  const figures = computed(() => [
    {
      label: t("reference.campaign.now.area_short"),
      value: live.areaLevel,
    },
    {
      label: t("reference.campaign.now.level_short"),
      value: playerLevel.value,
      hint: status.value?.gap
        ? t("reference.campaign.now.gap_short", [gapText.value])
        : undefined,
    },
    {
      label: t("reference.campaign.now.exp_short"),
      value: expText.value,
      tone:
        expTone.value === "bad"
          ? ("bad" as const)
          : expTone.value === "low"
            ? ("caution" as const)
            : undefined,
      hint: expFull.value ? undefined : expHint.value,
    },
  ]);

  const pending = computed(() =>
    (status.value?.pending ?? []).map((reward, index) => ({
      index,
      key: rewardKey(reward.reward),
      quest: questText(reward.area, reward.reward),
      area: areaText(reward.area),
      here: reward.area.id === status.value?.area.id,
      behind: reward.behind,
      ...bonusText(reward.reward),
    })),
  );
  const nextStop = computed(() => {
    if (awayFromCampaign.value || !data.value || !status.value) {
      return undefined;
    }

    const stop = nextCampaignStop(data.value, status.value);

    if (!stop) {
      return undefined;
    }

    return {
      area: stop.area,
      areaName: areaText(stop.area),
      title: localize(
        routeMessages[stop.reason === "route" ? "title" : stop.reason],
        locale.value,
      ),
      note: stop.note
        ? localize(routeMessages[stop.note], locale.value)
        : undefined,
      waypoint: localize(routeMessages.waypoint, locale.value),
      open: localize(routeMessages.open, locale.value),
      rewards: stop.rewards.map(({ area, reward }) => ({
        key: rewardKey(reward),
        quest: questText(area, reward),
        ...bonusText(reward),
      })),
    };
  });

  function openNextStop() {
    if (!openGuide || !nextStop.value) {
      return;
    }

    campaignState.onlyRewards = false;
    campaignState.query = nextStop.value.area.name;
    openGuide("ext-campaign");
  }

  function openMissing() {
    if (!openGuide) {
      return;
    }

    campaignState.query = "";
    campaignState.onlyRewards = true;
    campaignState.onlyMissing = true;
    openGuide("ext-campaign");
  }

  const aiContext = computed(() => {
    const current = status.value;

    if (!current) {
      return null;
    }

    return {
      area: current.area.name,
      act: current.area.act,
      source: live.source,
      lastKnownCampaignArea: awayFromCampaign.value,
      areaLevel: current.area.level,
      characterLevel: playerLevel.value,
      experiencePercent: current.exp,
      completedRewardsInAct: current.takenInAct,
      nextStop: nextStop.value && {
        area: nextStop.value.area.name,
        objective: nextStop.value.note,
        waypoint: nextStop.value.area.waypoint,
      },
      pendingRewards: pending.value.map(
        ({ quest, area, text, here, behind }) => ({
          quest,
          area,
          reward: text,
          here,
          behind,
        }),
      ),
      build: selectedBuild.value
        ? buildSummary(selectedBuild.value.character)
        : null,
    };
  });

  function mark(index: number) {
    const row = status.value?.pending[index];

    if (row) {
      setRewardTaken(row.reward, true);
    }
  }

  const lastAuto = computed(() => {
    if (!live.lastAuto || !data.value) {
      return "";
    }

    return (
      data.value.rewards.find((reward) => rewardKey(reward) === live.lastAuto)
        ?.quest ?? ""
    );
  });

  function open() {
    if (!openGuide) {
      return;
    }

    campaignState.query = "";
    openGuide("ext-campaign");
  }

  return {
    data,
    error,
    sourceBadge,
    status,
    awayFromCampaign,
    expTone,
    actProgress,
    figures,
    expHint,
    pending,
    nextStop,
    openNextStop,
    openMissing,
    aiContext,
    mark,
    lastAuto,
    openGuide,
    open,
    loreHere,
    loreNames,
    openLore,
  };
}
