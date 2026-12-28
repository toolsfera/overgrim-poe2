<template>
  <div class="ext-theme ext-settings">
    <ExtSection
      :title="t('settings.waystone.title')"
      :intro="t('settings.waystone.intro')"
      :dirty="waystoneChanged('damagePresetId', 'defensePresetId')"
    >
      <p v-if="loadError" class="ext-settings__error">
        {{ t("waystone.load_error", [loadError]) }}
      </p>
      <template v-else-if="mapConfig">
        <WaystonePresetPicker
          :presets="presets"
          :settings="waystone"
          @update:settings="(next) => setWaystoneSettings(mapConfig!, next)"
        />
        <div class="ext-settings__group">
          <h3 class="ext-settings__subtitle">
            {{ t("settings.waystone.overrides")
            }}<unsaved-dot :dirty="waystoneChanged('overrides')" />
          </h3>
          <p class="ext-settings__hint">
            {{ t("settings.waystone.overrides_intro") }}
          </p>
          <WaystoneOverridesEditor
            :mods="areaMods"
            :presets="activePresets"
            :overrides="waystone.overrides"
            @update:overrides="
              (overrides) =>
                setWaystoneSettings(mapConfig!, { ...waystone, overrides })
            "
          />
        </div>
      </template>
    </ExtSection>

    <ExtSection :title="t('settings.price_check.title')">
      <div class="ext-settings__switches">
        <ExtSwitch v-model="addon.priceCheck.compact"
          >{{ t("settings.price_check.compact")
          }}<unsaved-dot :dirty="addonChanged('priceCheck', 'compact')"
        /></ExtSwitch>
        <ExtSwitch v-model="addon.priceCheck.showNinjaPrice"
          >{{ t("settings.price_check.ninja")
          }}<unsaved-dot :dirty="addonChanged('priceCheck', 'showNinjaPrice')"
        /></ExtSwitch>
        <ExtSwitch v-model="addon.priceCheck.showRareEstimate"
          >{{ t("settings.price_check.rare_estimate")
          }}<unsaved-dot
            :dirty="addonChanged('priceCheck', 'showRareEstimate')"
        /></ExtSwitch>
        <ExtSwitch v-model="addon.priceCheck.showUniqueRank"
          >{{ t("settings.price_check.unique_rank")
          }}<unsaved-dot :dirty="addonChanged('priceCheck', 'showUniqueRank')"
        /></ExtSwitch>
        <ExtSwitch v-model="addon.priceCheck.showModTiers"
          >{{ t("settings.price_check.mod_tiers")
          }}<unsaved-dot :dirty="addonChanged('priceCheck', 'showModTiers')"
        /></ExtSwitch>
        <ExtSwitch v-model="addon.priceCheck.showPotential"
          >{{ t("settings.price_check.potential")
          }}<unsaved-dot :dirty="addonChanged('priceCheck', 'showPotential')"
        /></ExtSwitch>
        <ExtSwitch v-model="addon.priceCheck.showSideViews"
          >{{ t("settings.price_check.side_views")
          }}<unsaved-dot :dirty="addonChanged('priceCheck', 'showSideViews')"
        /></ExtSwitch>
        <ExtSwitch v-model="addon.priceCheck.travelToHideout"
          >{{ t("settings.price_check.travel")
          }}<unsaved-dot :dirty="addonChanged('priceCheck', 'travelToHideout')"
        /></ExtSwitch>
        <ExtSwitch v-model="addon.priceCheck.funReactions"
          >{{ t("settings.price_check.fun_reactions")
          }}<unsaved-dot :dirty="addonChanged('priceCheck', 'funReactions')"
        /></ExtSwitch>
      </div>
      <p v-if="addon.priceCheck.travelToHideout" class="ext-settings__hint">
        {{ t("settings.price_check.travel_hint") }}
      </p>
    </ExtSection>

    <ExtSection
      :title="t('settings.layout.title')"
      :intro="t('settings.layout.intro')"
    >
      <ExtSwitch v-model="addon.layout.dock"
        >{{ t("settings.layout.dock")
        }}<unsaved-dot :dirty="addonChanged('layout', 'dock')"
      /></ExtSwitch>
      <ExtField
        :label="t('settings.layout.side')"
        :dirty="addonChanged('layout', 'dockSide')"
      >
        <ExtSelect
          v-model="addon.layout.dockSide"
          :disabled="!addon.layout.dock"
        >
          <option value="right">{{ t("settings.layout.side_right") }}</option>
          <option value="left">{{ t("settings.layout.side_left") }}</option>
        </ExtSelect>
      </ExtField>
      <ExtSwitch v-model="addon.layout.dockFill" :disabled="!addon.layout.dock"
        >{{ t("settings.layout.fill")
        }}<unsaved-dot :dirty="addonChanged('layout', 'dockFill')"
      /></ExtSwitch>
      <p class="ext-settings__hint">{{ t("settings.layout.fill_hint") }}</p>
      <ExtField
        v-if="!addon.layout.dockFill"
        :label="t('settings.layout.width')"
        :hint="t('settings.layout.width_hint')"
        :dirty="addonChanged('layout', 'dockWidth')"
      >
        <ExtInput
          :model-value="addon.layout.dockWidth"
          @change="setDockWidth($event)"
          class="ext-settings__number"
          type="number"
          :min="DOCK_WIDTH_LIMITS.min"
          :max="DOCK_WIDTH_LIMITS.max"
          :disabled="!addon.layout.dock"
        />
      </ExtField>
      <ExtSwitch v-model="addon.layout.pauseGame"
        >{{ t("settings.layout.pause_game")
        }}<unsaved-dot :dirty="addonChanged('layout', 'pauseGame')"
      /></ExtSwitch>
      <p class="ext-settings__hint">
        {{ t("settings.layout.pause_game_hint") }}
      </p>
    </ExtSection>

    <ExtSection :title="t('settings.build_checker.title')">
      <ExtField
        :label="t('settings.build_checker.pob_folder')"
        :hint="t('settings.build_checker.pob_folder_hint')"
        :dirty="addonChanged('buildChecker', 'pobFolder')"
      >
        <ExtInput v-model.trim="addon.buildChecker.pobFolder" />
      </ExtField>
      <ExtField
        :label="t('settings.build_checker.game_folder')"
        :hint="t('settings.build_checker.game_folder_hint')"
        :dirty="addonChanged('buildChecker', 'gameBuildPlansFolder')"
      >
        <ExtInput v-model.trim="addon.buildChecker.gameBuildPlansFolder" />
      </ExtField>
    </ExtSection>

    <ExtSection :title="t('settings.ai.title')" :intro="t('settings.ai.intro')">
      <ExtSwitch id="ext-ai-enabled" v-model="addon.ai.enabled"
        >{{ t("settings.ai.enabled")
        }}<unsaved-dot :dirty="addonChanged('ai', 'enabled')"
      /></ExtSwitch>
      <ExtField
        :label="t('settings.ai.model_preset')"
        :hint="t('settings.ai.model_preset_hint')"
      >
        <ExtSelect
          :model-value="modelPreset"
          :disabled="!addon.ai.enabled"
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
        </ExtSelect>
      </ExtField>
      <ExtField
        :label="t('settings.ai.command')"
        :dirty="addonChanged('ai', 'command')"
      >
        <ExtInput
          id="ext-ai-command"
          v-model.trim="addon.ai.command"
          :disabled="!addon.ai.enabled"
        />
      </ExtField>
      <ExtField
        :label="t('settings.ai.args')"
        :hint="t('settings.ai.args_hint')"
        :dirty="addonChanged('ai', 'args')"
      >
        <ExtInput
          id="ext-ai-args"
          :model-value="argsText"
          :disabled="!addon.ai.enabled"
          @change="
            addon.ai.args = splitArgs(($event.target as HTMLInputElement).value)
          "
        />
      </ExtField>
      <ExtField
        :label="t('settings.ai.timeout')"
        :dirty="addonChanged('ai', 'timeoutSeconds')"
      >
        <ExtInput
          id="ext-ai-timeout"
          :model-value="addon.ai.timeoutSeconds"
          @change="setTimeoutSeconds($event)"
          class="ext-settings__number"
          type="number"
          :min="AI_TIMEOUT_LIMITS.min"
          :max="AI_TIMEOUT_LIMITS.max"
          :disabled="!addon.ai.enabled"
        />
      </ExtField>
      <ExtSwitch v-model="addon.ai.translateNotes" :disabled="!addon.ai.enabled"
        >{{ t("settings.ai.translate_notes")
        }}<unsaved-dot :dirty="addonChanged('ai', 'translateNotes')"
      /></ExtSwitch>
      <div class="ext-settings__test-area">
        <ExtField :label="t('settings.ai.test_preset')">
          <ExtSelect v-model="testPreset" :disabled="aiTesting">
            <option value="connection">
              {{ t("settings.ai.tests.connection") }}
            </option>
            <option value="translation">
              {{ t("settings.ai.tests.translation") }}
            </option>
          </ExtSelect>
        </ExtField>
        <div class="ext-settings__test">
          <ExtButton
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
    </ExtSection>

    <ExtSection :title="t('settings.app.title')">
      <div class="ext-settings__switches">
        <ExtSwitch v-model="addon.startWithWindows"
          >{{ t("settings.app.start_with_windows")
          }}<unsaved-dot
            :dirty="
              !!addonBefore &&
              addon.startWithWindows !== addonBefore.startWithWindows
            "
        /></ExtSwitch>
        <ExtSwitch v-model="addon.autoUpdate"
          >{{ t("settings.app.auto_update")
          }}<unsaved-dot
            :dirty="
              !!addonBefore && addon.autoUpdate !== addonBefore.autoUpdate
            "
        /></ExtSwitch>
        <ExtSwitch v-model="addon.autoGameData"
          >{{ t("game_data.auto")
          }}<unsaved-dot
            :dirty="
              !!addonBefore && addon.autoGameData !== addonBefore.autoGameData
            "
        /></ExtSwitch>
      </div>
      <p class="ext-settings__hint">
        {{ t("settings.app.start_with_windows_hint") }}
      </p>
      <p class="ext-settings__hint">
        {{ t("settings.app.auto_update_hint") }}
      </p>
    </ExtSection>

    <ExtSection :title="t('about.title')">
      <AboutAddon />
    </ExtSection>
  </div>
</template>

<script lang="ts">
/** O menu da janela de configurações do EE2 usa `t(component.name)` como título. */
export default { name: "ext.settings.name" };
</script>

<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from "vue";
import isDeepEqual from "fast-deep-equal";
import { getSavedConfig, type Config } from "@/web/Config";
import type { ItemCheckWidget } from "@/web/item-check/widget";
import { findWidget } from "@/web/settings/utils";
import {
  AI_TIMEOUT_LIMITS,
  DOCK_WIDTH_LIMITS,
  AI_MODEL_PRESETS,
  AI_PROVIDERS,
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
import { selectActivePresets } from "../../core/waystone/settings";
import type { WaystonePreset } from "../../core/waystone/types";
import type { WaystoneSettings } from "../../core/waystone/settings";
import type { AddonSettings } from "../../core/settings/addon-settings";
import { originalOf } from "./unsaved/unsaved-store";
import {
  getAddonSettings,
  setAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import {
  getWaystoneSettings,
  setWaystoneSettings,
} from "../../adapters/ee2-config/waystone-settings";
import { listAreaMods } from "../../adapters/ee2-data/area-mods";
import { runAi } from "../../adapters/host/ai-client";
import { loadWaystoneData } from "../../adapters/ext-data/load-waystone-data";
import AboutAddon from "../about/AboutAddon.vue";
import { aiErrorMessage } from "../ai/ai-feedback";
import type { AiSetting } from "../ai/ai-settings-target";
import { useExtI18n } from "../i18n";
import WaystoneOverridesEditor from "../waystone/WaystoneOverridesEditor.vue";
import WaystonePresetPicker from "../waystone/WaystonePresetPicker.vue";
import {
  ExtButton,
  ExtField,
  ExtInput,
  ExtSection,
  ExtSelect,
  ExtSwitch,
} from "../components";

/**
 * Página "Addon" na janela de configurações do EE2. Recebe a cópia da config que
 * a janela edita: o EE2 só salva ao clicar em Salvar, e Cancelar descarta tudo.
 */
const props = defineProps<{ config: Config; aiTarget?: AiSetting }>();

watch(
  () => props.aiTarget,
  async (target) => {
    if (!target) return;
    await nextTick();
    const field = document.getElementById("ext-ai-" + target);
    if (!field) return;
    const control =
      field instanceof HTMLInputElement ? field : field.querySelector("input");
    field.scrollIntoView({ block: "nearest" });
    control?.focus({ preventScroll: true });
  },
  { immediate: true, flush: "post" },
);

const { t } = useExtI18n();

// Configurações gerais: cópia local, gravada de volta na config a cada mudança,
// já normalizada (o timeout digitado fora do limite volta para dentro dele).
const addon = reactive(getAddonSettings(props.config));
watch(
  addon,
  (value) =>
    setAddonSettings(
      props.config,
      readAddonSettings(JSON.parse(JSON.stringify(value))),
    ),
  { deep: true },
);
const argsText = computed(() => joinArgs(addon.ai.args));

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
        addon.ai.command === preset.command &&
        addon.ai.timeoutSeconds === preset.timeoutSeconds &&
        isDeepEqual(addon.ai.args, preset.args),
    )?.id ?? "",
);

function selectModelPreset(event: Event) {
  const { value } = event.target as HTMLSelectElement;
  const preset = AI_MODEL_PRESETS.find(({ id }) => id === value);
  if (!preset) return;
  Object.assign(addon.ai, {
    command: preset.command,
    args: [...preset.args],
    timeoutSeconds: preset.timeoutSeconds,
  });
}

// Pontinho de "alterado e não salvo": compara com a config de quando a janela abriu.
const addonBefore = computed(() => {
  const original = originalOf(props.config);
  return original ? getAddonSettings(original) : null;
});
function addonChanged<S extends Exclude<keyof AddonSettings, "appLanguage">>(
  section: S,
  key: keyof AddonSettings[S],
): boolean {
  const before = addonBefore.value;
  if (!before) return false;
  return (
    JSON.stringify(addon[section][key]) !== JSON.stringify(before[section][key])
  );
}

/** Guarda o timeout já dentro dos limites e mostra no campo o valor que ficou. */
function setTimeoutSeconds(event: Event) {
  const input = event.target as HTMLInputElement;
  addon.ai.timeoutSeconds = readAddonSettings({
    ai: { timeoutSeconds: Number(input.value) },
  }).ai.timeoutSeconds;
  input.value = String(addon.ai.timeoutSeconds);
}

/** Mesma ideia para a largura do painel com abas (em rem). */
function setDockWidth(event: Event) {
  const input = event.target as HTMLInputElement;
  addon.layout.dockWidth = readAddonSettings({
    layout: { dockWidth: Number(input.value) },
  }).layout.dockWidth;
  input.value = String(addon.layout.dockWidth);
}

// Waystone: mora na config do map-check (é o que o veredito lê).
const mapConfig = computed(
  () => findWidget<ItemCheckWidget>("item-check", props.config)?.maps,
);
const waystone = computed(() =>
  getWaystoneSettings(
    mapConfig.value ?? { profile: 1, showNewStats: false, selectedStats: [] },
  ),
);

const presets = ref<WaystonePreset[]>([]);
const loadError = ref<string | null>(null);
loadWaystoneData().then((result) =>
  result.match(
    (data) => (presets.value = data.presets),
    (error) => (loadError.value = error),
  ),
);
const waystoneBefore = computed(() => {
  const original = originalOf(mapConfig.value);
  return original ? getWaystoneSettings(original) : null;
});
function waystoneChanged(...keys: (keyof WaystoneSettings)[]): boolean {
  const before = waystoneBefore.value;
  if (!before) return false;
  return keys.some(
    (key) =>
      JSON.stringify(waystone.value[key]) !== JSON.stringify(before[key]),
  );
}

const activePresets = computed(() =>
  selectActivePresets(presets.value, waystone.value),
);

const areaMods = listAreaMods();

// Teste da IA: roda o comando salvo com um pedido curto. Por segurança o host só
// executa o comando da config salva, então mudanças ainda não salvas bloqueiam o teste
// (com o motivo na tela) em vez de testar outra coisa em silêncio.
const aiConfigForTest = computed(() => JSON.stringify(addon.ai));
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
  if (aiUnsaved.value || aiTesting.value) return;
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
  if (aiUnsaved.value || testedConfig !== aiConfigForTest.value) return;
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
      const provider = aiProviderOf(addon.ai.command);
      if (error.kind !== "spawn-failed" || !provider)
        return { ok: false, text };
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
.ext-settings__group {
  margin-top: var(--ext-space-2);
}
.ext-settings__subtitle {
  margin: 0;
  font-family: var(--ext-font-display);
  font-size: 1rem;
  font-weight: normal;
  color: var(--ext-ink);
}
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
.ext-settings__error {
  color: var(--ext-verdict-skip);
}
</style>
