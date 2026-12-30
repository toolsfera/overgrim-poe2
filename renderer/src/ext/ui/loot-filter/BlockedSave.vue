<template>
  <section class="ext-part lf-blocked" data-tone="care" role="alert">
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
      <AppIcon name="folder" class="lf-icon" /><span>{{ folder }}</span>
    </button>
    <p v-if="folderError" class="lf-warn">{{ folderError }}</p>
    <div class="lf-paste-head">
      <span class="lf-muted"
        ><AppIcon name="note" class="lf-icon" />{{
          t("loot_filter.paste_file", [name, lineCount])
        }}</span
      >
      <AppButton @click="emit('copy')"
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
          <code class="lf-path">{{ appPath }}</code>
        </li>
      </ol>
    </AppCollapsible>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { openFilterFolder } from "../../adapters/host/loot-filter-client";
import { AppButton, AppCollapsible, AppIcon } from "../components";
import { useExtI18n } from "../i18n";
import { generatedText } from "./loot-filter-store";

/** O Windows negou a gravação: a pasta para criar o arquivo à mão e o executável a liberar. */
defineProps<{ name: string; folder: string; appPath: string }>();
const emit = defineEmits<{ (event: "copy"): void }>();
const { t } = useExtI18n();

const folderError = ref("");
const lineCount = computed(() => generatedText.value.split("\n").length);

async function openFolder() {
  folderError.value = "";
  const result = await openFilterFolder();

  if (result.isErr()) {
    folderError.value = t("loot_filter.open_folder_error", [result.error.code]);
  }
}
</script>

<style scoped>
.lf-blocked {
  border-radius: var(--ext-radius);
}
.lf-blocked p {
  margin: 0;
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
</style>
