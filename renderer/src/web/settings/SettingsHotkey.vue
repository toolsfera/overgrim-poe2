<template>
  <div class="flex items-start">
    <!-- [ext] nome escrito pelo jogador (busca salva), dica e aviso de tecla repetida -->
    <label
      class="min-w-0 flex-1"
      :title="schema.hint ? t(schema.hint) : undefined"
      >{{ schema.label ?? t(schema.translationKey) }}
      <span v-if="schema.required" :class="$style.required">*</span
      ><unsaved-dot :dirty="hotkeyDirty" /><span
        v-if="isRepeated"
        class="block text-sm"
        style="color: var(--ext-verdict-caution)"
        >{{ t("ext.hotkeys.repeated") }}</span
      ></label
    >
    <HotkeyInput
      v-if="'value' in schema.config"
      v-model="schema.config.value"
      class="w-48"
      :required="schema.required"
    />
    <div
      v-else
      :class="[
        $style.splitKey,
        { [$style.unset]: !schema.config.modKey.value },
      ]"
      class="w-48"
    >
      <button
        :class="{ [$style.active]: schema.config.modKey.value === 'Ctrl' }"
        @click="schema.config.modKey.value = 'Ctrl'"
      >
        Ctrl
      </button>
      <button
        :class="{ [$style.active]: schema.config.modKey.value === 'Alt' }"
        @click="schema.config.modKey.value = 'Alt'"
      >
        Alt
      </button>
      <span>+</span>
      <HotkeyInput
        v-model="schema.config.nonModKey.value"
        class="w-20"
        :required="schema.required"
        no-mod-keys
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { isModelDirty } from "@/ext/ui/settings/unsaved/unsaved-store"; // [ext]

import HotkeyInput from "../settings/HotkeyInput.vue";

export interface HotkeySchema {
  readonly translationKey: string;
  readonly config:
    | { value: string | null }
    | {
        readonly modKey: { value: string | null };
        readonly nonModKey: { value: string | null };
      };
  readonly required?: boolean;
  readonly label?: string; // [ext]
  readonly hint?: string; // [ext]
}

const props = defineProps<{
  schema: HotkeySchema;
  repeated?: ReadonlySet<string>; // [ext]
}>();

// [ext] a mesma tecla em dois lugares: só um deles responde
const isRepeated = computed(() => {
  const config = props.schema.config;
  const key =
    "value" in config
      ? config.value
      : config.nonModKey.value &&
        `${config.modKey.value} + ${config.nonModKey.value}`;
  return !!key && !!props.repeated?.has(key);
});

// [ext] pontinho de "não salvo" (o modelo vem do _configModelValue)
const hotkeyDirty = computed(() => {
  const config = props.schema.config;
  return "value" in config
    ? isModelDirty(config)
    : isModelDirty(config.modKey) || isModelDirty(config.nonModKey);
});

const { t } = useI18n();
</script>

<style lang="postcss" module>
.required {
  font-size: theme("fontSize.lg");
  line-height: 1;
  color: theme("colors.red.500");
}

.splitKey {
  display: flex;
  gap: theme("spacing.1");
  color: theme("colors.gray.100");

  &.unset {
    color: theme("colors.red.400");
  }

  & > button {
    border-radius: theme("borderRadius.DEFAULT");
    padding: 0 theme("spacing.1");
    background: theme("colors.gray.900");
    border: theme("borderWidth.DEFAULT") solid transparent;
    line-height: 1;

    &.active {
      border-color: currentColor;
    }
  }

  & > span {
    flex: 1;
    text-align: center;
  }
}
</style>
