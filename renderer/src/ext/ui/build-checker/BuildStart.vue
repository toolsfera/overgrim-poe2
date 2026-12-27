<template>
  <section class="ext-bstart">
    <h3>{{ t("build_checker.start.title") }}</h3>
    <ExtTabs
      v-model="tab"
      nav
      :tabs="tabs"
      :label="t('build_checker.start.title')"
    />
    <div class="ext-bstart__body" role="tabpanel">
      <p>{{ t(`build_checker.start.${tab}.text`) }}</p>
      <template v-if="tab === 'link'">
        <form @submit.prevent="emit('load')">
          <ExtInput
            :model-value="modelValue"
            :placeholder="t('build_checker.start.link.paste')"
            :aria-label="t('build_checker.start.link.paste')"
            @update:model-value="
              emit('update:modelValue', String($event).trim())
            "
          />
          <ExtButton
            type="submit"
            variant="primary"
            :loading="busy"
            :disabled="!modelValue || !!guideSite"
            :label="t('build_checker.load_code')"
          />
        </form>
        <GuidePageHelp v-if="guideSite" :site="guideSite" />
        <p v-else-if="codeError" class="ext-bstart__error" role="alert">
          {{ codeError }}
        </p>
        <slot name="link" />
      </template>
      <slot v-else :name="tab" />
    </div>
    <p v-if="!hasBuild">{{ t("build_checker.start.without") }}</p>
  </section>
</template>

<script lang="ts">
export default { name: "ExtBuildStart" };
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import { ExtButton, ExtInput, ExtTabs } from "../components";
import { useExtI18n } from "../i18n";
import GuidePageHelp from "./GuidePageHelp.vue";

type Source = "link" | "pob" | "plan";

/** De onde vem a build: três caminhos, um por aba, sempre à vista. A marca diz quais já estão em uso. */
const props = defineProps<{
  modelValue: string;
  /** O site, quando o que foi colado é a página de um guia ou personagem. */
  guideSite: string | null;
  /** Por que o que foi colado não carregou. */
  codeError: string;
  busy: boolean;
  /** Caminhos com algo escolhido. */
  used: readonly Source[];
  hasBuild: boolean;
}>();
const emit = defineEmits<{
  (e: "update:modelValue", value: string): void;
  (e: "load"): void;
}>();
const { t } = useExtI18n();

const tab = ref<Source>(props.used.includes("pob") ? "pob" : "link");
const tabs = computed(() =>
  (["link", "pob", "plan"] as const).map((value) => ({
    value,
    label: t(`build_checker.start.${value}.title`),
    icon: props.used.includes(value) ? ("check" as const) : undefined,
  })),
);
</script>

<style scoped>
.ext-bstart {
  display: grid;
  gap: var(--ext-space-3);
  margin: var(--ext-space-4) 0;
}
.ext-bstart p {
  margin: 0;
  color: var(--ext-muted);
}
.ext-bstart h3 {
  margin: 0;
  font: normal var(--ext-text-title) var(--ext-font-display);
}
.ext-bstart__body {
  display: grid;
  gap: var(--ext-space-3);
  padding: var(--ext-space-4);
  border: 1px solid var(--ext-bronze);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
}
.ext-bstart__body > p {
  color: var(--ext-ink);
}
.ext-bstart form {
  display: flex;
  align-items: center;
  gap: var(--ext-space-2);
}
.ext-bstart form > :first-child {
  flex: 1;
}
.ext-bstart .ext-bstart__error {
  color: var(--ext-verdict-skip);
}
</style>
