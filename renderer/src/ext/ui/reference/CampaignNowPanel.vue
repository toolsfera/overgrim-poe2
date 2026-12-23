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

    <template v-if="!logOn">
      <p class="ext-now__text">{{ t("reference.campaign.now.log_off") }}</p>
      <ExtButton
        @click="turnLogOn"
        :label="t('reference.campaign.now.turn_on')"
      />
    </template>
    <p v-else-if="error" class="ext-now__error">
      {{ t("reference.load_error", [error]) }}
    </p>
    <p v-else-if="!data" class="ext-now__muted">
      {{ t("reference.loading") }}
    </p>
    <p v-else-if="!live.seen" class="ext-now__text">
      {{ t("reference.campaign.now.waiting") }}
    </p>
    <p v-else-if="!status" class="ext-now__text">
      {{ t("reference.campaign.now.outside") }}
    </p>
    <template v-else>
      <!-- Onde está e como está: uma faixa só, na largura toda. -->
      <div class="ext-now__top">
        <div class="ext-now__here">
          <span class="ext-now__area">{{ status.areaName }}</span>
          <span class="ext-now__muted">{{
            t(
              awayFromCampaign
                ? "reference.campaign.now.last_area"
                : "reference.campaign.act",
              [status.area.act],
            )
          }}</span>
        </div>
        <dl class="ext-now__stats">
          <div>
            <dt>{{ t("reference.campaign.now.area_level") }}</dt>
            <dd>{{ live.areaLevel }}</dd>
          </div>
          <div>
            <dt>{{ t("reference.campaign.now.char_level") }}</dt>
            <dd>
              {{ charLevel }}
              <span v-if="status.gap" class="ext-now__muted">{{
                t("reference.campaign.now.gap_short", [gapText])
              }}</span>
            </dd>
          </div>
          <div :title="expFull ? undefined : expHint">
            <dt>{{ t("reference.campaign.now.exp") }}</dt>
            <dd :data-exp="expTone">
              {{ expText }}
            </dd>
          </div>
        </dl>
      </div>
      <p v-if="expTone !== 'ok'" class="ext-now__hint">{{ expHint }}</p>

      <div class="ext-now__columns">
        <section v-if="nextStop" class="ext-now__card ext-now__next">
          <h3 class="ext-now__sub">{{ nextStop.title }}</h3>
          <div class="ext-now__stop">
            <div class="ext-now__here">
              <span class="ext-now__area">{{ nextStop.areaName }}</span>
              <span class="ext-now__muted">{{
                t("reference.campaign.act", [nextStop.area.act])
              }}</span>
              <span v-if="nextStop.area.waypoint" class="ext-now__tag">
                <ExtIcon name="pin" />
                {{ nextStop.waypoint }}
              </span>
            </div>
            <div class="ext-now__why">
              <p v-if="nextStop.note" class="ext-now__text">
                {{ nextStop.note }}
              </p>
              <ul v-if="nextStop.rewards.length" class="ext-now__list">
                <li v-for="reward in nextStop.rewards" :key="reward.key">
                  <span class="ext-now__muted">{{ reward.quest }}</span>
                  <span class="ext-now__stat">{{ reward.text }}</span>
                </li>
              </ul>
              <p v-if="loreHere.length" class="ext-now__text ext-now__gold">
                {{ t("lore.in_area", [loreNames]) }}
              </p>
            </div>
            <div class="ext-now__actions">
              <ExtButton v-if="openGuide" small @click="openNextStop">{{
                nextStop.open
              }}</ExtButton>
              <ExtButton
                v-if="openGuide && loreHere.length"
                small
                variant="ghost"
                icon="book"
                @click="openLore"
                :label="t('lore.read')"
              />
            </div>
          </div>
        </section>

        <section class="ext-now__card">
          <h3 class="ext-now__sub">
            {{
              t("reference.campaign.now.rewards", [
                status.takenInAct,
                status.totalInAct,
              ])
            }}
            <ExtIcon
              name="info"
              role="img"
              :title="t('reference.campaign.now.foot')"
              :aria-label="t('reference.campaign.now.foot')"
            />
          </h3>
          <p v-if="!status.pending.length" class="ext-now__good">
            {{ t("reference.campaign.now.all_taken") }}
          </p>
          <ul class="ext-now__list">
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
              <!-- Tudo da recompensa começa na mesma linha vertical, ao lado da caixa. -->
              <div>
                <span class="ext-now__stat"
                  >{{ row.text
                  }}<span v-if="!row.translated" class="ext-now__en">{{
                    t("crafting.mods.untranslated")
                  }}</span></span
                >
                <span>{{ row.quest }}</span>
                <span class="ext-now__muted">{{ row.area }}</span>
                <span
                  v-if="row.here || row.behind"
                  class="ext-now__place"
                  :data-here="row.here"
                  >{{
                    t(
                      row.here
                        ? "reference.campaign.now.here"
                        : "reference.campaign.now.behind",
                    )
                  }}</span
                >
              </div>
            </li>
          </ul>
          <p v-if="status.missedBefore" class="ext-now__warn">
            {{
              t("reference.campaign.now.missed_before", [status.missedBefore])
            }}
          </p>
          <p v-if="lastAuto" class="ext-now__muted">
            {{ t("reference.campaign.now.auto", [lastAuto]) }}
          </p>
        </section>
      </div>
      <div class="ext-now__actions">
        <ContextualAi topic="campaign" :context="aiContext" />
        <ExtButton
          v-if="openGuide && !nextStop"
          variant="ghost"
          icon="map"
          @click="open"
          :label="t('reference.campaign.now.open_guide')"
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
import { ExtButton, ExtCheckbox, ExtIcon } from "../components";

/** Janela compacta da campanha: onde o personagem está e o que falta pegar no ato. */
export default defineComponent({
  name: "ExtCampaignNowPanel",
  components: { ExtIcon, ContextualAi, ExtButton, ExtCheckbox },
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
    const aiContext = computed(() => {
      const current = status.value;
      if (!current) return null;
      return {
        area: current.area.name,
        act: current.area.act,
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
      if (!openGuide || !status.value) return;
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
      status,
      awayFromCampaign,
      charLevel: playerLevel,
      expFull,
      expTone,
      expText,
      gapText,
      expHint,
      pending,
      nextStop,
      openNextStop,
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
  padding: var(--ext-space-3);
  background: var(--ext-panel-surface);
  font-size: 0.875rem;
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
  font-size: 1.125rem;
  color: var(--ext-gold);
}
.ext-now__muted {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
p.ext-now__muted,
.ext-now__text,
.ext-now__hint {
  margin: var(--ext-space-1) 0;
}
.ext-now__error {
  color: var(--ext-verdict-skip);
}
.ext-now__top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2) var(--ext-space-4);
  margin-top: var(--ext-space-3);
}
.ext-now__here {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 var(--ext-space-2);
}
.ext-now__card {
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-now__next {
  border-color: var(--ext-gold);
}
.ext-now__area {
  font-family: var(--ext-font-display);
  font-size: 1.0625rem;
  color: var(--ext-ink);
}
.ext-now__stats {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
  margin: 0;
}
.ext-now__stats div {
  padding: var(--ext-pad-chip);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
}
.ext-now__stats dt {
  color: var(--ext-muted);
  font-size: 0.75rem;
}
.ext-now__stats dd {
  margin: 0;
  font-size: 1rem;
  font-variant-numeric: tabular-nums;
}
.ext-now__good {
  color: var(--ext-verdict-run);
}
.ext-now__stats dd[data-exp="ok"] {
  color: var(--ext-verdict-run);
}
.ext-now__stats dd[data-exp="low"] {
  color: var(--ext-verdict-caution);
}
.ext-now__stats dd[data-exp="bad"] {
  color: var(--ext-verdict-skip);
}
.ext-now__place {
  color: var(--ext-verdict-caution);
  font-size: 0.8125rem;
}
.ext-now__place[data-here="true"] {
  color: var(--ext-gold);
}
.ext-now__warn {
  color: var(--ext-verdict-caution);
}
.ext-now__hint {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-now__sub {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-2);
  margin: 0 0 var(--ext-space-2);
  font-family: var(--ext-font-display);
  font-size: 0.9375rem;
  font-weight: normal;
  color: var(--ext-gold);
}
.ext-now__sub i {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-now__gold {
  color: var(--ext-gold);
}
.ext-now__list {
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-now__reward {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: start;
  gap: var(--ext-space-2);
  padding: var(--ext-space-2) 0;
  border-top: 1px solid var(--ext-line);
}
.ext-now__reward > div {
  display: grid;
  min-width: 0;
  line-height: 1.4;
}
.ext-now__reward--here {
  background: color-mix(in srgb, var(--ext-gold) 8%, transparent);
}
.ext-now__tag {
  font-size: 0.75rem;
  color: var(--ext-gold);
}
.ext-now__stat {
  display: block;
  color: var(--ext-rarity-magic);
}
.ext-now__en {
  margin-left: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: 0.75rem;
}
.ext-now__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--ext-space-2);
  margin-top: var(--ext-space-2);
}
.ext-now__actions > .ext-context-ai[data-open="true"] {
  flex: 1;
  min-width: 0;
}
.ext-now__columns {
  display: grid;
  gap: var(--ext-space-3);
  margin-top: var(--ext-space-3);
}
.ext-now__why:empty {
  display: none;
}
/* Com largura, a próxima parada vira uma linha e as recompensas se dividem em colunas. */
@container (min-width: 36rem) {
  .ext-now__stop {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--ext-space-1) var(--ext-space-4);
  }
  .ext-now__stop .ext-now__actions {
    margin: 0 0 0 auto;
  }
  .ext-now__card:last-child .ext-now__list {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
    column-gap: var(--ext-space-4);
  }
}
</style>
