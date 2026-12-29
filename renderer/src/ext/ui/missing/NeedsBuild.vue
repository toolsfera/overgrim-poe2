<template>
  <AppLoader v-if="buildPending" :label="t('build_checker.loading')" />
  <AppNextActionBanner
    v-else
    :image="widgetImage('ext-build-checker')"
    :title="t(selectedPlan ? 'missing.character' : 'missing.build')"
    :note="
      selectedPlan
        ? t('missing.character_note', [selectedPlan.name])
        : undefined
    "
  >
    <p>{{ t(`missing.gain.${gain}`) }}</p>
    <template v-if="openWidget" #actions>
      <AppButton
        variant="primary"
        icon="person"
        :label="t('missing.bring')"
        @click="openWidget('ext-build-checker')"
      />
    </template>
  </AppNextActionBanner>
</template>

<script lang="ts">
export default { name: "ExtNeedsBuild" };
</script>

<script setup lang="ts">
import { buildPending, selectedPlan } from "../build-checker/selected-build";
import { AppButton, AppLoader, AppNextActionBanner } from "../components";
import { useOpenWidget } from "../composables/use-open-widget";
import { widgetImage } from "../dock/widget-icons";
import { useExtI18n } from "../i18n";
import type { missingPt } from "./missing-messages";

/** A janela depende da build e ela ainda não veio: o que se ganha com ela e o caminho para carregar. */
defineProps<{ gain: keyof typeof missingPt.gain }>();
const { t } = useExtI18n();
const openWidget = useOpenWidget();
</script>
