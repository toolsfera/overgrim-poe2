<template>
  <div class="ext-bstart">
    <AppTabs v-if="hasBuild" v-model="tab" nav :tabs="tabs" />
    <template v-if="tab === 'build'">
      <AppNextActionBanner
        v-if="!hasBuild"
        :image="widgetImage('ext-build-checker')"
        :eyebrow="t('build_checker.start.first')"
        :title="t('build_checker.start.title')"
      >
        <p>{{ t("build_checker.start.gain") }}</p>
        <small>{{ t("build_checker.start.without") }}</small>
      </AppNextActionBanner>

      <AppTopicBand
        v-for="way in ways"
        :key="way.key"
        :title="t(`build_checker.start.${way.id}.title`)"
        :note="t(`build_checker.start.${way.id}.text`)"
      >
        <template #note>
          <AppBadge
            :tone="way.missing ? 'muted' : 'good'"
            :icon="way.missing ? undefined : 'check'"
            :label="
              t(
                way.missing
                  ? `build_checker.start.pending.${way.id}`
                  : 'build_checker.start.chosen',
              )
            "
          />
        </template>
        <PobInstallGuide v-if="way.id === 'pob' && noPob" />
        <template v-else>
          <div v-if="way.files.length" class="ext-bstart__pick">
            <AppSelect
              :model-value="way.file ?? ''"
              :aria-label="t(`build_checker.start.${way.id}.title`)"
              @change="emit('choose', way.key, $event)"
            >
              <option value="">{{ t("build_checker.start.pick") }}</option>
              <option v-for="f in way.files" :key="f.file" :value="f.file">
                {{ f.file }}
              </option>
            </AppSelect>
            <PobOpenButton v-if="way.id === 'pob'" />
          </div>
          <template v-else>
            <ol>
              <li v-for="n in 3" :key="n">
                {{ t(`build_checker.start.${way.id}.steps.${n}`) }}
              </li>
            </ol>
            <p class="ext-bstart__none">
              {{
                t(`build_checker.start.${way.id}.none`, { folder: pobFolder })
              }}
            </p>
            <PobOpenButton v-if="way.id === 'pob'" />
          </template>
          <AppCollapsible
            v-if="way.files.length"
            :label="t('build_checker.start.how')"
          >
            <ol>
              <li v-for="n in 3" :key="n">
                {{ t(`build_checker.start.${way.id}.steps.${n}`) }}
              </li>
            </ol>
          </AppCollapsible>
        </template>
      </AppTopicBand>

      <AppTopicBand
        :title="t('build_checker.start.link.title')"
        :note="t('build_checker.start.link.note')"
      >
        <form class="ext-bstart__pick" @submit.prevent="emit('load')">
          <AppInput
            :model-value="modelValue"
            :placeholder="t('build_checker.start.paste')"
            :aria-label="t('build_checker.start.paste')"
            @update:model-value="
              emit('update:modelValue', String($event).trim())
            "
          />
          <AppButton
            type="submit"
            :variant="hasBuild ? 'primary' : 'cta'"
            :loading="busy"
            :disabled="!modelValue || !!guideSite"
            :label="t('build_checker.load_code')"
          />
        </form>
        <GuidePageHelp v-if="guideSite" :site="guideSite" />
        <p v-else-if="codeError" class="ext-bstart__error" role="alert">
          {{ codeError }}
        </p>
        <p v-else>{{ t("build_checker.start.accepts") }}</p>
        <slot name="pasted" />
        <AppCollapsible :label="t('build_checker.start.how')">
          <ol>
            <li v-for="n in 3" :key="n">
              {{ t(`build_checker.start.link.steps.${n}`) }}
            </li>
          </ol>
        </AppCollapsible>
      </AppTopicBand>

      <BuildTemplateGuide v-if="!hasBuild && !planFile" />
      <AppCollapsible
        v-if="!hasBuild"
        :label="t('build_checker.start.tabs.extras')"
      >
        <slot name="extras" />
      </AppCollapsible>
    </template>
    <slot v-else name="extras" />
  </div>
</template>

<script lang="ts">
export default { name: "ExtBuildStart" };
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import type { BuildFileEntry } from "@ipc/ext/build-files";
import {
  AppBadge,
  AppTopicBand,
  AppButton,
  AppCollapsible,
  AppInput,
  AppNextActionBanner,
  AppSelect,
  AppTabs,
} from "../components";
import { widgetImage } from "../dock/widget-icons";
import { useExtI18n } from "../i18n";
import BuildTemplateGuide from "./BuildTemplateGuide.vue";
import GuidePageHelp from "./GuidePageHelp.vue";
import { pobStatus } from "./pob-app-store";
import PobInstallGuide from "./PobInstallGuide.vue";
import PobOpenButton from "./PobOpenButton.vue";

/**
 * De onde vem a build, uma faixa por caminho: o personagem, o guia, o link no lugar do arquivo e, para quem ainda
 * não tem build, um tipo para seguir. Com a build carregada, atalhos e extras viram a segunda aba.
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
  (event: "update:modelValue", value: string): void;
  (eventName: "choose", key: "pobFile" | "planFile", event: Event): void;
  (event: "load"): void;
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
        files: props.pobFiles,
        file: props.pobFile,
        missing: !props.hasBuild,
      },
      {
        id: "plan",
        key: "planFile",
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
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ext-space-3);
}
.ext-bstart p {
  margin: 0;
  color: var(--ext-muted);
}
.ext-bstart__pick {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--ext-space-3);
}
.ext-bstart__pick > :first-child {
  flex: 1 1 14rem;
}
.ext-bstart ol,
.ext-bstart :deep(ol) {
  display: grid;
  gap: var(--ext-space-2);
  margin: 0;
  padding-inline-start: var(--ext-space-5);
  list-style: decimal;
}
.ext-bstart .ext-bstart__none {
  overflow-wrap: anywhere;
}
.ext-bstart .ext-bstart__error {
  color: var(--ext-verdict-skip);
}
</style>
