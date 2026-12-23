<template>
  <div
    ref="root"
    class="ext-dtabs"
    :data-wrap="fit.wraps || undefined"
    role="tablist"
    :title="t('dock.move')"
    @mousedown="emit('move', $event)"
    @mouseenter="hover(true)"
    @mouseleave="hover(false)"
    @focusin="hover(true)"
    @focusout="hover(false)"
  >
    <!-- As mesmas categorias do menu; só um respiro separa uma da outra. -->
    <div
      v-for="(group, i) in fit.groups"
      :key="groups[i].category"
      class="ext-dtabs__group"
      role="presentation"
    >
      <!-- As que não couberam abrem embaixo do grupo delas, por cima da janela. -->
      <div
        v-for="part in open && group.rest.length
          ? [group.face, group.rest]
          : [group.face]"
        :key="part === group.rest ? 'rest' : 'face'"
        :class="
          part === group.rest ? 'ext-dtabs__rest ext-appear' : 'ext-dtabs__face'
        "
        role="presentation"
      >
        <div
          v-for="tab in part"
          :key="tab.wmId"
          class="ext-dtabs__tab"
          :data-on="tab.wmId === activeDockId || undefined"
          :data-named="isNamed(tab.wmId) || undefined"
        >
          <button
            type="button"
            role="tab"
            class="ext-dtabs__main"
            :aria-selected="tab.wmId === activeDockId"
            :aria-label="tab.name"
            :title="tab.name"
            @click="choose(tab.wmId)"
          >
            <img v-if="tab.image" :src="tab.image" alt="" />
            <ExtIcon v-else-if="tab.icon" :name="tab.icon" />
            <span v-if="isNamed(tab.wmId) || !(tab.image || tab.icon)">{{
              tab.name
            }}</span>
          </button>
          <button
            type="button"
            class="ext-dtabs__close"
            :title="t('dock.close', [tab.name])"
            :aria-label="t('dock.close', [tab.name])"
            @click="emit('close', tab.wmId)"
          >
            <ExtIcon name="close" />
          </button>
        </div>
        <small
          v-if="part === group.face && group.rest.length && !open"
          class="ext-dtabs__more"
          aria-hidden="true"
          >+{{ group.rest.length }}</small
        >
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { fitTabs } from "../../core/layout/dock-tabs";
import { ExtIcon } from "../components";
import { useExtI18n } from "../i18n";
import type { IconName } from "../icons/icons";
import { activeDockId } from "./dock-store";
import { groupByCategory } from "./widget-categories";

/** As abas do painel, sempre numa linha: o que não cabe abre com o mouse em cima. */
const props = defineProps<{
  tabs: ReadonlyArray<{
    wmId: number;
    type: string;
    name: string;
    icon?: IconName;
    image?: string;
  }>;
}>();
const emit = defineEmits<{
  (e: "move", event: MouseEvent): void;
  (e: "close", wmId: number): void;
}>();
const { t } = useExtI18n();

const root = ref<HTMLElement | null>(null);
const widthRem = ref(0);
const groups = computed(() => groupByCategory(props.tabs, (tab) => tab.type));
const fit = computed(() =>
  fitTabs(
    groups.value.map(({ items }) => items),
    widthRem.value,
    activeDockId.value,
  ),
);
const isNamed = (wmId: number) =>
  fit.value.named === "all" ||
  (fit.value.named === "active" && wmId === activeDockId.value);

/** Só passar o mouse a caminho da janela não abre; sair por um instante não fecha. */
const HOVER_MS = 120;
const open = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;
function hover(on: boolean) {
  clearTimeout(timer);
  timer = setTimeout(() => (open.value = on), HOVER_MS);
}
function choose(wmId: number) {
  clearTimeout(timer);
  open.value = false;
  activeDockId.value = wmId;
}

const observer = new ResizeObserver(([entry]) => {
  // Painel escondido mede zero: vale a última largura.
  if (!entry.contentRect.width) return;
  widthRem.value =
    entry.contentRect.width /
    parseFloat(getComputedStyle(document.documentElement).fontSize);
});
onMounted(() => root.value && observer.observe(root.value));
onBeforeUnmount(() => {
  clearTimeout(timer);
  observer.disconnect();
});
</script>

<style scoped>
/* Acima do cabeçalho preso das tabelas, que as abas abertas cobrem. */
.ext-dtabs {
  position: relative;
  z-index: 7;
  display: flex;
  flex: 1;
  gap: 2px var(--ext-space-3);
  min-width: 0;
}
.ext-dtabs[data-wrap] {
  flex-wrap: wrap;
}
.ext-dtabs__group {
  position: relative;
}
.ext-dtabs__face {
  display: flex;
  gap: 2px;
}
.ext-dtabs__tab {
  position: relative;
  display: flex;
  align-items: center;
  max-width: 16rem;
  margin-bottom: -1px;
  border: 1px solid var(--ext-line);
  border-bottom: none;
  border-radius: var(--ext-radius) var(--ext-radius) 0 0;
  background: var(--ext-bg);
  color: var(--ext-muted);
}
.ext-dtabs__tab[data-on] {
  border-color: var(--ext-bronze);
  background: var(--ext-panel);
  color: var(--ext-gold);
}
.ext-dtabs__main {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  min-width: 0;
  padding: 0.3125rem var(--ext-space-2);
  font-family: var(--ext-font-display);
  font-size: 0.9375rem;
}
.ext-dtabs__tab[data-named] .ext-dtabs__main {
  padding-right: 0.25rem;
}
.ext-dtabs__tab:not([data-on]) .ext-dtabs__main:hover {
  color: var(--ext-ink);
}
.ext-dtabs__main > .ext-icon {
  font-size: 1.25rem;
}
.ext-dtabs__main > img {
  flex: none;
  /* O mesmo tamanho da arte nos encaixes do menu. */
  width: 2.125rem;
  height: 2.125rem;
  filter: drop-shadow(0 1px 1px rgb(0 0 0 / 0.8));
}
.ext-dtabs__tab:not([data-on]) .ext-dtabs__main > img {
  opacity: 0.85;
}
.ext-dtabs__main > span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ext-dtabs__close {
  display: grid;
  place-items: center;
  width: 1.5rem;
  height: 1.5rem;
  margin-right: 0.125rem;
  border-radius: var(--ext-radius);
  color: var(--ext-muted);
  font-size: 0.75rem;
}
.ext-dtabs__close:hover {
  color: var(--ext-verdict-skip);
}
/* No ícone, o fechar aparece no canto ao passar o mouse. */
.ext-dtabs__tab:not([data-named]) .ext-dtabs__close {
  position: absolute;
  top: -0.375rem;
  right: -0.375rem;
  z-index: 1;
  width: 1.125rem;
  height: 1.125rem;
  margin: 0;
  border: 1px solid var(--ext-field-line);
  border-radius: 50%;
  background: var(--ext-panel);
  font-size: 0.625rem;
}
.ext-dtabs__tab:not([data-named], :hover, :focus-within) .ext-dtabs__close {
  opacity: 0;
}
.ext-dtabs__more {
  position: absolute;
  right: 0.1875rem;
  bottom: 0.125rem;
  padding: 0 0.1875rem;
  border-radius: var(--ext-radius);
  background: var(--ext-panel);
  color: var(--ext-gold);
  font-size: var(--ext-text-xs);
  line-height: 1.2;
  pointer-events: none;
}
/* A caixa do grupo cresce para baixo, com a borda mais grossa só embaixo. */
.ext-dtabs__rest {
  position: absolute;
  top: 100%;
  left: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  box-sizing: border-box;
  width: 100%;
  border-bottom: 2px solid var(--ext-bronze);
  border-radius: 0 0 var(--ext-radius) var(--ext-radius);
  background: var(--ext-panel);
  box-shadow: 0 10px 14px rgb(0 0 0 / 0.6);
}
.ext-dtabs__rest .ext-dtabs__tab {
  margin: 0;
  border-bottom: 1px solid var(--ext-line);
  border-radius: 0;
}
</style>
