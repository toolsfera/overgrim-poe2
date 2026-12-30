<template>
  <div
    ref="root"
    class="ext-dtabs"
    role="tablist"
    :title="t('dock.move')"
    @mousedown="emit('move', $event)"
  >
    <div
      v-for="tab in visibleTabs"
      :key="tab.wmId"
      class="ext-dtabs__tab"
      :data-on="tab.wmId === activeDockId || undefined"
    >
      <button
        type="button"
        role="tab"
        class="ext-dtabs__main"
        :aria-selected="tab.wmId === activeDockId"
        :aria-label="tab.name"
        :title="tab.name"
        @click="activeDockId = tab.wmId"
      >
        <img v-if="tab.image" :src="tab.image" alt="" />
        <AppIcon v-else-if="tab.icon" :name="tab.icon" />
        <span>{{ tab.name }}</span>
      </button>
      <button
        type="button"
        class="ext-dtabs__close"
        :title="t('dock.close', [tab.name])"
        :aria-label="t('dock.close', [tab.name])"
        @click="emit('close', tab.wmId)"
      >
        <AppIcon name="close" />
      </button>
    </div>

    <button
      v-if="tabs.length > visibleTabs.length"
      type="button"
      class="ext-dtabs__more"
      :aria-expanded="menuOpen"
      :title="menuOpen ? undefined : t('dock.all_tabs')"
      @click.stop="menuOpen = !menuOpen"
    >
      {{ t("dock.more_tabs", [tabs.length - visibleTabs.length]) }}
      <AppIcon name="chevron-down" class="ext-chevron" />
    </button>

    <!-- Todas as janelas, abertas ou não, sempre no mesmo lugar. O título vazio tira daqui a dica de arrastar das abas. -->
    <section
      v-if="menuOpen"
      class="ext-dtabs__all ext-appear"
      :aria-label="t('dock.all_tabs')"
      title=""
      @mousedown.stop
    >
      <header>
        <h2>{{ t("dock.all_tabs") }}</h2>
        <AppButton
          icon-only
          variant="ghost"
          icon="close"
          :label="t('toast.close')"
          @click="menuOpen = false"
        />
      </header>
      <div class="ext-dtabs__groups">
        <section v-for="group in groups" :key="group.category">
          <h3>{{ t(`widget_menu.categories.${group.category}`) }}</h3>
          <div
            v-for="tab in group.items"
            :key="tab.wmId"
            class="ext-dtabs__row"
            :data-on="tab.wmId === activeDockId || undefined"
            :data-closed="isClosed(tab) || undefined"
          >
            <button
              type="button"
              class="ext-dtabs__pick"
              :aria-current="tab.wmId === activeDockId || undefined"
              :title="isClosed(tab) ? t('dock.open', [tab.name]) : undefined"
              @click="pick(tab)"
            >
              <img v-if="tab.image" :src="tab.image" alt="" />
              <AppIcon v-else-if="tab.icon" :name="tab.icon" />
              <span>{{ tab.name }}</span>
            </button>
            <button
              v-if="!isClosed(tab)"
              type="button"
              class="ext-dtabs__drop"
              :title="t('dock.close', [tab.name])"
              :aria-label="t('dock.close', [tab.name])"
              @click="emit('close', tab.wmId)"
            >
              <AppIcon name="close" />
            </button>
          </div>
        </section>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { AppButton, AppIcon } from "../components";
import { useDialog } from "../composables/use-dialog";
import { useLeaveOverlay } from "../composables/use-leave-overlay";
import { useExtI18n } from "../i18n";
import type { IconName } from "../icons/icons";
import { activeDockId } from "./dock-store";
import { placeTabs } from "./tab-slots";
import { groupByCategory } from "./widget-categories";

interface DockTabItem {
  wmId: number;
  type: string;
  name: string;
  icon?: IconName;
  image?: string;
}

/**
 * As abas abertas que cabem, cada uma sempre no seu lugar. "Mais N" abre a lista de todas as janelas, por
 * assunto e na ordem do menu; as fechadas ficam apagadas e abrem no clique.
 */
const props = defineProps<{
  tabs: ReadonlyArray<DockTabItem>;
  /** Todas as janelas do painel, na ordem do menu. */
  all: ReadonlyArray<DockTabItem>;
}>();
const emit = defineEmits<{
  (eventName: "move", event: MouseEvent): void;
  (event: "close" | "open", wmId: number): void;
}>();
const { t } = useExtI18n();

const MAX_VISIBLE = 6;
const root = ref<HTMLElement | null>(null);
const menuOpen = ref(false);
const widthPx = ref(1200);

const maxVisible = computed(() => {
  if (widthPx.value < 680) {
    return 3;
  }

  if (widthPx.value < 960) {
    return 4;
  }

  return MAX_VISIBLE;
});

/** Quem está em cada lugar da faixa. Só troca quem precisa: as vizinhas não andam. */
const slots = ref<number[]>([]);
watch(
  () =>
    [
      props.tabs.map((tab) => tab.wmId),
      activeDockId.value,
      maxVisible.value,
    ] as const,
  ([ids, active, cap]) =>
    (slots.value = placeTabs(slots.value, ids, active, cap)),
  { immediate: true },
);
const visibleTabs = computed(() =>
  slots.value.flatMap((id) => props.tabs.find((tab) => tab.wmId === id) ?? []),
);
const groups = computed(() => groupByCategory(props.all, (tab) => tab.type));
const isClosed = ({ wmId }: DockTabItem) =>
  !props.tabs.some((tab) => tab.wmId === wmId);

function pick(tab: DockTabItem) {
  if (isClosed(tab)) {
    emit("open", tab.wmId);
  }

  activeDockId.value = tab.wmId;
  menuOpen.value = false;
}

function onDocClick(event: MouseEvent) {
  if (!menuOpen.value) {
    return;
  }

  if (root.value && !root.value.contains(event.target as Node)) {
    menuOpen.value = false;
  }
}

useLeaveOverlay(() => (menuOpen.value = false));
useDialog(
  () => menuOpen.value,
  () => (menuOpen.value = false),
);

let rafId = 0;
const observer = new ResizeObserver(([entry]) => {
  if (!entry?.contentRect.width) {
    return;
  }

  if (rafId) {
    cancelAnimationFrame(rafId);
  }

  const width = Math.round(entry.contentRect.width);
  rafId = requestAnimationFrame(() => {
    rafId = 0;

    if (widthPx.value !== width) {
      widthPx.value = width;
    }
  });
});

onMounted(() => {
  if (root.value) {
    observer.observe(root.value);
  }

  document.addEventListener("click", onDocClick);
});
onBeforeUnmount(() => {
  if (rafId) {
    cancelAnimationFrame(rafId);
  }

  observer.disconnect();
  document.removeEventListener("click", onDocClick);
});
</script>

<style scoped>
.ext-dtabs {
  position: relative;
  z-index: 7;
  display: flex;
  flex: 1;
  align-items: flex-end;
  gap: var(--ext-space-1);
  min-width: 0;
}
.ext-dtabs__tab {
  position: relative;
  display: flex;
  align-items: center;
  box-sizing: border-box;
  height: var(--ext-nav);
  min-width: 0;
  max-width: 14rem;
  --tab-overlap: -1px;
  margin-bottom: var(--tab-overlap);
  border: 1px solid var(--ext-line);
  border-bottom: none;
  border-radius: var(--ext-radius) var(--ext-radius) 0 0;
  background: var(--ext-bg);
  color: var(--ext-muted);
}
.ext-dtabs__tab[data-on] {
  border-color: var(--ext-edge-on);
  background: var(--ext-panel);
  color: var(--ext-gold);
}
.ext-dtabs__main {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
  min-width: 0;
  height: 100%;
  padding: 0 0 0 var(--ext-space-2);
  font-family: var(--ext-font-display);
  font-size: 0.875rem;
}
.ext-dtabs__tab:not([data-on]) .ext-dtabs__main:hover {
  color: var(--ext-ink);
}
.ext-dtabs__main > .ext-icon {
  font-size: 1rem;
}
.ext-dtabs__main > img {
  flex: none;
  width: 1.5rem;
  height: 1.5rem;
  object-fit: contain;
}
.ext-dtabs__tab:not([data-on]) .ext-dtabs__main > img {
  opacity: 0.85;
}
.ext-dtabs__main > span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
/* A ponta inteira da aba fecha, não só o desenho do X. */
.ext-dtabs__close {
  display: grid;
  flex: none;
  place-items: center;
  width: 1.75rem;
  height: 100%;
  border-radius: var(--ext-radius);
  color: var(--ext-muted);
  font-size: 0.7rem;
}
.ext-dtabs__close:hover {
  color: var(--ext-verdict-skip);
}
.ext-dtabs__more {
  box-sizing: border-box;
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: var(--ext-space-1);
  --tab-overlap: -1px;
  margin-bottom: var(--tab-overlap);
  margin-left: var(--ext-space-1);
  height: var(--ext-nav);
  padding: 0 var(--ext-space-3);
  border: 1px solid var(--ext-line);
  border-bottom: none;
  border-radius: var(--ext-radius) var(--ext-radius) 0 0;
  background: var(--ext-bg);
  color: var(--ext-muted);
  font-family: var(--ext-font-display);
  font-size: 0.8125rem;
  white-space: nowrap;
  cursor: pointer;
}
.ext-dtabs__more:hover,
.ext-dtabs__more[aria-expanded="true"] {
  border-color: var(--ext-edge-on);
  background: var(--ext-panel-raised);
  color: var(--ext-gold);
}
/* Em cima da janela, da largura das abas. */
.ext-dtabs__all {
  position: absolute;
  top: calc(100% + var(--ext-space-2));
  right: 0;
  left: 0;
  z-index: 50;
  box-sizing: border-box;
  max-height: 72vh;
  padding: var(--ext-space-4) var(--ext-space-5) var(--ext-space-5);
  overflow-y: auto;
  border: 1px solid var(--ext-edge);
  border-radius: var(--ext-radius);
  background: var(--ext-panel);
  box-shadow: var(--ext-scrim);
  cursor: default;
}
.ext-dtabs__all > header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-3);
  margin-bottom: var(--ext-space-3);
}
.ext-dtabs__all :is(h2, h3) {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-title) var(--ext-font-display);
}
.ext-dtabs__all h3 {
  margin-bottom: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: var(--ext-text-lg);
}
/* Em colunas de altura parecida: um assunto curto deixa o próximo embaixo dele. */
.ext-dtabs__groups {
  columns: 15rem;
  column-gap: var(--ext-space-5);
}
.ext-dtabs__groups > section {
  display: grid;
  gap: var(--ext-space-2);
  padding-bottom: var(--ext-space-4);
  break-inside: avoid;
}
.ext-dtabs__row {
  display: flex;
  align-items: center;
  border: 1px solid transparent;
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
.ext-dtabs__row:hover {
  border-color: var(--ext-edge-on);
}
.ext-dtabs__row[data-closed]:not(:hover, :focus-within) > .ext-dtabs__pick {
  opacity: var(--ext-dim);
}
.ext-dtabs__row[data-on] {
  border-color: var(--ext-gold);
  background: var(--ext-selected);
}
.ext-dtabs__pick {
  display: flex;
  flex: 1;
  align-items: center;
  gap: var(--ext-space-3);
  min-width: 0;
  padding: var(--ext-space-2) var(--ext-space-3);
  color: var(--ext-ink);
  font-size: var(--ext-text-lg);
  text-align: start;
}
.ext-dtabs__row[data-on] .ext-dtabs__pick {
  color: var(--ext-gold);
}
.ext-dtabs__pick > img {
  flex: none;
  width: 2rem;
  height: 2rem;
  object-fit: contain;
}
.ext-dtabs__drop {
  display: grid;
  flex: none;
  place-items: center;
  align-self: stretch;
  width: 2.5rem;
  color: var(--ext-muted);
  font-size: 0.75rem;
}
.ext-dtabs__drop:hover {
  color: var(--ext-verdict-skip);
}
</style>
