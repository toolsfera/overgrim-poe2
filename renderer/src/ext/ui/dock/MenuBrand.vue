<template>
  <!-- Quem é o app: o logo do app na moldura da skin ativa, nome, versão/dados discretos e a build seguida. -->
  <div
    class="ext-brand"
    :class="{ 'ext-brand--tall': vertical, 'ext-brand--compact': compact }"
  >
    <span class="ext-brand__emblem">
      <img class="ext-brand__logo" :src="emblemUrl" alt="" draggable="false" />
    </span>
    <span v-if="!vertical" class="ext-brand__bar" aria-hidden="true" />
    <div class="ext-brand__body">
      <div class="ext-brand__top">
        <strong class="ext-brand__name">{{ APP_NAME }}</strong>
        <span
          v-if="!vertical && appVersion"
          class="ext-brand__app-ver"
          :title="versionTooltip"
          >v{{ appVersion }}</span
        >
        <a
          v-if="compact && !vertical && data"
          class="ext-brand__ver"
          :class="{
            'ext-brand__old': staleGameData,
            'ext-brand__new': fresh,
          }"
          :href="APP_CHANGES_URL"
          target="_blank"
          rel="noopener"
          :title="versionTooltip"
          @click="fresh && dismissNotice()"
          >{{ t("game_data.stale_short", [data]) }}</a
        >
      </div>
      <div v-if="!compact && !vertical" class="ext-brand__sub">
        <button
          v-if="followed"
          type="button"
          class="ext-brand__follow-inline"
          :title="followed.name"
          @click="openWidget?.('ext-build-checker')"
        >
          {{ followed.name }}
        </button>
        <span v-else class="ext-brand__game">Path of Exile 2</span>
        <span v-if="data" class="ext-brand__dot" aria-hidden="true">·</span>
        <a
          v-if="data"
          class="ext-brand__ver"
          :class="{
            'ext-brand__old': staleGameData,
            'ext-brand__new': fresh,
          }"
          :href="APP_CHANGES_URL"
          target="_blank"
          rel="noopener"
          :title="versionTooltip"
          @click="fresh && dismissNotice()"
          >{{ t("game_data.stale_short", [data]) }}</a
        >
      </div>
      <template v-else-if="vertical">
        <span>Path of Exile 2</span>
        <span>Overlay by Toolsfera</span>
      </template>
    </div>
    <div v-if="vertical && (appVersion || data)" class="ext-brand__data">
      <span v-if="appVersion">App v{{ appVersion }}</span>
      <span
        v-if="data"
        :class="{ 'ext-brand__old': staleGameData }"
        :title="versionTooltip"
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
import { Host } from "../../adapters/ee2/ipc";
import { skinEmblemUrl } from "../../core/skins/skins";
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
import { useAppearance } from "../theme/use-skin";

defineProps<{ vertical?: boolean; compact?: boolean }>();
const { t } = useExtI18n();
const appearance = useAppearance();
const emblemUrl = computed(() => skinEmblemUrl(appearance.value.skin));
const appVersion = computed(() =>
  Host.version.value && Host.version.value !== "0.0.00000"
    ? Host.version.value
    : "",
);
const data = computed(() => gameData.value?.using.game);
const versionTooltip = computed(() => {
  const parts: string[] = [];

  if (appVersion.value) {
    parts.push(`App v${appVersion.value}`);
  }

  if (data.value) {
    parts.push(t("game_data.stale_short", [data.value]));
  }

  if (staleGameData.value) {
    parts.push(
      t("game_data.stale", [
        staleGameData.value.game,
        staleGameData.value.data,
      ]),
    );
  }

  return parts.join(" · ") || t("game_data.changes");
});
/** Os dados trocaram desde a última vez: o link chama atenção até a pessoa abrir. */
const fresh = computed(() => currentNotice.value?.kind === "updated");
const openWidget = useOpenWidget();
const { guide } = useModGuide(() => undefined);
const followed = computed(() => {
  const character = selectedBuild.value?.character;

  if (!character) {
    return guide.value;
  }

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
  justify-content: flex-start;
  gap: var(--ext-space-3);
  width: auto;
  min-width: 9rem;
  max-width: 17.5rem;
  color: var(--ext-muted);
  font-size: 0.75rem;
  line-height: 1.25;
  white-space: nowrap;
}
.ext-brand--tall {
  flex-direction: column;
  justify-content: center;
  width: 8.5rem;
  text-align: center;
}
.ext-brand__emblem {
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
}
.ext-brand__emblem::before {
  position: absolute;
  inset: -0.3rem;
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--ext-glow) 30%, transparent),
    transparent 68%
  );
  content: "";
  pointer-events: none;
}
.ext-brand__logo {
  position: relative;
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 3px 8px rgb(0 0 0 / calc(0.85 * var(--ext-shade))));
}
.ext-brand--tall .ext-brand__emblem {
  width: 4rem;
  height: 4rem;
}
.ext-brand__bar {
  flex-shrink: 0;
  width: 2px;
  height: 2.15rem;
  border-radius: 1px;
  background: linear-gradient(
    180deg,
    transparent,
    var(--ext-edge) 28%,
    var(--ext-edge-on) 50%,
    var(--ext-edge) 72%,
    transparent
  );
}
.ext-brand--compact .ext-brand__bar {
  height: 1.45rem;
}
.ext-brand__body {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-1);
  min-width: 0;
}
.ext-brand__top {
  display: flex;
  flex-wrap: nowrap;
  align-items: baseline;
  gap: var(--ext-space-2);
  min-width: 0;
}
.ext-brand__app-ver {
  flex-shrink: 0;
  color: color-mix(in srgb, var(--ext-muted) 68%, transparent);
  font-size: 0.68rem;
  font-variant-numeric: tabular-nums;
}
.ext-brand--tall .ext-brand__top {
  justify-content: center;
}
.ext-brand__sub {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-1);
  min-width: 0;
}
.ext-brand__dot {
  flex-shrink: 0;
  color: color-mix(in srgb, var(--ext-muted) 42%, transparent);
}
.ext-brand__game {
  overflow: hidden;
  color: var(--ext-ink);
  font-size: 0.78rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ext-brand__ver {
  flex-shrink: 0;
  color: var(--ext-muted);
  font-size: 0.68rem;
  line-height: 1.3;
  text-decoration: none;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.ext-brand__ver:hover {
  color: var(--ext-gold);
}
.ext-brand__follow-inline {
  min-width: 0;
  overflow: hidden;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--ext-ink);
  font: inherit;
  font-size: 0.78rem;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
}
.ext-brand__follow-inline:hover {
  color: var(--ext-gold);
}
.ext-brand--compact {
  min-width: 0;
  max-width: none;
  gap: var(--ext-space-2);
}
.ext-brand--compact .ext-brand__emblem {
  width: 1.9rem;
  height: 1.9rem;
}
.ext-brand--compact .ext-brand__name {
  font-size: 1rem;
}
.ext-brand__data {
  width: 100%;
  margin-top: var(--ext-space-2);
  padding-top: 0;
  border-top: 0;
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
.ext-brand__old {
  color: var(--ext-verdict-caution);
}
.ext-brand__new {
  font-weight: 600;
  color: var(--ext-gold);
}
.ext-brand__name,
.ext-brand span {
  display: block;
}
.ext-brand__name {
  color: var(--ext-gold);
  font: normal 1.3rem / 1 var(--ext-font-display);
  letter-spacing: 0.06em;
}
</style>
