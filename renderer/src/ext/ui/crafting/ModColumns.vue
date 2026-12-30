<template>
  <div class="ext-mods__cols">
    <section v-for="col in columns" :key="col.id" class="ext-part">
      <h3 class="ext-mods__subtitle">
        {{ col.title }}
        <small>{{ col.groups.length }}</small>
        <AppIcon
          name="info"
          role="img"
          :title="col.hint"
          :aria-label="col.hint"
        />
      </h3>
      <p
        v-if="!col.groups.length && !col.locked.length"
        class="ext-mods__muted"
      >
        {{ t("crafting.mods.none") }}
      </p>
      <div class="ext-mods__list">
        <ModGroupRow
          v-for="g in col.groups"
          :key="g.key"
          :group="g"
          :selected="g === current"
          @click="emit('pick', g)"
        />
      </div>
      <!-- Os que o nível do item ainda não deixa sair ficam fechados no fim. -->
      <AppCollapsible
        v-if="col.locked.length"
        :key="`locked-${searching}`"
        class="ext-mods__locked"
        :open="searching"
        icon="lock"
        :label="t('crafting.mods.locked', { n: col.locked.length })"
      >
        <div class="ext-mods__list">
          <ModGroupRow
            v-for="g in col.locked"
            :key="g.key"
            :group="g"
            :selected="g === current"
            @click="emit('pick', g)"
          />
        </div>
      </AppCollapsible>
    </section>
  </div>
</template>

<script setup lang="ts">
import { AppCollapsible, AppIcon } from "../components";
import { useExtI18n } from "../i18n";
import ModGroupRow from "./ModGroupRow.vue";
import type { ModColumn } from "./use-mod-columns";

/** Prefixos e sufixos lado a lado. */
defineProps<{
  columns: ModColumn[];
  /** O mod cuja ficha está aberta. */
  current?: ModColumn["groups"][number];
  /** Com busca digitada, os bloqueados abrem sozinhos. */
  searching: boolean;
}>();
const emit = defineEmits<{ pick: [group: ModColumn["groups"][number]] }>();
const { t } = useExtI18n();
</script>

<style scoped>
.ext-mods__subtitle {
  display: flex;
  align-items: baseline;
  gap: var(--ext-space-2);
  margin: 0;
  color: var(--ext-gold);
  font: normal var(--ext-text-title) var(--ext-font-display);
}
.ext-mods__subtitle small {
  color: var(--ext-muted);
  font-size: var(--ext-text-md);
}
.ext-mods__muted {
  margin: var(--ext-space-1) 0;
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-mods__subtitle i {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-mods__cols {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
  align-items: start;
  gap: var(--ext-space-3);
}
.ext-mods__cols > section {
  border-radius: var(--ext-radius);
  background: var(--ext-surface);
}
.ext-mods__list {
  display: grid;
}
.ext-mods__locked {
  margin-top: var(--ext-space-2);
}
</style>
