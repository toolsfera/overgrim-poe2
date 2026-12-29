<template>
  <div class="ext-ways">
    <div class="ext-ways__row">
      <template v-for="(way, i) in ways" :key="i">
        <span v-if="i" class="ext-ways__or">{{ t("endgame.asc.or") }}</span>
        <div class="ext-ways__way">
          <img v-if="itemIcon(way.key)" :src="itemIcon(way.key)" alt="" />
          <p>
            <strong>{{ name(way.trial) }}</strong>
            <small>{{ english(way.trial) }}</small>
            <RichText :text="way.how" />
          </p>
        </div>
      </template>
    </div>
  </div>
</template>

<script lang="ts">
export default { name: "ExtTrialWays" };
</script>

<script setup lang="ts">
import { itemIcon } from "../../adapters/ee2-data/crafting-text";
import type { AscendancyTrial } from "../../core/endgame/endgame";
import { useExtI18n } from "../i18n";
import RichText from "./RichText.vue";
import { useNames } from "./use-endgame-data";

/** As provações que dão um par de pontos: basta uma delas. */
defineProps<{ ways: AscendancyTrial["ways"] }>();
const { t } = useExtI18n();
const { name, english } = useNames();
</script>

<style scoped>
.ext-ways {
  container-type: inline-size;
  width: 100%;
}
.ext-ways__row {
  display: grid;
  grid-auto-columns: minmax(0, 25rem) auto;
  gap: var(--ext-space-2) var(--ext-space-4);
}
.ext-ways__way {
  display: flex;
  gap: var(--ext-space-3);
  min-width: 0;
}
.ext-ways img {
  flex: none;
  width: 2.75rem;
  height: 2.75rem;
  object-fit: contain;
}
.ext-ways p {
  margin: 0;
  color: var(--ext-muted);
  line-height: 1.55;
}
.ext-ways strong {
  color: var(--ext-ink);
  font-weight: 600;
}
.ext-ways small {
  margin-inline-start: var(--ext-space-1);
  font-size: var(--ext-text-sm);
}
.ext-ways p > .ext-rich {
  display: block;
}
/* Uma embaixo da outra, o "ou" fica entre elas, alinhado com o texto. */
.ext-ways__or {
  padding-inline-start: calc(2.75rem + var(--ext-space-3));
  color: var(--ext-muted);
}
@container (min-width: 40rem) {
  .ext-ways__row {
    grid-auto-flow: column;
    justify-content: start;
    align-items: start;
  }
  .ext-ways__or {
    align-self: center;
    padding: 0;
  }
}
</style>
