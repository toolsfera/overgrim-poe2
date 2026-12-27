<template>
  <span class="ext-swapgain" :data-way="way" :title="hint">
    <strong>{{ changes(shown) ? gainText(shown) : "0%" }}</strong>
    <small>{{
      t(`build_checker.gems.gain.${isLife ? "life" : "damage"}`)
    }}</small>
  </span>
</template>

<script lang="ts">
export default { name: "ExtSwapGain" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { changes, isWeakGain } from "../../core/build-checker/impact";
import { useExtI18n } from "../i18n";
import { useGainText } from "./impact-text";

/** O que uma troca de reforço rende: o dano ou, quando ele não muda, a vida efetiva. */
const props = defineProps<{
  gain: { damage: number; life: number; share: number; own: boolean };
}>();
const { t } = useExtI18n();
const gainText = useGainText();

const isLife = computed(
  () => !changes(props.gain.damage) && changes(props.gain.life),
);
const shown = computed(() =>
  isLife.value ? props.gain.life : props.gain.damage,
);
const way = computed(() =>
  !changes(shown.value) ? "same" : shown.value > 0 ? "up" : "down",
);
const hint = computed(() =>
  [
    t("item_impact.source"),
    way.value === "same"
      ? t("build_checker.gems.gain.same_hint")
      : isLife.value
        ? ""
        : t(`build_checker.gems.gain.${props.gain.own ? "own" : "main"}_hint`),
    !isLife.value && isWeakGain(props.gain)
      ? t("build_checker.gems.gain.weak_hint", {
          share: gainText(props.gain.share),
        })
      : "",
    way.value === "down" ? t("build_checker.gems.gain.down_hint") : "",
  ]
    .filter(Boolean)
    .join("\n"),
);
</script>

<style scoped>
.ext-swapgain {
  display: grid;
  flex: none;
  justify-items: end;
  min-width: 3rem;
  line-height: 1.15;
  cursor: help;
}
.ext-swapgain strong {
  color: var(--ext-muted);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.ext-swapgain[data-way="up"] strong {
  color: var(--ext-verdict-run);
}
.ext-swapgain[data-way="down"] strong {
  color: var(--ext-verdict-skip);
}
.ext-swapgain small {
  color: var(--ext-muted);
  font-size: var(--ext-text-xs);
  font-weight: normal;
}
</style>
