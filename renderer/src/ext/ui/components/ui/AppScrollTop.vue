<template>
  <Transition name="ext-scrolltop">
    <button
      v-if="corner"
      type="button"
      class="ext-theme ext-scrolltop"
      :style="corner"
      :title="t('controls.scroll_top')"
      :aria-label="t('controls.scroll_top')"
      @click="toTop"
    >
      <AppIcon name="arrow-up" />
    </button>
  </Transition>
</template>

<script setup lang="ts">
import AppIcon from "./AppIcon.vue";
import { onBeforeUnmount, onMounted, shallowRef } from "vue";
import { useExtI18n } from "../../i18n";

/**
 * Volta ao topo da tela que está rolando. Um só para o app inteiro: ele acha a área rolada (a última
 * em que a roda girou ou em que o mouse está) e fica no canto de baixo dela.
 */
const { t } = useExtI18n();

/** Listas pequenas, como sugestões de busca, não precisam. */
const MIN_HEIGHT = 240;
const MIN_SCROLL = 200;
const SIZE = 32;
const GAP = 12;

const corner = shallowRef<{ left: string; top: string }>();
let area: Element | undefined;
const resized = new ResizeObserver(place);

function scrolled(el: Element): boolean {
  return (
    !(el instanceof HTMLTextAreaElement) &&
    el.clientHeight >= MIN_HEIGHT &&
    el.scrollTop > MIN_SCROLL
  );
}

function watchArea(next: Element) {
  if (next === area) {
    return;
  }

  if (area) {
    resized.unobserve(area);
  }

  area = next;
  resized.observe(next);
}

function place() {
  if (!area?.isConnected || !scrolled(area)) {
    corner.value = undefined;
    return;
  }

  const rect = area.getBoundingClientRect();
  // A barra de rolagem fica entre o conteúdo e a borda.
  const right = rect.left + area.clientLeft + area.clientWidth;
  const left = `${Math.round(right - SIZE - GAP)}px`;
  const top = `${Math.round(rect.bottom - SIZE - GAP)}px`;

  if (corner.value?.left !== left || corner.value.top !== top) {
    corner.value = { left, top };
  }
}

function onScroll(event: Event) {
  if (
    !(event.target instanceof Element) ||
    event.target.clientHeight < MIN_HEIGHT
  ) {
    return;
  }

  watchArea(event.target);
  place();
}

let moveRaf = 0;
let lastMoveTarget: EventTarget | null = null;

/** Com duas telas roladas, vale a que está sob o mouse; também acompanha uma janela arrastada. */
function onMove(event: PointerEvent) {
  if (event.target === lastMoveTarget) {
    return;
  }

  lastMoveTarget = event.target;

  if (moveRaf) {
    cancelAnimationFrame(moveRaf);
  }

  const target = event.target;
  moveRaf = requestAnimationFrame(() => {
    moveRaf = 0;
    let el = target instanceof Element ? target : null;

    while (el && !scrolled(el)) {
      el = el.parentElement;
    }

    if (el) {
      watchArea(el);
    }

    place();
  });
}

function toTop() {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  area?.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
}

const passive = { capture: true, passive: true };
onMounted(() => {
  window.addEventListener("scroll", onScroll, passive);
  window.addEventListener("pointermove", onMove, passive);
});
onBeforeUnmount(() => {
  if (moveRaf) {
    cancelAnimationFrame(moveRaf);
  }

  window.removeEventListener("scroll", onScroll, passive);
  window.removeEventListener("pointermove", onMove, passive);
  resized.disconnect();
});
</script>

<style scoped>
.ext-scrolltop {
  position: fixed;
  z-index: 1000;
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border: 1px solid var(--ext-edge);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-raised);
  box-shadow: 0 2px 8px rgb(0 0 0 / calc(0.6 * var(--ext-shade)));
  color: var(--ext-gold);
}
.ext-scrolltop:hover {
  border-color: var(--ext-gold);
  color: var(--ext-ink);
}
.ext-scrolltop-enter-active,
.ext-scrolltop-leave-active {
  transition: opacity 0.15s ease;
}
.ext-scrolltop-enter-from,
.ext-scrolltop-leave-to {
  opacity: 0;
}
</style>
