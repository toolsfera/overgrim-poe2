<template>
  <div class="ext-overrides">
    <div class="ext-overrides__toolbar">
      <AppInput
        v-model="search"
        class="ext-overrides__search"
        type="search"
        :placeholder="t('settings.waystone.search')"
        :aria-label="t('settings.waystone.search')"
      />
      <button
        v-if="overrides.length"
        type="button"
        class="ext-link"
        @click="resetAll"
      >
        {{ t("settings.waystone.reset", overrides.length) }}
      </button>
    </div>

    <p v-if="undo" class="ext-overrides__note">
      {{ t("settings.waystone.reset_done") }}
      <button type="button" class="ext-link" @click="restore">
        {{ t("settings.waystone.undo") }}
      </button>
    </p>

    <p v-if="!rows.length" class="ext-overrides__note">
      {{
        searching
          ? t("settings.waystone.no_match")
          : t("settings.waystone.empty")
      }}
    </p>
    <template v-else>
      <p v-if="searching && total > rows.length" class="ext-overrides__note">
        {{ t("settings.waystone.results", { shown: rows.length, total }) }}
      </p>
      <ul class="ext-overrides__list">
        <li
          v-for="row in rows"
          :key="row.mod.statRef"
          class="ext-overrides__row"
          :class="{ 'ext-overrides__row--changed': row.override }"
        >
          <span class="ext-overrides__text">{{ row.mod.text }}</span>
          <span class="ext-overrides__preset">
            {{ t("settings.waystone.preset_label") }}:
            {{ ruleLabel(row.presetRule) }}
          </span>
          <AppSelect
            :aria-label="t('settings.waystone.decision_label')"
            :model-value="row.override?.decision ?? 'preset'"
            @change="choose(row.mod.statRef, $event)"
          >
            <option v-for="choice in CHOICES" :key="choice" :value="choice">
              {{ t(`settings.waystone.decision.${choice}`) }}
            </option>
          </AppSelect>
          <AppSelect
            v-if="row.override?.decision === 'warning'"
            :aria-label="t('settings.waystone.severity')"
            :model-value="
              row.override.severity ?? row.presetRule?.severity ?? 1
            "
            @change="chooseSeverity(row.mod.statRef, $event)"
          >
            <option v-for="s in SEVERITIES" :key="s" :value="s">
              {{ t(`waystone.severity.${s}`) }}
            </option>
          </AppSelect>
          <span v-else />
        </li>
      </ul>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import {
  buildDangerRules,
  type DangerRule,
} from "../../core/waystone/evaluate-waystone";
import {
  applyOverrideChoice,
  type OverrideChoice,
} from "../../core/waystone/settings";
import type {
  Severity,
  UserModOverride,
  WaystonePreset,
} from "../../core/waystone/types";
import type { AreaMod } from "../../adapters/ee2-data/area-mods";
import { useExtI18n } from "../i18n";
import { overrideRows } from "./override-rows";
import { AppInput, AppSelect } from "../components";

/**
 * Ajuste fino por mod, por cima dos presets ativos. Sem busca, lista só o que
 * o usuário já mudou; a busca é o caminho para ajustar um mod novo.
 */
const props = defineProps<{
  mods: AreaMod[];
  /** Presets ativos (base + escolhidos), para mostrar o que já fazem com cada mod. */
  presets: WaystonePreset[];
  overrides: UserModOverride[];
}>();

const emit = defineEmits<{
  (event: "update:overrides", overrides: UserModOverride[]): void;
}>();

const { t } = useExtI18n();

const CHOICES: OverrideChoice[] = ["preset", "ignore", "warning", "deadly"];
const SEVERITIES: Severity[] = [1, 2, 3];

const search = ref("");
const searching = computed(() => search.value.trim().length > 0);

const presetRules = computed(() => buildDangerRules(props.presets, []));
const result = computed(() =>
  overrideRows(props.mods, search.value, presetRules.value, props.overrides),
);
const rows = computed(() => result.value.rows);
const total = computed(() => result.value.total);

function ruleLabel(rule: DangerRule | undefined): string {
  if (!rule) {
    return t("settings.waystone.preset_none");
  }

  return rule.decision === "deadly"
    ? t("waystone.deadly")
    : t(`waystone.severity.${rule.severity}`);
}

/** Lista antes do "desfazer todas", para o "voltar". */
const undo = ref<UserModOverride[] | null>(null);

function update(next: UserModOverride[]) {
  undo.value = null;
  emit("update:overrides", next);
}

function resetAll() {
  const previous = props.overrides;
  emit("update:overrides", []);
  undo.value = previous;
}

function restore() {
  if (undo.value) {
    emit("update:overrides", undo.value);
  }

  undo.value = null;
}

function choose(statRef: string, event: Event) {
  const choice = (event.target as HTMLSelectElement).value as OverrideChoice;
  const severity = presetRules.value.get(statRef)?.severity;
  update(applyOverrideChoice(props.overrides, statRef, choice, severity));
}

function chooseSeverity(statRef: string, event: Event) {
  const severity = Number(
    (event.target as HTMLSelectElement).value,
  ) as Severity;
  update(applyOverrideChoice(props.overrides, statRef, "warning", severity));
}
</script>

<style scoped>
.ext-overrides__toolbar {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
}
.ext-overrides__search {
  flex: 1 1 16rem;
  max-width: 32rem;
}
.ext-overrides__note {
  margin: var(--ext-space-2) 0 0;
  color: var(--ext-muted);
}
.ext-overrides__list {
  max-height: 22rem;
  overflow-y: auto;
  margin: var(--ext-space-2) 0 0;
  padding: 0;
  list-style: none;
}
.ext-overrides__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 9rem 10rem 8rem;
  align-items: center;
  gap: var(--ext-space-2);
  padding: var(--ext-space-1) 0;
  border-bottom: 1px solid var(--ext-line);
}
.ext-overrides__row--changed .ext-overrides__text {
  color: var(--ext-gold);
}
.ext-overrides__text {
  white-space: pre-line;
}
.ext-overrides__preset {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
</style>
