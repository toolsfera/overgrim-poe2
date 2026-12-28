<template>
  <div class="ext-theme ext-now">
    <header
      class="ext-banner ext-banner--compact ext-now__head"
      style="--ext-banner: var(--ext-banner-campaign)"
    >
      <h2 class="ext-now__title">{{ t("reference.campaign.now.name") }}</h2>
      <span v-if="live.charName" class="ext-now__muted">{{
        live.charName
      }}</span>
    </header>

    <div v-if="!status && (live.charName || sourceBadge)" class="ext-now__meta">
      <span v-if="live.charName" class="ext-now__char">{{
        live.charName
      }}</span>
      <ExtBadge
        v-if="sourceBadge"
        :tone="sourceBadge.tone"
        :label="sourceBadge.label"
        :hint="sourceBadge.hint"
      />
    </div>

    <ExtEmptyState
      v-if="!logOn"
      scene="campaign"
      compact
      :headline="t('reference.campaign.now.waiting_headline')"
      :title="t('reference.campaign.now.source_log_off')"
      :description="t('reference.campaign.now.log_off')"
    >
      <ExtButton
        small
        variant="primary"
        :label="t('reference.campaign.now.turn_on')"
        @click="turnLogOn"
      />
      <ExtButton
        v-if="openGuide"
        small
        variant="ghost"
        icon="map"
        :label="t('reference.campaign.now.open_guide')"
        @click="open"
      />
    </ExtEmptyState>

    <p v-else-if="error" class="ext-now__error">
      {{ t("reference.load_error", [error]) }}
    </p>
    <p v-else-if="!data" class="ext-now__muted">
      {{ t("reference.loading") }}
    </p>

    <ExtEmptyState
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
      <ExtButton
        v-if="openGuide"
        small
        variant="ghost"
        icon="map"
        :label="t('reference.campaign.now.open_guide')"
        @click="open"
      />
    </ExtEmptyState>

    <template v-else>
      <section class="ext-now__hero">
        <div class="ext-now__hero-top">
          <span v-if="live.charName" class="ext-now__char">{{
            live.charName
          }}</span>
          <ExtBadge
            v-if="sourceBadge"
            :tone="sourceBadge.tone"
            :label="sourceBadge.label"
            :hint="sourceBadge.hint"
          />
        </div>
        <div class="ext-now__here">
          <ExtIcon name="pin" class="ext-now__pin" />
          <span class="ext-now__area">{{ status.areaName }}</span>
          <span class="ext-now__act-tag">{{
            t(
              awayFromCampaign
                ? "reference.campaign.now.last_area"
                : "reference.campaign.act",
              [status.area.act],
            )
          }}</span>
        </div>
        <dl class="ext-now__vitals">
          <div class="ext-now__vital">
            <dt>{{ t("reference.campaign.now.area_short") }}</dt>
            <dd>{{ live.areaLevel }}</dd>
          </div>
          <div
            class="ext-now__vital"
            :title="
              status.gap
                ? t('reference.campaign.now.gap_short', [gapText])
                : undefined
            "
          >
            <dt>{{ t("reference.campaign.now.level_short") }}</dt>
            <dd>{{ charLevel }}</dd>
          </div>
          <div
            class="ext-now__vital"
            :data-tone="expStatTone"
            :title="expFull ? undefined : expHint"
          >
            <dt>{{ t("reference.campaign.now.exp_short") }}</dt>
            <dd>{{ expText }}</dd>
          </div>
        </dl>
      </section>
      <p v-if="expTone !== 'ok'" class="ext-now__hint">{{ expHint }}</p>

      <div class="ext-now__columns">
        <section v-if="nextStop" class="ext-now__card ext-now__next">
          <div class="ext-now__sub-row">
            <h3 class="ext-now__sub">{{ nextStop.title }}</h3>
            <ExtBadge
              v-if="nextStop.area.waypoint"
              tone="gold"
              icon="pin"
              :label="nextStop.waypoint"
            />
          </div>
          <div class="ext-now__stop">
            <div class="ext-now__here">
              <span class="ext-now__area">{{ nextStop.areaName }}</span>
              <span class="ext-now__muted">{{
                t("reference.campaign.act", [nextStop.area.act])
              }}</span>
            </div>
            <div class="ext-now__why">
              <p v-if="nextStop.note" class="ext-now__text">
                {{ nextStop.note }}
              </p>
              <ul v-if="nextStop.rewards.length" class="ext-now__stop-rewards">
                <li v-for="reward in nextStop.rewards" :key="reward.key">
                  <span class="ext-now__stat">{{ reward.text }}</span>
                  <span class="ext-now__muted">{{ reward.quest }}</span>
                </li>
              </ul>
              <p v-if="loreHere.length" class="ext-now__text ext-now__gold">
                {{ t("lore.in_area", [loreNames]) }}
              </p>
            </div>
            <div class="ext-now__actions">
              <ExtButton
                v-if="openGuide"
                small
                icon="map"
                :label="nextStop.open"
                @click="openNextStop"
              />
              <ExtButton
                v-if="openGuide && loreHere.length"
                small
                variant="ghost"
                icon="book"
                :label="t('lore.read')"
                @click="openLore"
              />
            </div>
          </div>
        </section>

        <section class="ext-now__card">
          <div class="ext-now__sub-row">
            <h3 class="ext-now__sub">
              {{
                t("reference.campaign.now.rewards", [
                  status.takenInAct,
                  status.totalInAct,
                ])
              }}
            </h3>
            <ExtIcon
              name="info"
              role="img"
              class="ext-now__info"
              :title="t('reference.campaign.now.foot')"
              :aria-label="t('reference.campaign.now.foot')"
            />
          </div>
          <div class="ext-now__progress" aria-hidden="true">
            <span :style="{ width: `${actProgressPct}%` }" />
          </div>
          <p v-if="!status.pending.length" class="ext-now__good">
            <ExtIcon name="check" />
            {{ t("reference.campaign.now.all_taken") }}
          </p>
          <ul v-else class="ext-list ext-now__list">
            <li
              v-for="row in pending"
              :key="row.key"
              class="ext-now__reward"
              :class="{ 'ext-now__reward--here': row.here }"
            >
              <ExtCheckbox
                :aria-label="t('reference.campaign.now.mark', [row.quest])"
                @update:model-value="mark(row.index)"
              />
              <div class="ext-now__reward-body">
                <div class="ext-now__reward-top">
                  <span class="ext-now__stat"
                    >{{ row.text
                    }}<span v-if="!row.translated" class="ext-now__en">{{
                      t("crafting.mods.untranslated")
                    }}</span></span
                  >
                  <ExtBadge
                    v-if="row.here"
                    tone="gold"
                    :label="t('reference.campaign.now.here')"
                  />
                  <ExtBadge
                    v-else-if="row.behind"
                    tone="warn"
                    :label="t('reference.campaign.now.behind')"
                  />
                </div>
                <span class="ext-now__muted"
                  >{{ row.quest }} — {{ row.area }}</span
                >
              </div>
            </li>
          </ul>
          <button
            v-if="status.missedBefore"
            type="button"
            class="ext-now__missed"
            @click="openMissing"
          >
            <ExtIcon name="warning" />
            <span>{{
              t("reference.campaign.now.missed_before", [status.missedBefore])
            }}</span>
            <ExtIcon name="arrow-right" class="ext-now__missed-arrow" />
          </button>
          <p v-if="lastAuto" class="ext-now__muted">
            {{ t("reference.campaign.now.auto", [lastAuto]) }}
          </p>
        </section>
      </div>
      <div class="ext-now__actions">
        <ContextualAi topic="campaign" :context="aiContext" />
        <ExtButton
          v-if="openGuide && !nextStop"
          small
          variant="ghost"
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
import { AppConfig, pushHostConfig, saveConfig } from "@/web/Config";
import { useClientLog } from "@/web/client-log/client-log";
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
  ExtBadge,
  ExtButton,
  ExtCheckbox,
  ExtEmptyState,
  ExtIcon,
} from "../components";

/** Janela compacta da campanha ao vivo, para deixar aberta num canto enquanto joga. */
export default defineComponent({
  name: "ExtCampaignNowPanel",
  components: {
    ExtBadge,
    ExtEmptyState,
    ExtIcon,
    ContextualAi,
    ExtButton,
    ExtCheckbox,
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

    const logOn = computed(() => AppConfig().readClientLog);
    function turnLogOn() {
      AppConfig().readClientLog = true;
      saveConfig();
      pushHostConfig();
    }

    loadSights().catch(() => undefined);
    const { areaText, questText, bonusText } = useCampaignNames();

    const sourceBadge = computed(() => {
      if (!logOn.value) {
        return {
          tone: "muted" as const,
          label: t("reference.campaign.now.source_log_off"),
          hint: t("reference.campaign.now.log_off"),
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
    const expStatTone = computed(() =>
      expTone.value === "bad"
        ? ("bad" as const)
        : expTone.value === "low"
          ? ("low" as const)
          : undefined,
    );
    const expText = computed(
      () => `${number.value.format(status.value?.exp ?? 100)}%`,
    );
    const gapText = computed(() => {
      const gap = status.value?.gap ?? 0;
      return gap > 0 ? `+${gap}` : String(gap);
    });
    const actProgressPct = computed(() => {
      const total = status.value?.totalInAct ?? 0;
      if (!total) return 0;
      return Math.round(((status.value?.takenInAct ?? 0) / total) * 100);
    });

    const expHint = computed(() =>
      t(
        (status.value?.gap ?? 0) > 0
          ? "reference.campaign.now.too_high"
          : "reference.campaign.now.too_low",
      ),
    );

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
      charLevel: playerLevel,
      expFull,
      expTone,
      expStatTone,
      expText,
      gapText,
      actProgressPct,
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
.ext-now {
  container-type: inline-size;
  display: grid;
  gap: var(--ext-space-2);
  padding: var(--ext-space-3);
  background: var(--ext-panel-surface);
  font-size: var(--ext-text-md);
  color: var(--ext-ink);
}
.ext-now__head {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
}
.ext-now__title {
  margin: 0;
  font-family: var(--ext-font-display);
  font-size: var(--ext-text-box);
  color: var(--ext-gold);
}
.ext-now__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2);
}
.ext-now__char {
  color: var(--ext-ink);
  font-weight: 600;
  font-size: var(--ext-text-sm);
}
.ext-now__muted {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-now__text,
.ext-now__hint {
  margin: 0;
}
.ext-now__error {
  margin: 0;
  color: var(--ext-verdict-skip);
}
.ext-now__hero {
  display: grid;
  gap: var(--ext-space-2);
  padding: var(--ext-pad-row);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-now__hero-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-1) var(--ext-space-2);
}
.ext-now__here {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 var(--ext-space-2);
}
.ext-now__pin {
  color: var(--ext-gold);
  align-self: center;
}
.ext-now__area {
  font-family: var(--ext-font-display);
  font-size: 1.1875rem;
  line-height: 1.2;
  color: var(--ext-ink);
}
.ext-now__act-tag {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-now__vitals {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin: 0;
  padding-top: var(--ext-space-2);
  border-top: 1px solid var(--ext-line);
}
.ext-now__vital {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  padding-inline: var(--ext-space-2);
}
.ext-now__vital:first-child {
  padding-left: 0;
}
.ext-now__vital + .ext-now__vital {
  border-left: 1px solid var(--ext-line);
}
.ext-now__vital dt {
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ext-now__vital dd {
  margin: 0;
  color: var(--ext-ink);
  font-size: 1.0625rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.ext-now__vital[data-tone="low"] dd {
  color: var(--ext-verdict-caution);
}
.ext-now__vital[data-tone="bad"] dd {
  color: var(--ext-verdict-skip);
}
.ext-now__card {
  display: grid;
  gap: var(--ext-space-2);
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-now__next {
  border-top: 2px solid var(--ext-gold);
}
.ext-now__sub-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2);
}
.ext-now__sub {
  margin: 0;
  font: normal var(--ext-text-md) var(--ext-font-display);
  color: var(--ext-gold);
}
.ext-now__info {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-now__progress {
  height: 4px;
  border-radius: 2px;
  background: var(--ext-field);
  overflow: hidden;
}
.ext-now__progress > span {
  display: block;
  height: 100%;
  background: var(--ext-gold);
}
.ext-now__good {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
  margin: 0;
  color: var(--ext-ink);
  font-size: var(--ext-text-sm);
}
.ext-now__hint {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-now__gold {
  color: var(--ext-gold);
}
.ext-now__stop {
  display: grid;
  gap: var(--ext-space-2);
}
.ext-now__stop-rewards {
  display: grid;
  gap: var(--ext-space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-now__list {
  display: grid;
  gap: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-now__reward {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: start;
  gap: var(--ext-space-2);
  padding: var(--ext-pad-row);
}
.ext-now__reward--here {
  background: color-mix(in srgb, var(--ext-gold) 8%, transparent);
}
.ext-now__reward-body {
  display: grid;
  gap: 2px;
  min-width: 0;
  line-height: 1.35;
}
.ext-now__reward-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-1) var(--ext-space-2);
}
.ext-now__stat {
  color: var(--ext-ink);
  font-size: var(--ext-text-sm);
  font-weight: 500;
}
.ext-now__en {
  margin-left: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
}
.ext-now__missed {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  width: 100%;
  padding: var(--ext-pad-row);
  border: 1px solid
    color-mix(in srgb, var(--ext-verdict-caution) 35%, var(--ext-line));
  border-radius: var(--ext-radius);
  background: color-mix(
    in srgb,
    var(--ext-verdict-caution) 7%,
    var(--ext-well)
  );
  color: var(--ext-verdict-caution);
  font-size: var(--ext-text-sm);
  text-align: left;
  cursor: pointer;
}
.ext-now__missed:hover {
  border-color: var(--ext-gold);
  color: var(--ext-gold);
}
.ext-now__missed-arrow {
  margin-left: auto;
}
.ext-now__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-now__actions > .ext-context-ai[data-open="true"] {
  flex: 1 0 100%;
  min-width: 0;
}
.ext-now__columns {
  display: grid;
  gap: var(--ext-space-2);
}
.ext-now__why:empty {
  display: none;
}
@container (min-width: 36rem) {
  .ext-now__stop {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--ext-space-2) var(--ext-space-4);
  }
  .ext-now__stop .ext-now__actions {
    margin-left: auto;
  }
  .ext-now__card:last-child .ext-now__list {
    grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
    column-gap: var(--ext-space-3);
  }
}
</style>
