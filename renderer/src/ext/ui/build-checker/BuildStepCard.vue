<template>
  <aside
    v-if="stepReady"
    v-show="visible"
    ref="aside"
    class="ext-theme ext-appear ext-step"
    :style="stripStyle"
    role="status"
  >
    <ExtFrame class="ext-step__frame">
      <div class="ext-step__inner">
        <header class="ext-step__head">
          <h3>
            {{
              currentStep
                ? t("build_step.title", range)
                : t("build_step.respec.title", { level: respecLevel })
            }}
          </h3>
          <p>
            {{
              t(currentStep ? "build_step.level" : "build_step.respec.level", {
                level: stepLevel,
              })
            }}
          </p>
          <p v-if="currentStep?.stale">{{ t("build_step.stale") }}</p>
          <template v-if="open">
            <div class="ext-step__actions">
              <ExtButton small icon="check" @click="finishStep">{{
                t("build_step.done")
              }}</ExtButton>
              <ExtButton
                small
                icon="clock"
                :hint="t('build_step.snooze_hint')"
                @click="snoozeStep"
                >{{ t("build_step.snooze", { n: SNOOZE_HOURS }) }}</ExtButton
              >
              <ExtButton
                small
                :disabled="openingPob"
                :hint="t('build_step.pob_hint')"
                :label="t('build_step.open_pob')"
                @click="openPob"
              />
              <a
                v-if="guideUrl"
                class="ext-link"
                :href="guideUrl"
                target="_blank"
                rel="noopener"
                >{{ t("build_step.open_guide") }}</a
              >
            </div>
            <p v-if="pobFailed">{{ t("build_step.pob_failed") }}</p>
          </template>
          <p v-else>
            {{ t("build_step.how_to_open", { key: overlayKey }) }}
          </p>
        </header>

        <RespecNodes
          v-if="currentRespec"
          :respec="currentRespec"
          :titled="!!currentStep"
          :all="open"
          :source="respecSource"
        />

        <section v-if="main.length" class="ext-step__part">
          <h4>{{ t("build_step.skills") }}</h4>
          <ul class="ext-step__list">
            <li v-for="change in main" :key="change.id">
              <ExtIcon
                :name="change.kind === 'add' ? 'plus' : 'minus'"
                :data-kind="change.kind === 'add' ? 'add' : 'remove'"
              />
              <img
                v-if="icon(change.gem, false)"
                :src="icon(change.gem, false)"
                alt=""
              />
              <span class="ext-step__name"
                >{{ localGemName(gemToCut(change.gem)) }}
                <small v-if="englishGemName(gemToCut(change.gem))">{{
                  englishGemName(gemToCut(change.gem))
                }}</small></span
              >
              <SkipButton v-if="open" @click="skipChange(change.id)" />
            </li>
          </ul>
        </section>

        <section
          v-if="supports.length"
          class="ext-step__part ext-step__part--supports"
        >
          <h4>
            {{
              t("build_step.supports", { n: supports.length }, supports.length)
            }}
          </h4>
          <ul class="ext-step__list">
            <li v-for="change in supports" :key="change.id">
              <img
                v-if="icon(change.gem, true)"
                :src="icon(change.gem, true)"
                alt=""
              />
              <span class="ext-step__name"
                >{{ localGemName(gemToCut(change.gem)) }}
                <small>{{ supportNote(change) }}</small></span
              >
              <SkipButton v-if="open" @click="skipChange(change.id)" />
            </li>
          </ul>
        </section>
      </div>
    </ExtFrame>
  </aside>
</template>

<script setup lang="ts">
import {
  computed,
  defineComponent,
  h,
  inject,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  watchEffect,
} from "vue";
import { AppConfig } from "@/web/Config";
import type { WidgetManager } from "@/web/overlay/interfaces";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import { overlayLayoutFor } from "../../core/layout/overlay-layout";
import {
  englishGemName,
  gemIcon,
  genericGemIcon,
  localGemName,
} from "../../adapters/ee2-data/gem-text";
import { gemToCut } from "../../core/reference/gems";
import { pobApp } from "../../adapters/host/build-files-client";
import { SNOOZE_HOURS } from "../../core/build-plan/stage-notice";
import type { StepChange } from "../../core/build-plan/stage-step";
import { ExtButton, ExtFrame, ExtIcon } from "../components";
import { useDialog } from "../composables/use-dialog";
import { useLeaveOverlay } from "../composables/use-leave-overlay";
import { overlayOpenedByHotkey, stripBox } from "../dock/dock-store";
import { stepChipOpen } from "../dock/side-store";
import { useMenuStrip } from "../dock/use-menu-strip";
import { useExtI18n } from "../i18n";
import RespecNodes from "./RespecNodes.vue";
import { selectedBuild } from "./selected-build";
import {
  checkSnooze,
  currentRespec,
  currentStep,
  finishStep,
  skipChange,
  snoozeStep,
  stepGuideLink,
  stepLevel,
  stepPushed,
  stepReady,
  stepSnoozed,
  watchBuildSteps,
} from "./stage-step-store";
import { buildLinkUrl } from "./widget";

/**
 * O que a etapa do guia pede e ainda falta: gemas e o respec da árvore. Aparece sozinho uma vez, na primeira cidade
 * depois de subir para a etapa; com o overlay aberto na cidade, fica até o jogador resolver ou pedir para lembrar
 * depois. Nunca divide a tela com a janela do item. Fica montado e só liga e desliga, como os widgets, para abrir
 * e sumir junto com eles. É uma faixa
 * deitada ao lado do menu, para não cobrir o meio da tela.
 */
const { t } = useExtI18n();
watchBuildSteps();

const open = overlayOpenedByHotkey;
const wm = inject<WidgetManager | null>("wm", null);
/** Preço, qualidade do item ou configurações: foi o que a pessoa pediu para ver. */
const busy = computed(
  () =>
    !!wm?.widgets.value.some(
      (w) => w.wmZorder === "exclusive" && w.wmWants === "show",
    ),
);
// Quem abriu o overlay ou uma janela já viu o aviso: daqui em diante ele some junto com eles.
watch([busy, open], ([isBusy, isOpen]) => {
  if (isBusy || isOpen) stepPushed.value = false;
  if (isOpen) checkSnooze();
});
const v3Active = computed(() => getAddonSettings(AppConfig()).layout.dock);
const screenSize = ref({
  width: window.innerWidth,
  height: window.innerHeight,
});
const onResize = () => {
  screenSize.value = { width: window.innerWidth, height: window.innerHeight };
};
onMounted(() => window.addEventListener("resize", onResize));
const layoutSpec = computed(() => overlayLayoutFor(screenSize.value));
useLeaveOverlay(() => (stepChipOpen.value = false));
useDialog(
  () => stepChipOpen.value,
  () => (stepChipOpen.value = false),
);
const visible = computed(() => {
  if (!stepReady.value || busy.value) return false;
  if (stepPushed.value) return true;
  if (!open.value || stepSnoozed.value) return false;
  if (v3Active.value && !layoutSpec.value.showStepInline) {
    return stepChipOpen.value;
  }
  return true;
});
const overlayKey = computed(() => AppConfig().overlayKey);
/** A faixa ao lado do menu do overlay, da altura dele. */
const strip = useMenuStrip(visible);
const aside = ref<HTMLElement | null>(null);
const measuredHeight = ref(0);
const heightObserver = new ResizeObserver(() => {
  if (aside.value && visible.value) {
    measuredHeight.value = Math.ceil(
      aside.value.getBoundingClientRect().height,
    );
  }
});
watch(
  [aside, visible],
  ([el, isVis]) => {
    heightObserver.disconnect();
    if (el && isVis) {
      heightObserver.observe(el);
      measuredHeight.value = Math.ceil(el.getBoundingClientRect().height);
    }
  },
  { flush: "post" },
);
const stripStyle = computed(() => {
  const { left, top, width, height } = strip.value;
  return {
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    height: `${height}px`,
  };
});
watchEffect(() => {
  const { left, top, width, height } = strip.value;
  stripBox.value = visible.value
    ? {
        left,
        right: left + width,
        top,
        bottom: top + Math.max(height, measuredHeight.value),
      }
    : null;
});
onBeforeUnmount(() => {
  window.removeEventListener("resize", onResize);
  heightObserver.disconnect();
  stripBox.value = null;
});
const range = computed(() => ({
  min: currentStep.value?.min ?? 0,
  max: currentStep.value?.max ?? 0,
}));
const changes = computed(() => currentStep.value?.changes ?? []);
const main = computed(() => changes.value.filter((c) => c.kind !== "support"));
const supports = computed(() =>
  changes.value.filter((c) => c.kind === "support"),
);
const guideUrl = computed(() => buildLinkUrl(stepGuideLink.value ?? ""));
const respecLevel = computed(() => currentRespec.value?.atLevel ?? 0);
/** Em que a lista de nós se apoia: na build em dia, numa antiga ou só no guia. */
const respecSource = computed(() => {
  const character = selectedBuild.value?.character;
  if (!character?.passives?.length) return "no_build";
  return character.level < respecLevel.value ? "stale" : "build";
});
/** Embaixo do suporte: o nome em inglês, como nos guias, e a habilidade em que ele entra. */
const supportNote = (change: StepChange) =>
  [
    englishGemName(gemToCut(change.gem)),
    t("build_step.in_skill", { skill: localGemName(change.skill ?? "") }),
  ]
    .filter(Boolean)
    .join(", ");
const icon = (name: string, support: boolean) =>
  gemIcon(name) ?? genericGemIcon(support);

const SkipButton = defineComponent({
  emits: ["click"],
  setup:
    (_, { emit }) =>
    () =>
      h(ExtButton, {
        class: "ext-step__skip",
        iconOnly: true,
        variant: "ghost",
        icon: "close",
        label: t("build_step.skip"),
        onClick: () => emit("click"),
      }),
});

const openingPob = ref(false);
const pobFailed = ref(false);
async function openPob() {
  openingPob.value = true;
  const result = await pobApp("open");
  openingPob.value = false;
  pobFailed.value = result.isErr() || !result.value.ok;
}
</script>

<style scoped>
.ext-step {
  position: fixed;
  z-index: 900;
  color: var(--ext-ink);
  font-family: var(--ext-font-body);
}
.ext-step__frame {
  width: 100%;
  height: 100%;
}
.ext-step__inner {
  display: flex;
  gap: var(--ext-space-4);
  height: 100%;
  padding: var(--ext-space-3) var(--ext-space-4);
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
}
/* Cada parte rola sozinha quando não cabe na altura da faixa. */
.ext-step__inner > * {
  min-width: 0;
  overflow-y: auto;
}
.ext-step__inner > * + * {
  padding-left: var(--ext-space-4);
  border-left: 1px solid var(--ext-line);
}
.ext-step__head {
  display: flex;
  flex: 0 0 14rem;
  flex-direction: column;
  gap: var(--ext-space-2);
}
.ext-step__head h3 {
  color: var(--ext-gold);
  font: 1rem var(--ext-font-display);
}
.ext-step__head p,
.ext-step small {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-step__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-step__part {
  flex: 1 1 11rem;
}
.ext-step__part--supports {
  flex-grow: 2;
}
.ext-step__part h4 {
  margin-bottom: var(--ext-space-1);
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-step__list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 10.5rem), 1fr));
  gap: var(--ext-space-1) var(--ext-space-3);
}
.ext-step__list li {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  min-width: 0;
  min-height: 2rem;
}
.ext-step__list img {
  width: 1.75rem;
  height: 1.75rem;
  object-fit: contain;
}
.ext-step__name {
  flex: 1;
  min-width: 0;
  line-height: 1.2;
  /* Nome de gema nunca é cortado: é por ele que se procura no guia e no jogo. */
  overflow-wrap: anywhere;
}
.ext-step__name small {
  display: block;
}
.ext-step .ext-icon[data-kind="add"] {
  color: var(--ext-verdict-run);
}
.ext-step .ext-icon[data-kind="remove"] {
  color: var(--ext-verdict-skip);
}
/* Aparece por cima do fim da linha, para não tirar espaço do nome. */
.ext-step .ext-step__skip {
  position: absolute;
  right: 0;
  background: var(--ext-panel);
}
.ext-step li:not(:hover, :focus-within) .ext-step__skip {
  opacity: 0;
}
</style>
