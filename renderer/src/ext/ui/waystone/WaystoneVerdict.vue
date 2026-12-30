<template>
  <div v-if="waystone.isWaystone.value" class="ext-theme ext-waystone">
    <p v-if="waystone.loadError.value" class="ext-waystone__error">
      {{ t("waystone.load_error", [waystone.loadError.value]) }}
    </p>
    <p v-else-if="slow" class="ext-waystone__muted">
      {{ t("waystone.loading") }}
    </p>
    <template v-else-if="evaluation && data">
      <div class="ext-waystone__head">
        <img
          v-if="showRipMeme"
          class="ext-waystone__rip"
          :src="ripMemeUrl"
          alt=""
          aria-hidden="true"
        />
        <span
          class="ext-waystone__verdict"
          :class="`ext-waystone__verdict--${evaluation.verdict}`"
          :title="dangerHint"
        >
          {{ t(`waystone.verdict.${evaluation.verdict}`) }}
        </span>
        <span class="ext-waystone__muted">
          {{ t("waystone.warnings", evaluation.danger.hits.length) }}
        </span>
        <span class="ext-waystone__reward" :title="rewardHint">
          {{ t("waystone.reward") }}
          <b :class="`ext-waystone__band--${reward}`">{{
            t(`waystone.band.${reward}`)
          }}</b>
        </span>
      </div>

      <div class="ext-waystone__presets">
        <span class="ext-waystone__muted">
          {{ t("waystone.presets") }}: {{ chosenPresets }}
        </span>
        <button
          type="button"
          class="ext-link"
          :aria-expanded="editing"
          @click="editing = !editing"
        >
          {{ t(editing ? "waystone.done" : "waystone.change") }}
          <AppIcon name="chevron-down" class="ext-chevron" />
        </button>
      </div>
      <WaystonePresetPicker
        v-if="editing"
        class="ext-waystone__picker"
        :presets="data.presets"
        :settings="waystone.settings.value"
        @update:settings="(next) => setWaystoneSettings(config, next)"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import type { ParsedItem } from "@/parser";
import type { MapCheckConfig } from "../../adapters/ee2/map-check";
import { AppConfig } from "../../adapters/ee2/config";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import { skinMemeUrl } from "../../core/skins/skins";
import { valueBand } from "../../core/waystone/bands";
import { setWaystoneSettings } from "../../adapters/ee2-config/waystone-settings";
import { AppIcon } from "../components";
import { useSlowFlag } from "../composables/use-slow-flag";
import { formatNumber, localize, useExtI18n } from "../i18n";
import { activeSkinId } from "../theme/use-skin";
import WaystonePresetPicker from "./WaystonePresetPicker.vue";
import { useWaystoneEvaluation } from "./use-waystone-evaluation";

/**
 * Veredito no topo do map-check do EE2. Os avisos por mod ficam nas próprias
 * linhas do EE2 (WaystoneMark), para não repetir a lista aqui.
 */
const props = defineProps<{
  item: ParsedItem;
  config: MapCheckConfig;
}>();

const { t, locale } = useExtI18n();

const waystone = useWaystoneEvaluation(
  () => props.item,
  () => props.config,
);
const data = waystone.data;
const evaluation = waystone.evaluation;
const slow = useSlowFlag(waystone.pending);
const editing = ref(false);

const showRipMeme = computed(
  () =>
    evaluation.value?.verdict === "skip" &&
    getAddonSettings(AppConfig()).priceCheck.funReactions,
);
const ripMemeUrl = computed(() => skinMemeUrl(activeSkinId.value, "rip-map"));

const reward = computed(() =>
  evaluation.value && data.value
    ? valueBand(evaluation.value.value.score, data.value.weights)
    : "low",
);

const num = (value: number) => formatNumber(value, locale.value);

const rewardHint = computed(() =>
  evaluation.value
    ? t("waystone.reward_hint", [num(evaluation.value.value.score)])
    : "",
);

const dangerHint = computed(() => {
  if (!evaluation.value || !data.value) {
    return "";
  }

  const { cautionAtDanger, skipAtDanger } = data.value.weights.verdict;
  return t("waystone.danger_hint", {
    score: num(evaluation.value.danger.score),
    caution: num(cautionAtDanger),
    skip: num(skipAtDanger),
  });
});

/** Nomes dos presets de dano e defesa escolhidos (o base está sempre ativo). */
const chosenPresets = computed(() => {
  const { damagePresetId, defensePresetId } = waystone.settings.value;
  const names = (data.value?.presets ?? [])
    .filter(
      (preset) => preset.id === damagePresetId || preset.id === defensePresetId,
    )
    .map((preset) => localize(preset.name, locale.value));
  return names.length ? names.join(", ") : t("waystone.only_base");
});
</script>

<style scoped>
.ext-waystone {
  padding: var(--ext-space-2) var(--ext-space-4);
  background: var(--ext-panel-raised);
  border-bottom: 1px solid var(--ext-line);
  font-size: 0.875rem;
}

.ext-waystone__head {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
}
.ext-waystone__rip {
  flex: none;
  width: 42px;
  height: 42px;
  object-fit: contain;
  filter: drop-shadow(0 2px 5px rgb(0 0 0 / calc(0.8 * var(--ext-shade))));
}
.ext-waystone__verdict {
  font-family: var(--ext-font-display);
  font-size: 1.35rem;
  line-height: 1.2;
  cursor: help;
}
.ext-waystone__verdict--run {
  color: var(--ext-verdict-run);
}
.ext-waystone__verdict--caution {
  color: var(--ext-verdict-caution);
}
.ext-waystone__verdict--skip {
  color: var(--ext-verdict-skip);
}

.ext-waystone__reward {
  margin-left: auto;
  color: var(--ext-muted);
  cursor: help;
}
.ext-waystone__reward b {
  font-weight: bold;
}
.ext-waystone__band--low {
  color: var(--ext-muted);
}
.ext-waystone__band--medium {
  color: var(--ext-ink);
}
.ext-waystone__band--high {
  color: var(--ext-gold);
}

.ext-waystone__presets {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-2);
  margin-top: var(--ext-space-1);
}
.ext-waystone__picker {
  margin-top: var(--ext-space-2);
}

.ext-waystone__muted {
  margin: 0;
  color: var(--ext-muted);
}
.ext-waystone__error {
  margin: 0;
  color: var(--ext-verdict-skip);
}
</style>
