<template>
  <section class="ext-gear">
    <p v-if="!hasGuide" class="ext-gear__muted">
      {{ t("build_checker.gear.no_guide") }}
    </p>
    <div class="ext-gear__cols">
      <!-- Todas as peças, da que mais pede troca à que já está boa. -->
      <ul class="ext-gear__list" role="listbox">
        <li v-for="piece in pieces" :key="piece.row.slot">
          <button
            type="button"
            role="option"
            class="ext-gear__pick"
            :aria-selected="piece.row.slot === current?.row.slot"
            :data-gear="piece.row.gear"
            :data-urgent="urgent.has(piece.row.slot) || undefined"
            @click="selected = piece.row.slot"
          >
            <ExtSlot
              size="3rem"
              :image="piece.icon"
              icon="armour"
              :active="piece.row.slot === current?.row.slot"
            />
            <span class="ext-gear__names">
              <small>{{ piece.slotName }}</small>
              <span :data-unique="piece.unique || undefined">{{
                piece.name
              }}</span>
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
      <GearDetail
        v-if="current"
        :key="current.row.slot"
        :piece="current"
        :has-guide="hasGuide"
      />
    </div>
  </section>
</template>

<script lang="ts">
import { ref } from "vue";
import type { EquipmentSlot } from "../../core/build-checker/types";

/** A peça aberta continua a mesma enquanto o app estiver aberto. */
const selected = ref<EquipmentSlot>();
export default { name: "ExtGearView" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import {
  urgentSlots,
  type GearRow,
} from "../../core/build-checker/gear-report";
import { itemIcon, uniqueIcon } from "../../adapters/ee2-data/crafting-text";
import {
  localBaseName,
  localUniqueName,
} from "../../adapters/ee2-data/known-uniques";
import { ExtSlot } from "../components";
import { useExtI18n } from "../i18n";
import GearDetail, { type GearPiece } from "./GearDetail.vue";

/** O equipamento contra o guia: a lista das peças de um lado, uma peça por vez do outro. */
const props = defineProps<{ rows: GearRow[]; hasGuide?: boolean }>();
const { t } = useExtI18n();

const urgent = computed(() => urgentSlots(props.rows));
/** As urgentes na frente, na ordem delas; as outras como vieram. */
const rows = computed(() => [
  ...[...urgent.value].flatMap((slot) =>
    props.rows.filter((row) => row.slot === slot),
  ),
  ...props.rows.filter((row) => !urgent.value.has(row.slot)),
]);
const pieces = computed(() =>
  rows.value.map((row): GearPiece => {
    const unique = row.item?.rarity === "unique";
    const ref = unique
      ? (row.item?.name ?? row.item?.baseType ?? "")
      : (row.current?.name ?? row.item?.baseType ?? "");
    const name = unique ? localUniqueName(ref) : localBaseName(ref);
    return {
      row,
      unique,
      slotName: t(`build_checker.slot.${row.slot}`),
      name: row.item ? name : t("build_checker.hints.empty_slot"),
      english: row.item && name !== ref ? ref : "",
      icon: unique ? uniqueIcon(ref) : itemIcon(ref),
    };
  }),
);
/** Numa única (ou onde o guia pede uma), a conta de mods não diz nada. */
const showsMods = ({ row, unique }: GearPiece) =>
  Boolean(row.item && row.wanted.length && !unique && !row.guideUnique);
const current = computed(
  () =>
    pieces.value.find(({ row }) => row.slot === selected.value) ??
    pieces.value[0],
);
</script>

<style scoped>
.ext-gear {
  container-type: inline-size;
}
.ext-gear__muted {
  margin: 0 0 var(--ext-space-2);
  color: var(--ext-muted);
  font-size: 0.8125rem;
}
.ext-gear__cols {
  display: grid;
  align-items: start;
  gap: var(--ext-space-4);
}
.ext-gear__list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr));
  gap: var(--ext-space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}
@container (min-width: 52rem) {
  :global([data-ext-gear="lista"] .ext-gear__cols) {
    grid-template-columns: 21rem minmax(0, 1fr);
  }
  :global([data-ext-gear="lista"] .ext-gear__list) {
    grid-template-columns: 1fr;
  }
  /* Duas colunas ao lado: as dez peças e os detalhes da escolhida cabem juntos. */
  :global([data-ext-gear="grade"] .ext-gear .ext-gear__cols) {
    grid-template-columns: 27rem minmax(0, 1fr);
  }
  :global([data-ext-gear="grade"] .ext-gear .ext-gear__list) {
    grid-template-columns: 1fr 1fr;
  }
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
