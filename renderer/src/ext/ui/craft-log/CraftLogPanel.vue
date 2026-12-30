<template>
  <section
    class="ext-theme ext-craftlog"
    :class="{ 'ext-craftlog--embedded': embedded }"
  >
    <ColumnTitle v-if="embedded" id="craft">
      <AppTabs
        v-if="steps.length > 1"
        :model-value="pinned === null ? view : null"
        :tabs="viewTabs"
        @update:model-value="showView"
      />
    </ColumnTitle>
    <AppWindowBanner
      v-else
      compact
      art="upgrade"
      :title="t('craft_log.name')"
    />

    <div class="ext-craftlog__body">
      <AppCallout
        v-if="simpleCopy"
        tone="warn"
        :text="t('craft_log.simple_copy')"
      />

      <AppEmptyState
        v-if="!open"
        scene="craft"
        compact
        :headline="t('empty_state.craft_log_headline')"
        :title="t('craft_log.empty_title')"
      >
        <ol class="ext-craftlog__how">
          <li v-for="n in 3" :key="n">
            {{ t(`craft_log.how.${n}`, { key: hotkey }) }}
          </li>
        </ol>
        <AppButton
          v-if="!embedded && hasSettings"
          small
          variant="primary"
          icon="settings"
          :label="t('empty_state.craft_log_set_hotkey')"
          @click="openSettings"
        />
      </AppEmptyState>

      <template v-else>
        <div v-if="!embedded" class="ext-craftlog__item">
          <AppItemSlot size="2.5rem" :image="itemIcon(now.base)" />
          <AppSelect
            v-model="openCraftId"
            class="ext-craftlog__pick"
            :aria-label="t('craft_log.item')"
            :options="itemOptions"
          />
          <AppButton
            icon-only
            variant="ghost"
            icon="trash"
            :label="t('craft_log.forget')"
            @click="forgetCraft(open.id)"
          />
        </div>

        <!-- O que fazer agora de um lado; o que o último orbe mudou, do outro. -->
        <div class="ext-craftlog__cols">
          <OrbAdvice
            v-if="pinned === null && lastCaptured?.id === open.id"
            :item="lastCaptured.item"
          />
          <div class="ext-craftlog__changes">
            <template v-if="open.steps.length < 2">
              <div v-if="now.corrupted" class="ext-craftlog__head">
                <AppBadge tone="bad" :label="t('craft_log.corrupted')" />
              </div>
              <AppCallout
                :text="
                  now.corrupted
                    ? t('craft_log.locked_corrupted')
                    : locked
                      ? t('craft_log.not_craftable')
                      : t('craft_log.first', { key: hotkey })
                "
              />
            </template>
            <template v-else>
              <AppTabs
                v-if="!embedded"
                :model-value="pinned === null ? view : null"
                :tabs="viewTabs"
                @update:model-value="showView"
              />

              <div class="ext-craftlog__head">
                <AppBadge
                  v-if="actionName"
                  tone="gold"
                  :label="actionName"
                  :hint="t('craft_log.probably')"
                />
                <AppBadge
                  v-if="diff.rarity"
                  :label="`${t(`craft_log.rarity.${diff.rarity.before}`)} → ${t(`craft_log.rarity.${diff.rarity.after}`)}`"
                />
                <AppBadge
                  v-if="diff.corrupted"
                  tone="bad"
                  :label="t('craft_log.corrupted')"
                />
                <AppBadge
                  v-if="verdict"
                  :tone="
                    verdict === 'better'
                      ? 'good'
                      : verdict === 'worse'
                        ? 'bad'
                        : 'muted'
                  "
                  :label="t(`craft_log.verdict.${verdict}`)"
                />
              </div>

              <table v-if="changes.length" class="ext-craftlog__table">
                <thead>
                  <tr>
                    <th>{{ t("craft_log.before") }}</th>
                    <th>{{ t("craft_log.after") }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="(row, i) in changes"
                    :key="i"
                    :data-kind="row.kind"
                  >
                    <td>
                      <span v-if="row.before" class="ext-line">
                        <AppIcon name="minus" v-if="row.kind === 'removed'" />
                        {{ row.before }}
                      </span>
                    </td>
                    <td>
                      <span v-if="row.after" class="ext-line">
                        <AppIcon
                          :data-dir="
                            row.kind !== 'added' &&
                            ((row.delta ?? 0) < 0 ? 'down' : 'up')
                          "
                          :name="
                            row.kind === 'added'
                              ? 'plus'
                              : (row.delta ?? 0) < 0
                                ? 'arrow-down'
                                : 'arrow-up'
                          "
                        />
                        {{ row.after }}
                      </span>
                      <AppBadge
                        v-if="row.reason"
                        :tone="row.kind === 'removed' ? 'bad' : 'good'"
                        :label="row.reason"
                      />
                    </td>
                  </tr>
                </tbody>
              </table>
              <AppCallout
                v-else
                :text="
                  diff.corrupted
                    ? t('craft_log.no_changes_corrupted')
                    : t('craft_log.no_changes')
                "
              />
              <AppCollapsible
                v-if="kept.length"
                class="ext-craftlog__kept"
                :label="
                  t('craft_log.unchanged', { n: kept.length }, kept.length)
                "
              >
                <ul>
                  <li v-for="label in kept" :key="label">{{ label }}</li>
                </ul>
              </AppCollapsible>
              <AppCallout v-if="!fitBuild" :text="t('craft_log.no_build')" />

              <ol
                class="ext-craftlog__steps"
                :aria-label="t('craft_log.timeline')"
              >
                <li v-for="step in timeline" :key="step.index">
                  <button
                    type="button"
                    class="ext-tabs__tab"
                    :aria-selected="step.index === toIndex && view === 'last'"
                    :disabled="step.index === 0"
                    @click="pinned = step.index"
                  >
                    {{ step.label }}
                    <span class="ext-tabs__count">{{ step.time }}</span>
                  </button>
                </li>
              </ol>
            </template>
          </div>
        </div>
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, inject, ref, watch } from "vue";
import type { ItemCategory } from "@/parser";
import type {
  WidgetManager,
  PriceCheckWidget,
} from "../../adapters/ee2/overlay";
import { AppConfig } from "../../adapters/ee2/config";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import { itemIcon, localItemName } from "../../adapters/ee2-data/crafting-text";
import { fitWeight } from "../../core/build-checker/build-fit";
import {
  diffItems,
  type CraftAction,
  type ItemSnapshot,
} from "../../core/crafting/item-diff";
import { useFitBuild } from "../build-checker/use-fit-build";
import {
  AppBadge,
  AppWindowBanner,
  AppButton,
  AppEmptyState,
  AppCollapsible,
  AppIcon,
  AppCallout,
  AppSelect,
  AppItemSlot,
  AppTabs,
} from "../components";
import { formatNumber, intlLocale, useExtI18n } from "../i18n";
import { OPTION_ITEM, useWorkshopSteps } from "../upgrade/workshop-steps";
import {
  craftHistory,
  forgetCraft,
  lastCaptured,
  openCraftId,
  simpleCopy,
} from "./craft-log-store";
import ColumnTitle from "../pricing/ColumnTitle.vue";
import OrbAdvice from "./OrbAdvice.vue";

/** `embedded`: ao lado do preço, já no item checado, sem banner nem lista de itens. */
const wm = inject<WidgetManager | null>("wm", null);
const hasSettings = computed(() =>
  Boolean(wm?.widgets.value.some((widget) => widget.wmType === "settings")),
);

function openSettings() {
  const settings = wm?.widgets.value.find(
    (widget) => widget.wmType === "settings",
  );

  if (settings && wm) {
    wm.show(settings.wmId);
  }
}

const props = defineProps<{ embedded?: boolean }>();
const { t, locale } = useExtI18n();
const { reasonText } = useWorkshopSteps();

const hotkey = computed(
  () =>
    (props.embedded
      ? AppConfig<PriceCheckWidget>("price-check")?.hotkeyLocked
      : getAddonSettings(AppConfig()).craftLog.hotkey) ??
    t("craft_log.the_hotkey"),
);
const open = computed(
  () =>
    craftHistory.value.find((history) => history.id === openCraftId.value) ??
    craftHistory.value[0],
);
watch(
  open,
  (value) => {
    if (value && value.id !== openCraftId.value) {
      openCraftId.value = value.id;
    }
  },
  { immediate: true },
);
const itemOptions = computed(() =>
  craftHistory.value.map(({ id, steps }) => ({
    value: id,
    label: `${steps[steps.length - 1].name} · ${t("craft_log.steps", { n: steps.length - 1 }, steps.length - 1)}`,
  })),
);

const view = ref<"last" | "total">("last");
const viewTabs = computed(() =>
  (["last", "total"] as const).map((value) => ({
    value,
    label: t(`craft_log.view.${value}`),
  })),
);
/** Passo escolhido na linha do tempo; `null` acompanha o mais novo. */
const pinned = ref<number | null>(null);
watch(
  () => [open.value?.id, open.value?.steps.length],
  () => (pinned.value = null),
);

function showView(value: "last" | "total") {
  view.value = value;
  pinned.value = null;
}

const steps = computed<ItemSnapshot[]>(() => open.value?.steps ?? []);
const now = computed(() => steps.value[steps.value.length - 1]);
const locked = computed(() =>
  Boolean(
    now.value?.corrupted ||
    (lastCaptured.value?.id === open.value?.id &&
      (lastCaptured.value.item.isMirrored ||
        lastCaptured.value.item.isSanctified ||
        lastCaptured.value.item.isUnmodifiable)),
  ),
);
const toIndex = computed(() => pinned.value ?? steps.value.length - 1);
const fromIndex = computed(() =>
  pinned.value === null && view.value === "total" ? 0 : toIndex.value - 1,
);
const diff = computed(() =>
  diffItems(steps.value[fromIndex.value], steps.value[toIndex.value]),
);

function nameOf(action: CraftAction | undefined): string {
  return action ? localItemName(OPTION_ITEM[action]) : "";
}

/** Vários passos juntos não têm uma moeda só. */
const actionName = computed(() =>
  toIndex.value - fromIndex.value === 1 ? nameOf(diff.value.action) : "",
);

const { fitBuild, reasonsFor } = useFitBuild(
  () => now.value?.category as ItemCategory | undefined,
);
interface ChangeRow {
  kind: "added" | "removed" | "changed";
  before?: string;
  after?: string;
  delta?: number;
  reason?: string;
}
const changes = computed<ChangeRow[]>(() => {
  const mods = diff.value.stats.flatMap((change): ChangeRow[] => {
    if (change.kind === "kept") {
      return [];
    }

    const stat = change.kind === "removed" ? change.before : change.after;
    const reason = reasonsFor(stat.label, [stat.ref])[0];
    return [
      {
        kind: change.kind,
        before: change.kind === "added" ? undefined : change.before.label,
        after: change.kind === "removed" ? undefined : change.after.label,
        delta: change.kind === "changed" ? change.delta : undefined,
        reason: reason && reasonText(reason),
      },
    ];
  });
  const props = diff.value.props.map(({ prop, before, after }): ChangeRow => {
    const label = t(`craft_log.props.${prop}`);
    return {
      kind: "changed",
      before: `${label}: ${formatNumber(before, locale.value)}`,
      after: `${label}: ${formatNumber(after, locale.value)}`,
      delta: after - before,
    };
  });
  return [...mods, ...props];
});
const kept = computed(() =>
  diff.value.stats.flatMap((stat) =>
    stat.kind === "kept" ? [stat.after.label] : [],
  ),
);

/** Compara quanto os mods de cada lado ajudam a build; valor que subiu desempata. */
const verdict = computed(() => {
  if (!fitBuild.value) {
    return undefined;
  }

  let score = 0;

  for (const change of diff.value.stats) {
    if (change.kind === "kept") {
      continue;
    }

    const stat = change.kind === "removed" ? change.before : change.after;
    const weight = fitWeight(reasonsFor(stat.label, [stat.ref]));

    if (change.kind === "added") {
      score += weight;
    } else if (change.kind === "removed") {
      score -= weight;
    } else if (change.delta && change.before.value) {
      score += (weight * change.delta) / Math.abs(change.before.value);
    }
  }

  if (Math.abs(score) < 0.005) {
    return "same";
  }

  return score > 0 ? "better" : "worse";
});

const time = computed(
  () =>
    new Intl.DateTimeFormat(intlLocale(locale.value), {
      hour: "2-digit",
      minute: "2-digit",
    }),
);
const timeline = computed(() =>
  steps.value
    .map((step, index) => ({
      index,
      time: time.value.format(step.at),
      label: index
        ? nameOf(diffItems(steps.value[index - 1], step).action) ||
          t("craft_log.unknown_action")
        : t("craft_log.start"),
    }))
    .reverse(),
);
</script>

<style scoped>
.ext-craftlog {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-3);
  width: 28rem;
  max-height: 90vh;
  padding: var(--ext-window-pad);
  overflow-y: auto;
  background: var(--ext-panel-surface);
  font-size: var(--ext-text-md);
}
.ext-craftlog__body,
.ext-craftlog__changes {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: var(--ext-space-3);
}
.ext-craftlog__cols {
  display: grid;
  gap: var(--ext-space-4);
}
/* Na janela do item é um quadro como os outros: a faixa fica, o corpo rola. */
.ext-craftlog--embedded {
  gap: 0;
  width: auto;
  max-height: none;
  min-height: 0;
  padding: 0;
  overflow: hidden;
}
.ext-craftlog--embedded > .ext-craftlog__body {
  container-type: inline-size;
  min-height: 0;
  padding: var(--ext-space-4);
  overflow-y: auto;
}
@container (min-width: 50rem) {
  .ext-craftlog__cols:has(> .ext-orb) {
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    align-items: start;
  }
}
.ext-craftlog__how {
  margin: 0;
  padding-left: 1.25rem;
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
  line-height: 1.45;
  text-align: left;
  list-style: decimal;
}
.ext-craftlog__item,
.ext-craftlog__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-craftlog__pick {
  flex: 1;
  min-width: 0;
}
.ext-craftlog__table {
  width: 100%;
  table-layout: fixed;
  border-collapse: separate;
  border-spacing: 0 4px;
}
.ext-craftlog__table th {
  padding: var(--ext-space-1) var(--ext-space-2);
  background: var(--ext-panel-raised);
  color: var(--ext-muted);
  font-weight: normal;
  text-align: left;
}
.ext-craftlog__table td {
  padding: var(--ext-space-1) var(--ext-space-2);
  vertical-align: top;
}
.ext-craftlog__table tbody tr:nth-child(even) > td {
  background: color-mix(in srgb, var(--ext-ink) 3%, transparent);
}
.ext-craftlog__table td + td {
  border-left: var(--ext-hairline);
}
.ext-craftlog__table i {
  margin-right: var(--ext-space-1);
  font-size: var(--ext-text-xs);
}
.ext-craftlog__table .ext-badge {
  margin-left: var(--ext-space-1);
}
.ext-craftlog__table td:first-child {
  color: var(--ext-muted);
}
[data-kind="added"] td:last-child,
.ext-craftlog__table .ext-icon[data-dir="up"] {
  color: var(--ext-verdict-run);
}
[data-kind="removed"] td:first-child,
.ext-craftlog__table .ext-icon[data-dir="down"] {
  color: var(--ext-verdict-skip);
}
.ext-craftlog__kept {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
.ext-craftlog__kept ul {
  margin: var(--ext-space-1) 0 0;
  padding-left: var(--ext-space-3);
}
.ext-craftlog__steps {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-1);
  margin: var(--ext-space-2) 0 0;
  padding: 0;
  list-style: none;
}
</style>
