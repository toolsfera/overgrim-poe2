<template>
  <ExtSection :title="t('Recording settings')">
    <div class="ext-settings__switches">
      <ExtSwitch v-model="keepExplicit"
        >{{ t("keep explicit mods") }}<unsaved-dot :obj="keep" k="explicit"
      /></ExtSwitch>
      <ExtSwitch v-model="keepImplicit"
        >{{ t("keep implicit mods") }}<unsaved-dot :obj="keep" k="implicit"
      /></ExtSwitch>
      <ExtSwitch v-model="keepEnchant"
        >{{ t("keep enchant mods") }}<unsaved-dot :obj="keep" k="enchant"
      /></ExtSwitch>
      <ExtSwitch v-model="keepAugment"
        >{{ t("keep augment mods") }}<unsaved-dot :obj="keep" k="augment"
      /></ExtSwitch>
    </div>
  </ExtSection>
</template>

<script lang="ts">
import { defineComponent, computed, PropType } from "vue";
import { useI18n } from "vue-i18n";
import { ExtSection, ExtSwitch } from "@/ext/ui/components"; // [ext]
import { ColumnOpts } from "./widget";
import { configModelValue } from "../settings/utils";

export default defineComponent({
  emits: [],
  components: { ExtSection, ExtSwitch },
  props: {
    selectedProfile: {
      type: String,
      required: true,
    },
    profiles: {
      type: Object as PropType<Record<string, ColumnOpts>>,
      required: true,
    },
  },
  setup(props) {
    const { t } = useI18n();

    const selectedProfile = computed(
      () => props.profiles[props.selectedProfile],
    );

    return {
      t,
      keep: computed(() => selectedProfile.value.keep), // [ext] pontinho de "não salvo"
      addedMods: configModelValue(() => selectedProfile.value, "addedMods"),
      removedMods: configModelValue(() => selectedProfile.value, "removedMods"),
      keepExplicit: configModelValue(
        () => selectedProfile.value.keep,
        "explicit",
      ),
      keepImplicit: configModelValue(
        () => selectedProfile.value.keep,
        "implicit",
      ),
      keepEnchant: configModelValue(
        () => selectedProfile.value.keep,
        "enchant",
      ),
      keepAugment: configModelValue(
        () => selectedProfile.value.keep,
        "augment",
      ),
      modOptsTier: configModelValue(
        () => selectedProfile.value.modOpts,
        "tier",
      ),
      modOptsRoll: configModelValue(
        () => selectedProfile.value.modOpts,
        "roll",
      ),
      modOptsRef: configModelValue(() => selectedProfile.value.modOpts, "ref"),
      modOptsType: configModelValue(
        () => selectedProfile.value.modOpts,
        "type",
      ),
    };
  },
});
</script>

<style lang="postcss" module></style>
