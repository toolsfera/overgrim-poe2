<template>
  <div class="ext-mods-sheet">
    <AppDetailHeader
      :title="group.text"
      :note="t(`crafting.mods.sheet_${group.side}`, group.tiers.length)"
    >
      <template #title><ModValueText :text="group.text" /></template>
    </AppDetailHeader>
    <section
      v-if="group.guideRank || group.onItem"
      class="ext-part"
      data-tone="goal"
    >
      <p v-if="group.guideRank">
        {{ t("crafting.mods.guide_hint", [group.guideRank]) }}
      </p>
      <p v-if="group.onItem">
        <AppIcon name="check" /> {{ t("crafting.mods.on_item") }}
      </p>
    </section>
    <section class="ext-part">
      <table class="ext-table">
        <thead>
          <tr>
            <th>{{ t("crafting.mods.col_tier") }}</th>
            <th>{{ t("crafting.mods.col_value") }}</th>
            <th class="ext-table__num">{{ t("crafting.mods.item_level") }}</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="tier in group.tiers"
            :key="tier.id"
            :data-off="!tier.fits || undefined"
            :data-on="tier.id === best?.id"
          >
            <th scope="row">T{{ tier.rank }}</th>
            <td>
              <ModValueText :text="tier.text" />
              <small v-if="tier.id === best?.id">{{
                t("crafting.mods.best_now")
              }}</small>
            </td>
            <td class="ext-table__num">{{ tier.level }}</td>
          </tr>
        </tbody>
      </table>
      <p v-if="group.tiers.some((tier) => !tier.fits)">
        <small>{{ t("crafting.mods.off_hint") }}</small>
      </p>
    </section>
    <BuildHint what="mods" />
  </div>
</template>

<script lang="ts">
export default { name: "ExtModSheet" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { AppIcon, AppDetailHeader } from "../components";
import { useExtI18n } from "../i18n";
import BuildHint from "../missing/BuildHint.vue";
import type { ModGroupView } from "./ModGroupRow.vue";
import ModValueText from "./ModValueText";

/** O mod escolhido: se o guia o quer e todos os tiers, com os que o nível do item já deixa sair. */
const props = defineProps<{ group: ModGroupView }>();
const { t } = useExtI18n();
/** Do melhor ao pior: o primeiro que o nível do item permite. */
const best = computed(() => props.group.tiers.find((tier) => tier.fits));
</script>

<style scoped>
.ext-mods-sheet [data-off] {
  opacity: var(--ext-dim);
}
.ext-mods-sheet td > small {
  display: block;
}
.ext-mods-sheet small {
  color: var(--ext-muted);
  font-size: var(--ext-text-sm);
}
</style>
