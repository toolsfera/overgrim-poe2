<template>
  <div class="ext-castles__filters">
    <div
      class="ext-castles__factions"
      role="group"
      :aria-label="t('tools_new.castles.faction')"
    >
      <button
        v-for="entry in factions"
        :key="entry.faction"
        type="button"
        class="ext-chip ext-castles__faction"
        :aria-pressed="faction === entry.faction"
        :title="t('tools_new.castles.only', [entry.faction])"
        @click="faction = faction === entry.faction ? '' : entry.faction"
      >
        <FactionMark :faction="entry.faction" />
        <span>{{ entry.faction }}</span>
        <strong>{{ entry.count }}</strong>
      </button>
      <template v-for="flag in FLAGS" :key="flag">
        <button
          v-if="flagCount[flag]"
          type="button"
          class="ext-chip ext-castles__faction ext-castles__faction--state"
          :aria-pressed="status === flag"
          @click="status = status === flag ? '' : flag"
        >
          <AppIcon :name="FLAG_ICONS[flag]" />
          <span>{{ flagName(flag) }}</span>
          <strong>{{ flagCount[flag] }}</strong>
        </button>
      </template>
    </div>
    <AppInput
      v-model.trim="query"
      class="ext-castles__search"
      type="search"
      :placeholder="t('tools_new.castles.find_owner')"
      :aria-label="t('tools_new.castles.find_owner')"
    />
  </div>
</template>

<script setup lang="ts">
import { useExtI18n } from "../i18n";
import FactionMark from "./FactionMark.vue";
import { FLAGS, FLAG_ICONS, type Flag } from "./use-castles";
import { AppIcon, AppInput } from "../components";

defineProps<{
  factions: { faction: string; count: number }[];
  flagCount: Record<Flag, number>;
  flagName: (flag: Flag) => string;
}>();
const faction = defineModel<string>("faction", { required: true });
const status = defineModel<"" | Flag>("status", { required: true });
const query = defineModel<string>("query", { required: true });

const { t } = useExtI18n();
</script>

<style src="./castles-shared.css" scoped></style>
<style scoped>
.ext-castles__filters {
  justify-content: space-between;
}
.ext-castles__faction:hover {
  border-color: var(--ext-field-line);
}
.ext-castles__faction[aria-pressed="true"] {
  border-color: var(--ext-gold);
  background: var(--ext-selected);
}
.ext-castles__faction strong {
  color: var(--ext-gold);
  font-variant-numeric: tabular-nums;
}
.ext-castles__faction--state i {
  color: var(--ext-verdict-skip);
}
.ext-castles__search {
  width: 14rem;
}
</style>
