<template>
  <div ref="root" class="ext-advisor" @keydown.esc.stop="open = false">
    <button
      type="button"
      class="ext-advisor__toggle"
      :aria-expanded="open"
      :title="t('advisor.hint')"
      :aria-label="t('advisor.hint')"
      @click="toggle"
    >
      <AppIcon name="chat" />
    </button>

    <section v-if="open" class="ext-advisor__panel" role="dialog">
      <h3>{{ t("advisor.title") }}</h3>
      <form @submit.prevent="ask(question)">
        <AppInput
          ref="field"
          v-model="question"
          :maxlength="AI_QUESTION_LIMIT"
          :placeholder="t('advisor.placeholder')"
          :aria-label="t('advisor.title')"
        />
        <AppButton
          type="submit"
          icon="send"
          icon-only
          :loading="busy"
          :disabled="!question.trim()"
          :label="t('context_ai.ask')"
        />
      </form>

      <div v-if="!busy && !result" class="ext-advisor__examples">
        <button
          v-for="id in EXAMPLES"
          :key="id"
          type="button"
          @click="ask(t(`advisor.examples.${id}`))"
        >
          {{ t(`advisor.examples.${id}`) }}
        </button>
      </div>
      <p v-if="busy" class="ext-advisor__muted" role="status">
        {{ t("context_ai.asking") }}
      </p>

      <div v-if="result" class="ext-advisor__result" role="status">
        <p v-if="result.answer">{{ result.answer }}</p>
        <p v-else-if="!result.picks.length">{{ t("advisor.nothing") }}</p>
        <component
          :is="pick.openable ? 'button' : 'div'"
          v-for="pick in picks"
          :key="pick.id"
          :type="pick.openable ? 'button' : undefined"
          class="ext-advisor__pick"
          @click="pick.openable && start(pick.id)"
        >
          <AppItemSlot size="2.25rem" :image="pick.image" :icon="pick.icon" />
          <span>
            <strong>{{ pick.name }}</strong>
            <span class="ext-advisor__muted">{{ pick.why }}</span>
          </span>
          <AppIcon name="arrow-right" v-if="pick.openable" />
          <kbd v-else>{{ priceKey }}</kbd>
        </component>
        <p v-if="note" class="ext-advisor__muted ext-advisor__note">
          {{ note }}
        </p>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from "vue";
import { useI18n } from "vue-i18n";
import { AppConfig, getSavedConfig } from "../../adapters/ee2/config";
import { registry } from "../../adapters/ee2/widget-registry";
import type { PriceCheckWidget } from "../../adapters/ee2/overlay";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import { runAi } from "../../adapters/host/ai-client";
import { AI_QUESTION_LIMIT } from "../../core/ai/contextual-answer";
import {
  matchWindows,
  parseWindowAdvice,
  windowAdvicePrompt,
  type WindowAdvice,
  type WindowEntry,
} from "../../core/ai/window-advice";
import { WINDOW_TOPICS } from "../../core/ai/window-topics";
import { AppButton, AppIcon, AppInput, AppItemSlot } from "../components";
import { useDialog } from "../composables/use-dialog";
import { useLeaveOverlay } from "../composables/use-leave-overlay";
import { useOpenWidget } from "../composables/use-open-widget";
import { WIDGET_TYPE_ICONS, widgetImage } from "../dock/widget-icons";
import { useExtI18n } from "../i18n";
import { aiErrorMessage } from "./ai-feedback";

/**
 * "Qual janela eu uso para isso?": a pessoa escreve o que quer, a IA aponta a janela e um
 * clique abre. Com a IA desligada ou falhando, uma busca pelos assuntos responde no lugar.
 */
const { t, locale } = useExtI18n();
const { t: tGlobal } = useI18n({ useScope: "global" });
const openWidget = useOpenWidget();
const EXAMPLES = ["price", "weak", "next", "sell"] as const;
/** Não é janela: abre com o mouse em cima do item, no jogo. */
const PRICE = "price-check";

const open = ref(false);
useLeaveOverlay(() => (open.value = false));
useDialog(
  () => open.value,
  () => (open.value = false),
);
const root = ref<HTMLElement | null>(null);
const field = ref<InstanceType<typeof AppInput> | null>(null);
const question = ref("");
const busy = ref(false);
const result = ref<WindowAdvice | null>(null);
const note = ref("");
/** Resposta de uma pergunta que já foi trocada por outra não entra na tela. */
let asked = 0;

const entries = computed((): WindowEntry[] => [
  { id: PRICE, name: t("advisor.price_name"), about: aboutOf(PRICE) },
  ...registry.widgets
    .filter(
      ({ widget }) => widget.type !== PRICE && widget.type in WINDOW_TOPICS,
    )
    .map(({ widget }) => ({
      id: widget.type,
      name: tGlobal(widget.trNameKey ?? widget.type),
      about: aboutOf(widget.type),
    })),
]);

function aboutOf(id: string) {
  return t(`widget_menu.about.${id}`);
}

const picks = computed(() =>
  (result.value?.picks ?? []).flatMap((pick) => {
    const entry = entries.value.find((entry) => entry.id === pick.id);

    if (!entry) {
      return [];
    }

    return {
      id: pick.id,
      name: entry.name,
      why: pick.why || entry.about,
      image: widgetImage(pick.id),
      icon: WIDGET_TYPE_ICONS[pick.id] ?? "buy",
      openable: pick.id !== PRICE,
    };
  }),
);
const priceKey = computed(() => {
  const price = AppConfig<PriceCheckWidget>(PRICE);
  return (
    price?.hotkeyLocked ??
    (price?.hotkey ? `${price.hotkeyHold} + ${price.hotkey}` : "Ctrl + D")
  );
});

async function ask(text: string) {
  if (!text.trim()) {
    return;
  }

  const id = ++asked;
  question.value = text;
  result.value = null;
  note.value = "";

  if (!getAddonSettings(getSavedConfig()).ai.enabled) {
    answerLocally(text, t("advisor.ai_off"));
    return;
  }

  busy.value = true;
  const reply = await runAi(
    windowAdvicePrompt(text, entries.value, locale.value),
  );

  if (id !== asked) {
    return;
  }

  busy.value = false;
  reply.match(
    (output) => (result.value = parseWindowAdvice(output, entries.value)),
    (failure) => answerLocally(text, aiErrorMessage(failure, t)),
  );
}

function answerLocally(text: string, why: string) {
  result.value = { answer: "", picks: matchWindows(text, entries.value) };
  note.value = why;
}

function start(id: string) {
  open.value = false;
  openWidget?.(id);
}

function toggle() {
  open.value = !open.value;

  if (open.value) {
    nextTick(() => field.value?.focus()).catch(() => undefined);
  }
}

function closeOutside(event: MouseEvent) {
  if (open.value && !root.value?.contains(event.target as Node)) {
    open.value = false;
  }
}

document.addEventListener("mousedown", closeOutside);
onBeforeUnmount(() => {
  asked++;
  document.removeEventListener("mousedown", closeOutside);
});
</script>

<style scoped>
.ext-advisor {
  position: relative;
  flex: none;
  align-self: flex-end;
}
.ext-advisor__toggle {
  display: grid;
  place-items: center;
  width: var(--ext-nav);
  height: var(--ext-nav);
  --tab-overlap: -1px;
  margin-bottom: var(--tab-overlap);
  border: 1px solid var(--ext-line);
  border-bottom-color: transparent;
  border-radius: var(--ext-radius) var(--ext-radius) 0 0;
  background: var(--ext-bg);
  color: var(--ext-muted);
  font-size: 1rem;
  cursor: pointer;
}
.ext-advisor__toggle:hover,
.ext-advisor__toggle[aria-expanded="true"] {
  border-color: var(--ext-gold);
  border-bottom-color: transparent;
  background: var(--ext-selected);
  color: var(--ext-gold);
}
.ext-advisor__panel {
  position: absolute;
  top: calc(100% + var(--ext-space-1));
  left: 0;
  z-index: 10;
  display: grid;
  gap: var(--ext-space-2);
  width: 24rem;
  max-width: 80vw;
  padding: var(--ext-space-3);
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
  background: var(--ext-panel);
  box-shadow: var(--ext-shadow);
  color: var(--ext-ink);
  cursor: default;
  font-size: 0.875rem;
}
.ext-advisor__panel h3 {
  margin: 0;
  color: var(--ext-gold);
  font-family: var(--ext-font-display);
  font-size: 1rem;
  font-weight: normal;
}
.ext-advisor__panel p {
  margin: 0;
}
.ext-advisor__panel form {
  display: flex;
  gap: var(--ext-space-1);
}
.ext-advisor__panel form > :first-child {
  flex: 1;
}
.ext-advisor__examples {
  display: grid;
  gap: var(--ext-space-1);
}
.ext-advisor__examples button {
  padding: var(--ext-space-1) var(--ext-space-2);
  border-radius: var(--ext-radius);
  color: var(--ext-muted);
  text-align: start;
}
.ext-advisor__examples button:hover {
  background: var(--ext-hover);
  color: var(--ext-gold);
}
.ext-advisor__result {
  display: grid;
  gap: var(--ext-space-2);
}
.ext-advisor__pick {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-row);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  text-align: start;
}
button.ext-advisor__pick:hover {
  border-color: var(--ext-gold);
}
.ext-advisor__pick > span:nth-child(2) {
  display: grid;
  flex: 1;
  min-width: 0;
}
.ext-advisor__pick strong {
  color: var(--ext-gold);
  font-family: var(--ext-font-display);
  font-weight: normal;
}
.ext-advisor__pick > i {
  color: var(--ext-muted);
}
.ext-advisor__pick kbd {
  flex: none;
  padding: 0 var(--ext-space-2);
  border: 1px solid var(--ext-field-line);
  border-radius: var(--ext-radius);
  color: var(--ext-gold);
}
.ext-advisor__muted {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
</style>
