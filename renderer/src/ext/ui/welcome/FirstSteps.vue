<template>
  <aside v-if="visible" ref="card" class="ext-theme ext-first" :style="place">
    <header>
      <h2>{{ t("first_steps.title") }}</h2>
      <span>{{ t("first_steps.progress", [done]) }}</span>
      <AppButton
        variant="ghost"
        :label="t('first_steps.hide')"
        @click="hideFirstSteps"
      />
    </header>
    <ul>
      <li
        v-for="row in firstSteps"
        :key="row.id"
        :data-done="row.done || undefined"
        :data-next="row.next || undefined"
      >
        <img :src="widgetImage(ART[row.id])" alt="" />
        <div>
          <b>{{ t(`first_steps.step.${row.id}.title`) }}</b>
          <span
            >{{ t(`first_steps.step.${row.id}.text`) }}
            <kbd v-if="row.id === 'price'">{{ priceKey() }}</kbd></span
          >
        </div>
        <AppIcon v-if="row.done" name="check" />
        <AppButton
          v-else-if="row.id === 'log'"
          :variant="row.next ? 'primary' : 'default'"
          :label="t('first_steps.turn_on')"
          @click="turnLogOn"
        />
        <AppButton
          v-else-if="OPENS[row.id]"
          :variant="row.next ? 'primary' : 'default'"
          :label="t('first_steps.open')"
          @click="openWidget?.(OPENS[row.id]!)"
        />
      </li>
    </ul>
  </aside>
</template>

<script lang="ts">
export default { name: "ExtFirstSteps" };
</script>

<script setup lang="ts">
import { computed, inject, onBeforeUnmount, ref, watch } from "vue";
import type { WidgetManager } from "../../adapters/ee2/overlay";
import {
  boxesOverlap,
  type FirstStep,
} from "../../core/onboarding/first-steps";
import { AppButton, AppIcon } from "../components";
import { stepReady } from "../build-checker/stage-step-store";
import { useOpenWidget } from "../composables/use-open-widget";
import { overlayOpenedByHotkey, stripBox } from "../dock/dock-store";
import { useMenuStrip } from "../dock/use-menu-strip";
import { widgetImage } from "../dock/widget-icons";
import { turnLogOn } from "../missing/game-log";
import { movingHud, onlyFixed } from "../hud/hud-mode";
import { useExtI18n } from "../i18n";
import { priceKey } from "../tour/price-key";
import { tourStep } from "../tour/tour-store";
import { firstSteps, firstStepsOn, hideFirstSteps } from "./first-steps-store";

/**
 * Depois do tour, ao lado do menu: o que falta ligar para o app ficar útil. Marca sozinho e some
 * quando termina ou quando a pessoa dispensa.
 */
const { t } = useExtI18n();
const openWidget = useOpenWidget();
const wm = inject<WidgetManager>("wm")!;

const ART: Record<FirstStep, string> = {
  log: "ext-campaign-now",
  price: "item-search",
  build: "ext-build-checker",
  filter: "ext-loot-filter",
};
const OPENS: Partial<Record<FirstStep, string>> = {
  build: "ext-build-checker",
  filter: "ext-loot-filter",
};

const done = computed(() => firstSteps.value.filter((row) => row.done).length);
const visible = computed(
  () =>
    firstStepsOn.value &&
    overlayOpenedByHotkey.value &&
    tourStep.value === null &&
    !onlyFixed.value &&
    !movingHud.value &&
    // O aviso da build usa o mesmo lugar e é mais urgente.
    !stepReady.value &&
    !wm.widgets.value.some(
      (widget) => widget.wmZorder === "exclusive" && widget.wmWants === "show",
    ),
);
// Terminou: mostra tudo marcado enquanto o overlay está aberto e não volta mais.
watch(overlayOpenedByHotkey, (open) => {
  if (!open && firstStepsOn.value && done.value === firstSteps.value.length) {
    hideFirstSteps();
  }
});

const strip = useMenuStrip(visible);
const overlapsWidget = ref(false);
const place = computed(() => ({
  left: strip.value.left + "px",
  top: strip.value.top + "px",
  width: strip.value.width + "px",
  visibility: overlapsWidget.value ? ("hidden" as const) : undefined,
}));

/** O painel de abas reserva espaço para o cartão. Uma janela solta tem prioridade no mesmo lugar. */
const card = ref<HTMLElement | null>(null);
let floatingWidgets: Element[] = [];
let mine: typeof stripBox.value = null;

function publish() {
  const box = card.value?.getBoundingClientRect();
  overlapsWidget.value =
    !!box &&
    floatingWidgets.some(
      (widget) =>
        getComputedStyle(widget).visibility !== "hidden" &&
        boxesOverlap(box, widget.getBoundingClientRect()),
    );

  if (box && !overlapsWidget.value) {
    stripBox.value = mine = box;
  } else {
    if (stripBox.value === mine) {
      stripBox.value = null;
    }

    mine = null;
  }
}

const sizes = new ResizeObserver(publish);
const positions = new MutationObserver(publish);
watch(
  () => [card.value, ...wm.widgets.value.map((widget) => widget.wmWants)],
  () => {
    sizes.disconnect();
    positions.disconnect();
    floatingWidgets = card.value
      ? [...document.querySelectorAll("[data-wm-widget]")]
      : [];

    if (card.value) {
      sizes.observe(card.value);
    }

    for (const widget of floatingWidgets) {
      sizes.observe(widget);
      positions.observe(widget, { attributeFilter: ["style", "class"] });
    }

    publish();
  },
  { flush: "post" },
);
watch(strip, publish, { flush: "post" });
onBeforeUnmount(() => {
  sizes.disconnect();
  positions.disconnect();

  if (stripBox.value === mine) {
    stripBox.value = null;
  }
});
</script>

<style scoped>
.ext-first {
  position: fixed;
  z-index: 900;
  box-sizing: border-box;
  max-width: 62rem;
  padding: var(--ext-pad-part);
  border: 1px solid var(--ext-edge);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
  color: var(--ext-ink);
  font-family: var(--ext-font-body);
}
.ext-first header {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-3);
  margin-bottom: var(--ext-space-4);
}
.ext-first h2 {
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-title) var(--ext-font-display);
}
.ext-first header .ext-button {
  margin-left: auto;
}
.ext-first ul {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
  gap: var(--ext-space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-first li {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-space-3) var(--ext-space-4);
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
/* O próximo passo usa o mesmo fundo do "faça agora" das janelas. */
.ext-first [data-next] {
  background:
    linear-gradient(
      90deg,
      color-mix(in srgb, var(--ext-bronze) 30%, transparent),
      transparent 85%
    ),
    var(--ext-surface);
}
.ext-first [data-done] > :is(img, div) {
  opacity: 0.55;
}
.ext-first li > .ext-icon {
  color: var(--ext-verdict-run);
}
.ext-first li > img {
  width: 2.5rem;
  height: 2.5rem;
}
.ext-first li > div {
  display: grid;
  flex: 1;
  gap: var(--ext-space-1);
  min-width: 0;
  line-height: 1.4;
}
.ext-first b {
  font-weight: 600;
}
.ext-first span {
  color: var(--ext-muted);
}
.ext-first kbd {
  padding: 0 var(--ext-space-1);
  border: 1px solid var(--ext-field-line);
  border-radius: var(--ext-radius);
  background: var(--ext-field);
  color: var(--ext-ink);
  font-family: var(--ext-font-body);
  white-space: nowrap;
}
</style>
