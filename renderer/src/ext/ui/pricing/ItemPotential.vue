<template>
  <section class="ext-potential" :data-level="potential.level">
    <h4 class="ext-potential__title">
      <AppIcon name="craft" />
      {{ t(`quality.potential.level.${potential.level}`) }}
      <span class="ext-potential__open">{{
        t("quality.potential.open", { n: potential.open }, potential.open)
      }}</span>
    </h4>
    <p>{{ summary }}</p>
    <ul v-if="potential.level !== 'low' && lines.length">
      <li v-for="line in lines" :key="line">{{ line }}</li>
    </ul>
    <p class="ext-potential__odds">
      {{
        t(
          "quality.potential.odds",
          { useful: potential.useful, total: potential.total },
          potential.useful,
        )
      }}
    </p>
  </section>
</template>

<script setup lang="ts">
import AppIcon from "../components/ui/AppIcon.vue";
import { computed } from "vue";
import type { ItemPotential } from "../../core/crafting/potential";
import { useExtI18n } from "../i18n";
import { useWorkshopSteps } from "../upgrade/workshop-steps";

/** Peça inacabada: o que ela pode virar se for craftada, no topo do Ctrl+E. */
const props = defineProps<{
  potential: ItemPotential;
  /** Nome da peça em uso, se houver uma para comparar. */
  equipped?: string;
}>();

const { t } = useExtI18n();
const { modText } = useWorkshopSteps();
const lines = computed(() => props.potential.added.map(modText));
const summary = computed(() => {
  const { beats } = props.potential;

  if (beats === undefined) {
    return t(
      props.potential.level === "low"
        ? "quality.potential.few"
        : "quality.potential.enough",
    );
  }

  const name = props.equipped || t("quality.potential.current");
  return t(beats ? "quality.potential.beats" : "quality.potential.short", {
    name,
  });
});
</script>

<style scoped>
.ext-potential {
  --level: var(--ext-muted);
  display: grid;
  gap: var(--ext-space-1);
  padding: var(--ext-pad-row);
  border: 1px solid var(--level);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-raised);
  font-size: 0.875rem;
  line-height: 1.4;
}
.ext-potential[data-level="high"] {
  --level: var(--ext-verdict-run);
}
.ext-potential[data-level="some"] {
  --level: var(--ext-verdict-caution);
}
.ext-potential__title {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-2);
  margin: 0;
  color: var(--level);
  font: 1rem var(--ext-font-display);
}
.ext-potential__title i {
  font-size: 0.8em;
}
.ext-potential__open {
  margin-inline-start: auto;
  color: var(--ext-ink);
  font: 0.8125rem var(--ext-font-body);
}
.ext-potential p {
  margin: 0;
}
.ext-potential ul {
  margin: 0;
  padding-inline-start: var(--ext-space-5);
  list-style: disc;
}
.ext-potential .ext-potential__odds {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
</style>
