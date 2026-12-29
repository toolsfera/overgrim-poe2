<template>
  <div class="ext-dest">
    <!-- Com a build ao lado, quem diz o que fazer é a faixa do topo. -->
    <p v-if="!joint?.active.value" class="ext-dest__line">
      <span class="ext-dest__label">{{ t("destination.label") }}:</span>
      {{ summary }}
    </p>
    <p v-if="destination.lost.length" class="ext-dest__warn">
      <AppIcon name="warning" />
      {{
        t(
          "destination.lost",
          { items: destination.lost.join(", ") },
          destination.lost.length,
        )
      }}
    </p>
  </div>
</template>

<script lang="ts">
export default { name: "ExtItemDestination" };
</script>

<script setup lang="ts">
import AppIcon from "../components/ui/AppIcon.vue";
import { computed } from "vue";
import type { Destination } from "../../core/pricing/item-destination";
import { useExtI18n } from "../i18n";
import { yieldsText } from "./destination-text";
import { publishTo, useJointView } from "./joint-view";

/** "Destino: …": o que fazer com o item e o que ele rende. */
const props = defineProps<{ destination: Destination }>();
const { t } = useExtI18n();
const joint = useJointView();
publishTo("destination", () => props.destination);

const summary = computed(() => {
  const { kind, yields } = props.destination;
  return t(`destination.kind.${kind}`, [yieldsText(yields, t)]);
});
</script>

<style scoped>
.ext-dest {
  margin-top: var(--ext-space-1);
  font-size: 0.8125rem;
}
.ext-dest__line,
.ext-dest__warn {
  margin: 0;
}
.ext-dest__label {
  color: var(--ext-muted);
}
.ext-dest__warn {
  color: var(--ext-verdict-caution);
}
</style>
