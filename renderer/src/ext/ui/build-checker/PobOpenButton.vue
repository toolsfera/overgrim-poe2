<template>
  <ExtButton
    v-if="pobStatus?.exe"
    :small="small"
    :variant="secondary ? 'ghost' : 'default'"
    :disabled="toggling"
    :hint="hint"
    :icon="pobStatus.running ? 'close' : 'external'"
    :label="t(`build_checker.pob_app.${pobStatus.running ? 'close' : 'open'}`)"
    @click="toggle"
  />
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { ExtButton } from "../components";
import { useExtI18n } from "../i18n";
import { showToast } from "../toast/toast-store";
import { pobStatus, refreshPobStatus, togglePobApp } from "./pob-app-store";

/** Abre e fecha o PoB instalado; sem ele, não há botão. */
defineProps<{ small?: boolean; secondary?: boolean }>();
const { t } = useExtI18n();

const toggling = ref(false);
const hint = computed(() =>
  pobStatus.value?.running
    ? t("build_checker.pob_app.close_hint")
    : t("build_checker.pob_app.open_hint", { exe: pobStatus.value?.exe ?? "" }),
);
onMounted(() => {
  refreshPobStatus().catch(() => undefined);
});

async function toggle() {
  toggling.value = true;
  const detail = await togglePobApp();
  toggling.value = false;
  if (detail)
    showToast({
      severity: "error",
      summary: t("build_checker.pob_app.failed", { detail }),
    });
}
</script>
