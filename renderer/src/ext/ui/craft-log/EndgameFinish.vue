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
        <ExtIcon :name="stepIcon(step.kind)" class="ext-finish__ico" />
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
} from "../../core/crafting/endgame-finish";
import { ExtIcon } from "../components";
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
  gap: 6px;
  margin-top: var(--ext-space-2);
  padding: var(--ext-pad-row);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  font-size: var(--ext-text-xs);
}
.ext-finish__title {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-xs) var(--ext-font-display);
  letter-spacing: 0.05em;
}
.ext-finish__locked {
  margin: 0;
  color: var(--ext-muted);
}
.ext-finish__list {
  display: grid;
  gap: 5px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-finish__item {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  color: var(--ext-ink);
  line-height: 1.35;
}
.ext-finish__ico {
  flex: none;
  margin-top: 2px;
  color: var(--ext-muted);
}
.ext-finish__item[data-risky] {
  padding: 6px 8px;
  border: 1px solid color-mix(in srgb, var(--ext-verdict-skip) 50%, transparent);
  border-radius: var(--ext-radius);
  background: color-mix(in srgb, var(--ext-verdict-skip) 9%, var(--ext-well));
}
.ext-finish__item[data-risky] .ext-finish__ico,
.ext-finish__item[data-risky] strong {
  color: var(--ext-verdict-skip);
}
.ext-finish__body {
  display: grid;
  gap: 2px;
}
.ext-finish__body span {
  color: var(--ext-muted);
}
</style>
