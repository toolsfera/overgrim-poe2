<template>
  <ul v-if="rows.length" class="ext-stats ext-defences">
    <ExtStat
      v-for="row in shown"
      :key="row.id"
      :tone="row.state"
      :icon="row.icon"
      :label="row.label"
      :of="row.target"
      :ratio="row.target ? row.ratio : undefined"
      :hint="row.hint"
      >{{ row.value }}</ExtStat
    >
  </ul>
</template>

<script lang="ts">
export default { name: "ExtDefenceTiles" };
</script>

<script setup lang="ts">
import type { IconName } from "../icons/icons";
import { computed } from "vue";
import type { DefenceRow } from "../../core/build-checker/gear-report";
import { formatNumber, useExtI18n } from "../i18n";
import { ExtStat } from "../components";

/** As defesas do personagem com o alvo do nível. Só o que está abaixo dele tem cor. */
const props = defineProps<{
  rows: DefenceRow[];
  level: number;
}>();
const { t, locale } = useExtI18n();

const ICONS: Record<DefenceRow["id"], IconName> = {
  pool: "life",
  fire: "fire",
  cold: "cold",
  lightning: "lightning",
  chaos: "chaos",
  spirit: "spirit",
};
const isRes = (id: DefenceRow["id"]) => id !== "pool" && id !== "spirit";

const shown = computed(() =>
  props.rows.map((row) => {
    const text = (value: number) =>
      `${formatNumber(value, locale.value)}${isRes(row.id) ? "%" : ""}`;
    const missing = (row.target ?? 0) - row.value;
    return {
      id: row.id,
      state: row.state,
      icon: ICONS[row.id],
      label: t(`build_checker.defence.${row.id}`),
      value: text(row.value),
      target: row.target === undefined ? "" : text(row.target),
      ratio: row.target
        ? Math.max(0, Math.min(100, (row.value / row.target) * 100))
        : 0,
      hint:
        row.id === "spirit"
          ? t("build_checker.defence.spirit_hint")
          : row.target === undefined
            ? undefined
            : missing > 0
              ? t("build_checker.defence.missing", {
                  value: text(missing),
                  level: props.level,
                })
              : t("build_checker.defence.enough", { level: props.level }),
    };
  }),
);
</script>

<style scoped>
.ext-defences {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--ext-space-2);
}
/* Nome e número na mesma linha, e embaixo a barra de quanto falta. */
.ext-defences .ext-stat {
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: var(--ext-space-2);
  padding: var(--ext-space-3);
  /* O contorno diz o estado de longe: claro em dia, amarelo quase lá, vermelho faltando. */
  --edge: var(--tone);
  border: 1px solid color-mix(in srgb, var(--edge) 10%, transparent);
  background: var(--ext-surface);
}
.ext-defences .ext-stat:not([data-tone="low"], [data-tone="bad"]) {
  --edge: var(--ext-gold);
}
.ext-defences .ext-stat :deep(.ext-stat__value) {
  grid-column: auto;
  flex-wrap: nowrap;
}
.ext-defences .ext-stat :deep(strong) {
  font-size: 1.0625rem;
}
.ext-defences .ext-stat[data-tone="ok"] :deep(.ext-stat__bar) {
  opacity: 0.5;
}
/* As seis cabem numa fileira só, ou em duas iguais: nunca sobra uma sozinha. */
@container widget-layout (min-width: 40rem) {
  .ext-defences {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@container widget-layout (min-width: 78rem) {
  .ext-defences {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }
}
</style>
