<template>
  <aside
    v-show="visible"
    ref="root"
    class="ext-theme ext-side-panel"
    :class="`ext-side-panel--${side}`"
    :style="panelStyle"
  >
    <AppWindowFrame class="ext-side-panel__frame">
      <div class="ext-side-panel__inner">
        <SideSwitcher />

        <SidePanelHead v-if="activeWidget" :widget="activeWidget" />
        <div ref="body" class="ext-side__body" />
      </div>
    </AppWindowFrame>
  </aside>
</template>

<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import type {
  Widget,
  WidgetManager,
  WidgetMenu,
} from "../../adapters/ee2/overlay";
import { edgePadding } from "../../adapters/ee2-config/addon-settings";
import {
  occupiedTop,
  zoneBottom,
  zoneTop,
} from "../../core/layout/overlay-zones";
import { AppWindowFrame } from "../components";
import { useOverlayZones } from "../layouts/overlay-zones-context";
import { MENU_SELECTOR } from "./beside-menu";
import {
  activeDockId,
  dockTabWidth,
  overlayOpenedByHotkey,
  stripBox,
} from "./dock-store";
import SidePanelHead from "./SidePanelHead.vue";
import SideSwitcher from "./SideSwitcher.vue";
import {
  activeSideId,
  deciderHeight,
  isWidgetSided,
  sideCollapsed,
  sideColumnWidth,
  sideEditingId,
  sidePanel,
  sidePinned,
} from "./side-store";

/** Coluna vertical oposta ao ExtDock que exibe o widget de apoio focado e seus seletores no topo. */
const wm = inject<WidgetManager>("wm")!;
const { spec, layout, zonesAllowed } = useOverlayZones();

const side = computed(() =>
  layout.value.dockSide === "left" ? "right" : "left",
);

const sideWidgets = computed(() => {
  if (!layout.value.dock) {
    return [];
  }

  return wm.widgets.value.filter(
    (widget) => widget.wmWants === "show" && isWidgetSided(widget),
  );
});
const activeWidget = computed(() =>
  sideWidgets.value.find((widget) => widget.wmId === activeSideId.value),
);

const visible = computed(
  () =>
    zonesAllowed.value && sideWidgets.value.length > 0 && !sideCollapsed.value,
);

/** Auto-recolhe a coluna lateral quando está vazia e o usuário não fixou. */
function isSideWidgetEmpty(widget: Widget | undefined): boolean {
  if (!widget) {
    return true;
  }

  if (widget.wmType === "item-search") {
    const search = widget as Widget & {
      ocrGemsKey?: unknown;
      items?: unknown[];
    };
    return Array.isArray(search.items) && search.items.length === 0;
  }

  if (widget.wmType === "stash-search") {
    const search = widget as Widget & { entries?: unknown[] };
    return Array.isArray(search.entries) && search.entries.length === 0;
  }

  return false;
}

let autoCollapsedOnce = false;
watch(
  () => [overlayOpenedByHotkey.value, sideWidgets.value.length] as const,
  ([open, count]) => {
    if (!open || !count || autoCollapsedOnce || sidePinned.value) {
      return;
    }

    autoCollapsedOnce = true;
    const current =
      sideWidgets.value.find((widget) => widget.wmId === activeSideId.value) ??
      sideWidgets.value[0];

    if (isSideWidgetEmpty(current)) {
      sideCollapsed.value = true;
    }
  },
  { immediate: true },
);

// Widget recém-aberto vira o ativo; fechando o ativo, passa para o último que sobrou.
watch(
  () => sideWidgets.value.map((widget) => widget.wmId),
  (ids, previous = []) => {
    const opened = ids.find((id) => !previous.includes(id));

    if (opened != null) {
      activeSideId.value = opened;
      sideCollapsed.value = false;
    } else if (
      activeSideId.value == null ||
      !ids.includes(activeSideId.value)
    ) {
      activeSideId.value = ids.length ? ids[ids.length - 1] : null;
      sideEditingId.value = null;
    }
  },
  { immediate: true },
);

// Em notebooks estreitos (<= 1400px), abas de tabela larga recolhem a coluna lateral sozinhas.
watch(activeDockId, (id) => {
  if (!spec.value.narrowWidth || id == null) {
    return;
  }

  const tab = wm.widgets.value.find((widget) => widget.wmId === id);

  if (tab && dockTabWidth(tab.wmType) >= 60) {
    sideCollapsed.value = true;
  }
});

const body = ref<HTMLElement | null>(null);
const root = ref<HTMLElement | null>(null);
const menuBottom = ref(0);

let sideRaf = 0;
const menuObserver = new ResizeObserver(() => scheduleMeasure());
let observedMenu: Element | null = null;

function scheduleMeasure() {
  if (sideRaf) {
    cancelAnimationFrame(sideRaf);
  }

  sideRaf = requestAnimationFrame(() => {
    sideRaf = 0;
    measureMenu();
    publishWidth();
  });
}

function measureMenu() {
  const menu = document.querySelector(MENU_SELECTOR);

  if (menu !== observedMenu) {
    if (observedMenu) {
      menuObserver.unobserve(observedMenu);
    }

    if (menu) {
      menuObserver.observe(menu);
    }

    observedMenu = menu;
  }

  if (!menu || !visible.value) {
    if (menuBottom.value !== 0) {
      menuBottom.value = 0;
    }

    return;
  }

  const next = occupiedTop(
    [menu.getBoundingClientRect(), stripBox.value],
    window.innerHeight,
  );

  if (menuBottom.value !== next) {
    menuBottom.value = next;
  }
}

function publishWidth() {
  if (!visible.value || !root.value) {
    if (sideColumnWidth.value !== 0) {
      sideColumnWidth.value = 0;
    }

    return;
  }

  const width = Math.round(root.value.getBoundingClientRect().width);
  const next = width > 0 ? width : spec.value.sideWidth;

  if (sideColumnWidth.value !== next) {
    sideColumnWidth.value = next;
  }
}

const panelStyle = computed(() => {
  const edge = edgePadding();
  return {
    [side.value]: `${edge}px`,
    top: `${zoneTop(menuBottom.value, edge)}px`,
    bottom: `${zoneBottom(deciderHeight.value, edge)}px`,
    width: `${spec.value.sideWidth}px`,
  };
});

onMounted(() => {
  sidePanel.value = body.value;
  window.addEventListener("resize", measureMenu);
  window.addEventListener("resize", publishWidth);

  if (root.value) {
    menuObserver.observe(root.value);
  }

  nextTick(() => {
    measureMenu();
    publishWidth();
  }).catch(() => undefined);
});

onBeforeUnmount(() => {
  if (sideRaf) {
    cancelAnimationFrame(sideRaf);
  }

  sidePanel.value = null;
  sideColumnWidth.value = 0;
  window.removeEventListener("resize", measureMenu);
  window.removeEventListener("resize", publishWidth);
  menuObserver.disconnect();
});

watch(
  () => [
    visible.value,
    layout.value.dockSide,
    spec.value.sideWidth,
    deciderHeight.value,
    edgePadding(),
    stripBox.value,
    (
      wm.widgets.value.find((widget) => widget.wmType === "menu") as
        WidgetMenu | undefined
    )?.anchor,
  ],
  () =>
    nextTick(() => {
      measureMenu();
      publishWidth();
    }).catch(() => undefined),
  { deep: true },
);
</script>

<style scoped>
.ext-side-panel {
  position: absolute;
  z-index: 1;
  display: flex;
}
.ext-side-panel__frame {
  display: flex;
  width: 100%;
  height: 100%;
}
.ext-side-panel__inner {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-height: 0;
  background: var(--ext-panel-surface);
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
}
.ext-side__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
}
</style>

<style>
.ext-side__body .ext-sided,
.ext-side__body .ext-frame--docked {
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  min-width: 0;
  width: 100%;
}
.ext-side__body .ext-sided .ext-frame--docked > * {
  box-sizing: border-box;
  flex: 0 0 auto;
  align-content: start;
  width: 100% !important;
  max-width: none !important;
  max-height: none !important;
  overflow: visible !important;
  border: none !important;
  border-radius: 0 !important;
  box-shadow: none !important;
}
.ext-side__body .ext-float > header:has(> h2:only-child),
.ext-side__body .ext-banner {
  display: none;
}
</style>
