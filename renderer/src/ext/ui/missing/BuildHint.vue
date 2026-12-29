<template>
  <div
    v-if="!buildPending && !selectedBuild && !selectedPlan && openWidget"
    class="ext-part ext-bhint"
    data-tone="soft"
  >
    <p>{{ t(`missing.hint.${what}`) }}</p>
    <ExtButton
      small
      icon="person"
      :label="t('missing.bring')"
      @click="openWidget('ext-build-checker')"
    />
  </div>
</template>

<script lang="ts">
export default { name: "ExtBuildHint" };
</script>

<script setup lang="ts">
import {
  buildPending,
  selectedBuild,
  selectedPlan,
} from "../build-checker/selected-build";
import { ExtButton } from "../components";
import { useOpenWidget } from "../composables/use-open-widget";
import { useExtI18n } from "../i18n";
import type { missingPt } from "./missing-messages";

/** A ficha funciona sem build, mas diz mais com ela. Some quando há build ou guia. */
defineProps<{ what: keyof typeof missingPt.hint }>();
const { t } = useExtI18n();
const openWidget = useOpenWidget();
</script>

<style scoped>
.ext-bhint {
  justify-items: start;
}
.ext-bhint p {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
</style>
