<template>
  <div class="ext-theme ext-settings">
    <AppSection
      :title="t('settings.ai.use')"
      :intro="t('settings.ai.model_preset_hint')"
    >
      <AppSwitch id="ext-ai-enabled" v-model="ai.enabled"
        >{{ t("settings.ai.enabled") }}<unsaved-dot :dirty="changed('enabled')"
      /></AppSwitch>
      <AppField :label="t('settings.ai.model_preset')">
        <AppSelect
          :model-value="modelPreset"
          :disabled="!ai.enabled"
          @change="selectModelPreset"
        >
          <option value="" disabled>{{ t("settings.ai.custom_model") }}</option>
          <optgroup
            v-for="group in presetGroups"
            :key="group.provider"
            :label="AI_PROVIDERS[group.provider].name"
          >
            <option
              v-for="preset in group.presets"
              :key="preset.id"
              :value="preset.id"
            >
              {{ t(`settings.ai.models.${preset.tier}`, [preset.model]) }}
            </option>
          </optgroup>
        </AppSelect>
      </AppField>
      <AppSwitch v-model="ai.translateNotes" :disabled="!ai.enabled"
        >{{ t("settings.ai.translate_notes")
        }}<unsaved-dot :dirty="changed('translateNotes')"
      /></AppSwitch>
    </AppSection>

    <AppSection
      :title="t('settings.ai.fine')"
      :intro="t('settings.ai.fine_intro')"
    >
      <AppField :label="t('settings.ai.command')" :dirty="changed('command')">
        <AppInput
          id="ext-ai-command"
          v-model.trim="ai.command"
          :disabled="!ai.enabled"
        />
      </AppField>
      <AppField
        :label="t('settings.ai.args')"
        :hint="t('settings.ai.args_hint')"
        :dirty="changed('args')"
      >
        <AppInput
          id="ext-ai-args"
          :model-value="argsText"
          :disabled="!ai.enabled"
          @change="
            ai.args = splitArgs(($event.target as HTMLInputElement).value)
          "
        />
      </AppField>
      <AppField
        :label="t('settings.ai.timeout')"
        :dirty="changed('timeoutSeconds')"
      >
        <AppInput
          id="ext-ai-timeout"
          :model-value="ai.timeoutSeconds"
          @change="setTimeoutSeconds($event)"
          class="ext-settings__number"
          type="number"
          :min="AI_TIMEOUT_LIMITS.min"
          :max="AI_TIMEOUT_LIMITS.max"
          :disabled="!ai.enabled"
        />
      </AppField>
    </AppSection>

    <AppSection :title="t('settings.ai.test_title')">
      <div class="ext-settings__test-area">
        <AppField :label="t('settings.ai.test_preset')">
          <AppSelect v-model="testPreset" :disabled="aiTesting">
            <option value="connection">
              {{ t("settings.ai.tests.connection") }}
            </option>
            <option value="translation">
              {{ t("settings.ai.tests.translation") }}
            </option>
          </AppSelect>
        </AppField>
        <div class="ext-settings__test">
          <AppButton
            :disabled="aiTesting || aiUnsaved"
            @click="testAi"
            :label="t(aiTesting ? 'settings.ai.testing' : 'settings.ai.test')"
          />
          <span v-if="aiUnsaved" class="ext-settings__hint">{{
            t("settings.ai.save_to_test")
          }}</span>
        </div>
      </div>
      <p
        v-if="aiTestResult"
        class="ext-settings__result"
        :class="{ 'ext-settings__result--error': !aiTestResult.ok }"
        role="status"
      >
        {{ aiTestResult.text }}
        <template v-if="aiTestResult.installUrl">
          <br />
          <a
            class="ext-link"
            :href="aiTestResult.installUrl"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ t("settings.ai.install_link", [aiTestResult.providerName]) }}
          </a>
        </template>
      </p>
    </AppSection>
  </div>
</template>

<script lang="ts">
export default { name: "ext.settings.ai.name" };
</script>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import isDeepEqual from "fast-deep-equal";
import { getSavedConfig, type Config } from "../../adapters/ee2/config";
import {
  AI_MODEL_PRESETS,
  AI_PROVIDERS,
  AI_TIMEOUT_LIMITS,
  aiProviderOf,
  joinArgs,
  readAddonSettings,
  splitArgs,
  type AiProvider,
} from "../../core/settings/addon-settings";
import {
  buildTranslationPrompt,
  parseTranslationOutput,
} from "../../core/ai/translate-notes";
import { aiAnswerText } from "../../core/ai/contextual-answer";
import { getAddonSettings } from "../../adapters/ee2-config/addon-settings";
import { runAi } from "../../adapters/host/ai-client";
import { aiErrorMessage } from "../ai/ai-feedback";
import type { AiSetting } from "../ai/ai-settings-target";
import {
  AppButton,
  AppField,
  AppInput,
  AppSection,
  AppSelect,
  AppSwitch,
} from "../components";
import { useExtI18n } from "../i18n";
import { useAddonSection } from "./use-addon-section";

/** O assistente de IA do computador da pessoa: ligar, escolher o modelo e testar. */
const props = defineProps<{ config: Config; aiTarget?: AiSetting }>();

watch(
  () => props.aiTarget,
  async (target) => {
    if (!target) {
      return;
    }

    await nextTick();
    const field = document.getElementById("ext-ai-" + target);

    if (!field) {
      return;
    }

    const control =
      field instanceof HTMLInputElement ? field : field.querySelector("input");
    field.scrollIntoView({ block: "nearest" });
    control?.focus({ preventScroll: true });
  },
  { immediate: true, flush: "post" },
);

const { t } = useExtI18n();
const { value: ai, changed } = useAddonSection(props.config, "ai");

const argsText = computed(() => joinArgs(ai.args));

const presetGroups = (Object.keys(AI_PROVIDERS) as AiProvider[]).map(
  (provider) => ({
    provider,
    presets: AI_MODEL_PRESETS.filter((preset) => preset.provider === provider),
  }),
);

const modelPreset = computed(
  () =>
    AI_MODEL_PRESETS.find(
      (preset) =>
        ai.command === preset.command &&
        ai.timeoutSeconds === preset.timeoutSeconds &&
        isDeepEqual(ai.args, preset.args),
    )?.id ?? "",
);

function selectModelPreset(event: Event) {
  const { value } = event.target as HTMLSelectElement;
  const preset = AI_MODEL_PRESETS.find(({ id }) => id === value);

  if (!preset) {
    return;
  }

  Object.assign(ai, {
    command: preset.command,
    args: [...preset.args],
    timeoutSeconds: preset.timeoutSeconds,
  });
}

/** Guarda o timeout já dentro dos limites e mostra no campo o valor que ficou. */
function setTimeoutSeconds(event: Event) {
  const input = event.target as HTMLInputElement;
  ai.timeoutSeconds = readAddonSettings({
    ai: { timeoutSeconds: Number(input.value) },
  }).ai.timeoutSeconds;
  input.value = String(ai.timeoutSeconds);
}

/**
 * Teste da IA: roda o comando salvo com um pedido curto. Por segurança o host
 * só executa o comando da config salva, então mudanças ainda não salvas
 * bloqueiam o teste (com o motivo na tela) em vez de testar outra coisa em
 * silêncio.
 */
const aiConfigForTest = computed(() => JSON.stringify(ai));
const aiUnsaved = computed(
  () =>
    aiConfigForTest.value !==
    JSON.stringify(getAddonSettings(getSavedConfig()).ai),
);
const aiTesting = ref(false);
const testPreset = ref<"connection" | "translation">("connection");
const aiTestResult = ref<{
  ok: boolean;
  text: string;
  installUrl?: string;
  providerName?: string;
} | null>(null);
watch([aiConfigForTest, testPreset], () => (aiTestResult.value = null));
const translationSample = ["<b>{Upgrade your weapon} before Act 2."];

async function testAi() {
  if (aiUnsaved.value || aiTesting.value) {
    return;
  }

  const testedConfig = aiConfigForTest.value;
  const scenario = testPreset.value;
  aiTesting.value = true;
  aiTestResult.value = null;
  const result = await runAi(
    scenario === "translation"
      ? buildTranslationPrompt(translationSample, "pt")
      : t("settings.ai.test_prompt"),
  );
  aiTesting.value = false;

  if (aiUnsaved.value || testedConfig !== aiConfigForTest.value) {
    return;
  }

  aiTestResult.value = result.match(
    (output) => {
      const answer = output.trim();
      const preview =
        aiAnswerText(answer, 200) || t("settings.ai.result.empty");

      if (scenario === "translation") {
        const parsed = parseTranslationOutput(answer, translationSample.length);
        const note = parsed.isOk() ? aiAnswerText(parsed.value[0], 200) : "";
        return note
          ? { ok: true, text: t("settings.ai.result.ok", [note]) }
          : {
              ok: false,
              text: t("settings.ai.result.invalid_translation", [preview]),
            };
      }

      return answer.toUpperCase() === "OK"
        ? { ok: true, text: t("settings.ai.result.ok", [preview]) }
        : {
            ok: false,
            text: t("settings.ai.result.unexpected_reply", [preview]),
          };
    },
    (error) => {
      const text = aiErrorMessage(error, t);
      // Comando não encontrado (CLI não instalado): abre a página oficial de instalação.
      const provider = aiProviderOf(ai.command);

      if (error.kind !== "spawn-failed" || !provider) {
        return { ok: false, text };
      }

      const { installUrl, name } = AI_PROVIDERS[provider];
      window.open(installUrl, "_blank", "noopener");
      return {
        ok: false,
        text: t("settings.ai.result.missing_cli", [name]),
        installUrl,
        providerName: name,
      };
    },
  );
}
</script>

<style scoped>
.ext-settings__test-area {
  display: flex;
  flex-direction: column;
  gap: var(--ext-space-2);
}
.ext-settings__test {
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
}
.ext-settings__test .ext-settings__hint {
  margin: 0;
}
.ext-settings__result {
  margin: 0;
  color: var(--ext-verdict-run);
  font-size: 0.875rem;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.ext-settings__result--error {
  color: var(--ext-verdict-skip);
}
</style>
