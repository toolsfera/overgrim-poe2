<template>
  <section class="ext-invite">
    <b class="ext-invite__head">
      <ExtIcon name="info" class="ext-invite__icon" />
      <span>{{ t("quality.invite.title") }}</span>
    </b>
    <p v-if="selectedPlan">
      {{ t("quality.invite.only_guide", { name: selectedPlan.name }) }}
    </p>
    <p v-else>
      {{
        t(templateId ? "quality.invite.with_template" : "quality.invite.text")
      }}
    </p>
    <ExtButton
      v-if="openWidget"
      variant="primary"
      :label="t('quality.invite.open')"
      @click="openWidget('ext-build-checker')"
    />
  </section>
</template>

<script lang="ts">
export default { name: "ExtBuildInvite" };
</script>

<script setup lang="ts">
import { ExtButton, ExtIcon } from "../components";
import { useModGuide } from "../build-checker/mod-guide";
import { selectedPlan } from "../build-checker/selected-build";
import { useOpenWidget } from "../composables/use-open-widget";
import { useExtI18n } from "../i18n";

/** Sem build carregada, a janela só dá notas de tier: isto diz o que falta e leva ao Verificador. */
const { t } = useExtI18n();
const openWidget = useOpenWidget();
const { templateId } = useModGuide(() => undefined);
</script>

<style scoped>
.ext-invite {
  --tone: var(--ext-verdict-info);
  display: grid;
  justify-items: start;
  gap: var(--ext-space-2);
  padding: var(--ext-space-4);
  border: 1px solid color-mix(in srgb, var(--tone) 50%, transparent);
  border-radius: var(--ext-radius);
  background: color-mix(in srgb, var(--tone) 7%, var(--ext-well));
}
.ext-invite__head {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  font: 1.125rem/1.3 var(--ext-font-display);
}
.ext-invite__icon {
  color: var(--tone);
}
.ext-invite p {
  margin: 0;
  color: var(--ext-ink);
}
</style>
