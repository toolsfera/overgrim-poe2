<template>
  <PiecePicker :groups="groups" :selected="[selected]" @pick="pick" />
</template>

<script lang="ts">
export default { name: "ExtItemClassPicker" };
</script>

<script setup lang="ts">
import { computed } from "vue";
import { isRunicVariant } from "../../core/reference/bases";
import { itemIcon } from "../../adapters/ee2-data/crafting-text";
import {
  localBaseName,
  localUniqueName,
} from "../../adapters/ee2-data/known-uniques";
import { CLASS_IDS, useItemClassName } from "../crafting/item-classes";
import PiecePicker from "../crafting/PiecePicker.vue";
import type { PieceOption } from "../../core/layout/fit-pieces";
import { useExtI18n } from "../i18n";
import { useBases, useWornPieces, type WornPiece } from "./use-worn-bases";

/**
 * Escolha do tipo de peça por ícones. A classe que a pessoa veste entra como a peça dela; com dois
 * anéis diferentes, um para cada.
 */
const props = defineProps<{
  modelValue: string;
  /** A base em foco: com dois anéis diferentes, diz qual está marcado. */
  base?: string;
  /** Classes que a janela sabe mostrar; sem isso, todas as que têm base. */
  classes?: readonly string[];
}>();
const emit = defineEmits<{
  (event: "update:modelValue", itemClass: string): void;
  /** Clicou numa peça vestida; `undefined` quando foi só a classe. */
  (event: "piece", piece: WornPiece | undefined): void;
}>();

const { t } = useExtI18n();
const className = useItemClassName();
const { bases } = useBases();
const pieces = useWornPieces();

const GROUPS: Record<string, string[]> = {
  armour: ["Helmet", "Body Armour", "Gloves", "Boots"],
  offhand: ["Shield", "Focus", "Quiver"],
  jewellery: ["Amulet", "Ring", "Belt", "Jewel"],
  one_hand: [
    "Wand",
    "Sceptre",
    "Spear",
    "One Hand Mace",
    "One Hand Sword",
    "One Hand Axe",
    "Dagger",
    "Claw",
    "Flail",
  ],
  two_hand: [
    "Staff",
    "Bow",
    "Crossbow",
    "Talisman",
    "Two Hand Mace",
    "Two Hand Sword",
    "Two Hand Axe",
    "Trap",
  ],
  flasks: ["Flask", "Charm"],
};
const known = computed(
  () => new Set(props.classes ?? bases.value.map((base) => base.type)),
);
/** Dois anéis iguais são uma escolha só. */
const worn = computed(() => {
  const seen = new Set<string>();
  return pieces.value.filter((piece) => {
    const key = `${piece.itemClass}:${piece.base}`;

    if (seen.has(key) || !known.value.has(piece.itemClass)) {
      return false;
    }

    seen.add(key);
    return true;
  });
});
const activeSlot = computed(() => {
  const same = worn.value.filter(
    (piece) => piece.itemClass === props.modelValue,
  );
  return (same.find((piece) => piece.base === props.base) ?? same[0])?.slot;
});

/** O ícone de uma base do meio da classe: a primeira é sempre a mais feia. */
const icons = computed(() => {
  const byClass = new Map<string, string[]>();

  for (const base of bases.value) {
    if (isRunicVariant(base.name)) {
      continue;
    }

    const list = byClass.get(base.type) ?? [];
    list.push(base.name);
    byClass.set(base.type, list);
  }

  const out = new Map<string, string>();

  for (const [id, names] of byClass) {
    const middle = Math.floor(names.length / 2);
    const icon = [...names.slice(middle), ...names.slice(0, middle)]
      .map(itemIcon)
      .find(Boolean);

    if (icon) {
      out.set(id, icon);
    }
  }

  return out;
});
const iconOf = (id: string) => icons.value.get(id);

function pieceHint(piece: WornPiece): string {
  const { item } = piece;

  if (!item) {
    return t("item_picker.empty_slot", { slot: piece.slotName });
  }

  return item.rarity === "unique" && item.name
    ? localUniqueName(item.name)
    : localBaseName(piece.base);
}

const WORN = "worn:";
const selected = computed(() =>
  activeSlot.value ? WORN + activeSlot.value : props.modelValue,
);

function optionsOf(id: string): PieceOption[] {
  const mine = worn.value.filter((piece) => piece.itemClass === id);

  if (!mine.length) {
    return [{ id, label: className(id), art: iconOf(id), worn: false }];
  }

  return mine.map((piece) => ({
    id: WORN + piece.slot,
    label: mine.length > 1 ? piece.slotName : className(id),
    art: piece.icon ?? iconOf(id),
    worn: true,
    hint: pieceHint(piece),
  }));
}

const groups = computed(() =>
  [
    ...Object.entries(GROUPS),
    // Classe que o app não conhece aparece assim mesmo: melhor em inglês que sumida.
    ["other", [...known.value].filter((text) => !CLASS_IDS.has(text))] as const,
  ]
    .map(([id, classes]) => {
      const slots = classes
        .filter((text) => known.value.has(text))
        .flatMap(optionsOf);
      return {
        label: t(`item_picker.group.${id}`),
        slots: [
          ...slots.filter((slot) => slot.worn),
          ...slots.filter((slot) => !slot.worn),
        ],
      };
    })
    .filter((group) => group.slots.length),
);

function pick(id: string) {
  const piece = worn.value.find(({ slot }) => WORN + slot === id);
  emit("update:modelValue", piece?.itemClass ?? id);
  emit("piece", piece);
}
</script>
