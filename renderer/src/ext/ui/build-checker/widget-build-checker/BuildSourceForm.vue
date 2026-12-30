<template>
  <BuildStart
    v-model="code"
    :busy="busy"
    :guide-site="guideSite"
    :code-error="codeError"
    :pob-files="pobFiles"
    :plan-files="planFiles"
    :pob-file="pobFile"
    :plan-file="planFile"
    :pob-folder="pobFolder"
    :has-build="hasBuild"
    :has-guide="hasGuide"
    @load="emit('load')"
    @choose="(key, event) => emit('choose', key, event)"
  >
    <template v-if="pasted" #pasted>
      <p class="ext-bc__pasted">
        <span>{{ t("build_checker.pasted_active") }}</span>
        <AppButton
          @click="emit('clearPasted')"
          :label="t('build_checker.remove')"
        />
      </p>
    </template>
    <template #extras>
      <AppInsetGroup :title="t('build_checker.worn.title')">
        <p>{{ t("build_checker.worn.how") }}</p>
        <AppHotkeyLink :hotkey="wornHotkey" widget-type="ext-build-checker" />
      </AppInsetGroup>
      <AppInsetGroup :title="t('build_checker.link.title')">
        <p>{{ t("build_checker.link.text") }}</p>
        <div class="ext-bc__actions">
          <AppButton
            v-if="buildUrl"
            :href="buildUrl"
            class="ext-bc__link"
            :label="t('build_checker.link.open')"
          />
          <AppButton
            :aria-expanded="editingLink"
            @click="emit('toggleLink')"
            :label="
              t(buildUrl ? 'build_checker.link.edit' : 'build_checker.link.add')
            "
          />
        </div>
        <form
          v-if="editingLink"
          class="ext-bc__link-form"
          novalidate
          @submit.prevent="emit('saveLink')"
        >
          <AppField
            :label="t('build_checker.link.label')"
            class="ext-bc__guide-field"
          >
            <AppInput
              v-model.trim="linkDraft"
              type="url"
              :aria-invalid="linkError || undefined"
              @input="linkError = false"
            />
          </AppField>
          <div class="ext-bc__actions">
            <AppButton type="submit" :label="t('build_checker.link.save')" />
            <AppButton
              v-if="buildUrl"
              @click="emit('removeLink')"
              :label="t('build_checker.remove')"
            />
          </div>
          <p v-if="linkError" role="alert" class="ext-bc__error">
            {{ t("build_checker.link.invalid") }}
          </p>
        </form>
      </AppInsetGroup>
      <AppInsetGroup v-if="pobFile" :title="t('build_checker.trash.title')">
        <p>
          {{ t("build_checker.trash.text", { file: pobFile }) }}
        </p>
        <AppButton
          v-if="trashAsk !== pobFile"
          :disabled="busy"
          icon="trash"
          :label="t('build_checker.trash.tooltip')"
          class="ext-bc__trash"
          @click="trashAsk = pobFile"
        />
        <p v-else class="ext-bc__pasted" role="alert">
          <span>{{
            t("build_checker.trash.confirm", { file: trashAsk })
          }}</span>
          <span class="ext-bc__actions">
            <AppButton
              @click="emit('trash')"
              :label="t('build_checker.trash.confirm_button')"
            />
            <AppButton
              @click="trashAsk = null"
              :label="t('build_checker.trash.cancel')"
            />
          </span>
        </p>
      </AppInsetGroup>
    </template>
  </BuildStart>
</template>

<script lang="ts">
export default { name: "ExtBuildSourceForm" };
</script>

<script setup lang="ts">
import type { BuildFileEntry } from "@ipc/ext/build-files";
import {
  AppButton,
  AppField,
  AppHotkeyLink,
  AppInput,
  AppInsetGroup,
} from "../../components";
import { useExtI18n } from "../../i18n";
import BuildStart from "../BuildStart.vue";

/**
 * O formulário de escolher a build: os caminhos do `BuildStart` com o que é do Verificador nos
 * atalhos e extras (peça usada, link de referência e apagar o XML). O estado fica em quem chama,
 * para não se perder quando o formulário fecha.
 */
defineProps<{
  busy: boolean;
  guideSite: string | null;
  codeError: string;
  pobFiles: readonly BuildFileEntry[];
  planFiles: readonly BuildFileEntry[];
  pobFile: string | null;
  planFile: string | null;
  pobFolder: string | null;
  hasBuild: boolean;
  hasGuide: boolean;
  /** Há um código ou `.build` colado valendo no lugar dos arquivos. */
  pasted: boolean;
  wornHotkey: string | null;
  buildUrl: string | null;
  editingLink: boolean;
}>();
const code = defineModel<string>({ required: true });
const linkDraft = defineModel<string>("linkDraft", { required: true });
const linkError = defineModel<boolean>("linkError", { required: true });
/** O arquivo que espera a confirmação para ir à lixeira. */
const trashAsk = defineModel<string | null>("trashAsk", { required: true });
const emit = defineEmits<{
  (
    event:
      | "load"
      | "clearPasted"
      | "toggleLink"
      | "saveLink"
      | "removeLink"
      | "trash",
  ): void;
  (eventName: "choose", key: "pobFile" | "planFile", event: Event): void;
}>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-bc__trash {
  align-self: flex-start;
  justify-self: start;
}
.ext-bc__link-form {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--ext-space-2);
}
.ext-bc__guide-field {
  flex: 1 1 13rem;
  min-width: 0;
}
.ext-bc__link {
  text-decoration: none;
}
.ext-bc__link-form .ext-bc__error {
  flex-basis: 100%;
}
.ext-bc__actions {
  display: flex;
  flex-shrink: 0;
  gap: var(--ext-space-2);
}
.ext-bc__pasted {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--ext-space-2);
  margin: 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
</style>
<style scoped src="./checker-text.css"></style>
