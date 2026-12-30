<template>
  <div>
    <span
      v-if="!shown.length"
      class="ext-aug__none"
      :title="t('crafting.augments.no_slot')"
      >—</span
    >
    <span v-for="(line, i) in shown" :key="i" class="ext-aug__line">
      <span v-if="line.where" class="ext-aug__where">{{ line.where }}:</span>
      <template v-if="only !== 'bonded'">
        <span v-for="(l, j) in line.lines" :key="`l${j}`"
          >{{ l.text
          }}<span
            v-if="!l.translated && translatable"
            class="ext-aug__flag"
            :title="t('crafting.augments.untranslated_hint')"
          >
            {{ t("crafting.augments.untranslated") }}</span
          ><span v-if="j < line.lines.length - 1"> / </span></span
        >
      </template>
      <span
        v-if="only !== 'lines' && line.bonded.length"
        class="ext-aug__bonded"
        :title="t('crafting.augments.bonded_hint')"
      >
        <template v-if="!only"
          >{{ t("crafting.augments.bonded") }}&nbsp;</template
        >
        <span v-for="(l, j) in line.bonded" :key="`b${j}`"
          >{{ l.text
          }}<span
            v-if="!l.translated && translatable"
            class="ext-aug__flag"
            :title="t('crafting.augments.untranslated_hint')"
          >
            {{ t("crafting.augments.untranslated") }}</span
          ><span v-if="j < line.bonded.length - 1"> / </span></span
        >
      </span>
    </span>
  </div>
</template>

<script lang="ts">
export default { name: "ExtAugmentLines" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { AppConfig } from "../../adapters/ee2/config";
import { useExtI18n } from "../i18n";

interface Line {
  text: string;
  translated: boolean;
}
/** O que um item de encaixe dá num grupo de peças. */
const props = defineProps<{
  lines: ReadonlyArray<{ where: string; lines: Line[]; bonded: Line[] }>;
  /** Em colunas separadas, cada uma mostra a parte dela. */
  only?: "lines" | "bonded";
}>();
const { t } = useExtI18n();
const shown = computed(() =>
  props.only === "bonded"
    ? props.lines.filter((line) => line.bonded.length)
    : props.lines,
);
/** Em inglês não há o que marcar como "não traduzido". */
const translatable = computed(() => AppConfig().language !== "en");
</script>

<style scoped>
.ext-aug__line {
  display: block;
}
.ext-aug__line + .ext-aug__line {
  margin-top: var(--ext-space-1);
}
.ext-aug__where {
  margin-right: var(--ext-space-1);
  color: var(--ext-gold);
}
.ext-aug__none {
  color: var(--ext-muted);
}
.ext-aug__bonded {
  display: block;
  color: var(--ext-muted);
  cursor: help;
}
.ext-aug__flag {
  margin-left: var(--ext-space-1);
  color: var(--ext-verdict-caution);
  font-size: var(--ext-text-xs);
  cursor: help;
}
</style>
