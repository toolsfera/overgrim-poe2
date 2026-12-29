<template>
  <div class="ext-theme ext-settings">
    <ExtSection :title="t('ext.settings.page.language')">
      <LanguageSettings :config="config" />
      <ExtField
        v-if="language !== 'en'"
        :label="t(':preferred_trade_site')"
        :dirty="isFieldDirty(config, 'preferredTradeSite')"
      >
        <ExtSelect
          v-model="preferredTradeSite"
          :options="[
            { value: 'default', label: tradeUrl ?? '' },
            { value: 'www', label: 'www.pathofexile.com' },
          ]"
        />
      </ExtField>
      <div v-if="language === 'cmn-Hant'" class="ext-settings__choice">
        <span>{{ t("realm") }}<unsaved-dot :obj="config" k="realm" /></span>
        <div class="ext-settings__options">
          <ui-radio v-model="realm" value="pc-ggg">{{
            t("realm_intl")
          }}</ui-radio>
          <ui-radio v-model="realm" value="pc-garena">{{
            t("Hotcool")
          }}</ui-radio>
        </div>
      </div>
    </ExtSection>
    <AppStartSection :config="config" />
    <ExtSection :title="t('ext.settings.page.game_files')">
      <ExtField
        :label="t('settings.poe_log_file')"
        :dirty="isFieldDirty(config, 'clientLog')"
      >
        <ExtInput
          v-model.trim="clientLog"
          placeholder="...?/Grinding Gear Games/Path of Exile 2/logs/Client.txt"
        />
      </ExtField>
      <ExtField
        :label="t(':poe_cfg_file')"
        :dirty="isFieldDirty(config, 'gameConfig')"
      >
        <ExtInput
          v-model.trim="gameConfig"
          placeholder="...?/My Games/Path of Exile 2/poe2_production_Config.ini"
        />
      </ExtField>
      <div class="ext-settings__switches">
        <ExtSwitch v-model="readClientLog"
          ><span
            >{{ t("ext.settings.page.read_log")
            }}<unsaved-dot :obj="config" k="readClientLog" /><small>{{
              t("ext.settings.page.read_log_hint")
            }}</small></span
          ></ExtSwitch
        >
      </div>
    </ExtSection>
    <BuildFoldersSection :config="config" />
    <ExtSection :title="t('ext.settings.page.overlay')">
      <ExtField
        :label="t(':font_size')"
        :dirty="isFieldDirty(config, 'fontSize')"
      >
        <span class="ext-settings__unit"
          ><ExtInput
            v-model.number="fontSize"
            class="ext-settings__number"
            type="number"
          />
          px</span
        >
      </ExtField>
      <div class="ext-settings__choice">
        <span
          >{{ t(":overlay_bg")
          }}<unsaved-dot :obj="config" k="overlayBackground"
        /></span>
        <div class="ext-settings__options">
          <ExtInput v-model="overlayBackground" width="14rem" />
          <ui-radio
            v-model="overlayBackground"
            value="rgba(255, 255, 255, 0)"
            >{{ t(":overlay_bg_none") }}</ui-radio
          >
        </div>
      </div>
      <div class="ext-settings__switches">
        <ExtSwitch
          v-if="overlayBackground !== 'rgba(255, 255, 255, 0)'"
          v-model="overlayBackgroundClose"
          >{{ t(":overlay_bg_focus_game")
          }}<unsaved-dot :obj="config" k="overlayBackgroundClose"
        /></ExtSwitch>
        <ExtSwitch v-model="restoreClipboard"
          >{{ t(":restore_clipboard")
          }}<unsaved-dot :obj="config" k="restoreClipboard"
        /></ExtSwitch>
        <ExtSwitch v-model="showAttachNotification"
          >{{ t(":show_overlay_ready")
          }}<unsaved-dot :obj="config" k="showAttachNotification"
        /></ExtSwitch>
        <ExtSwitch v-model="overlayAlwaysClose"
          >{{ t(":overlay_always_close")
          }}<unsaved-dot :obj="config" k="overlayAlwaysClose"
        /></ExtSwitch>
        <ExtSwitch v-model="hideOverlayOnBlur"
          ><span
            >{{ t(":hide_overlay_on_blur")
            }}<unsaved-dot :obj="config" k="hideOverlayOnBlur" /><small>{{
              t(":hide_overlay_on_blur_hint")
            }}</small></span
          ></ExtSwitch
        >
      </div>
      <ExtField
        :label="t(':window_title')"
        :hint="t('Restart required')"
        :dirty="isFieldDirty(config, 'windowTitle')"
        ><ExtInput v-model="windowTitle"
      /></ExtField>
    </ExtSection>
    <ExtSection :title="t('ext.settings.page.experimental')">
      <div class="ext-settings__switches">
        <ExtSwitch v-model="enableAlphas"
          >{{ t(":enable_alphas") }}<unsaved-dot :obj="config" k="enableAlphas"
        /></ExtSwitch>
        <ExtSwitch v-if="enableAlphas" v-model="libraryAlpha"
          >{{ t(":alpha_library") }}<unsaved-dot :dirty="alphaDirty('library')"
        /></ExtSwitch>
        <ExtSwitch v-if="enableAlphas" v-model="betaCoeAlpha"
          >{{ t(":alpha_beta_coe")
          }}<unsaved-dot :dirty="alphaDirty('beta-coe')"
        /></ExtSwitch>
      </div>
    </ExtSection>
  </div>
</template>

<script lang="ts">
import { defineComponent, computed, ref, watch } from "vue";
import { useI18nNs } from "@/web/i18n";
import UiRadio from "@/web/ui/UiRadio.vue";
import { configModelValue, configProp } from "./utils";
import { AppConfig } from "@/web/Config";
import {
  isFieldDirty,
  originalOf,
} from "@/ext/ui/settings/unsaved/unsaved-store"; // [ext]
import {
  ExtField,
  ExtInput,
  ExtSection,
  ExtSelect,
  ExtSwitch,
} from "@/ext/ui/components"; // [ext]
import LanguageSettings from "@/ext/ui/language/LanguageSettings.vue"; // [ext]
import AppStartSection from "@/ext/ui/settings/AppStartSection.vue"; // [ext]
import BuildFoldersSection from "@/ext/ui/settings/BuildFoldersSection.vue"; // [ext]

export default defineComponent({
  name: "settings.general",
  components: {
    AppStartSection,
    BuildFoldersSection,
    LanguageSettings,
    UiRadio,
    ExtField,
    ExtInput,
    ExtSection,
    ExtSelect,
    ExtSwitch,
  },
  props: configProp(),
  setup(props) {
    const { t } = useI18nNs("settings");
    const libraryAlpha = ref(
      AppConfig().enableAlphas && AppConfig().alphas.includes("library"),
    );
    watch(
      libraryAlpha,
      (value) => {
        if (value) {
          // [ext] sem duplicar ao abrir a página (contaria como alteração)
          if (!props.config.alphas.includes("library"))
            props.config.alphas.push("library");
        } else {
          props.config.alphas = props.config.alphas.filter(
            (alpha) => alpha !== "library",
          );
        }
      },
      { immediate: true },
    );

    const betaCoeAlpha = ref(
      AppConfig().enableAlphas && AppConfig().alphas.includes("beta-coe"),
    );
    watch(
      betaCoeAlpha,
      (value) => {
        if (value) {
          // [ext] sem duplicar ao abrir a página (contaria como alteração)
          if (!props.config.alphas.includes("beta-coe"))
            props.config.alphas.push("beta-coe");
        } else {
          props.config.alphas = props.config.alphas.filter(
            (alpha) => alpha !== "beta-coe",
          );
        }
      },
      { immediate: true },
    );

    return {
      t,
      isFieldDirty, // [ext]
      fontSize: configModelValue(() => props.config, "fontSize"),
      overlayBackgroundClose: configModelValue(
        () => props.config,
        "overlayBackgroundClose",
      ),
      overlayBackground: configModelValue(
        () => props.config,
        "overlayBackground",
      ),
      clientLog: configModelValue(() => props.config, "clientLog"),
      gameConfig: configModelValue(() => props.config, "gameConfig"),
      language: computed(() => props.config.language),
      tradeUrl: computed(() => {
        switch (props.config.language) {
          case "en":
            return "www.pathofexile.com";
          case "ru":
            return "ru.pathofexile.com";
          case "cmn-Hant":
            return props.config.realm === "pc-garena"
              ? "pathofexile.tw"
              : "www.pathofexile.com";
          case "ko":
            return "poe.kakaogames.com";
          case "ja":
            return "jp.pathofexile.com";
          case "de":
            return "de.pathofexile.com";
          case "es":
            return "es.pathofexile.com";
          case "pt":
            return "br.pathofexile.com";
          case "fr":
            return "fr.pathofexile.com";
          case "th":
            return "th.pathofexile.com";
        }
      }),
      preferredTradeSite: computed<typeof props.config.preferredTradeSite>({
        get() {
          return props.config.preferredTradeSite;
        },
        set(value) {
          props.config.preferredTradeSite = value;
          AppConfig().preferredTradeSite = value;
        },
      }),

      realm: configModelValue(() => props.config, "realm"),
      restoreClipboard: configModelValue(
        () => props.config,
        "restoreClipboard",
      ),
      showAttachNotification: configModelValue(
        () => props.config,
        "showAttachNotification",
      ),
      overlayAlwaysClose: configModelValue(
        () => props.config,
        "overlayAlwaysClose",
      ),
      hideOverlayOnBlur: configModelValue(
        () => props.config,
        "hideOverlayOnBlur",
      ),
      windowTitle: configModelValue(() => props.config, "windowTitle"),
      enableAlphas: configModelValue(() => props.config, "enableAlphas"),
      readClientLog: configModelValue(() => props.config, "readClientLog"),
      libraryAlpha,
      betaCoeAlpha,
      // [ext] pontinho de cada alpha (a lista é uma só)
      alphaDirty(name: "library" | "beta-coe") {
        const before = originalOf(props.config)?.alphas;
        if (!before) return false;
        return before.includes(name) !== props.config.alphas.includes(name);
      },
    };
  },
});
</script>
