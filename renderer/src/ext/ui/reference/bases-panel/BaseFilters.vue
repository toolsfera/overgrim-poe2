<template>
  <div class="ext-filters">
    <AppTabs
      v-if="profiles.length > 1"
      :model-value="profile"
      :tabs="profileTabs"
      :label="t('reference.bases.profile')"
      @update:model-value="emit('update:profile', $event)"
    />
    <AppSwitch
      v-if="level !== undefined"
      v-model="forBuild"
      class="ext-bases__check"
      :title="wearHint"
      >{{ t("reference.bases.for_build", [level]) }}</AppSwitch
    >
    <AppButton
      small
      variant="ghost"
      icon="tune"
      :aria-expanded="more"
      :label="t('reference.bases.more')"
      @click="emit('toggle-more')"
    />
    <span class="ext-total">{{ t("reference.bases.total", [total]) }}</span>
  </div>
  <div v-if="more" class="ext-filters">
    <AppSwitch class="ext-bases__check" v-model="runic">{{
      t("reference.bases.runic", [runicCount])
    }}</AppSwitch>
    <AppSwitch
      class="ext-bases__check"
      v-model="communityOnly"
      :disabled="!hasCommunity"
      >{{ t("reference.bases.crafting.community_only") }}</AppSwitch
    >
    <AppButton
      small
      :aria-expanded="editingFilter"
      @click="editingFilter = !editingFilter"
      icon="filter"
      :label="t('reference.bases.crafting.filter')"
    />
  </div>
</template>

<script setup lang="ts">
import { AppButton, AppSwitch, AppTabs } from "../../components";
import { useExtI18n } from "../../i18n";

defineProps<{
  profiles: string[];
  profileTabs: { value: string | null; label: string }[];
  /** `null`: todos os perfis. */
  profile: string | null;
  /** Nível do personagem da build; sem build, o "só o que posso usar" não aparece. */
  level?: number;
  wearHint: string;
  total: number;
  runicCount: number;
  hasCommunity: boolean;
  more: boolean;
}>();
const forBuild = defineModel<boolean>("forBuild", { required: true });
const runic = defineModel<boolean>("runic", { required: true });
const communityOnly = defineModel<boolean>("communityOnly", { required: true });
const editingFilter = defineModel<boolean>("editingFilter", { required: true });
const emit = defineEmits<{
  "update:profile": [profile: string | null];
  "toggle-more": [];
}>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-bases__check {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-2);
  color: var(--ext-ink);
}
</style>
