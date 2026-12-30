<template>
  <PiecePicker
    :groups="shown"
    :selected="modelValue ? [modelValue] : []"
    :all="t('guides.slot.all')"
    @pick="emit('update:modelValue', $event === modelValue ? '' : $event)"
  />
</template>

<script lang="ts">
export default { name: "ExtSlotFilter" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import {
  artOfClass,
  filterClassOfBase,
} from "../../adapters/ee2-data/weapon-class";
import { useExtI18n } from "../i18n";
import { useWornPieces } from "../reference/use-worn-bases";
import PiecePicker from "./PiecePicker.vue";
import { wornFirst } from "../../core/layout/fit-pieces";

/**
 * Escolher a peça antes: o guia mostra só o que funciona nela. "Todas", ou clicar de novo na
 * mesma, volta à tabela inteira. Os grupos têm os nomes das colunas da tabela.
 */
const props = defineProps<{
  modelValue: string;
  groups: ReadonlyArray<{
    label: string;
    slots: ReadonlyArray<{ id: string; label: string }>;
  }>;
}>();
const emit = defineEmits<{
  (event: "update:modelValue", slot: string): void;
}>();
const { t } = useExtI18n();
const worn = useWornPieces();

/** `Class` do filtro que empresta a arte de cada peça (nomes dos guias de essências e de runas). */
const CLASS_OF_SLOT: Record<string, string> = {
  "helmet": "Helmets",
  "body": "Body Armours",
  "body armour": "Body Armours",
  "gloves": "Gloves",
  "boots": "Boots",
  "shield": "Crest Shields",
  "crest shield": "Crest Shields",
  "tower shield": "Tower Shields",
  "targe": "Targes",
  "buckler": "Bucklers",
  "focus": "Foci",
  "quiver": "Quivers",
  "belt": "Belts",
  "amulet": "Amulets",
  "ring": "Rings",
  "oneHand": "One Hand Maces",
  "one hand mace": "One Hand Maces",
  "one hand sword": "One Hand Swords",
  "twoHand": "Two Hand Maces",
  "two hand mace": "Two Hand Maces",
  "two hand sword": "Two Hand Swords",
  "bow": "Bows",
  "crossbow": "Crossbows",
  "wand": "Wands",
  "staff": "Staves",
  "sceptre": "Sceptres",
  "spear": "Spears",
  "quarterstaff": "Quarterstaves",
  "talisman": "Talismans",
};
/** Peças do guia que juntam várias classes, além da que empresta a arte. */
const MORE_CLASSES: Record<string, readonly string[]> = {
  shield: ["Tower Shields", "Targes", "Bucklers"],
  oneHand: ["One Hand Swords", "One Hand Axes", "Spears", "Daggers", "Flails"],
  twoHand: ["Two Hand Swords", "Two Hand Axes", "Quarterstaves", "Talismans"],
};

/** Classe que ainda não existe no jogo não tem arte e fica de fora. */
const known = computed(() =>
  props.groups.map((group) => ({
    label: group.label,
    slots: group.slots.flatMap((slot) => {
      const art = artOfClass(CLASS_OF_SLOT[slot.id] ?? "");
      return art ? [{ ...slot, art }] : [];
    }),
  })),
);

/** Peça do guia → arte do item que a pessoa usa. De dois anéis, vale o primeiro. */
const wornArt = computed(() => {
  const all = known.value.flatMap((group) => group.slots);
  const art = new Map<string, string>();

  for (const piece of worn.value) {
    const itemClass = filterClassOfBase(piece.base) ?? "";
    const slot = all.find(
      ({ id }) =>
        CLASS_OF_SLOT[id] === itemClass ||
        MORE_CLASSES[id]?.includes(itemClass),
    );

    if (slot && !art.has(slot.id)) {
      art.set(slot.id, piece.icon ?? slot.art);
    }
  }

  return art;
});
const shown = computed(() =>
  known.value.map(({ label, slots }) => ({
    label,
    slots: wornFirst(slots, wornArt.value),
  })),
);
</script>
