<template>
  <div class="ext-theme ext-settings">
    <AppSection :title="t('library.name')">
      <div class="ext-settings__row">
        <label
          >{{ t(":log_item_key")
          }}<unsaved-dot :obj="libraryWidget" k="logItemKey" /></label
        ><hotkey-input v-model="logItemKey" />
      </div>
      <AppField
        :label="t(':output_folder')"
        :dirty="isFieldDirty(libraryWidget, 'libraryOutputPath')"
      >
        <AppInput
          v-model.trim="outputFolder"
          placeholder="...?/AppData/Roaming/Overgrim/apt-data/csv-data"
        />
      </AppField>
    </AppSection>
    <profile-settings selected-profile="chaos" :profiles="profiles" />
  </div>
</template>

<script lang="ts">
import { defineComponent, computed } from "vue";
import { useI18nNs } from "@/web/i18n";
import { configModelValue, configProp, findWidget } from "../settings/utils.js";
import { LibraryWidget } from "./widget.js";
import { AppField, AppInput, AppSection } from "@/ext/ui/components"; // [ext]
import { isFieldDirty } from "@/ext/ui/settings/unsaved/unsaved-store"; // [ext]
import HotkeyInput from "../settings/HotkeyInput.vue";
import ProfileSettings from "./ProfileSettings.vue";

export default defineComponent({
  name: "library.name",
  components: { HotkeyInput, ProfileSettings, AppField, AppInput, AppSection },
  props: configProp(),
  setup(props) {
    const configLibraryWidget = computed(() =>
      findWidget<LibraryWidget>("library", props.config)!,
    );

    const { t } = useI18nNs("library");

    return {
      t,
      isFieldDirty, // [ext]
      logItemKey: configModelValue(
        () => configLibraryWidget.value,
        "logItemKey",
      ),
      outputFolder: configModelValue(
        () => configLibraryWidget.value,
        "libraryOutputPath",
      ),
      profiles: computed(() => configLibraryWidget.value.profiles),
      libraryWidget: configLibraryWidget, // [ext] pontinho de "não salvo"
    };
  },
});
</script>
