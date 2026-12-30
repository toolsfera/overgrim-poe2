<template>
  <AppDetailHeader
    :image="detail.icon"
    :title="detail.label"
    :note="
      [
        detail.label === detail.base.name ? '' : detail.base.name,
        t('reference.bases.detail_level', [
          detail.base.level,
          detail.requirements,
        ]),
      ]
        .filter(Boolean)
        .join(', ')
    "
  />
  <section v-if="detail.lines.length" class="ext-part">
    <table class="ext-table">
      <thead v-if="detail.yours">
        <tr>
          <th></th>
          <th class="ext-table__num">
            {{ t("reference.bases.detail_yours") }}
          </th>
          <th class="ext-table__num">
            {{ t("reference.bases.detail_this") }}
          </th>
          <th class="ext-table__num">
            {{ t("reference.bases.detail_change") }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="line in detail.lines" :key="line.stat">
          <th scope="row">
            {{ t(`reference.bases.stat.${line.stat}`) }}
          </th>
          <td v-if="detail.yours" class="ext-table__num ext-bases__muted-cell">
            {{ line.yours }}
          </td>
          <td class="ext-table__num">{{ line.value }}</td>
          <td
            v-if="detail.yours"
            class="ext-table__num"
            :class="{
              'ext-bases__up': line.sign > 0,
              'ext-bases__down': line.sign < 0,
            }"
          >
            {{ line.change }}
          </td>
        </tr>
      </tbody>
    </table>
  </section>
  <section v-if="detail.implicits.length" class="ext-part">
    <h4>{{ t("reference.bases.implicit") }}</h4>
    <p v-for="(line, i) in detail.implicits" :key="i">
      {{ line.text }}
      <small v-if="!line.translated" class="ext-bases__muted-cell">{{
        t("crafting.mods.untranslated")
      }}</small>
    </p>
  </section>
  <BuildHint what="bases" />
  <div class="ext-part ext-bases__detail-act">
    <BuyButton
      :item="detail.base.name"
      kind="base"
      :label="t('reference.bases.buy')"
    />
    <AppButton
      v-if="detail.hasMods"
      small
      icon="list"
      :label="t('reference.bases.mods')"
      :hint="t('reference.bases.mods_hint')"
      @click="emit('mods', detail.base.name)"
    />
  </div>
</template>

<script setup lang="ts">
import { AppButton, AppDetailHeader } from "../../components";
import { useExtI18n } from "../../i18n";
import BuildHint from "../../missing/BuildHint.vue";
import BuyButton from "../../trade/BuyButton.vue";
import type { BaseDetail } from "./use-base-rows";

/** A ficha da base escolhida: várias raízes, direto na lateral do `AppCatalogLayout`. */
defineProps<{ detail: BaseDetail }>();
const emit = defineEmits<{ mods: [base: string] }>();
const { t } = useExtI18n();
</script>

<style src="./base-tones.css" scoped></style>
<style scoped>
.ext-bases__detail-act {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ext-space-2);
}
</style>
