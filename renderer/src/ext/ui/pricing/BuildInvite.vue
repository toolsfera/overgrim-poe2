<template>
  <AppNextActionBanner
    :image="widgetImage('ext-build-checker')"
    :title="t('quality.invite.title')"
  >
    <p v-if="selectedPlan">
      {{ t("quality.invite.only_guide", { name: selectedPlan.name }) }}
    </p>
    <p v-else>
      {{
        t(templateId ? "quality.invite.with_template" : "quality.invite.text")
      }}
    </p>
    <template v-if="openWidget" #actions>
      <AppButton
        variant="primary"
        icon="person"
        :label="t('quality.invite.open')"
        @click="openWidget('ext-build-checker')"
      />
    </template>
  </AppNextActionBanner>
</template>

<script lang="ts">
export default { name: "ExtBuildInvite" };
</script>

<script setup lang="ts">
import { AppButton, AppNextActionBanner } from "../components";
import { useModGuide } from "../build-checker/mod-guide";
import { selectedPlan } from "../build-checker/selected-build";
import { useOpenWidget } from "../composables/use-open-widget";
import { widgetImage } from "../dock/widget-icons";
import { useExtI18n } from "../i18n";

/** Sem build carregada, a janela só dá notas de tier: isto diz o que falta e leva ao Verificador. */
const { t } = useExtI18n();
const openWidget = useOpenWidget();
const { templateId } = useModGuide(() => undefined);
</script>
