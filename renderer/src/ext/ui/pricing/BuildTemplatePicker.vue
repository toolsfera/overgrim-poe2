<template>
  <section v-if="options.length" class="ext-template">
    <label class="ext-template__pick">
      <b>{{ t("quality.template.title") }}</b>
      <AppSelect
        :model-value="templateId || null"
        :options="options"
        :placeholder="t('quality.template.none')"
        @update:model-value="pickTemplate($event ?? '')"
      />
    </label>
    <p>{{ t("quality.template.hint") }}</p>
  </section>
</template>

<script lang="ts">
export default { name: "ExtBuildTemplatePicker" };
</script>

<script setup lang="ts">
import { AppSelect } from "../components";
import { useModGuide } from "../build-checker/mod-guide";
import { useExtI18n } from "../i18n";

/** Sem build nem guia, um tipo comum de build diz quais mods costumam servir. */
const { t } = useExtI18n();
const { options, templateId, pickTemplate } = useModGuide(() => undefined);
</script>

<style scoped>
.ext-template {
  display: grid;
  gap: var(--ext-space-2);
  padding: var(--ext-pad-part);
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
.ext-template__pick {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2) var(--ext-space-3);
}
.ext-template b {
  color: var(--ext-gold);
  font-weight: normal;
  font: 1.125rem/1.3 var(--ext-font-display);
}
.ext-template p {
  margin: 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
</style>
