<template>
  <section class="ext-gph" role="status">
    <b>{{ t("build_checker.source.guide_page.title", { site }) }}</b>
    <ol>
      <li>{{ t("build_checker.source.guide_page.find") }}</li>
      <li>{{ t("build_checker.source.guide_page.code") }}</li>
      <li>{{ t("build_checker.source.guide_page.file") }}</li>
    </ol>
  </section>
</template>

<script lang="ts">
export default { name: "ExtGuidePageHelp" };
</script>

<script setup lang="ts">
import { useExtI18n } from "../i18n";

/** Colou o endereço de um guia ou personagem: a build não vem nele, e isto diz como consegui-la. */
defineProps<{ site: string }>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-gph {
  display: grid;
  gap: var(--ext-space-2);
}
.ext-gph b {
  font-weight: 600;
}
.ext-gph ol {
  display: grid;
  gap: var(--ext-space-1);
  margin: 0;
  padding-inline-start: var(--ext-space-5);
  list-style: decimal;
}
</style>
