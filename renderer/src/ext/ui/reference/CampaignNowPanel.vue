<template>
  <div class="ext-theme ext-campnow">
    <AppWindowBanner
      compact
      art="campaign"
      :title="t('reference.campaign.now.name')"
      :intro="live.charName || undefined"
    >
      <template v-if="sourceBadge" #aside>
        <AppBadge
          :tone="sourceBadge.tone"
          :label="sourceBadge.label"
          :hint="sourceBadge.hint"
        />
      </template>
    </AppWindowBanner>

    <AppEmptyState
      v-if="!logOn"
      scene="campaign"
      compact
      :headline="t('reference.campaign.now.waiting_headline')"
      :title="t('missing.log')"
      :description="t('missing.log_gain.campaign')"
    >
      <AppButton
        small
        variant="primary"
        :label="t('missing.log_on')"
        @click="turnLogOn"
      />
      <AppButton
        v-if="openGuide"
        small
        variant="ghost"
        icon="map"
        :label="t('reference.campaign.now.open_guide')"
        @click="open"
      />
    </AppEmptyState>

    <p v-else-if="error" class="ext-campnow__error">
      {{ t("reference.load_error", [error]) }}
    </p>
    <p v-else-if="!data" class="ext-campnow__muted">
      {{ t("reference.loading") }}
    </p>

    <AppEmptyState
      v-else-if="!status"
      scene="campaign"
      compact
      :headline="
        live.source === 'unknown'
          ? t('reference.campaign.now.waiting_headline')
          : t('reference.campaign.now.outside_headline')
      "
      :title="
        live.source === 'unknown'
          ? t('reference.campaign.now.waiting')
          : t('reference.campaign.now.outside')
      "
    >
      <AppButton
        v-if="openGuide"
        small
        variant="ghost"
        icon="map"
        :label="t('reference.campaign.now.open_guide')"
        @click="open"
      />
    </AppEmptyState>

    <template v-else>
      <AppNextActionBanner
        :title="status.areaName"
        :note="
          t(
            awayFromCampaign
              ? 'reference.campaign.now.last_area'
              : 'reference.campaign.act',
            [status.area.act],
          )
        "
      >
        <p v-if="expTone !== 'ok'">{{ expHint }}</p>
        <template #side><AppKeyFigures :figures="figures" /></template>
      </AppNextActionBanner>

      <AppTopicBand v-if="nextStop" :title="nextStop.title">
        <template v-if="nextStop.area.waypoint" #note>
          <AppBadge tone="gold" icon="pin" :label="nextStop.waypoint" />
        </template>
        <div class="ext-campnow__stop">
          <strong>{{ nextStop.areaName }}</strong>
          <small>{{ t("reference.campaign.act", [nextStop.area.act]) }}</small>
          <p v-if="nextStop.note">{{ nextStop.note }}</p>
          <ul v-if="nextStop.rewards.length">
            <li v-for="reward in nextStop.rewards" :key="reward.key">
              {{ reward.text }} <small>{{ reward.quest }}</small>
            </li>
          </ul>
          <p v-if="loreHere.length">{{ t("lore.in_area", [loreNames]) }}</p>
        </div>
        <div v-if="openGuide" class="ext-campnow__actions">
          <AppButton icon="map" :label="nextStop.open" @click="openNextStop" />
          <AppButton
            v-if="loreHere.length"
            icon="book"
            :label="t('lore.read')"
            @click="openLore"
          />
        </div>
      </AppTopicBand>

      <AppTopicBand
        :title="
          t('reference.campaign.now.rewards', [
            status.takenInAct,
            status.totalInAct,
          ])
        "
        :note="t('reference.campaign.now.foot')"
        :progress="actProgress"
      >
        <p v-if="!status.pending.length" class="ext-campnow__good">
          <AppIcon name="check" />
          {{ t("reference.campaign.now.all_taken") }}
        </p>
        <ul v-else class="ext-campnow__rewards">
          <AppChecklistStep
            v-for="row in pending"
            :key="row.key"
            :title="row.text"
          >
            <AppBadge
              v-if="row.here"
              tone="gold"
              :label="t('reference.campaign.now.here')"
            />
            <AppBadge
              v-else-if="row.behind"
              tone="warn"
              :label="t('reference.campaign.now.behind')"
            />
            <p>
              {{ row.quest }}, {{ row.area
              }}<small v-if="!row.translated">
                {{ t("crafting.mods.untranslated") }}</small
              >
            </p>
            <template #end>
              <AppCompletionCheck
                :label="t('reference.campaign.now.mark', [row.quest])"
                @click="mark(row.index)"
              />
            </template>
          </AppChecklistStep>
        </ul>
        <p v-if="lastAuto" class="ext-campnow__muted">
          {{ t("reference.campaign.now.auto", [lastAuto]) }}
        </p>
      </AppTopicBand>

      <button
        v-if="status.missedBefore"
        type="button"
        class="ext-part ext-campnow__missed"
        data-tone="care"
        @click="openMissing"
      >
        <AppIcon name="warning" />
        <span>{{
          t("reference.campaign.now.missed_before", [status.missedBefore])
        }}</span>
        <AppIcon name="arrow-right" />
      </button>

      <div class="ext-campnow__actions">
        <ContextualAi topic="campaign" :context="aiContext" />
        <AppButton
          v-if="openGuide && !nextStop"
          icon="map"
          :label="t('reference.campaign.now.open_guide')"
          @click="open"
        />
      </div>
    </template>
  </div>
</template>

<script lang="ts">
import { computed, defineComponent, ref } from "vue";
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
import { logOn, turnLogOn } from "../missing/game-log";
import { useOpenWidget } from "../composables/use-open-widget";
import ContextualAi from "../ai/ContextualAi.vue";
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
import {
  AppBadge,
  AppTopicBand,
  AppWindowBanner,
  AppButton,
  AppEmptyState,
  AppKeyFigures,
  AppIcon,
  AppNextActionBanner,
  AppChecklistStep,
  AppCompletionCheck,
} from "../components";

/** Janela compacta da campanha ao vivo, para deixar aberta num canto enquanto joga. */
export default defineComponent({
  name: "ExtCampaignNowPanel",
  components: {
    ContextualAi,
    AppBadge,
    AppTopicBand,
    AppWindowBanner,
    AppButton,
    AppEmptyState,
    AppKeyFigures,
    AppIcon,
    AppNextActionBanner,
    AppChecklistStep,
    AppCompletionCheck,
  },
  setup() {
    const { t, locale } = useExtI18n();
    const { playerLevel } = useClientLog();
    const data = ref<CampaignData | null>(null);
    const error = ref<string | null>(null);
    const openGuide = useOpenWidget();

    loadCampaign()
      .then((r) =>
        r.match(
          (value) => (data.value = value),
          (e) => (error.value = e),
        ),
      )
      .catch((e: unknown) => (error.value = String(e)));

    const lore = ref<LoreData | null>(null);
    loadLore()
      .then((r) => {
        if (r.isOk()) lore.value = r.value;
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
        .map((c) => (gameLocale() === "pt" && c.namePt) || c.name)
        .join(", "),
    );
    function openLore() {
      if (!openGuide || !loreHere.value.length) return;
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
      (status.value?.pending ?? []).map((p, index) => ({
        index,
        key: rewardKey(p.reward),
        quest: questText(p.area, p.reward),
        area: areaText(p.area),
        here: p.area.id === status.value?.area.id,
        behind: p.behind,
        ...bonusText(p.reward),
      })),
    );
    const nextStop = computed(() => {
      if (awayFromCampaign.value || !data.value || !status.value)
        return undefined;
      const stop = nextCampaignStop(data.value, status.value);
      if (!stop) return undefined;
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
      if (!openGuide || !nextStop.value) return;
      campaignState.onlyRewards = false;
      campaignState.query = nextStop.value.area.name;
      openGuide("ext-campaign");
    }
    function openMissing() {
      if (!openGuide) return;
      campaignState.query = "";
      campaignState.onlyRewards = true;
      campaignState.onlyMissing = true;
      openGuide("ext-campaign");
    }
    const aiContext = computed(() => {
      const current = status.value;
      if (!current) return null;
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
      if (row) setRewardTaken(row.reward, true);
    }

    const lastAuto = computed(() => {
      if (!live.lastAuto || !data.value) return "";
      return (
        data.value.rewards.find((r) => rewardKey(r) === live.lastAuto)?.quest ??
        ""
      );
    });

    function open() {
      if (!openGuide) return;
      campaignState.query = "";
      openGuide("ext-campaign");
    }

    return {
      t,
      live,
      data,
      error,
      logOn,
      turnLogOn,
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
  },
});
</script>

<style scoped>
.ext-campnow {
  container-type: inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ext-space-3);
  padding: var(--ext-window-pad);
  background: var(--ext-panel-surface);
  color: var(--ext-ink);
  font-size: var(--ext-text-md);
  line-height: 1.5;
}
.ext-campnow p {
  margin: 0;
}
.ext-campnow small,
.ext-campnow__muted {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-campnow__error {
  color: var(--ext-verdict-skip);
}
.ext-campnow__stop {
  display: grid;
  gap: var(--ext-space-1);
}
.ext-campnow__stop > strong {
  font: normal var(--ext-text-title) / 1.2 var(--ext-font-display);
}
.ext-campnow__stop > ul,
.ext-campnow__rewards {
  display: grid;
  gap: var(--ext-space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-campnow__rewards :deep(.ext-badge) {
  margin-inline-start: var(--ext-space-2);
}
.ext-campnow__good .ext-icon {
  color: var(--ext-verdict-run);
}
.ext-campnow__missed {
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--ext-space-3);
  color: var(--ext-ink);
  text-align: start;
}
.ext-campnow__missed > .ext-icon:first-child {
  color: var(--ext-verdict-caution);
}
.ext-campnow__missed:hover {
  color: var(--ext-gold);
}
.ext-campnow__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-campnow__actions > .ext-context-ai[data-open="true"] {
  flex: 1 0 100%;
  min-width: 0;
}
</style>
