<template>
  <div class="ext-bstart">
    <ExtTabs v-model="tab" nav :tabs="tabs" />
    <div v-if="tab === 'build'" class="ext-bstart__ways">
      <section
        v-for="way in ways"
        :key="way.key"
        :data-pending="way.missing || undefined"
      >
        <ExtIcon :name="way.icon" />
        <div>
          <h3>{{ t(`build_checker.start.${way.id}.title`) }}</h3>
          <p>{{ t(`build_checker.start.${way.id}.text`) }}</p>
          <p
            v-if="way.missing && !(way.id === 'pob' && noPob)"
            class="ext-bstart__error"
          >
            {{ t(`build_checker.start.pending.${way.id}`) }}
          </p>
          <PobInstallGuide v-if="way.id === 'pob' && noPob" />
          <p v-else-if="!way.files.length" class="ext-bstart__none">
            {{ t(`build_checker.start.${way.id}.none`, { folder: pobFolder }) }}
          </p>
          <ExtSelect
            v-else
            :model-value="way.file ?? ''"
            :aria-label="t(`build_checker.start.${way.id}.title`)"
            @change="emit('choose', way.key, $event)"
          >
            <option value="">{{ t("build_checker.start.pick") }}</option>
            <option v-for="f in way.files" :key="f.file" :value="f.file">
              {{ f.file }}
            </option>
          </ExtSelect>
          <PobOpenButton v-if="way.id === 'pob'" />
          <ExtFold
            v-if="!(way.id === 'pob' && noPob)"
            :label="t('build_checker.start.how')"
          >
            <ol>
              <li v-for="n in 3" :key="n">
                {{ t(`build_checker.start.${way.id}.steps.${n}`) }}
              </li>
            </ol>
          </ExtFold>
        </div>
      </section>
    </div>
    <form
      v-if="tab === 'build'"
      class="ext-bstart__main"
      @submit.prevent="emit('load')"
    >
      <h3>{{ t("build_checker.start.link.title") }}</h3>
      <div>
        <ExtInput
          :model-value="modelValue"
          :placeholder="t('build_checker.start.paste')"
          :aria-label="t('build_checker.start.paste')"
          @update:model-value="emit('update:modelValue', String($event).trim())"
        />
        <ExtButton
          type="submit"
          :variant="hasBuild ? 'primary' : 'cta'"
          :loading="busy"
          :disabled="!modelValue || !!guideSite"
          :label="t('build_checker.load_code')"
        />
      </div>
      <GuidePageHelp v-if="guideSite" :site="guideSite" />
      <p v-else-if="codeError" class="ext-bstart__error" role="alert">
        {{ codeError }}
      </p>
      <p v-else>{{ t("build_checker.start.accepts") }}</p>
      <slot name="pasted" />
      <ExtFold :label="t('build_checker.start.how')">
        <ol>
          <li v-for="n in 3" :key="n">
            {{ t(`build_checker.start.link.steps.${n}`) }}
          </li>
        </ol>
      </ExtFold>
    </form>
    <template v-if="tab === 'build' && !hasBuild">
      <BuildTemplateGuide v-if="!planFile" />
      <p>{{ t("build_checker.start.without") }}</p>
    </template>
    <slot v-if="tab === 'extras'" name="extras" />
  </div>
</template>

<script lang="ts">
export default { name: "ExtBuildStart" };
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import type { BuildFileEntry } from "@ipc/ext/build-files";
import {
  ExtButton,
  ExtFold,
  ExtIcon,
  ExtInput,
  ExtSelect,
  ExtTabs,
} from "../components";
import { useExtI18n } from "../i18n";
import BuildTemplateGuide from "./BuildTemplateGuide.vue";
import GuidePageHelp from "./GuidePageHelp.vue";
import { pobStatus } from "./pob-app-store";
import PobInstallGuide from "./PobInstallGuide.vue";
import PobOpenButton from "./PobOpenButton.vue";

/**
 * De onde vem a build, tudo numa tela: primeiro o personagem e o guia; o link, embaixo, vale no lugar do arquivo. O que é
 * complementar (atalho, link do guia, apagar arquivo) fica na outra aba, sem repetir nada daqui.
 */
const props = defineProps<{
  modelValue: string;
  /** O site, quando o que foi colado é a página de um guia ou personagem. */
  guideSite: string | null;
  /** Por que o que foi colado não carregou. */
  codeError: string;
  busy: boolean;
  pobFiles: readonly BuildFileEntry[];
  planFiles: readonly BuildFileEntry[];
  pobFile: string | null;
  planFile: string | null;
  /** Onde o PoB guarda as builds, para dizer onde salvar. */
  pobFolder: string | null;
  hasBuild: boolean;
  hasGuide: boolean;
}>();
const emit = defineEmits<{
  (e: "update:modelValue", value: string): void;
  (e: "choose", key: "pobFile" | "planFile", event: Event): void;
  (e: "load"): void;
}>();
const { t } = useExtI18n();

const tab = ref<"build" | "extras">("build");
const tabs = computed(() =>
  (["build", "extras"] as const).map((value) => ({
    value,
    label: t(`build_checker.start.tabs.${value}`),
  })),
);

/** Com build salva, o PoB existe em algum lugar: só não foi achado, e a lista ainda serve. */
const noPob = computed(
  () => !!pobStatus.value && !pobStatus.value.exe && !props.pobFiles.length,
);

const ways = computed(
  () =>
    [
      {
        id: "pob",
        key: "pobFile",
        icon: "person",
        files: props.pobFiles,
        file: props.pobFile,
        missing: !props.hasBuild,
      },
      {
        id: "plan",
        key: "planFile",
        icon: "book",
        files: props.planFiles,
        file: props.planFile,
        missing: !props.hasGuide,
      },
    ] as const,
);
</script>

<style scoped>
.ext-bstart {
  display: grid;
  gap: var(--ext-space-4);
  margin: var(--ext-space-4) 0;
}
.ext-bstart p {
  margin: 0;
  color: var(--ext-muted);
}
.ext-bstart__main {
  display: grid;
  gap: var(--ext-space-3);
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-bstart h3 {
  margin: 0;
  font: normal var(--ext-text-title) var(--ext-font-display);
}
.ext-bstart__main > div {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-bstart__main > div > :first-child {
  flex: 1;
}
.ext-bstart__ways {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
  gap: var(--ext-space-3);
}
.ext-bstart__ways section {
  display: flex;
  gap: var(--ext-space-3);
  align-items: flex-start;
  padding: var(--ext-pad-box);
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-bstart__ways section > .ext-icon {
  color: var(--ext-gold);
  font-size: 1.5rem;
}
.ext-bstart__ways section > div {
  display: grid;
  flex: 1;
  gap: var(--ext-space-2);
  align-content: start;
  min-width: 0;
}
.ext-bstart__ways section > div > .ext-button {
  justify-self: start;
}
.ext-bstart ol,
.ext-bstart :deep(ol) {
  display: grid;
  gap: var(--ext-space-1);
  margin: 0;
  padding-inline-start: 1.25rem;
  list-style: decimal;
}
.ext-bstart .ext-bstart__none {
  color: var(--ext-ink);
  overflow-wrap: anywhere;
}
.ext-bstart .ext-bstart__error {
  color: var(--ext-verdict-skip);
}
</style>
