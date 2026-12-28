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
        @click="choose(tab.wmId)"
      >
        <img v-if="tab.image" :src="tab.image" alt="" />
        <ExtIcon v-else-if="tab.icon" :name="tab.icon" />
        <span>{{ tab.name }}</span>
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

    <div v-if="overflowTabs.length" class="ext-dtabs__overflow">
      <button
        type="button"
        class="ext-dtabs__more"
        :aria-expanded="menuOpen"
        :title="t('dock.more_tabs', [overflowTabs.length])"
        :aria-label="t('dock.more_tabs', [overflowTabs.length])"
        @click.stop="menuOpen = !menuOpen"
      >
        {{ t("dock.more_tabs", [overflowTabs.length]) }}
        <ExtIcon name="chevron-down" class="ext-chevron" />
      </button>
      <ul v-if="menuOpen" class="ext-dtabs__menu ext-appear" role="menu">
        <li
          v-for="tab in overflowTabs"
          :key="tab.wmId"
          class="ext-dtabs__menu-row"
        >
          <button
            type="button"
            role="menuitem"
            class="ext-dtabs__menu-pick"
            @click="choose(tab.wmId)"
          >
            <img v-if="tab.image" :src="tab.image" alt="" />
            <ExtIcon v-else-if="tab.icon" :name="tab.icon" />
            <span>{{ tab.name }}</span>
          </button>
          <button
            type="button"
            class="ext-dtabs__menu-close"
            :title="t('dock.close', [tab.name])"
            :aria-label="t('dock.close', [tab.name])"
            @click.stop="emit('close', tab.wmId)"
          >
            <ExtIcon name="close" />
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { ExtIcon } from "../components";
import { useDialog } from "../composables/use-dialog";
import { useLeaveOverlay } from "../composables/use-leave-overlay";
import { useExtI18n } from "../i18n";
import type { IconName } from "../icons/icons";
import { activeDockId } from "./dock-store";

interface DockTabItem {
  wmId: number;
  type: string;
  name: string;
  icon?: IconName;
  image?: string;
}

/**
 * Faixa enxuta de abas abertas (máx. 6 visíveis com nomes completos e posições estáveis);
 * o restante entra no botão clicável "Mais N" em vez de repetir todos os ícones do menu.
 */
const props = defineProps<{ tabs: ReadonlyArray<DockTabItem> }>();
const emit = defineEmits<{
  (e: "move", event: MouseEvent): void;
  (e: "close", wmId: number): void;
}>();
const { t } = useExtI18n();

const MAX_VISIBLE = 6;
const root = ref<HTMLElement | null>(null);
const menuOpen = ref(false);
const widthPx = ref(1200);

const maxVisible = computed(() => {
  if (widthPx.value < 680) return 3;
  if (widthPx.value < 960) return 4;
  return MAX_VISIBLE;
});

/** Ordem estável de uso recente para decidir quais abas aparecem na barra sem ficar pulando. */
const mruIds = ref<number[]>([]);
watch(
  activeDockId,
  (id) => {
    if (id == null) return;
    mruIds.value = [id, ...mruIds.value.filter((x) => x !== id)];
  },
  { immediate: true },
);

const visibleIdSet = computed(() => {
  const cap = maxVisible.value;
  if (props.tabs.length <= cap) return new Set(props.tabs.map((t) => t.wmId));
  const ids = new Set<number>();
  if (
    activeDockId.value != null &&
    props.tabs.some((t) => t.wmId === activeDockId.value)
  ) {
    ids.add(activeDockId.value);
  }
  for (const id of mruIds.value) {
    if (ids.size >= cap) break;
    if (props.tabs.some((t) => t.wmId === id)) ids.add(id);
  }
  for (const tab of props.tabs) {
    if (ids.size >= cap) break;
    ids.add(tab.wmId);
  }
  return ids;
});

// Mantém a ordem relativa original das abas visíveis para não deslocar vizinhas à toa.
const visibleTabs = computed(() =>
  props.tabs.filter((tab) => visibleIdSet.value.has(tab.wmId)),
);
const overflowTabs = computed(() =>
  props.tabs.filter((tab) => !visibleIdSet.value.has(tab.wmId)),
);

function choose(wmId: number) {
  menuOpen.value = false;
  activeDockId.value = wmId;
}

function onDocClick(e: MouseEvent) {
  if (!menuOpen.value) return;
  if (root.value && !root.value.contains(e.target as Node)) {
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
  if (!entry?.contentRect.width) return;
  if (rafId) cancelAnimationFrame(rafId);
  const w = Math.round(entry.contentRect.width);
  rafId = requestAnimationFrame(() => {
    rafId = 0;
    if (widthPx.value !== w) widthPx.value = w;
  });
});

onMounted(() => {
  if (root.value) observer.observe(root.value);
  document.addEventListener("click", onDocClick);
});
onBeforeUnmount(() => {
  if (rafId) cancelAnimationFrame(rafId);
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
  gap: var(--ext-space-1);
  min-width: 0;
  padding: 0.3125rem 0.25rem 0.3125rem var(--ext-space-2);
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
.ext-dtabs__close {
  display: grid;
  flex: none;
  place-items: center;
  width: 1.25rem;
  height: 1.25rem;
  margin-right: 0.2rem;
  border-radius: var(--ext-radius);
  color: var(--ext-muted);
  font-size: 0.7rem;
}
.ext-dtabs__close:hover {
  color: var(--ext-verdict-skip);
}
.ext-dtabs__overflow {
  position: relative;
  flex: none;
  margin-bottom: -1px;
  margin-left: var(--ext-space-1);
}
.ext-dtabs__more {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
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
  border-color: var(--ext-bronze);
  background: var(--ext-panel-raised);
  color: var(--ext-gold);
}
.ext-dtabs__menu {
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  z-index: 50;
  display: grid;
  min-width: 15rem;
  max-height: 22rem;
  overflow-y: auto;
  margin: 0;
  padding: var(--ext-space-1);
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
  background: var(--ext-panel);
  box-shadow: 0 10px 24px rgb(0 0 0 / 0.75);
  list-style: none;
}
.ext-dtabs__menu-row {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
  border-radius: var(--ext-radius);
}
.ext-dtabs__menu-row:hover {
  background: var(--ext-hover);
}
.ext-dtabs__menu-pick {
  display: flex;
  flex: 1;
  align-items: center;
  gap: var(--ext-space-2);
  min-width: 0;
  padding: var(--ext-space-1) var(--ext-space-2);
  color: var(--ext-ink);
  font-size: var(--ext-text-sm);
  text-align: left;
}
.ext-dtabs__menu-pick > img {
  flex: none;
  width: 1.25rem;
  height: 1.25rem;
  object-fit: contain;
}
.ext-dtabs__menu-pick > span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ext-dtabs__menu-close {
  display: grid;
  flex: none;
  place-items: center;
  width: 1.5rem;
  height: 1.5rem;
  color: var(--ext-muted);
  font-size: 0.7rem;
}
.ext-dtabs__menu-close:hover {
  color: var(--ext-verdict-skip);
}
</style>
