<template>
  <div v-if="visible" class="ext-theme ext-rare">
    <p v-if="loadError" class="ext-rare__muted">
      {{ t("rare_estimate.load_error", [loadError]) }}
    </p>
    <p v-else-if="!hasTiers" class="ext-rare__muted">
      {{ t("rare_estimate.need_advanced") }}
    </p>
    <p v-else-if="slow" class="ext-rare__muted">
      {{ t("rare_estimate.loading") }}
    </p>
    <template v-else-if="estimate">
      <div class="ext-rare__head">
        <span class="ext-rare__title">{{ t("rare_estimate.title") }}</span>
        <span
          :class="`ext-rare__verdict ext-rare__verdict--${estimate.verdict}`"
          :data-tooltip-title="calcTooltip?.title"
          :title="calcTooltip?.body"
        >
          {{ verdictLabel }}
        </span>
        <span
          v-if="calcTooltip"
          class="ext-rare__info"
          tabindex="0"
          role="img"
          :data-tooltip-title="calcTooltip.title"
          :title="calcTooltip.body"
          :aria-label="calcTooltip.title"
        >
          <ExtIcon name="info" />
        </span>
      </div>
      <p v-if="!compact" class="ext-rare__explain">
        {{ msg.rare_estimate_explain }}
      </p>
      <ul v-if="highlights.length && !compact" class="ext-rare__reasons">
        <li
          v-for="reason in highlights"
          :key="reason.label"
          :title="t('rare_estimate.points', [num(reason.points)])"
        >
          {{ reason.label }}
        </li>
      </ul>
      <FunReaction
        v-if="reaction && !compact && !isWorn"
        :reaction="reaction"
      />
      <p v-if="openAffixes && !compact" class="ext-rare__muted">
        {{ openAffixes }}
      </p>
      <p
        v-if="estimate.lowItemLevel && openAffixes && !compact"
        class="ext-rare__muted"
      >
        {{
          t("rare_estimate.low_item_level", [
            item.itemLevel,
            weights?.openAffixMinItemLevel,
          ])
        }}
      </p>
      <p v-if="combosText && !compact" class="ext-rare__muted">
        {{ combosText }}
      </p>
      <ItemDestination
        v-if="destination && !isWorn"
        :destination="destination"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import type { ParsedItem } from "@/parser";
import { AppConfig } from "@/web/Config";
import {
  estimateRare,
  type RareEstimateWeights,
} from "../../core/pricing/rare-estimate";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import {
  hasModTiers,
  isEstimableRare,
  rareInputFromItem,
} from "../../adapters/ee2-item/rare-input";
import { loadRareEstimateWeights } from "../../adapters/ext-data/load-rare-estimate-weights";
import { useSlowFlag } from "../composables/use-slow-flag";
import { formatNumber, useExtI18n } from "../i18n";
import { pickReaction } from "../../core/fun/reactions";
import { ExtIcon } from "../components";
import FunReaction from "../fun/FunReaction.vue";
import ItemDestination from "./ItemDestination.vue";
import { useJointView } from "./joint-view";
import {
  formatRareEstimateTooltip,
  usePricingMessages,
} from "./pricing-messages";
import { itemDestination } from "../../core/pricing/item-destination";
import { destinationInput } from "../../adapters/ee2-item/item-slot";

/** Indicativo local para raros dentro do price check do EE2 (SPEC D14). */
const props = defineProps<{
  item: ParsedItem;
  /** Só o veredito: os mods já estão em cima. */
  compact?: boolean;
}>();

const { t, locale } = useExtI18n();
const msg = usePricingMessages();
const joint = useJointView();
const isWorn = computed(() => Boolean(joint?.answer.value?.worn));
const num = (value: number) => formatNumber(value, locale.value);

/** Quantos mods aparecem como destaque: os que mais pesam no veredito. */
const MAX_HIGHLIGHTS = 3;

const weights = ref<RareEstimateWeights | null>(null);
const loadError = ref<string | null>(null);
const pending = ref(true);
loadRareEstimateWeights()
  .then((result) =>
    result.match(
      (value) => (weights.value = value),
      (error) => (loadError.value = error),
    ),
  )
  .catch((e: unknown) => (loadError.value = String(e)))
  .finally(() => (pending.value = false));
const slow = useSlowFlag(pending);

const visible = computed(
  () =>
    getAddonSettings(AppConfig()).priceCheck.showRareEstimate &&
    isEstimableRare(props.item),
);
const hasTiers = computed(() => hasModTiers(props.item));
const input = computed(() => rareInputFromItem(props.item));
const estimate = computed(() =>
  weights.value ? estimateRare(input.value, weights.value) : null,
);
const highlights = computed(
  () => estimate.value?.reasons.slice(0, MAX_HIGHLIGHTS) ?? [],
);

const verdictLabel = computed(() =>
  estimate.value ? t(`rare_estimate.verdict.${estimate.value.verdict}`) : "",
);

const calcTooltip = computed(() => {
  if (!estimate.value || !weights.value) return null;
  return formatRareEstimateTooltip(
    estimate.value,
    weights.value,
    input.value,
    locale.value,
    (id) => msg.value.combo[id] ?? t(`rare_estimate.combo.${id}`),
    verdictLabel.value,
  );
});

/** "Afixos livres: 1 prefixo e 2 sufixos"; some quando não há nada livre ou o item não aceita craft. */
const openAffixes = computed(() => {
  if (!estimate.value || !input.value.canCraft) return "";
  const { openPrefixes, openSuffixes } = estimate.value;
  const parts = [
    openPrefixes ? t("rare_estimate.prefixes", openPrefixes) : "",
    openSuffixes ? t("rare_estimate.suffixes", openSuffixes) : "",
  ].filter(Boolean);
  return parts.length
    ? t("rare_estimate.open", [parts.join(t("rare_estimate.and"))])
    : "";
});

/** Combinações que pesaram ("vida com duas resistências"). */
const combosText = computed(() =>
  estimate.value?.combos.length
    ? t("rare_estimate.combos", [
        estimate.value.combos
          .map((id) => msg.value.combo[id] ?? t(`rare_estimate.combo.${id}`))
          .join(t("rare_estimate.and")),
      ])
    : "",
);

const VALUE_BY_VERDICT = {
  promising: "high",
  check: "medium",
  vendor: "low",
} as const;

/** Vender, recuperar ou desencantar, a partir do veredito e do que o item tem. */
const destination = computed(() =>
  estimate.value
    ? itemDestination(
        destinationInput(props.item, VALUE_BY_VERDICT[estimate.value.verdict]),
      )
    : null,
);

/** Modo zoeira: só com a opção ligada e quando a peça cai numa situação engraçada. */
const reaction = computed(() =>
  weights.value &&
  estimate.value &&
  getAddonSettings(AppConfig()).priceCheck.funReactions
    ? pickReaction(input.value, estimate.value, weights.value)
    : null,
);
</script>

<style scoped>
.ext-rare {
  margin-bottom: var(--ext-space-3);
  padding: var(--ext-space-2) var(--ext-space-3);
  background: var(--ext-panel-raised);
  font-size: 0.875rem;
}
.ext-rare__head {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-rare__explain {
  margin: 0.2rem 0 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
  line-height: 1.35;
}
.ext-rare__title {
  font-family: var(--ext-font-display);
  color: var(--ext-muted);
}
.ext-rare__verdict {
  font-family: var(--ext-font-display);
  font-size: 1.125rem;
  cursor: help;
}
.ext-rare__info {
  margin-inline-start: auto;
  flex: none;
  display: inline-flex;
  align-items: center;
  padding: 0.125rem;
  color: var(--ext-muted);
  font-size: 0.875rem;
  cursor: help;
}
.ext-rare__info:hover,
.ext-rare__info:focus-visible {
  color: var(--ext-gold);
}
.ext-rare__verdict--vendor {
  color: var(--ext-muted);
}
.ext-rare__verdict--check {
  color: var(--ext-verdict-caution);
}
.ext-rare__verdict--promising {
  color: var(--ext-verdict-run);
}
.ext-rare__reasons {
  margin: var(--ext-space-1) 0 0;
  padding: 0;
  list-style: none;
}
.ext-rare__reasons li {
  line-height: 1.4;
}
.ext-rare__muted {
  margin: var(--ext-space-1) 0 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-rare > .ext-rare__muted:first-child {
  margin-top: 0;
}
</style>
