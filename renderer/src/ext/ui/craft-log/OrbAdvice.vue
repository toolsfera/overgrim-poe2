<template>
  <section
    v-if="advice"
    class="ext-orb"
    :data-tone="tone"
    :data-quiet="joint?.active.value"
  >
    <h4>
      <ExtIcon :name="ICON[tone]" />{{ t(`craft_log.advice.${advice}.title`) }}
    </h4>
    <p>
      {{
        otherPiece && (advice === "risky" || advice === "equip-more")
          ? t("craft_log.advice.other_piece", { type: otherPiece })
          : t(`craft_log.advice.${advice}.why`)
      }}
    </p>
    <p v-if="potential && advice !== 'short' && advice !== 'equip'">
      {{ t("quality.potential.open", { n: potential.open }, potential.open)
      }}{{
        t("craft_log.advice.odds", {
          useful: potential.useful,
          total: potential.total,
        })
      }}
    </p>
    <EndgameFinish v-if="showFinish" :item="item" />
  </section>
</template>

<script setup lang="ts">
import ExtIcon from "../components/ExtIcon.vue";
import { computed } from "vue";
import type { ParsedItem } from "@/parser";
import { useExtI18n } from "../i18n";
import { useJointView } from "../pricing/joint-view";
import { useOrbAdvice } from "../pricing/use-orb-advice";
import EndgameFinish from "./EndgameFinish.vue";

/** Mais um orbe ou parar? A mesma conta do Ctrl+E, resumida em uma decisão. */
const props = defineProps<{ item: ParsedItem }>();
const { t } = useExtI18n();

const { advice, potential, otherPiece } = useOrbAdvice(() => props.item);
const joint = useJointView();
const showFinish = computed(
  () =>
    advice.value === "equip" ||
    advice.value === "full" ||
    advice.value === "worn-full" ||
    Boolean(joint?.answer.value?.worn),
);

const TONE = {
  "equip": "good",
  "equip-more": "good",
  "worn-full": "good",
  "go": "good",
  "risky": "warn",
  "short": "bad",
  "full": "bad",
} as const;
const ICON = {
  good: "check",
  warn: "question",
  bad: "stop",
} as const;
const tone = computed(() => (advice.value ? TONE[advice.value] : "warn"));
</script>

<style scoped>
.ext-orb {
  --tone: var(--ext-verdict-run);
  display: grid;
  gap: var(--ext-space-1);
  padding: var(--ext-space-2) var(--ext-space-3);
  border: 1px solid color-mix(in srgb, var(--tone) 50%, transparent);
  border-radius: var(--ext-radius);
  background: color-mix(in srgb, var(--tone) 7%, var(--ext-panel-raised));
  font-size: var(--ext-text-sm);
}
.ext-orb[data-tone="warn"] {
  --tone: var(--ext-verdict-caution);
}
.ext-orb[data-tone="bad"] {
  --tone: var(--ext-verdict-skip);
}
.ext-orb h4 {
  color: var(--tone);
  font: 1rem var(--ext-font-display);
}
.ext-orb h4 i {
  margin-inline-end: var(--ext-space-2);
  font-size: 0.85em;
}
.ext-orb[data-quiet="true"] h4 {
  color: var(--ext-ink);
  font: 0.875rem/1.35 var(--ext-font-body);
}
.ext-orb[data-quiet="true"] h4 i {
  color: var(--tone);
}
.ext-orb p {
  color: var(--ext-muted);
}
</style>
