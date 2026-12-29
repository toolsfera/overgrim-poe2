<template>
  <ul
    v-if="rows.length"
    class="ext-stats ext-defences"
    :class="{ 'ext-defences--quiet': quiet }"
  >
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

/** As defesas do personagem lado a lado, com o alvo do nível. A cor diz o que está em dia. */
const props = defineProps<{
  rows: DefenceRow[];
  level: number;
  quiet?: boolean;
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
/* O que está abaixo ganha fundo; o que está em dia recua. A cor já diz o que a barra dizia. */
.ext-defences .ext-stat {
  border-color: transparent;
}
.ext-defences .ext-stat :deep(.ext-stat__bar) {
  display: none;
}
.ext-defences .ext-stat[data-tone="ok"] {
  opacity: var(--ext-dim);
}
.ext-defences .ext-stat[data-tone="low"] {
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--ext-verdict-caution) 27%, var(--ext-bg)),
    color-mix(in srgb, var(--ext-verdict-caution) 8%, var(--ext-bg))
  );
}
.ext-defences .ext-stat[data-tone="bad"] {
  border-color: color-mix(in srgb, var(--ext-verdict-skip) 65%, var(--ext-bg));
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--ext-verdict-skip) 34%, var(--ext-bg)),
    color-mix(in srgb, var(--ext-verdict-skip) 12%, var(--ext-bg))
  );
}
.ext-defences .ext-stat:not([data-tone="ok"]) :deep(strong) {
  color: color-mix(in srgb, var(--tone) 25%, #fff);
}
.ext-defences .ext-stat[data-tone="bad"] :deep(strong) {
  font-size: 1.5rem;
  line-height: 1.1;
}
.ext-defences--quiet .ext-stat {
  border: 0;
  background: var(--ext-well);
}
.ext-defences--quiet .ext-stat[data-tone="low"] {
  background: color-mix(
    in srgb,
    var(--ext-verdict-caution) 6%,
    var(--ext-well)
  );
}
.ext-defences--quiet .ext-stat[data-tone="bad"] {
  background: color-mix(in srgb, var(--ext-verdict-skip) 10%, var(--ext-well));
}
</style>
