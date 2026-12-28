<template>
  <div class="lf-home">
    <!-- O arquivo no jogo: é a única coisa que precisa de um clique a cada mudança. -->
    <section class="lf-file" :data-state="state.kind">
      <ExtIcon
        :name="
          state.kind === 'saved'
            ? 'check'
            : state.kind === 'blocked' || state.kind === 'error'
              ? 'warning'
              : 'note'
        "
        class="lf-file__icon"
      />
      <div class="lf-file__text">
        <strong>{{ name }}.filter</strong>
        <span role="status">{{ stateText }}</span>
        <span class="lf-muted">{{ t("loot_filter.reload_help", [name]) }}</span>
      </div>
      <div class="lf-file__actions">
        <ExtButton
          variant="primary"
          icon="save"
          :disabled="!nameOk"
          :loading="saving"
          :label="t(saving ? 'loot_filter.saving' : 'loot_filter.save')"
          @click="save"
        />
        <ExtSwitch
          v-model="autoSave"
          :title="t('loot_filter.auto_save_hint')"
          :disabled="!nameOk"
          >{{ t("loot_filter.auto_save") }}</ExtSwitch
        >
      </div>
    </section>
    <div v-if="blocked" class="lf-blocked" role="alert">
      <p class="lf-warn">
        <ExtIcon name="armour" class="lf-icon" />{{
          t("loot_filter.blocked_title")
        }}
      </p>
      <p>{{ t("loot_filter.blocked_manual", [name]) }}</p>
      <button
        type="button"
        class="lf-folder"
        :title="t('loot_filter.open_folder')"
        @click="openFolder"
      >
        <ExtIcon name="folder" class="lf-icon" /><span>{{
          blocked.folder
        }}</span>
      </button>
      <p v-if="folderError" class="lf-warn">{{ folderError }}</p>
      <div class="lf-paste-head">
        <span class="lf-muted"
          ><ExtIcon name="note" class="lf-icon" />{{
            t("loot_filter.paste_file", [name, lineCount])
          }}</span
        >
        <ExtButton @click="copy"
          ><ExtIcon name="copy" class="lf-icon" />{{
            t("loot_filter.copy_all")
          }}</ExtButton
        >
      </div>
      <textarea
        class="lf-paste"
        readonly
        rows="8"
        spellcheck="false"
        :value="generatedText"
        :aria-label="t('loot_filter.paste_file', [name, lineCount])"
        @focus="($event.target as HTMLTextAreaElement).select()"
      />
      <ExtFold class="lf-allow" :label="t('loot_filter.blocked_allow')">
        <ol>
          <li>{{ t("loot_filter.blocked_step1") }}</li>
          <li>{{ t("loot_filter.blocked_step2") }}</li>
          <li>
            {{ t("loot_filter.blocked_step3") }}
            <code class="lf-path">{{ blocked.appPath }}</code>
          </li>
        </ol>
      </ExtFold>
    </div>

    <section class="lf-section">
      <h3>{{ t("loot_filter.strictness") }}</h3>
      <div
        class="ext-theme ext-pieces"
        role="radiogroup"
        :aria-label="t('loot_filter.strictness')"
      >
        <button
          v-for="n in levels"
          :key="n"
          type="button"
          role="radio"
          class="ext-piece"
          :aria-checked="overrides.strictness === n"
          @click="setStrictness(n)"
        >
          <img class="ext-piece__art" :src="strictnessImage(n)" alt="" />
          <span>{{ t(`loot_filter.level_${n}`) }}</span>
        </button>
      </div>
      <div class="lf-seg__ends" aria-hidden="true">
        <span>{{ t("loot_filter.shows_more") }}</span>
        <i />
        <span>{{ t("loot_filter.shows_less") }}</span>
      </div>
      <p class="lf-chosen">
        <strong>{{ t(`loot_filter.level_${overrides.strictness}`) }}.</strong>
        {{ t(`loot_filter.desc_${overrides.strictness}`) }}
      </p>
      <ExtFold v-if="generated" :label="t('filter_preview.toggle')">
        <StrictnessPreview
          :level="overrides.strictness"
          :document="generated.doc"
          :document-at-level="documentAtStrictness"
        />
      </ExtFold>
    </section>

    <section class="lf-section">
      <h3>{{ t("loot_filter.look_title") }}</h3>
      <ExtTabs
        :model-value="overrides.style"
        :tabs="styleTabs"
        :label="t('loot_filter.style')"
        @update:model-value="onStyle"
      />
      <p v-if="sourceMeta?.fellBackToDefault" class="lf-warn" role="alert">
        <ExtIcon name="warning" />
        {{ t("loot_filter.style_fallback") }}
      </p>
      <div class="lf-options">
        <div>
          <ExtSwitch v-model="uniformFont">{{
            t("loot_filter.uniform_font")
          }}</ExtSwitch>
          <p class="lf-muted">{{ t("loot_filter.uniform_font_hint") }}</p>
        </div>
        <div>
          <ExtSwitch v-model="customSounds">{{
            t("loot_filter.custom_sounds")
          }}</ExtSwitch>
          <p class="lf-muted">{{ t("loot_filter.custom_sounds_hint") }}</p>
        </div>
      </div>
    </section>

    <!-- Quase ninguém mexe aqui mais de uma vez. -->
    <ExtFold class="lf-more" :open="!nameOk" :label="t('loot_filter.more')">
      <ExtField :label="t('loot_filter.file_name')">
        <span class="lf-name">
          <ExtInput
            v-model="filterName"
            maxlength="40"
            :aria-invalid="!nameOk"
          />
          <span class="lf-muted">.filter</span>
        </span>
      </ExtField>
      <p v-if="!nameOk" class="lf-warn" role="alert">
        {{ t("loot_filter.file_name_rule") }}
      </p>
      <div class="lf-actions">
        <ExtButton
          small
          icon="copy"
          :hint="t('loot_filter.copy_icon')"
          :label="t('loot_filter.copy')"
          @click="copy"
        />
        <ExtButton
          small
          icon="undo"
          variant="danger"
          :hint="t('loot_filter.reset_hint')"
          :label="
            t(confirming ? 'loot_filter.reset_confirm' : 'loot_filter.reset')
          "
          @click="reset"
        />
        <span v-if="copyMsg" class="lf-muted" role="status">{{ copyMsg }}</span>
      </div>
      <ExtFold
        v-if="orphans.length"
        :label="t('loot_filter.orphans', [orphans.length])"
      >
        <p class="lf-muted">{{ t("loot_filter.orphans_hint") }}</p>
        <ul>
          <li v-for="key in orphans" :key="key">{{ key }}</li>
        </ul>
      </ExtFold>

      <p v-if="sourceMeta" class="lf-muted">
        {{ t("loot_filter.base_info", [originLabel, shaLabel]) }}
        ·
        <a
          class="ext-link"
          href="https://github.com/NeverSinkDev/NeverSink-Filter-for-PoE2"
          target="_blank"
          rel="noopener"
          >{{ t("loot_filter.credit") }}</a
        >
      </p>
    </ExtFold>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from "vue";
import { isValidFilterName } from "@ipc/ext/loot-filter";
import {
  FILTER_STYLES,
  STRICTNESS_NAMES,
  type FilterStyleId,
  type StrictnessLevel,
} from "../../core/loot-filter/types";
import { openFilterFolder } from "../../adapters/host/loot-filter-client";
import { useExtI18n } from "../i18n";
import { strictnessImage } from "./loot-filter-options";
import StrictnessPreview from "./StrictnessPreview.vue";
import {
  documentAtStrictness,
  filterName,
  generated,
  generatedText,
  overrides,
  resetAll,
  autoSave,
  saveState,
  saveToGame,
  setStrictness,
  setStyle,
  sourceMeta,
  uniformFont,
  customSounds,
} from "./loot-filter-store";
import {
  ExtButton,
  ExtField,
  ExtFold,
  ExtIcon,
  ExtInput,
  ExtSwitch,
  ExtTabs,
} from "../components";

const { t } = useExtI18n();
const levels = STRICTNESS_NAMES.map((_, index) => index as StrictnessLevel);

const nameOk = computed(() => isValidFilterName(filterName.value.trim()));
const name = computed(() => filterName.value.trim());
const orphans = computed(() => generated.value?.orphans ?? []);

function styleLabel(s: FilterStyleId) {
  return s === "default"
    ? t("loot_filter.style_default")
    : s.charAt(0).toUpperCase() + s.slice(1);
}

const styleTabs = computed(() =>
  FILTER_STYLES.map((value) => ({ value, label: styleLabel(value) })),
);
function onStyle(value: string) {
  setStyle(value as FilterStyleId).catch(() => {});
}

const originLabel = computed(() =>
  t(`loot_filter.origin_${sourceMeta.value?.origin ?? "bundled"}`),
);
const shaLabel = computed(() =>
  sourceMeta.value?.sha
    ? sourceMeta.value.sha.slice(0, 7)
    : t("loot_filter.sha_bundled"),
);

const state = saveState;
const saving = computed(() => state.value.kind === "saving");
const savedTime = computed(() =>
  state.value.kind === "saved"
    ? state.value.at.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "",
);
/** Uma frase sobre o arquivo no jogo, sempre no mesmo lugar. */
const stateText = computed(() => {
  switch (state.value.kind) {
    case "saving":
      return t("loot_filter.saving");
    case "saved":
      return t("loot_filter.state_saved", [savedTime.value]);
    case "blocked":
      return t("loot_filter.state_blocked");
    case "error":
      return t("loot_filter.save_error", [state.value.code]);
    default:
      return t(
        autoSave.value ? "loot_filter.state_auto" : "loot_filter.state_idle",
      );
  }
});
/** Gravação negada pelo Windows: pasta para criar o arquivo à mão e executável a liberar. */
const blocked = computed(() =>
  state.value.kind === "blocked" ? state.value : null,
);
const folderError = ref("");
const lineCount = computed(() => generatedText.value.split("\n").length);
const copyMsg = ref("");

function save() {
  saveToGame().catch(() => undefined);
}

async function openFolder() {
  folderError.value = "";
  const result = await openFilterFolder();
  if (result.isErr())
    folderError.value = t("loot_filter.open_folder_error", [result.error.code]);
}

async function copy() {
  try {
    await navigator.clipboard.writeText(generatedText.value);
    copyMsg.value = t("loot_filter.copied");
  } catch {
    copyMsg.value = t("loot_filter.copy_error");
  }
}

// Restaurar exige segundo clique em até 4s.
const confirming = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

function reset() {
  if (!confirming.value) {
    confirming.value = true;
    timer = setTimeout(() => (confirming.value = false), 4000);
    return;
  }
  clearTimeout(timer);
  confirming.value = false;
  resetAll();
}

onBeforeUnmount(() => clearTimeout(timer));
</script>

<style scoped>
.lf-home {
  display: grid;
  gap: var(--ext-space-4);
}
.lf-home p {
  margin: 0;
}
.lf-file {
  --state: var(--ext-bronze);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-box);
  border: 1px solid var(--state);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.lf-file[data-state="saved"] {
  --state: var(--ext-verdict-run);
}
.lf-file[data-state="blocked"],
.lf-file[data-state="error"] {
  --state: var(--ext-verdict-skip);
}
.lf-file__icon {
  color: var(--state);
  font-size: 1.75rem;
}
.lf-file__text {
  display: grid;
  flex: 1 1 20rem;
  line-height: 1.4;
}
.lf-file__actions {
  display: grid;
  justify-items: end;
  gap: var(--ext-space-2);
}
/* A escala dos cartões, para ninguém precisar saber o que "rigor" quer dizer. */
.lf-seg__ends {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.lf-seg__ends i {
  flex: 1;
  height: 1px;
  background: linear-gradient(
    to right,
    var(--ext-verdict-run),
    var(--ext-verdict-skip)
  );
}
.lf-chosen strong {
  color: var(--ext-gold);
}
.lf-options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
  gap: var(--ext-space-3) var(--ext-space-4);
}
.lf-section {
  display: grid;
  gap: var(--ext-space-2);
}
.lf-section h3 {
  color: var(--ext-gold);
  font: normal var(--ext-text-box) var(--ext-font-display);
}
.lf-muted {
  color: var(--ext-muted);
  font-size: 0.8rem;
}
.lf-warn {
  color: var(--ext-verdict-skip);
}
.lf-blocked {
  display: grid;
  gap: var(--ext-space-2);
  padding: var(--ext-space-2) var(--ext-space-3);
  border: 1px solid var(--ext-verdict-skip);
}
.lf-blocked p {
  margin: 0;
}
.lf-folder {
  display: flex;
  align-items: center;
  justify-self: start;
  max-width: 100%;
  padding: 0;
  border: 0;
  background: none;
  color: var(--ext-gold);
  font: inherit;
  text-align: left;
  text-decoration: underline;
  cursor: pointer;
  word-break: break-all;
}
.lf-folder:hover {
  color: var(--ext-ink);
}
.lf-paste-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2);
}
.lf-paste {
  width: 100%;
  min-height: 9rem;
  resize: vertical;
  padding: var(--ext-space-2);
  border: 1px solid var(--ext-line);
  background: rgb(0 0 0 / 35%);
  color: var(--ext-ink);
  font:
    0.75rem/1.4 ui-monospace,
    Consolas,
    monospace;
  white-space: pre;
}
.lf-blocked ol {
  margin: 0;
  padding-left: var(--ext-space-4);
  display: grid;
  gap: var(--ext-space-1);
}
.lf-path {
  display: block;
  margin-top: var(--ext-space-1);
  font-size: 0.75rem;
  word-break: break-all;
  user-select: all;
}
.lf-icon {
  margin-right: var(--ext-space-2);
}
.lf-name {
  display: flex;
  align-items: center;
  gap: var(--ext-space-1);
}
.lf-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-2);
}
.lf-name .ext-inputbox {
  flex: 1;
}
</style>
