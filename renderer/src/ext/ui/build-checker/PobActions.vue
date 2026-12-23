<template>
  <span class="ext-pob">
    <ExtButton
      v-if="pobStatus"
      :small="small"
      :disabled="toggling || !pobStatus.exe"
      :hint="hint"
      :icon="pobStatus.running ? 'close' : 'external'"
      :label="
        t(`build_checker.pob_app.${pobStatus.running ? 'close' : 'open'}`)
      "
      @click="toggle"
    />
    <ExtButton
      :small="small"
      :loading="busy"
      icon="refresh"
      :hint="t('build_checker.refresh_hint')"
      :label="t('build_checker.refresh')"
      @click="emit('refresh')"
    />
  </span>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { ExtButton } from "../components";
import { useExtI18n } from "../i18n";
import { showToast } from "../toast/toast-store";
import { pobStatus, refreshPobStatus, togglePobApp } from "./pob-app-store";

/** Abrir o PoB para importar o personagem e ler de novo a build que ele salvou. */
defineProps<{ small?: boolean; busy?: boolean }>();
const emit = defineEmits<{ (e: "refresh"): void }>();
const { t } = useExtI18n();

const toggling = ref(false);
const hint = computed(() => {
  const status = pobStatus.value;
  if (!status?.exe) return t("build_checker.pob_app.not_found");
  return status.running
    ? t("build_checker.pob_app.close_hint")
    : t("build_checker.pob_app.open_hint", { exe: status.exe });
});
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

<style scoped>
.ext-pob {
  display: inline-flex;
  gap: var(--ext-space-2);
}
</style>
