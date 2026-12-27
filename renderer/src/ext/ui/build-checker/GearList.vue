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
        <ExtSlot
          size="3rem"
          :image="piece.icon"
          icon="armour"
          :active="piece.row.slot === selected"
        />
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
import { ExtSlot } from "../components";
import { useExtI18n } from "../i18n";
import type { GearPiece } from "./GearDetail.vue";

/** As peças do personagem, em grade ou lista (peça visual `gear`, theme/pieces.css). */
defineProps<{
  pieces: GearPiece[];
  urgent: ReadonlySet<EquipmentSlot>;
  selected?: EquipmentSlot;
}>();
const emit = defineEmits<{ (e: "pick", slot: EquipmentSlot): void }>();
const { t } = useExtI18n();

/** Numa única (ou onde o guia pede uma), a conta de mods não diz nada. */
const showsMods = ({ row, unique }: GearPiece) =>
  Boolean(row.item && row.wanted.length && !unique && !row.guideUnique);
</script>

<style scoped>
.ext-gear__list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr));
  gap: var(--ext-space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}
.ext-gear__pick {
  /* A cor diz a urgência: vermelho cheio nas primeiras, âmbar no resto a trocar. */
  --state: var(--ext-verdict-caution);
  display: flex;
  align-items: center;
  gap: var(--ext-space-3);
  width: 100%;
  padding: var(--ext-pad-chip);
  border: none;
  border-inline-start: 5px solid var(--state);
  border-radius: var(--ext-radius);
  background: var(--ext-well);
  text-align: start;
}
.ext-gear__pick[data-urgent] {
  --state: var(--ext-verdict-skip);
  background: linear-gradient(
    100deg,
    color-mix(in srgb, var(--ext-verdict-skip) 27%, var(--ext-bg)),
    color-mix(in srgb, var(--ext-verdict-skip) 5%, var(--ext-bg)) 75%
  );
}
.ext-gear__pick[data-gear="improve"] {
  --state: var(--ext-field-line);
}
/* Em dia não pede nada: recua, para sobrar só o que precisa de ação. */
.ext-gear__pick[data-gear="good"] {
  --state: color-mix(in srgb, var(--ext-verdict-run) 55%, var(--ext-bg));
}
.ext-gear__pick[data-gear="good"]:not(:hover, [aria-selected="true"]) {
  opacity: var(--ext-dim);
}
.ext-gear__pick:hover {
  box-shadow: inset 0 0 0 1px var(--ext-bronze);
}
.ext-gear__pick[aria-selected="true"] {
  box-shadow: inset 0 0 0 2px var(--ext-gold);
}
.ext-gear__names {
  display: grid;
  flex: 1;
  min-width: 0;
  line-height: 1.35;
}
.ext-gear__names small {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-gear__pick[aria-selected="true"] small {
  color: var(--ext-gold);
}
.ext-gear__state {
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-gear__pick:is([data-gear="empty"], [data-gear="replace"])
  .ext-gear__state {
  color: var(--state);
}
[data-unique] {
  color: var(--ext-rarity-unique);
}
</style>
