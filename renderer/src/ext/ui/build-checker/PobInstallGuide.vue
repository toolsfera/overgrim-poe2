<template>
  <div class="ext-pobin">
    <p>{{ t("build_checker.pob_install.missing") }}</p>
    <ol>
      <li v-for="n in 4" :key="n">
        {{ t(`build_checker.pob_install.steps.${n}`) }}
      </li>
    </ol>
    <div>
      <a
        class="ext-button ext-button--primary"
        :href="POB_DOWNLOAD"
        target="_blank"
        rel="noopener"
      >
        <ExtIcon name="external" />
        {{ t("build_checker.pob_install.download") }}
      </a>
      <ExtButton
        icon="refresh"
        :loading="looking"
        :label="t('build_checker.pob_install.done')"
        @click="look"
      />
    </div>
    <p v-if="notYet" role="status">
      {{ t("build_checker.pob_install.not_yet") }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { ExtButton, ExtIcon } from "../components";
import { useExtI18n } from "../i18n";
import { POB_DOWNLOAD, pobStatus, refreshPobStatus } from "./pob-app-store";

/** Quem ainda não tem o Path of Building: de onde baixar e o que fazer até a build aparecer aqui. */
const { t } = useExtI18n();
const looking = ref(false);
const notYet = ref(false);

async function look() {
  looking.value = true;
  await refreshPobStatus();
  looking.value = false;
  notYet.value = !pobStatus.value?.exe;
}
</script>

<style scoped>
.ext-pobin {
  display: grid;
  gap: var(--ext-space-2);
}
.ext-pobin > p:first-child {
  color: var(--ext-ink);
}
.ext-pobin > div {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
}
</style>
