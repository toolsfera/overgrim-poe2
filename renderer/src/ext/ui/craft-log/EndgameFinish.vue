<template>
  <div v-if="plan.locked || plan.steps.length" class="ext-finish">
    <h5 class="ext-finish__title">{{ msg.endgame.heading }}</h5>
    <p v-if="plan.locked" class="ext-finish__locked">
      {{ msg.endgame.locked_note }}
    </p>
    <ul v-else class="ext-finish__list">
      <li
        v-for="step in plan.steps"
        :key="step.kind"
        class="ext-finish__item"
        :data-risky="step.risky || undefined"
      >
        <AppIcon :name="stepIcon(step.kind)" class="ext-finish__ico" />
        <div v-if="step.kind === 'vaal'" class="ext-finish__body">
          <strong>{{ msg.endgame.vaal_title }}</strong>
          <span>{{ msg.endgame.vaal_body }}</span>
        </div>
        <span v-else>{{ msg.endgame[step.kind] }}</span>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { ParsedItem } from "@/parser";
import {
  endgameFinishPlan,
  type EndgameFinishKind,
} from "../../adapters/ee2-item/endgame-finish";
import { AppIcon } from "../components";
import type { IconName } from "../icons/icons";
import { usePricingMessages } from "../pricing/pricing-messages";

const props = defineProps<{ item: ParsedItem }>();
const msg = usePricingMessages();
const plan = computed(() => endgameFinishPlan(props.item));

const ICONS: Record<EndgameFinishKind, IconName> = {
  quality: "quality",
  sockets: "socket",
  catalysts: "essence",
  anoint: "delirium",
  desecrate: "abyss",
  vaal: "corrupted",
};
const stepIcon = (kind: EndgameFinishKind) => ICONS[kind];
</script>

<style scoped>
.ext-finish {
  display: grid;
  gap: var(--ext-space-1);
  margin-top: var(--ext-space-2);
  font-size: var(--ext-text-sm);
}
.ext-finish__title {
  margin: 0;
  color: var(--ext-muted);
  font: normal var(--ext-text-md) var(--ext-font-display);
}
.ext-finish__locked {
  margin: 0;
  color: var(--ext-muted);
}
.ext-finish__list {
  display: grid;
  gap: var(--ext-space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-finish__item {
  display: flex;
  align-items: flex-start;
  gap: var(--ext-space-2);
  color: var(--ext-ink);
  line-height: 1.4;
}
.ext-finish__ico {
  flex: none;
  color: var(--ext-muted);
}
/* O risco se diz com o ícone e o nome; uma caixa vermelha competia com a resposta. */
.ext-finish__item[data-risky] :is(.ext-finish__ico, strong) {
  color: var(--ext-verdict-skip);
}
.ext-finish__body strong {
  margin-inline-end: var(--ext-space-2);
  font-weight: normal;
}
.ext-finish__body span {
  color: var(--ext-muted);
}
</style>
