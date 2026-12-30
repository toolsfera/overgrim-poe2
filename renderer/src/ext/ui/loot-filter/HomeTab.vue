<template>
  <div class="lf-home">
    <section
      v-if="saveState.kind === 'error'"
      class="ext-part lf-blocked"
      data-tone="care"
      role="alert"
    >
      <p>
        <AppIcon name="warning" /><span>{{
          t("loot_filter.save_error", [saveState.code])
        }}</span>
      </p>
    </section>
    <section
      v-if="blocked"
      class="ext-part lf-blocked"
      data-tone="care"
      role="alert"
    >
      <p class="lf-warn">
        <AppIcon name="armour" class="lf-icon" />{{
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
        <AppIcon name="folder" class="lf-icon" /><span>{{
          blocked.folder
        }}</span>
      </button>
      <p v-if="folderError" class="lf-warn">{{ folderError }}</p>
      <div class="lf-paste-head">
        <span class="lf-muted"
          ><AppIcon name="note" class="lf-icon" />{{
            t("loot_filter.paste_file", [name, lineCount])
          }}</span
        >
        <AppButton @click="copy"
          ><AppIcon name="copy" class="lf-icon" />{{
            t("loot_filter.copy_all")
          }}</AppButton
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
      <AppCollapsible class="lf-allow" :label="t('loot_filter.blocked_allow')">
        <ol>
          <li>{{ t("loot_filter.blocked_step1") }}</li>
          <li>{{ t("loot_filter.blocked_step2") }}</li>
          <li>
            {{ t("loot_filter.blocked_step3") }}
            <code class="lf-path">{{ blocked.appPath }}</code>
          </li>
        </ol>
      </AppCollapsible>
    </section>
    <div class="lf-home__cols">
      <AppTopicBand
        :title="t('loot_filter.strictness')"
        :note="t('loot_filter.strictness_note')"
      >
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
      </AppTopicBand>
      <aside v-if="generated" class="ext-part lf-home__preview">
        <StrictnessPreview
          :level="overrides.strictness"
          :document="generated.doc"
          :document-at-level="documentAtStrictness"
        />
      </aside>
      <div class="lf-home__rest">
        <AppTopicBand
          :title="t('loot_filter.look_title')"
          :note="t('loot_filter.look_note')"
        >
          <AppTabs
            :model-value="overrides.style"
            :tabs="styleTabs"
            :label="t('loot_filter.style')"
            @update:model-value="onStyle"
          />
          <p v-if="sourceMeta?.fellBackToDefault" class="lf-warn" role="alert">
            <AppIcon name="warning" />
            {{ t("loot_filter.style_fallback") }}
          </p>
          <div class="lf-options">
            <div>
              <AppSwitch v-model="uniformFont">{{
                t("loot_filter.uniform_font")
              }}</AppSwitch>
              <p class="lf-muted">{{ t("loot_filter.uniform_font_hint") }}</p>
            </div>
          </div>
        </AppTopicBand>
        <AppTopicBand
          :title="t('loot_filter.sounds.title')"
          :note="t('loot_filter.sounds.note')"
        >
          <div>
            <AppSwitch v-model="customSounds">{{
              t("loot_filter.custom_sounds")
            }}</AppSwitch>
            <p class="lf-muted">{{ t("loot_filter.custom_sounds_hint") }}</p>
          </div>
          <SoundBoard v-if="customSounds" />
        </AppTopicBand>
        <AppTopicBand
          :title="t('loot_filter.map_icons.title')"
          :note="t('loot_filter.map_icons.note')"
        >
          <div>
            <AppSwitch v-model="mapIcons">{{
              t("loot_filter.map_icons.on")
            }}</AppSwitch>
            <p class="lf-muted">{{ t("loot_filter.map_icons.on_hint") }}</p>
          </div>
          <MapIconsPanel v-if="mapIcons" />
        </AppTopicBand>
        <AppTopicBand
          :title="t('loot_filter.file')"
          :note="t('loot_filter.reload_help', [name])"
        >
          <div>
            <AppSwitch v-model="autoSave" :disabled="!nameOk">{{
              t("loot_filter.auto_save")
            }}</AppSwitch>
            <p class="lf-muted">{{ t("loot_filter.auto_save_hint") }}</p>
          </div>
          <AppField :label="t('loot_filter.file_name')">
            <span class="lf-name">
              <AppInput
                v-model="filterName"
                maxlength="40"
                :aria-invalid="!nameOk"
              />
              <span class="lf-muted">.filter</span>
            </span>
          </AppField>
          <p v-if="!nameOk" class="lf-warn" role="alert">
            {{ t("loot_filter.file_name_rule") }}
          </p>
          <div class="lf-actions">
            <AppButton
              small
              icon="copy"
              :hint="t('loot_filter.copy_icon')"
              :label="t('loot_filter.copy')"
              @click="copy"
            />
            <AppButton
              small
              icon="undo"
              variant="danger"
              :hint="t('loot_filter.reset_hint')"
              :label="
                t(
                  confirming
                    ? 'loot_filter.reset_confirm'
                    : 'loot_filter.reset',
                )
              "
              @click="reset"
            />
            <span v-if="copyMsg" class="lf-muted" role="status">{{
              copyMsg
            }}</span>
          </div>
          <AppCollapsible
            v-if="orphans.length"
            :label="t('loot_filter.orphans', [orphans.length])"
          >
            <p class="lf-muted">{{ t("loot_filter.orphans_hint") }}</p>
            <ul>
              <li v-for="key in orphans" :key="key">{{ key }}</li>
            </ul>
          </AppCollapsible>

          <p v-if="sourceMeta" class="lf-muted">
            {{ t("loot_filter.base_info", [originLabel, shaLabel]) }}
            <a
              class="ext-link"
              href="https://github.com/NeverSinkDev/NeverSink-Filter-for-PoE2"
              target="_blank"
              rel="noopener"
              >{{ t("loot_filter.credit") }}</a
            >
          </p>
        </AppTopicBand>
      </div>
    </div>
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
import MapIconsPanel from "./MapIconsPanel.vue";
import SoundBoard from "./SoundBoard.vue";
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
  setStrictness,
  setStyle,
  sourceMeta,
  uniformFont,
  customSounds,
  mapIcons,
} from "./loot-filter-store";
import {
  AppTopicBand,
  AppButton,
  AppField,
  AppCollapsible,
  AppIcon,
  AppInput,
  AppSwitch,
  AppTabs,
} from "../components";

const { t } = useExtI18n();
const levels = STRICTNESS_NAMES.map((_, index) => index as StrictnessLevel);

const nameOk = computed(() => isValidFilterName(filterName.value.trim()));
const name = computed(() => filterName.value.trim());
const orphans = computed(() => generated.value?.orphans ?? []);

function styleLabel(text: FilterStyleId) {
  return text === "default"
    ? t("loot_filter.style_default")
    : text.charAt(0).toUpperCase() + text.slice(1);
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

/** Gravação negada pelo Windows: pasta para criar o arquivo à mão e executável a liberar. */
const blocked = computed(() =>
  saveState.value.kind === "blocked" ? saveState.value : null,
);
const folderError = ref("");
const lineCount = computed(() => generatedText.value.split("\n").length);
const copyMsg = ref("");

async function openFolder() {
  folderError.value = "";
  const result = await openFilterFolder();

  if (result.isErr()) {
    folderError.value = t("loot_filter.open_folder_error", [result.error.code]);
  }
}

async function copy() {
  try {
    await navigator.clipboard.writeText(generatedText.value);
    copyMsg.value = t("loot_filter.copied");
  } catch {
    copyMsg.value = t("loot_filter.copy_error");
  }
}

/** Restaurar exige segundo clique em até 4s. */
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
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ext-space-3);
  container-type: inline-size;
}
.lf-home__cols,
.lf-home__rest {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: var(--ext-space-3);
}
.lf-home__preview {
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
/* Com espaço, o chão fica à vista enquanto se muda o filtro. */
@container (min-width: 64rem) {
  .lf-home__cols {
    grid-template-columns: minmax(0, 1fr) minmax(22rem, 28%);
    /* A sobra de altura da prévia fica toda na última linha: abrir a comparação não empurra nada. */
    grid-template-rows: auto 1fr;
    align-items: start;
  }
  .lf-home__preview {
    position: sticky;
    top: var(--ext-space-2);
    grid-row: span 2;
    grid-column: 2;
  }
  .lf-home__rest {
    grid-column: 1;
  }
}
.lf-blocked {
  border-radius: var(--ext-radius);
}
.lf-home p {
  margin: 0;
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
.lf-muted {
  color: var(--ext-muted);
  font-size: 0.8rem;
}
.lf-warn {
  color: var(--ext-verdict-skip);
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
