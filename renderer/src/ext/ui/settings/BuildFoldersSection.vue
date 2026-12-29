<template>
  <AppSection :title="t('settings.build_checker.title')">
    <AppField
      :label="t('settings.build_checker.pob_folder')"
      :hint="t('settings.build_checker.pob_folder_hint')"
      :dirty="changed('pobFolder')"
    >
      <AppInput v-model.trim="folders.pobFolder" />
    </AppField>
    <AppField
      :label="t('settings.build_checker.game_folder')"
      :hint="t('settings.build_checker.game_folder_hint')"
      :dirty="changed('gameBuildPlansFolder')"
    >
      <AppInput v-model.trim="folders.gameBuildPlansFolder" />
    </AppField>
  </AppSection>
</template>

<script lang="ts">
export default { name: "ExtBuildFoldersSection" };
</script>

<script setup lang="ts">
import type { Config } from "../../adapters/ee2/config";
import { AppField, AppInput, AppSection } from "../components";
import { useExtI18n } from "../i18n";
import { useAddonSection } from "./use-addon-section";

/** Onde ficam as builds que o Verificador lê. */
const props = defineProps<{ config: Config }>();
const { t } = useExtI18n();
const { value: folders, changed } = useAddonSection(
  props.config,
  "buildChecker",
);
</script>
