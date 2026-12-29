<template>
  <AppModal
    v-if="pobRateLimit"
    art="build-checker"
    :title="t('build_checker.pob_app.force_title')"
    :intro="
      t('build_checker.pob_app.force_text', {
        seconds: pobRateLimit.retryInSec,
      })
    "
    width="30rem"
    @close="close"
  >
    <p>{{ t("build_checker.pob_app.force_risk") }}</p>
    <template #footer>
      <AppButton
        variant="ghost"
        :label="t('build_checker.pob_app.force_cancel')"
        @click="close"
      />
      <AppButton
        icon="refresh"
        :loading="forcing"
        :label="t('build_checker.pob_app.force_confirm')"
        @click="force"
      />
    </template>
  </AppModal>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { AppButton, AppModal } from "../components";
import { useExtI18n } from "../i18n";
import { pobRateLimit, usePobUpdate } from "./pob-update";

/** Atualizou há pouco: a pessoa decide se arrisca o limite da GGG e força. */
const { t } = useExtI18n();
const { update } = usePobUpdate();
const forcing = ref(false);

function close() {
  pobRateLimit.value = null;
}

async function force() {
  forcing.value = true;
  pobRateLimit.value = null;
  await update(true);
  forcing.value = false;
}
</script>
