<template>
  <!-- Todas as peças, da que mais pede troca à que já está boa. -->
  <ul class="ext-gear__list" role="listbox">
    <li v-for="piece in pieces" :key="piece.row.slot">
      <button
        type="button"
        role="option"
        class="ext-gear__pick"
        :aria-selected="piece.row.slot === selected"
        :data-gear="piece.row.gear"
        :data-urgent="urgent.has(piece.row.slot) || undefined"
        @click="emit('pick', piece.row.slot)"
      >
        <AppItemSlot size="3rem" :image="piece.icon" icon="armour" />
        <span class="ext-gear__names">
          <small>{{ piece.slotName }}</small>
          <span :data-unique="piece.unique || undefined">{{ piece.name }}</span>
        </span>
        <span class="ext-gear__state"
          >{{ t(`build_checker.gear.state.${piece.row.gear}`)
          }}<span v-if="showsMods(piece)" class="ext-gear__mods">
            ·
            {{
              t("build_checker.gear.mods_short", {
                have: piece.row.matched,
                total: piece.row.wanted.length,
              })
            }}</span
          ></span
        >
      </button>
    </li>
  </ul>
</template>

<script lang="ts">
export default { name: "ExtGearList" };
</script>

<script setup lang="ts">
import type { EquipmentSlot } from "../../core/build-checker/types";
import { AppItemSlot } from "../components";
import { useExtI18n } from "../i18n";
import type { GearPiece } from "./GearDetail.vue";

/** As peças do personagem, em grade ou lista (peça visual `gear`, theme/pieces.css). */
defineProps<{
  pieces: GearPiece[];
  urgent: ReadonlySet<EquipmentSlot>;
  selected?: EquipmentSlot;
}>();
const emit = defineEmits<{ (event: "pick", slot: EquipmentSlot): void }>();
const { t } = useExtI18n();

/** Numa única (ou onde o guia pede uma), a conta de mods não diz nada. */
const showsMods = ({ row, unique }: GearPiece) =>
  Boolean(row.item && row.wanted.length && !unique && !row.guideUnique);
</script>

<style scoped>
.ext-gear__list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr));
  gap: var(--ext-space-2);
  align-content: start;
  margin: 0;
  padding: var(--ext-space-4);
  list-style: none;
}
.ext-gear__pick {
  --state: var(--ext-muted);
  --surface: var(--ext-well);
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  width: 100%;
  padding: var(--ext-pad-chip);
  border: 1px solid transparent;
  border-radius: var(--ext-radius);
  background: var(--surface);
  text-align: start;
}
/* Cor só nas três que vêm primeiro: com todas acesas, nenhuma chama. */
.ext-gear__pick[data-urgent] {
  --state: var(--ext-verdict-skip);
  --surface: color-mix(
    in srgb,
    oklch(from var(--state) var(--ext-tint)) 9%,
    var(--ext-well)
  );
}
.ext-gear__pick[data-gear="good"]:not(
    :hover,
    :focus-visible,
    [aria-selected="true"]
  ) {
  opacity: var(--ext-dim);
}
.ext-gear__pick:hover {
  border-color: var(--ext-edge-on);
}
.ext-gear__pick[aria-selected="true"] {
  border-color: var(--ext-gold);
  background: var(--ext-selected);
}
.ext-gear__names {
  display: grid;
  flex: 1;
  min-width: 0;
  line-height: 1.3;
}
/* O lugar é o que se procura na lista; o nome da base só confirma. */
.ext-gear__names small {
  color: var(--ext-ink);
  font-size: 0.9375rem;
}
.ext-gear__names > span {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-gear__state {
  color: var(--state);
  font-size: 0.8125rem;
}
.ext-gear__names > [data-unique] {
  color: var(--ext-rarity-unique);
}
</style>
