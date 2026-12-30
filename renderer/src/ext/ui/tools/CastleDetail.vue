<template>
  <AppDetailHeader
    :title="t('tools_new.castles.castle_of', [castle.faction, castle.index])"
  >
    <template #default>
      <AppBadge
        v-for="flag in flagsOf(castle)"
        :key="flag"
        tone="bad"
        :icon="FLAG_ICONS[flag]"
        :label="flagName(flag)"
      />
    </template>
  </AppDetailHeader>
  <section class="ext-part">
    <AppKeyValueList :facts="facts" />
    <div v-if="neighbors.length" class="ext-castles__neighbors">
      <span class="ext-tools-muted">{{
        t("tools_new.castles.neighbors")
      }}</span>
      <button
        v-for="near in neighbors"
        :key="near.index"
        type="button"
        class="ext-chip ext-castles__near"
        :title="describe(near)"
        @click="emit('select', near.index)"
      >
        <FactionMark :faction="near.faction" />#{{ near.index }}
      </button>
    </div>
  </section>
  <section v-if="castle.flags?.UnderAttack" class="ext-part" data-tone="care">
    <p>
      <AppIcon name="warning" /><span>{{
        t("tools_new.castles.attack_note")
      }}</span>
    </p>
  </section>
</template>

<script setup lang="ts">
import type { Castle } from "../../core/tools/public-market";
import { useExtI18n } from "../i18n";
import FactionMark from "./FactionMark.vue";
import { FLAG_ICONS, flagsOf, type Flag } from "./use-castles";
import {
  AppBadge,
  AppDetailHeader,
  AppIcon,
  AppKeyValueList,
} from "../components";

defineProps<{
  castle: Castle;
  facts: { label: string; value: string | undefined }[];
  neighbors: Castle[];
  flagName: (flag: Flag) => string;
  describe: (castle: Castle) => string;
}>();
const emit = defineEmits<{ select: [index: number] }>();

const { t } = useExtI18n();
</script>

<style src="./tools.css" scoped></style>
<style src="./castles-shared.css" scoped></style>
<style scoped>
.ext-castles__near {
  display: inline-flex;
  align-items: center;
  gap: var(--ext-space-1);
  padding: var(--ext-space-1) var(--ext-space-2);
  border: 1px solid var(--ext-line);
  border-radius: var(--ext-radius);
}
.ext-castles__near:hover {
  border-color: var(--ext-gold);
  color: var(--ext-gold);
}
</style>
