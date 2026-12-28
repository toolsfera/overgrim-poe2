<template>
  <aside
    v-if="stepReady"
    v-show="visible"
    ref="aside"
    class="ext-theme ext-appear ext-step"
    :class="{ 'ext-step--compact': compactRow }"
    :style="stripStyle"
    role="status"
  >
    <template v-if="compactRow">
      <ExtFrame class="ext-step__frame">
        <div ref="compactBar" class="ext-step__compact-bar">
          <strong class="ext-step__compact-title">{{
            currentStep
              ? t("build_step.title_short", range)
              : t("build_step.respec_short", { level: respecLevel })
          }}</strong>

          <section
            v-if="previewChanges.length || currentRespec"
            class="ext-step__group"
          >
            <span class="ext-step__group-label">{{
              t("build_step.gems_label")
            }}</span>
            <div class="ext-step__pills">
              <span
                v-for="change in previewChanges"
                :key="change.id"
                class="ext-step__pill"
                :title="
                  change.kind === 'support'
                    ? supportNote(change)
                    : localGemName(gemToCut(change.gem))
                "
              >
                <img
                  v-if="icon(change.gem, change.kind === 'support')"
                  :src="icon(change.gem, change.kind === 'support')"
                  alt=""
                />
                <span>{{ localGemName(gemToCut(change.gem)) }}</span>
              </span>
              <button
                v-if="extraCount > 0"
                type="button"
                class="ext-chip ext-step__more-btn"
                :title="t('build_step.details')"
                @click="expanded = !expanded"
              >
                +{{ extraCount }}
              </button>
              <span v-if="currentRespec && currentStep" class="ext-step__pill">
                {{ t("build_step.respec_short", { level: respecLevel }) }}
              </span>
            </div>
          </section>

          <section
            v-if="buildPriorities.length"
            class="ext-step__group ext-step__group--sep"
          >
            <span class="ext-step__group-label">{{
              t("build_step.gear_label")
            }}</span>
            <div class="ext-step__pills">
              <button
                v-for="item in buildPriorities"
                :key="item.id"
                type="button"
                class="ext-chip ext-step__prio"
                :data-tone="item.tone"
                :title="t('build_step.open_checker_hint')"
                @click="openChecker"
              >
                <img
                  v-if="item.image"
                  :src="item.image"
                  class="ext-step__prio-art"
                  alt=""
                />
                <ExtIcon
                  v-else-if="item.icon"
                  :name="item.icon"
                  class="ext-step__prio-ico"
                />
                <span class="ext-step__prio-name">{{ item.name }}</span>
                <strong class="ext-step__prio-val">{{ item.value }}</strong>
              </button>
            </div>
          </section>

          <div class="ext-step__compact-actions">
            <ExtButton
              small
              :aria-expanded="expanded"
              :label="t('build_step.details')"
              @click="expanded = !expanded"
            />
            <ExtButton
              small
              variant="primary"
              icon="check"
              :label="t('build_step.done_short')"
              @click="finishStep"
            />
            <ExtButton
              small
              icon="clock"
              :hint="t('build_step.snooze_hint')"
              :label="t('build_step.snooze_short', { n: SNOOZE_HOURS })"
              @click="snoozeStep"
            />
            <ExtButton
              small
              :disabled="openingPob"
              :hint="t('build_step.pob_hint')"
              :label="t('build_step.pob_short')"
              @click="openPob"
            />
            <ExtButton
              v-if="guideUrl"
              small
              icon="external"
              :href="guideUrl"
              :label="t('build_step.open_guide_short')"
            />
          </div>
        </div>
      </ExtFrame>

      <div v-if="expanded" class="ext-step__pop">
        <div class="ext-step__pop-inner">
          <header class="ext-step__pop-head">
            <h3>
              {{
                currentStep
                  ? t("build_step.title", range)
                  : t("build_step.respec.title", { level: respecLevel })
              }}
            </h3>
            <ExtButton
              small
              icon-only
              variant="ghost"
              icon="close"
              :label="t('build_step.close')"
              @click="expanded = false"
            />
          </header>
          <p class="ext-step__pop-note">
            {{
              t(currentStep ? "build_step.level" : "build_step.respec.level", {
                level: stepLevel,
              })
            }}
          </p>
          <p v-if="currentStep?.stale" class="ext-step__pop-note">
            {{ t("build_step.stale") }}
          </p>
          <p v-if="pobFailed" class="ext-step__pop-note">
            {{ t("build_step.pob_failed") }}
          </p>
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
                <SkipButton @click="skipChange(change.id)" />
              </li>
            </ul>
          </section>
          <section
            v-if="supports.length"
            class="ext-step__part ext-step__part--supports"
          >
            <h4>
              {{
                t(
                  "build_step.supports",
                  { n: supports.length },
                  supports.length,
                )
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
                <SkipButton @click="skipChange(change.id)" />
              </li>
            </ul>
          </section>
        </div>
      </div>
      <Teleport v-if="expanded" to="#overlay-window">
        <div class="ext-step-shade" @click="expanded = false" />
      </Teleport>
    </template>

    <ExtFrame v-else class="ext-step__frame">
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
              <ExtButton
                v-if="guideUrl"
                small
                icon="external"
                :href="guideUrl"
                :label="t('build_step.open_guide')"
              />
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
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  watchEffect,
} from "vue";
import { AppConfig } from "@/web/Config";
import type { WidgetManager } from "@/web/overlay/interfaces";
import {
  edgePadding,
  getAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import { overlayLayoutFor } from "../../core/layout/overlay-layout";
import { itemIcon, uniqueIcon } from "../../adapters/ee2-data/crafting-text";
import {
  englishGemName,
  gemIcon,
  genericGemIcon,
  localGemName,
} from "../../adapters/ee2-data/gem-text";
import type { DefenceRow } from "../../core/build-checker/gear-report";
import type { EquipmentSlot } from "../../core/build-checker/types";
import { gemToCut } from "../../core/reference/gems";
import { pobApp } from "../../adapters/host/build-files-client";
import { SNOOZE_HOURS } from "../../core/build-plan/stage-notice";
import type { StepChange } from "../../core/build-plan/stage-step";
import { ExtButton, ExtFrame, ExtIcon } from "../components";
import type { IconName } from "../icons/icons";
import { useDialog } from "../composables/use-dialog";
import { useLeaveOverlay } from "../composables/use-leave-overlay";
import { useOpenWidget } from "../composables/use-open-widget";
import { MENU_SELECTOR } from "../dock/beside-menu";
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
 * O que a etapa do guia pede e ainda falta: gemas e o respec da árvore.
 * No modo V3 com overlay aberto, vira uma faixa enxuta padronizada logo abaixo do menu,
 * com detalhes em popover que não empurra o ExtDock nem o ExtSidePanel.
 */
const { t } = useExtI18n();
const openWidget = useOpenWidget();
watchBuildSteps();

function openChecker() {
  openWidget?.("ext-build-checker");
}

const open = overlayOpenedByHotkey;
const wm = inject<WidgetManager | null>("wm", null);
const busy = computed(
  () =>
    !!wm?.widgets.value.some(
      (w) => w.wmZorder === "exclusive" && w.wmWants === "show",
    ),
);
watch([busy, open], ([isBusy, isOpen]) => {
  if (isBusy || isOpen) stepPushed.value = false;
  if (isOpen) checkSnooze();
});

const v3Active = computed(() => getAddonSettings(AppConfig()).layout.dock);
const compactRow = computed(() => v3Active.value && open.value);
const expanded = ref(false);

const screenSize = ref({
  width: window.innerWidth,
  height: window.innerHeight,
});
const menuBottom = ref(0);
const menuObserver = new ResizeObserver(measureMenu);
let observedMenu: Element | null = null;

function measureMenu() {
  const menu = document.querySelector(MENU_SELECTOR);
  if (menu !== observedMenu) {
    if (observedMenu) menuObserver.unobserve(observedMenu);
    if (menu) menuObserver.observe(menu);
    observedMenu = menu;
  }
  const rect = menu?.getBoundingClientRect();
  menuBottom.value = rect?.height ? Math.ceil(rect.bottom) : 0;
}

const onResize = () => {
  screenSize.value = { width: window.innerWidth, height: window.innerHeight };
  measureMenu();
};
onMounted(() => {
  window.addEventListener("resize", onResize);
  nextTick(measureMenu).catch(() => undefined);
});

const layoutSpec = computed(() => overlayLayoutFor(screenSize.value));
useLeaveOverlay(() => {
  stepChipOpen.value = false;
  expanded.value = false;
});
useDialog(
  () => stepChipOpen.value || expanded.value,
  () => {
    if (expanded.value) expanded.value = false;
    else stepChipOpen.value = false;
  },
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

watch(visible, (vis) => {
  if (!vis) expanded.value = false;
  else nextTick(measureMenu).catch(() => undefined);
});

const overlayKey = computed(() => AppConfig().overlayKey);
const strip = useMenuStrip(visible);
const aside = ref<HTMLElement | null>(null);
const compactBar = ref<HTMLElement | null>(null);
const measuredHeight = ref(0);
const heightObserver = new ResizeObserver(() => {
  const target = compactRow.value
    ? compactBar.value?.closest(".ext-step__frame")
    : aside.value;
  if (target && visible.value) {
    measuredHeight.value = Math.ceil(target.getBoundingClientRect().height);
  }
});
watch(
  [aside, compactBar, visible, compactRow],
  ([el, bar, isVis, isCompact]) => {
    heightObserver.disconnect();
    const target = isCompact ? bar?.closest(".ext-step__frame") : el;
    if (target && isVis) {
      heightObserver.observe(target);
      measuredHeight.value = Math.ceil(target.getBoundingClientRect().height);
    }
  },
  { flush: "post" },
);

const stripStyle = computed(() => {
  if (compactRow.value) {
    const edge = edgePadding();
    const top = menuBottom.value ? menuBottom.value + 6 : edge;
    return {
      left: `${edge}px`,
      right: `${edge}px`,
      top: `${top}px`,
      width: "auto",
      height: "auto",
    };
  }
  const { left, top, width, height } = strip.value;
  return {
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    height: `${height}px`,
  };
});

watchEffect(() => {
  if (!visible.value) {
    stripBox.value = null;
    return;
  }
  if (compactRow.value) {
    const edge = edgePadding();
    const top = menuBottom.value ? menuBottom.value + 6 : edge;
    const h = measuredHeight.value || 48;
    stripBox.value = {
      left: edge,
      right: window.innerWidth - edge,
      top,
      bottom: top + h,
    };
    return;
  }
  const { left, top, width, height } = strip.value;
  stripBox.value = {
    left,
    right: left + width,
    top,
    bottom: top + Math.max(height, measuredHeight.value),
  };
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", onResize);
  heightObserver.disconnect();
  menuObserver.disconnect();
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
const previewChanges = computed(() => changes.value.slice(0, 3));
const extraCount = computed(() =>
  Math.max(0, changes.value.length - previewChanges.value.length),
);

interface PriorityPill {
  id: string;
  name: string;
  value: string;
  tone: "bad" | "low";
  icon?: IconName;
  image?: string;
}

const DEFENCE_ICONS: Record<DefenceRow["id"], IconName> = {
  pool: "life",
  fire: "fire",
  cold: "cold",
  lightning: "lightning",
  chaos: "chaos",
  spirit: "spirit",
};

const SLOT_ICONS: Record<EquipmentSlot, IconName> = {
  weapon1: "weapon",
  weapon2: "offhand",
  helmet: "helmet",
  body: "body",
  gloves: "gloves",
  boots: "boots",
  amulet: "amulet",
  ring1: "ring",
  ring2: "ring",
  belt: "belt",
};

const buildPriorities = computed<PriorityPill[]>(() => {
  const analysis = selectedBuild.value;
  if (!analysis) return [];
  const items: PriorityPill[] = [];

  const failingDefences = [...analysis.defences]
    .filter((d) => d.state !== "ok")
    .sort((a, b) => (a.state === "bad" ? -1 : 1) - (b.state === "bad" ? -1 : 1))
    .slice(0, 2);

  for (const d of failingDefences) {
    const name = t(`build_step.defence_short.${d.id}`);
    let value = "";
    if (d.id === "spirit") {
      value = t("build_step.spirit_free", { value: d.value });
    } else if (d.id === "pool") {
      value = d.target !== undefined ? `${d.value}/${d.target}` : `${d.value}`;
    } else {
      value =
        d.target !== undefined ? `${d.value}%/${d.target}%` : `${d.value}%`;
    }
    items.push({
      id: `def-${d.id}`,
      name,
      value,
      icon: DEFENCE_ICONS[d.id],
      tone: d.state === "bad" ? "bad" : "low",
    });
  }

  const seenSlots = new Set<string>();
  const gearKeyByKind: Record<
    string,
    { key: "empty" | "unique" | "old"; tone: "bad" | "low" }
  > = {
    "slot-empty": { key: "empty", tone: "bad" },
    "plan-unique-missing": { key: "unique", tone: "bad" },
    "leveling-item": { key: "old", tone: "low" },
  };
  for (const f of analysis.findings) {
    if (!f.slot || seenSlots.has(f.slot)) continue;
    const spec = gearKeyByKind[f.kind];
    if (!spec) continue;
    seenSlots.add(f.slot);
    const equipped = analysis.character.items.find(
      (item) => item.slot === f.slot,
    );
    const isUnique = equipped?.rarity === "unique";
    const ref = isUnique
      ? (equipped?.name ?? equipped?.baseType ?? "")
      : (equipped?.baseType ?? "");
    const art = ref ? (isUnique ? uniqueIcon(ref) : itemIcon(ref)) : undefined;
    items.push({
      id: `gear-${f.slot}-${f.kind}`,
      name: t(`build_checker.slot.${f.slot}`),
      value: t(`build_step.gear_tag.${spec.key}`),
      icon: SLOT_ICONS[f.slot],
      image: art,
      tone: spec.tone,
    });
    if (items.length >= 4) break;
  }

  return items.slice(0, 4);
});

const guideUrl = computed(() => buildLinkUrl(stepGuideLink.value ?? ""));
const respecLevel = computed(() => currentRespec.value?.atLevel ?? 0);
const respecSource = computed(() => {
  const character = selectedBuild.value?.character;
  if (!character?.passives?.length) return "no_build";
  return character.level < respecLevel.value ? "stale" : "build";
});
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
.ext-step--compact .ext-step__frame {
  width: 100%;
  max-width: 100%;
  height: auto;
}
.ext-step__compact-bar {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: var(--ext-space-3);
  width: 100%;
  padding: var(--ext-space-1) var(--ext-space-3);
  border: var(--ext-frame);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
  overflow-x: auto;
}
.ext-step__compact-title {
  color: var(--ext-gold);
  font: normal 0.95rem / 1 var(--ext-font-display);
  white-space: nowrap;
  flex-shrink: 0;
}
.ext-step__group {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
  flex-shrink: 0;
}
.ext-step__group--sep {
  padding-left: var(--ext-space-3);
  border-left: 1px solid var(--ext-line);
}
.ext-step__group-label {
  color: var(--ext-muted);
  font-size: 0.7rem;
  font-family: var(--ext-font-display);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  white-space: nowrap;
}
.ext-step__pills {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
  flex-shrink: 0;
}
.ext-step__pill {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: var(--ext-pad-chip);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  color: var(--ext-ink);
  font-size: 0.78rem;
  white-space: nowrap;
}
.ext-step__pill img {
  width: 1rem;
  height: 1rem;
  object-fit: contain;
}
.ext-step__more-btn {
  padding: var(--ext-pad-chip);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-raised);
  color: var(--ext-muted);
  font-size: 0.78rem;
  white-space: nowrap;
}
.ext-step__more-btn:hover {
  border-color: var(--ext-bronze);
  color: var(--ext-ink);
}
.ext-step__prio {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: var(--ext-pad-chip);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  font-size: 0.78rem;
  white-space: nowrap;
}
.ext-step__prio-art {
  width: 1.05rem;
  height: 1.05rem;
  object-fit: contain;
  flex-shrink: 0;
}
.ext-step__prio-ico {
  flex-shrink: 0;
  font-size: 0.8rem;
}
.ext-step__prio-name {
  color: var(--ext-muted);
}
.ext-step__prio-val {
  font-weight: 600;
}
.ext-step__prio[data-tone="bad"] {
  border-color: color-mix(in srgb, var(--ext-verdict-skip) 70%, var(--ext-bg));
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--ext-verdict-skip) 24%, var(--ext-well)),
    color-mix(in srgb, var(--ext-verdict-skip) 6%, var(--ext-well))
  );
}
.ext-step__prio[data-tone="bad"] .ext-step__prio-ico,
.ext-step__prio[data-tone="bad"] .ext-step__prio-val {
  color: color-mix(in srgb, var(--ext-verdict-skip) 30%, #fff);
}
.ext-step__prio[data-tone="low"] {
  border-color: color-mix(
    in srgb,
    var(--ext-verdict-caution) 65%,
    var(--ext-bg)
  );
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--ext-verdict-caution) 20%, var(--ext-well)),
    color-mix(in srgb, var(--ext-verdict-caution) 5%, var(--ext-well))
  );
}
.ext-step__prio[data-tone="low"] .ext-step__prio-ico,
.ext-step__prio[data-tone="low"] .ext-step__prio-val {
  color: var(--ext-gold);
}
.ext-step__prio:hover {
  border-color: var(--ext-glow);
}
.ext-step__compact-actions {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
  flex-shrink: 0;
  margin-left: auto;
}
.ext-step__pop {
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  left: auto;
  z-index: 952;
  width: min(48rem, calc(100vw - 2rem));
  max-height: min(60vh, 28rem);
  overflow-y: auto;
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
  background: var(--ext-panel-surface);
  box-shadow: 0 10px 24px rgb(0 0 0 / 0.7);
}
.ext-step__pop-inner {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-2);
  padding: var(--ext-space-3);
}
.ext-step__pop-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2);
  padding-bottom: var(--ext-space-2);
  border-bottom: 1px solid var(--ext-line);
}
.ext-step__pop-head h3 {
  margin: 0;
  color: var(--ext-gold);
  font: normal 1rem / 1.2 var(--ext-font-display);
}
.ext-step__pop-note {
  margin: 0;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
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
.ext-step .ext-step__skip {
  position: absolute;
  right: 0;
  background: var(--ext-panel);
}
.ext-step li:not(:hover, :focus-within) .ext-step__skip {
  opacity: 0;
}
</style>

<style>
.ext-step-shade {
  position: absolute;
  inset: 0;
  z-index: 950;
  background: rgb(0 0 0 / 0.65);
}
#overlay-window:has(> .ext-step-shade) .ext-step {
  z-index: 951 !important;
}
</style>
