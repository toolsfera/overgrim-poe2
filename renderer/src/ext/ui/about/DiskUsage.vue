<template>
  <AppCollapsible
    v-if="usage"
    class="ext-disk"
    :label="t('about.disk.total', [total])"
  >
    <dl>
      <div v-for="row in rows" :key="row.id">
        <dt>{{ t(`about.disk.${row.id}`) }}</dt>
        <dd>{{ row.size }}</dd>
      </div>
    </dl>
    <p>{{ t("about.disk.note") }}</p>
  </AppCollapsible>
</template>

<script lang="ts">
export default { name: "ExtDiskUsage" };
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import type { DiskUsage } from "@ipc/ext/disk-usage";
import { fetchDiskUsage } from "../../adapters/host/disk-usage-client";
import { fileSize } from "../../core/about/file-size";
import { AppCollapsible } from "../components";
import { useExtI18n } from "../i18n";

/** Quanto o app ocupa no computador; aberto, mostra onde. */
const { t, locale } = useExtI18n();
const usage = ref<DiskUsage | null>(null);
fetchDiskUsage()
  .then((value) => (usage.value = value))
  .catch(() => undefined);

const PARTS = ["program", "updates", "cache", "saved"] as const;
const rows = computed(() =>
  PARTS.flatMap((id) => {
    const bytes = usage.value?.[id];
    return bytes ? [{ id, size: fileSize(bytes, locale.value) }] : [];
  }),
);
const total = computed(() =>
  fileSize(
    PARTS.reduce((sum, id) => sum + (usage.value?.[id] ?? 0), 0),
    locale.value,
  ),
);
</script>

<style scoped>
.ext-disk {
  width: 18rem;
  margin-top: var(--ext-space-3);
  color: var(--ext-ink);
}
.ext-disk dl {
  margin: 0;
}
.ext-disk dl > div {
  display: flex;
  justify-content: space-between;
  gap: var(--ext-space-4);
  padding: var(--ext-space-1) 0;
}
.ext-disk dt,
.ext-disk p {
  color: var(--ext-muted);
}
.ext-disk dd {
  margin: 0;
  white-space: nowrap;
}
.ext-disk p {
  margin: var(--ext-space-1) 0 0;
  font-size: 0.8125rem;
}
</style>
