<template>
  <table v-if="rows.length" class="ext-theme ext-compare">
    <thead>
      <tr>
        <th scope="col">
          {{
            t(fromGuide ? "quality.compare.stat_guide" : "quality.compare.stat")
          }}
        </th>
        <th scope="col">
          {{ t("quality.compare.current") }}
        </th>
        <th scope="col">{{ t("quality.compare.this") }}</th>
      </tr>
    </thead>
    <tbody>
      <tr
        v-for="row in rows"
        :key="row.key"
        :data-missing="!row.hasCurrent && !row.hasCandidate"
      >
        <th scope="row">
          <span class="ext-compare__stat">
            <span v-if="row.rank" class="ext-compare__rank">{{
              row.rank
            }}</span>
            <span>{{ row.label }}</span>
          </span>
        </th>
        <td class="ext-compare__current">{{ row.current }}</td>
        <td>
          <span class="ext-compare__value">
            {{ row.candidate }}
            <span
              v-if="row.delta"
              class="ext-compare__delta"
              :data-direction="row.direction"
              :title="t('quality.compare.change')"
              >{{ row.delta }}</span
            >
          </span>
        </td>
      </tr>
    </tbody>
  </table>
  <p v-else class="ext-compare__muted">{{ t("quality.compare.no_stats") }}</p>
</template>

<script setup lang="ts">
import { useExtI18n } from "../i18n";

/** Tabela da comparação com a peça equipada, linha a linha do guia. */
defineProps<{
  rows: Array<{
    key: string;
    rank?: number;
    label: string;
    current: string;
    candidate: string;
    hasCurrent: boolean;
    hasCandidate: boolean;
    delta: string;
    direction: number;
  }>;
  fromGuide: boolean;
}>();

const { t } = useExtI18n();
</script>

<style scoped>
.ext-compare {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0 4px;
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
}
.ext-compare thead th {
  padding: var(--ext-space-1) var(--ext-space-2);
  color: var(--ext-muted);
  font-weight: normal;
  text-align: right;
  white-space: nowrap;
}
.ext-compare tbody :is(td, th) {
  padding: var(--ext-space-1) var(--ext-space-2);
  text-align: right;
  vertical-align: baseline;
  white-space: nowrap;
}
.ext-compare tbody tr:nth-child(even) > * {
  background: color-mix(in srgb, var(--ext-ink) 3%, transparent);
}
.ext-compare tr > :first-child {
  text-align: left;
  white-space: normal;
}
.ext-compare tbody th {
  color: var(--ext-ink);
  font-weight: normal;
}
.ext-compare__stat {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-2);
}
.ext-compare__rank {
  min-width: 1em;
  color: var(--ext-gold);
}
.ext-compare__value {
  display: inline-flex;
  gap: var(--ext-space-2);
  align-items: baseline;
}
.ext-compare__current,
.ext-compare tr[data-missing="true"] :is(th, td, .ext-compare__rank) {
  color: var(--ext-muted);
}
.ext-compare__delta {
  font-size: 0.75rem;
}
.ext-compare__delta[data-direction="1"] {
  color: var(--ext-verdict-run);
}
.ext-compare__delta[data-direction="-1"] {
  color: var(--ext-verdict-skip);
}
.ext-compare__muted {
  margin: 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
</style>
