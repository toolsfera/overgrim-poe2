<template>
  <ExtSection :title="t('settings.build_checker.title')">
    <ExtField
      :label="t('settings.build_checker.pob_folder')"
      :hint="t('settings.build_checker.pob_folder_hint')"
      :dirty="changed('pobFolder')"
    >
      <ExtInput v-model.trim="folders.pobFolder" />
    </ExtField>
    <ExtField
      :label="t('settings.build_checker.game_folder')"
      :hint="t('settings.build_checker.game_folder_hint')"
      :dirty="changed('gameBuildPlansFolder')"
    >
      <ExtInput v-model.trim="folders.gameBuildPlansFolder" />
    </ExtField>
  </ExtSection>
</template>

<script lang="ts">
export default { name: "ExtBuildFoldersSection" };
</script>

<script setup lang="ts">
import type { Config } from "../../adapters/ee2/config";
import { ExtField, ExtInput, ExtSection } from "../components";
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
