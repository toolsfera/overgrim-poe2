<template>
  <div v-if="step && shown" class="ext-theme ext-tour" @mousedown.stop>
    <!-- A sombra em volta do destaque é o que escurece o resto da tela. -->
    <div
      class="ext-tour__spot"
      :class="{ 'ext-tour__spot--none': !box }"
      :style="spotStyle"
    />
    <TourSample v-if="step.sample" :moving="step.sample === 'moving'" />
    <TourPages ref="pages" :steps="path" :current="position" @go="jump" />
    <section
      ref="card"
      class="ext-tour__card"
      role="dialog"
      aria-modal="true"
      :aria-label="t(`tour.step.${step.id}.title`)"
      :style="cardStyle"
    >
      <header>
        <img v-if="image" :src="image" alt="" />
        <AppIcon v-else :name="step.icon ?? 'dot'" />
        <div>
          <small>{{
            t("tour.progress", { at: position + 1, total: path.length })
          }}</small>
          <h2>{{ t(`tour.step.${step.id}.title`) }}</h2>
        </div>
      </header>
      <p>
        <template v-for="(part, i) in text" :key="i">
          <kbd v-if="part.key">{{ part.text }}</kbd>
          <template v-else>{{ part.text }}</template>
        </template>
      </p>
      <div v-if="step.id === 'price'" class="ext-tour__sample">
        <strong>{{ t("tour.sample.item") }}</strong>
        <AppBadge :label="t('tour.sample.tag')" />
        <AppKeyValueList :facts="itemFacts" />
      </div>
      <p class="ext-tour__tip">
        <AppIcon name="tip" />
        <span>
          <template v-for="(part, i) in tip" :key="i">
            <kbd v-if="part.key">{{ part.text }}</kbd>
            <template v-else>{{ part.text }}</template>
          </template>
        </span>
      </p>
      <footer>
        <AppButton
          v-if="!last"
          variant="ghost"
          class="ext-tour__skip"
          :label="t('tour.skip')"
          @click="close"
        />
        <AppButton
          v-if="position > 0"
          :label="t('tour.back')"
          @click="start(-1)"
        />
        <AppButton
          v-if="!tourFull && (last || position === 0)"
          :label="t(last ? 'tour.more' : 'tour.all')"
          @click="showAll"
        />
        <AppButton
          ref="nextButton"
          variant="cta"
          :label="
            t(last ? 'tour.finish' : position ? 'tour.next' : 'tour.start')
          "
          @click="start(1)"
        />
      </footer>
    </section>
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
  type ComponentPublicInstance,
} from "vue";
import { AppConfig } from "../../adapters/ee2/config";
import type { WidgetManager } from "../../adapters/ee2/overlay";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import { placeCallout } from "../../core/layout/callout";
import type { Box } from "../../core/layout/free-spot";
import { AppBadge, AppButton, AppKeyValueList, AppIcon } from "../components";
import {
  activeDockId,
  DOCKABLE_TYPES,
  isDockableType,
  overlayOpenedByHotkey,
} from "../dock/dock-store";
import { useDialog } from "../composables/use-dialog";
import { widgetImage } from "../dock/widget-icons";
import { useExtI18n } from "../i18n";
import { priceKey } from "./price-key";
import TourPages from "./TourPages.vue";
import TourSample from "./TourSample.vue";
import { inMenu, TOUR_STEPS, type TourStep } from "./tour-steps";
import { endTour, startTour, tourFull, tourStep } from "./tour-store";

/**
 * Tour de apresentação: escurece a tela, acende uma parte do addon por vez e explica em poucas
 * linhas. Começa curto, só com o essencial; as outras janelas são por escolha. Embaixo, a paginação leva a qualquer etapa. Abre sozinho na primeira vez que o overlay é aberto e, depois, pelo botão do menu.
 */
const { t } = useExtI18n();
const wm = inject<WidgetManager>("wm")!;

/** Folga em volta do que está aceso. */
const PAD_PX = 6;

const settingsOpen = computed(() =>
  wm.widgets.value.some(
    (widget) => widget.wmType === "settings" && widget.wmWants === "show",
  ),
);
const shown = computed(
  () => overlayOpenedByHotkey.value && !settingsOpen.value,
);

/** Os passos que existem na tela desta pessoa, decididos ao começar. */
const steps = shallowRef<TourStep[]>([]);
const path = computed(() =>
  tourFull.value ? steps.value : steps.value.filter((step) => step.core),
);
const position = computed(() => tourStep.value ?? 0);
const step = computed(() =>
  tourStep.value === null ? undefined : path.value[tourStep.value],
);
const last = computed(() => position.value === path.value.length - 1);
const image = computed(() => {
  const type = step.value?.opens ?? step.value?.art;
  return type && widgetImage(type);
});
const itemFacts = computed(() =>
  (["worth", "build", "craft"] as const).map((id) => ({
    label: t(`tour.sample.${id}`),
    value: t(`tour.sample.${id}_value`),
  })),
);

const find = (type: string) =>
  wm.widgets.value.find((widget) => widget.wmType === type);

function rectOf(selector: string): Box | null {
  const rect = document.querySelector(selector)?.getBoundingClientRect();
  return rect?.width && rect.height ? rect : null;
}

/**
 * Instalação nova: o menu vem quase vazio, e não haveria o que mostrar. Põe nele as janelas do
 * addon, fechadas; quem já montou o menu fica com o seu.
 */
async function fillNewMenu() {
  if (wm.widgets.value.some((widget) => isDockableType(widget.wmType))) {
    return;
  }

  for (const type of DOCKABLE_TYPES) {
    wm.create(type);
  }

  // Janela nova se mostra ao montar.
  await nextTick();

  for (const widget of wm.widgets.value) {
    if (isDockableType(widget.wmType)) {
      wm.hide(widget.wmId);
    }
  }

  await nextTick();
}

async function begin() {
  await fillNewMenu();
  const { layout, craftLog } = getAddonSettings(AppConfig());
  steps.value = TOUR_STEPS.filter(
    (step) => step.needs !== "craft" || craftLog.hotkey,
  ).flatMap((step): TourStep[] => {
    if (!step.opens) {
      return !step.target || rectOf(step.target) ? [step] : [];
    }

    // Tirada do menu, ela não entra; com o painel desligado, acende só o ícone dela.
    if (!find(step.opens)) {
      return [];
    }

    return [
      layout.dock
        ? { ...step, target: ".ext-dock" }
        : {
            ...step,
            opens: undefined,
            art: step.opens,
            target: inMenu(step.opens),
          },
    ];
  });
}

// Primeira vez: abre sozinho junto com o overlay.
watch(
  shown,
  (value) => {
    if (!value || tourStep.value !== null) {
      return;
    }

    const { tourSeen, welcomeSeen } = getAddonSettings(AppConfig());
    // Fechou as boas-vindas antes do fim: elas vêm primeiro, por causa do idioma.
    const settings = find("settings");

    if (!welcomeSeen && settings) {
      wm.show(settings.wmId);
    } else if (!tourSeen) {
      startTour();
    }
  },
  { immediate: true },
);

/** Janela que o tour abriu agora, e a aba que estava na frente antes dele. */
let opened: number | null = null;
let tabBefore: number | null | undefined;

function restore() {
  if (opened !== null) {
    wm.hide(opened);
  }

  opened = null;
  const tab = tabBefore;
  tabBefore = undefined;

  if (tab != null) {
    nextTick(() => (activeDockId.value = tab)).catch(() => undefined);
  }
}

const nextButton = ref<ComponentPublicInstance | null>(null);
watch(tourStep, async (value, before) => {
  if (value !== null && before === null) {
    await begin();
  }

  const type = step.value?.opens;
  const target = type ? find(type) : undefined;

  if (!target) {
    restore();
  } else {
    if (tabBefore === undefined) {
      tabBefore = activeDockId.value;
    }

    const last = opened;
    opened = null;

    if (target.wmWants !== "show") {
      wm.show(target.wmId);
      opened = target.wmId;
    }

    // Só depois de a nova aparecer: sem nenhuma aba, o painel fecharia e abriria de novo.
    if (last !== null && last !== target.wmId) {
      wm.hide(last);
    }

    await nextTick();
    activeDockId.value = target.wmId;
  }

  await nextTick();
  (nextButton.value?.$el as HTMLElement | undefined)?.focus();
});

function jump(position: number) {
  tourStep.value = position;
}

function start(delta: number) {
  if (tourStep.value === null) {
    return;
  }

  const next = tourStep.value + delta;

  if (next >= path.value.length) {
    close();
  } else {
    tourStep.value = Math.max(0, next);
  }
}

/** No começo, segue por todas as janelas; no fim do tour curto, vai para a primeira que ele não mostrou. */
function showAll() {
  const next = last.value ? steps.value.findIndex((step) => !step.core) : 1;
  tourFull.value = true;
  tourStep.value = Math.max(1, next);
}

function close() {
  restore();
  endTour();
}

useDialog(() => Boolean(step.value && shown.value), close);

function onKey(event: KeyboardEvent) {
  if (!step.value || !shown.value) {
    return;
  }

  if (event.key === "ArrowRight") {
    start(1);
  } else if (event.key === "ArrowLeft") {
    start(-1);
  } else {
    return;
  }

  event.preventDefault();
}

/**
 * O alvo muda de lugar sozinho (janela abrindo, painel se ajeitando): mede a
 * cada quadro.
 */
const box = shallowRef<Box | null>(null);
const card = ref<HTMLElement | null>(null);
const pages = ref<ComponentPublicInstance | null>(null);
/** Folga entre o cartão, a paginação e a borda da tela. */
const CARD_GAP_PX = 12;
const cardAt = shallowRef({ left: 0, top: 0 });
let frame = 0;
const same = (left: Box | null, right: Box | null) =>
  left === right ||
  (!!left &&
    !!right &&
    left.left === right.left &&
    left.top === right.top &&
    left.right === right.right &&
    left.bottom === right.bottom);

function follow() {
  frame = requestAnimationFrame(follow);
  const selector = step.value?.target;
  const rect = selector ? rectOf(selector) : null;
  const next = rect && {
    left: rect.left - PAD_PX,
    top: rect.top - PAD_PX,
    right: rect.right + PAD_PX,
    bottom: rect.bottom + PAD_PX,
  };

  if (!same(box.value, next)) {
    box.value = next;
  }

  if (!card.value) {
    return;
  }

  const size = {
    width: card.value.offsetWidth,
    height: card.value.offsetHeight,
  };
  const screen = { width: window.innerWidth, height: window.innerHeight };
  const bar = (
    pages.value?.$el as HTMLElement | undefined
  )?.getBoundingClientRect();
  // Acima da paginação, e não por cima dela.
  const floor = (bar?.top ?? screen.height) - CARD_GAP_PX - size.height;
  let { left, top } = placeCallout(next, size, screen);

  if (step.value?.opens) {
    // A janela ocupa quase a tela toda: no canto, o cartão deixa o começo dela à vista.
    left = screen.width - size.width - 2 * CARD_GAP_PX;
    top = floor;
  } else if (bar && left < bar.right && left + size.width > bar.left) {
    top = Math.min(top, floor);
  }

  if (left !== cardAt.value.left || top !== cardAt.value.top) {
    cardAt.value = { left, top };
  }
}

watch(
  () => !!step.value && shown.value,
  (active) => {
    cancelAnimationFrame(frame);

    if (active) {
      follow();
    }
  },
  { immediate: true },
);
onMounted(() => window.addEventListener("keydown", onKey));
onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKey);
  cancelAnimationFrame(frame);
});

const spotStyle = computed(() => {
  const spot = box.value;
  return spot
    ? {
        left: `${spot.left}px`,
        top: `${spot.top}px`,
        width: `${spot.right - spot.left}px`,
        height: `${spot.bottom - spot.top}px`,
      }
    : { left: "50%", top: "50%", width: "0px", height: "0px" };
});
const cardStyle = computed(() => ({
  left: `${cardAt.value.left}px`,
  top: `${cardAt.value.top}px`,
}));

/** Um texto do passo, com as teclas de verdade desta pessoa em destaque. */
function withKeys(part: "text" | "tip"): { text: string; key?: boolean }[] {
  if (!step.value) {
    return [];
  }

  const config = AppConfig();
  const keys: Record<string, string> = {
    overlay: config.overlayKey,
    price: priceKey(),
    craft: getAddonSettings(config).craftLog.hotkey ?? "",
  };
  const marks = Object.fromEntries(
    Object.keys(keys).map((name) => [name, `\u0000${name}\u0000`]),
  );
  return t(`tour.step.${step.value.id}.${part}`, marks)
    .split("\u0000")
    .map((piece, i) =>
      i % 2 ? { text: keys[piece], key: true } : { text: piece },
    )
    .filter((piece) => piece.text);
}

const text = computed(() => withKeys("text"));
const tip = computed(() => withKeys("tip"));
</script>

<style scoped>
.ext-tour {
  position: fixed;
  inset: 0;
  z-index: 2000;
  overflow: hidden;
}
.ext-tour__spot {
  position: absolute;
  border: 1px solid var(--ext-gold);
  border-radius: var(--ext-radius);
  box-shadow: 0 0 0 200vmax rgb(0 0 0 / 82%);
  transition:
    left 0.25s ease,
    top 0.25s ease,
    width 0.25s ease,
    height 0.25s ease;
}
.ext-tour__spot--none {
  border-color: transparent;
}
.ext-tour__card {
  position: absolute;
  box-sizing: border-box;
  display: grid;
  gap: var(--ext-space-4);
  width: 33rem;
  max-width: calc(100vw - 2rem);
  padding: var(--ext-space-5);
  border: 1px solid var(--ext-edge);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
  color: var(--ext-ink);
  font-family: var(--ext-font-body);
}
.ext-tour__card header {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
}
.ext-tour__card header > img {
  width: 3rem;
  height: 3rem;
}
.ext-tour__card header > .ext-icon {
  width: 3rem;
  color: var(--ext-gold);
  font-size: 1.75rem;
  text-align: center;
}
.ext-tour__card h2 {
  margin: 0;
  color: var(--ext-gold);
  font: var(--ext-text-hero) / 1.2 var(--ext-font-display);
}
.ext-tour__card small {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-tour__sample {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: var(--ext-space-2) var(--ext-space-3);
  align-items: center;
  padding: var(--ext-pad-part);
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
.ext-tour__sample > strong {
  color: var(--ext-gold);
  font: var(--ext-text-box) var(--ext-font-display);
}
.ext-tour__sample > :last-child {
  grid-column: 1 / -1;
}
.ext-tour__card p {
  margin: 0;
  font-size: 1rem;
  line-height: 1.5;
}
.ext-tour__card .ext-tour__tip {
  display: flex;
  gap: var(--ext-space-2);
  color: var(--ext-muted);
  font-size: 0.9375rem;
}
.ext-tour__tip > .ext-icon {
  flex: none;
  margin-top: 0.1875rem;
  color: var(--ext-gold);
}
.ext-tour__card kbd {
  padding: 0 var(--ext-space-1);
  border: 1px solid var(--ext-field-line);
  border-radius: var(--ext-radius);
  background: var(--ext-field);
  color: var(--ext-gold);
  font-family: var(--ext-font-body);
  white-space: nowrap;
}
.ext-tour__card footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: var(--ext-space-2);
}
.ext-tour__skip {
  margin-right: auto;
}
@media (prefers-reduced-motion: reduce) {
  .ext-tour__spot {
    transition: none;
  }
}
</style>
