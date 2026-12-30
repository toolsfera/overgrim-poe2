<template>
  <AppTopicBand :title="nextStop.title">
    <template v-if="nextStop.area.waypoint" #note>
      <AppBadge tone="gold" icon="pin" :label="nextStop.waypoint" />
    </template>
    <div class="ext-campnow__stop">
      <strong>{{ nextStop.areaName }}</strong>
      <small>{{ t("reference.campaign.act", [nextStop.area.act]) }}</small>
      <p v-if="nextStop.note">{{ nextStop.note }}</p>
      <ul v-if="nextStop.rewards.length">
        <li v-for="reward in nextStop.rewards" :key="reward.key">
          {{ reward.text }} <small>{{ reward.quest }}</small>
        </li>
      </ul>
      <p v-if="loreNames">{{ t("lore.in_area", [loreNames]) }}</p>
    </div>
    <div v-if="canOpen" class="ext-campnow__actions">
      <AppButton icon="map" :label="nextStop.open" @click="emit('open')" />
      <AppButton
        v-if="loreNames"
        icon="book"
        :label="t('lore.read')"
        @click="emit('read')"
      />
    </div>
  </AppTopicBand>
</template>

<script setup lang="ts">
import { AppBadge, AppButton, AppTopicBand } from "../components";
import { useExtI18n } from "../i18n";
import type { CampaignNextStop } from "./use-campaign-now";

/** Onde ir agora: a área, o que se pega nela e de quem é a história de onde se está. */
defineProps<{
  nextStop: CampaignNextStop;
  /** Quem tem história na área atual; vazio quando não há ninguém. */
  loreNames: string;
  /** Há como abrir outra janela do overlay. */
  canOpen: boolean;
}>();
const emit = defineEmits<{ open: []; read: [] }>();

const { t } = useExtI18n();
</script>

<style src="./campaign-now.css" scoped></style>
<style scoped>
.ext-campnow__stop {
  display: grid;
  gap: var(--ext-space-1);
}
.ext-campnow__stop > strong {
  font: normal var(--ext-text-title) / 1.2 var(--ext-font-display);
}
.ext-campnow__stop > ul {
  display: grid;
  gap: var(--ext-space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
