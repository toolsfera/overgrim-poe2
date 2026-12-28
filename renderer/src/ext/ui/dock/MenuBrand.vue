<template>
  <!-- Quem é o app: o ícone, igual em todas as skins, o nome e a versão dos dados do jogo. -->
  <div
    class="ext-brand"
    :class="{ 'ext-brand--tall': vertical, 'ext-brand--compact': compact }"
  >
    <img class="ext-brand__logo" src="/images/ext/app-icon.webp" alt="" />
    <div>
      <strong class="ext-brand__name">{{ APP_NAME }}</strong>
      <span v-if="!compact">Path of Exile 2</span>
      <span v-if="vertical">Overlay by Toolsfera</span>
    </div>
    <div v-if="vertical && data" class="ext-brand__data">
      <span
        :class="{ 'ext-brand__old': staleGameData }"
        :title="
          staleGameData
            ? t('game_data.stale', [staleGameData.game, staleGameData.data])
            : undefined
        "
        >{{ t("game_data.stale_short", [data]) }}</span
      >
      <a
        class="ext-link"
        :class="{ 'ext-brand__new': fresh }"
        :href="APP_CHANGES_URL"
        target="_blank"
        rel="noopener"
        @click="fresh && dismissNotice()"
        >{{ t("game_data.changes") }}</a
      >
    </div>
    <!-- O que o app segue agora, à vista em qualquer tela. -->
    <button
      v-if="vertical && followed"
      type="button"
      class="ext-brand__data ext-brand__follow"
      :title="followed.name"
      @click="openWidget?.('ext-build-checker')"
    >
      {{ t(`build_checker.following.short.${followed.kind}`) }}
      <span>{{ followed.name }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { APP_CHANGES_URL, APP_NAME } from "@ipc/ext/brand";
import {
  currentNotice,
  dismissNotice,
  gameData,
  staleGameData,
} from "../game-data/game-data-store";
import { useModGuide } from "../build-checker/mod-guide";
import { selectedBuild } from "../build-checker/selected-build";
import { useOpenWidget } from "../composables/use-open-widget";
import { useExtI18n } from "../i18n";

defineProps<{ vertical?: boolean; compact?: boolean }>();
const { t } = useExtI18n();
const data = computed(() => gameData.value?.using.game);
/** Os dados trocaram desde a última vez: o link chama atenção até a pessoa abrir. */
const fresh = computed(() => currentNotice.value?.kind === "updated");
const openWidget = useOpenWidget();
const { guide } = useModGuide(() => undefined);
const followed = computed(() => {
  const character = selectedBuild.value?.character;
  if (!character) return guide.value;
  return {
    kind: "build",
    name: t("build_checker.summary", {
      cls: character.ascendancy ?? character.className ?? "?",
      level: character.level,
    }),
  };
});
</script>

<style scoped>
.ext-brand {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  gap: var(--ext-space-2);
  /* A mesma largura nos dois jeitos: se mudasse, a quebra de linha do menu mudaria junto. */
  width: 8.5rem;
  color: var(--ext-muted);
  font-size: 0.75rem;
  line-height: 1.35;
  white-space: nowrap;
}
.ext-brand--tall {
  flex-direction: column;
  text-align: center;
}
.ext-brand--compact {
  width: auto;
  gap: var(--ext-space-1);
}
.ext-brand--compact .ext-brand__logo {
  width: 1.75rem;
  height: 1.75rem;
}
.ext-brand--compact .ext-brand__name {
  font-size: 1rem;
}
.ext-brand__logo {
  width: 2.75rem;
  height: 2.75rem;
}
.ext-brand--tall .ext-brand__logo {
  width: 4rem;
  height: 4rem;
}
.ext-brand__data {
  width: 100%;
  margin-top: var(--ext-space-1);
  padding-top: var(--ext-space-2);
  border-top: 1px solid var(--ext-line);
}
.ext-brand__data span {
  color: var(--ext-ink);
}
.ext-brand__follow > span {
  overflow: hidden;
  text-overflow: ellipsis;
}
.ext-brand__follow:hover > span {
  color: var(--ext-gold);
}
.ext-brand__data .ext-brand__old {
  color: var(--ext-verdict-caution);
}
.ext-brand__new {
  font-weight: 600;
}
.ext-brand__name,
.ext-brand span {
  display: block;
}
.ext-brand__name {
  color: var(--ext-gold);
  font: normal var(--ext-text-title) / 1.1 var(--ext-font-display);
}
</style>
