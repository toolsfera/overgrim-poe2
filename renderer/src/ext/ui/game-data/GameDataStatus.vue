<template>
  <div v-if="gameData" class="ext-gstatus">
    <dl>
      <div>
        <dt>{{ t("game_data.status.using") }}</dt>
        <dd>{{ gameData.using.game }}</dd>
      </div>
      <div>
        <dt>{{ t("game_data.status.installed") }}</dt>
        <dd>
          {{
            gameData.installed ??
            gameData.latest ??
            t("game_data.status.unknown")
          }}
        </dd>
      </div>
    </dl>
    <AppButton
      icon="refresh"
      :loading="gameDataBusy"
      :label="t('game_data.search')"
      @click="searchGameData"
    />
    <span role="status">{{ result }}</span>
  </div>
</template>

<script lang="ts">
export default { name: "ExtGameDataStatus" };
</script>

<script setup lang="ts">
import { computed, onMounted } from "vue";
import { AppButton } from "../components";
import { useExtI18n } from "../i18n";
import {
  gameData,
  gameDataBusy,
  refreshGameData,
  searchGameData,
} from "./game-data-store";

/** No Sobre: a versão dos dados, a do jogo e o botão de procurar. */
const { t } = useExtI18n();
onMounted(() => refreshGameData());

const result = computed(() => {
  const status = gameData.value;

  if (!status || gameDataBusy.value || status.checkedAt === null) {
    return "";
  }

  if (status.ready) {
    return t("game_data.status.ready");
  }

  if (status.needsApp) {
    return t("game_data.status.needs_app");
  }

  return t(`game_data.status.${status.error ? "failed" : "latest"}`);
});
</script>

<style scoped>
.ext-gstatus {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2) var(--ext-space-4);
  margin: var(--ext-space-2) 0;
}
.ext-gstatus dl,
.ext-gstatus dl > div {
  display: flex;
  gap: var(--ext-space-2) var(--ext-space-4);
  margin: 0;
}
.ext-gstatus dl > div {
  gap: var(--ext-space-2);
}
.ext-gstatus dt,
.ext-gstatus > span {
  color: var(--ext-muted);
}
.ext-gstatus dd {
  margin: 0;
}
</style>
