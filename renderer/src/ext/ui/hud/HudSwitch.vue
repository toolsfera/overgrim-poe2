<template>
  <div
    v-if="visible"
    ref="root"
    class="ext-theme ext-hud"
    :style="{
      left: `${left}px`,
      bottom: `${edgePadding() + (movingHud && deciderHeight ? deciderHeight + 8 : 0)}px`,
    }"
  >
    <AppItemSlot
      button
      class="ext-hud__button"
      :image="skinIconUrl(activeSkinId, 'hud-switch')"
      :active="onlyFixed"
      :label="t(onlyFixed ? 'hud.back' : 'hud.only_fixed')"
      @click="onlyFixed = !onlyFixed"
    />
    <AppItemSlot
      button
      class="ext-hud__button"
      :image="skinIconUrl(activeSkinId, 'hud-move')"
      :active="movingHud"
      :label="t(movingHud ? 'hud.move_done' : 'hud.move')"
      @click="movingHud = !movingHud"
    />
    <div v-if="movingHud" class="ext-hud__bar" role="status">
      <span>{{ t("hud.move_how") }}</span>
      <AppButton icon="undo" :label="t('hud.move_undo')" @click="undo" />
      <AppButton
        icon="check"
        variant="primary"
        :label="t('hud.move_done')"
        @click="movingHud = false"
      />
    </div>
    <!-- Sem as janelas à vista, deixa claro que estamos ajustando a visão Em jogo (HUD). -->
    <div v-else-if="onlyFixed" class="ext-hud__bar" role="status">
      <strong class="ext-hud__badge">{{ t("hud.mode_ingame") }}</strong>
      <span>{{ anyFixed ? t("hud.mode_ingame_hint") : t("hud.empty") }}</span>
      <AppButton
        small
        variant="primary"
        :label="t('hud.back')"
        @click="onlyFixed = false"
      />
    </div>
  </div>
  <div
    v-if="visible && (movingHud || onlyFixed)"
    class="ext-hud-grid"
    aria-hidden="true"
  />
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
import type { Anchor, Widget, WidgetManager } from "../../adapters/ee2/overlay";
import { AppConfig } from "../../adapters/ee2/config";
import {
  edgePadding,
  getAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import { skinIconUrl } from "../../core/skins/skins";
import { AppButton, AppItemSlot } from "../components";
import { useDialog } from "../composables/use-dialog";
import { useLeaveOverlay } from "../composables/use-leave-overlay";
import { overlayOpenedByHotkey } from "../dock/dock-store";
import { deciderHeight } from "../dock/side-store";
import { useExtI18n } from "../i18n";
import { xpEditing } from "../leveling/xp-edit-store";
import { activeSkinId } from "../theme/use-skin";
import { hudLeft, movingHud, onlyFixed, staysInGame } from "./hud-mode";
import { usePlacesUndo } from "./places-undo";

/** No canto de baixo, à esquerda: troca entre as janelas e só o que fica fixo no jogo. */
const wm = inject<WidgetManager>("wm")!;
const { t } = useExtI18n();
useLeaveOverlay(() => {
  onlyFixed.value = false;
  movingHud.value = false;
});
// Esc e a tecla do overlay saem só do modo de mover; as janelas continuam abertas.
useDialog(
  () => movingHud.value,
  () => (movingHud.value = false),
);
const { undo } = usePlacesUndo();

const visible = computed(
  () =>
    !getAddonSettings(AppConfig()).layout.dock &&
    wm.active.value &&
    overlayOpenedByHotkey.value &&
    !xpEditing.value &&
    !wm.widgets.value.some(
      (widget) => widget.wmZorder === "exclusive" && widget.wmWants === "show",
    ),
);
const anyFixed = computed(() => wm.widgets.value.some(staysInGame));

const root = ref<HTMLElement | null>(null);
const left = ref(0);
/** O painel de abas chega até a borda de baixo: onde ele cobriria o botão, termina antes. */
const ROOM = "data-ext-hud-room";
const rectOf = (el: Element) => el.getBoundingClientRect();
let placeRaf = 0;

function placeNow() {
  const own = root.value && rectOf(root.value);

  if (!own) {
    if (document.documentElement.hasAttribute(ROOM)) {
      document.documentElement.removeAttribute(ROOM);
    }

    return;
  }

  const widgets = [...document.querySelectorAll("[data-wm-widget]")]
    .filter((el) => getComputedStyle(el).visibility !== "hidden")
    .map(rectOf)
    .filter((rect) => rect.width && rect.height);

  // No modo de mover ele não sai de baixo do mouse.
  if (!movingHud.value) {
    const nextLeft = hudLeft(own, wm.size.value, edgePadding(), widgets);

    if (left.value !== nextLeft) {
      left.value = nextLeft;
    }
  }

  const dock = document.querySelector(".ext-dock:not(.ext-dock--free)");
  const box = dock && rectOf(dock);
  const needsRoom =
    !!box?.width && box.left < left.value + own.width && box.right > left.value;

  if (document.documentElement.hasAttribute(ROOM) !== needsRoom) {
    document.documentElement.toggleAttribute(ROOM, needsRoom);
  }

  const nextH = `${Math.ceil(own.height)}px`;

  if (
    document.documentElement.style.getPropertyValue("--ext-hud-height") !==
    nextH
  ) {
    document.documentElement.style.setProperty("--ext-hud-height", nextH);
  }
}

function place() {
  if (placeRaf) {
    cancelAnimationFrame(placeRaf);
  }

  placeRaf = requestAnimationFrame(() => {
    placeRaf = 0;
    placeNow();
  });
}

const observer = new ResizeObserver(place);

function watchSizes() {
  observer.disconnect();

  if (root.value) {
    observer.observe(root.value);
  }

  for (const el of document.querySelectorAll("[data-wm-widget], .ext-dock")) {
    observer.observe(el);
  }

  place();
}

onMounted(watchSizes);
onBeforeUnmount(() => {
  if (placeRaf) {
    cancelAnimationFrame(placeRaf);
  }

  observer.disconnect();
  document.documentElement.removeAttribute(ROOM);
});
watch(
  () => [
    visible.value,
    onlyFixed.value,
    movingHud.value,
    wm.size.value,
    edgePadding(),
    wm.widgets.value.map((widget) => [
      widget.wmWants,
      Object.values(
        (widget as Widget & { anchor?: Anchor }).anchor ?? {},
      ).join(),
    ]),
  ],
  () => nextTick(watchSizes).catch(() => undefined),
  { deep: true },
);
</script>

<style scoped>
.ext-hud {
  position: absolute;
  z-index: 901;
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
}
/* Sobre o jogo, o encaixe comum some: borda dourada e fundo cheio. */
.ext-hud .ext-hud__button {
  border-color: var(--ext-gold);
  background-color: var(--ext-panel);
  box-shadow: var(--ext-shadow);
}
.ext-hud .ext-hud__button:hover {
  background: var(--ext-panel-raised);
}
.ext-hud__bar {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  padding: var(--ext-space-1) var(--ext-space-2) var(--ext-space-1)
    var(--ext-space-3);
  border: 1px solid var(--ext-gold);
  border-radius: var(--ext-radius);
  background: var(--ext-panel);
  box-shadow: var(--ext-shadow);
}
.ext-hud-grid {
  position: absolute;
  inset: 0;
  /* Por cima do fundo do overlay e por baixo de tudo que se move. */
  z-index: -2;
  background-image:
    linear-gradient(var(--ext-gold) 0 0), linear-gradient(var(--ext-gold) 0 0),
    linear-gradient(to right, var(--ext-gold) 1px, transparent 1px),
    linear-gradient(var(--ext-gold) 1px, transparent 1px);
  background-position: center;
  background-repeat: no-repeat, no-repeat, repeat, repeat;
  background-size:
    2px 100%,
    100% 2px,
    64px 64px,
    64px 64px;
  opacity: 0.16;
  pointer-events: none;
}
.ext-hud__badge {
  padding: 0 var(--ext-space-2);
  border: 1px solid var(--ext-edge-on);
  border-radius: var(--ext-radius);
  color: var(--ext-gold);
  font-family: var(--ext-font-display);
  font-weight: normal;
  white-space: nowrap;
}
.ext-hud p {
  margin: 0;
  padding: var(--ext-pad-chip);
  border-radius: var(--ext-radius);
  background: var(--ext-panel);
}
</style>

<style>
[data-ext-hud-room] .ext-dock:not(.ext-dock--free) {
  margin-bottom: calc(var(--ext-hud-height) + var(--ext-space-1));
}
</style>
