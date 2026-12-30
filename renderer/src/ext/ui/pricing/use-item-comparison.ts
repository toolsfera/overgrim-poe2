import { computed, shallowRef } from "vue";
import type { ParsedItem } from "@/parser";
import { ModifierType } from "@/parser/modifiers";
import {
  itemIcon,
  tierModText,
  uniqueIcon,
} from "../../adapters/ee2-data/crafting-text";
import { uniqueForTrade } from "../../adapters/ee2-data/skill-base";
import { localizedBaseName } from "../../adapters/ee2-data/weapon-class";
import {
  equipSlots,
  fitsWithWeapon,
  guidePrioritiesFor,
  itemSlot,
} from "../../adapters/ee2-item/item-slot";
import {
  chooseReplacement,
  sameMods,
  type CompareMod,
} from "../../core/build-checker/item-compare";
import { priorityFor } from "../../core/build-plan/slot-priorities";
import type {
  EquipmentSlot,
  SnapshotItem,
} from "../../core/build-checker/types";
import type { SwapLevel } from "../../core/crafting/item-answer";
import { placeOf } from "../build-checker/item-place-store";
import { selectedBuild } from "../build-checker/selected-build";
import { wearItem } from "../build-checker/worn-gear-store";
import { formatNumber, useExtI18n } from "../i18n";
import {
  formatCompareDelta,
  formatCompareValue,
  plainPriority,
  priorityUnit,
  usePriorityLabel,
} from "./priority-label";

/** Um dos lugares em que a peça cabe, para o jogador ver (e escolher) qual sai. */
export interface ReplacePlace {
  slot: EquipmentSlot;
  slotLabel: string;
  name: string;
  icon?: string;
  /** Só quando as duas peças têm o mesmo nome: sem os mods não dá para saber qual é qual. */
  mods: string[];
  chosen: boolean;
  badge?: "worn" | "out" | "compared" | "gone";
  hint: string;
}

/** A build carregada e o corpo do personagem não batem. */
export interface BuildSync {
  /** `outdated`: a build ainda tem esta peça, que já saiu. `new_piece`: ela está em uso e a build não sabe. */
  kind: "outdated" | "new_piece";
  slot: EquipmentSlot;
  slotLabel: string;
}

/** O lugar que o jogador escolheu para o item aberto; vale nas telas de build e de craft. */
const picked = shallowRef<{ item: string; slot: EquipmentSlot }>();

/**
 * Esta peça contra a que o personagem usa no mesmo lugar (do PoB do verificador),
 * stat a stat pelas prioridades do guia; sem guia, o básico de defesa.
 */
export function useItemComparison(item: () => ParsedItem) {
  const { t, locale } = useExtI18n();
  const priorityLabel = usePriorityLabel();
  const build = selectedBuild;
  const num = (value: number) => formatNumber(value, locale.value);

  const priorities = computed(() =>
    guidePrioritiesFor(item().category, build.value?.slots),
  );
  const fromGuide = computed(() => priorities.value.length > 0);
  /** Só equipamento que o personagem consegue pôr no lugar, com build escolhida. */
  const active = computed(() =>
    Boolean(
      build.value &&
      itemSlot(item()) &&
      !item().isUnidentified &&
      fitsWithWeapon(item().category, build.value.character),
    ),
  );

  /** Cada lugar em que ela cabe, com a peça de agora (ou nenhuma). */
  const slots = computed(() => {
    const character = build.value?.character;

    if (!character) {
      return [];
    }

    return equipSlots(item().category, character).map((slot) => {
      const current = character.items.find((i) => i.slot === slot);
      return { slot, item: current, mods: current ? modsOf(current) : [] };
    });
  });

  const candidateMods = computed<CompareMod[]>(() =>
    item()
      .newMods.filter((mod) => mod.info.type !== ModifierType.Pseudo)
      .flatMap((mod) =>
        mod.stats.map((stat) => ({
          text: stat.stat.ref,
          value: stat.roll?.value,
        })),
      ),
  );

  const modsOf = (snapshot: SnapshotItem): CompareMod[] =>
    [...(snapshot.implicits ?? []), ...(snapshot.mods ?? [])].map((text) => ({
      text,
    }));

  /** Em uso ou fora do corpo, pela posição do mouse; sem saber, vale o que a build diz. */
  const where = computed(() => {
    const place = placeOf(item().rawText);

    if (!place) {
      return undefined;
    }

    if (place.kind === "loose") {
      return { worn: false } as const;
    }

    // Os dois lugares possíveis são sempre um de cada lado do corpo.
    const index =
      slots.value.length < 2
        ? 0
        : place.side === "middle"
          ? undefined
          : place.side === "left"
            ? 0
            : 1;
    return { worn: true, index } as const;
  });

  const choice = computed(() =>
    active.value
      ? chooseReplacement(
          candidateMods.value,
          slots.value,
          priorities.value,
          slots.value.findIndex(
            ({ slot }) =>
              picked.value?.item === item().rawText &&
              picked.value.slot === slot,
          ),
          where.value,
        )
      : undefined,
  );
  /** Lugar vazio: compara contra nada (atual = 0). */
  const comparison = computed(() => choice.value?.comparison);
  const replaced = computed(() =>
    choice.value ? slots.value[choice.value.index] : undefined,
  );
  const replacedSlot = computed(() => replaced.value?.slot);
  const replacedSlotLabel = computed(() =>
    replacedSlot.value ? t(`build_checker.slot.${replacedSlot.value}`) : "",
  );
  /** É uma das peças que o personagem já usa. */
  const worn = computed(() => choice.value?.worn === true);
  const wornBy = computed<"slot" | "mods" | undefined>(() =>
    !worn.value ? undefined : where.value?.worn ? "slot" : "mods",
  );

  const swap = computed<SwapLevel | undefined>(() =>
    choice.value?.comparison && !replaced.value?.item
      ? "empty"
      : comparison.value?.verdict,
  );

  const sync = computed<BuildSync | undefined>(() => {
    if (!choice.value) {
      return undefined;
    }

    const { index, outdated, worn: own } = choice.value;
    const termsOf = (kind: BuildSync["kind"], index: number): BuildSync => ({
      kind,
      slot: slots.value[index].slot,
      slotLabel: t(`build_checker.slot.${slots.value[index].slot}`),
    });

    if (outdated >= 0) {
      return termsOf("outdated", outdated);
    }

    return own &&
      where.value?.worn &&
      !sameMods(candidateMods.value, slots.value[index].mods)
      ? termsOf("new_piece", index)
      : undefined;
  });

  /** Põe esta peça, que está em uso, no lugar dela na build carregada. */
  function updateBuild() {
    if (sync.value?.kind === "new_piece") {
      wearItem(item(), t, sync.value.slot);
    }
  }

  function nameOf(snapshot: SnapshotItem | undefined): string {
    if (!snapshot) {
      return t("quality.replace.empty");
    }

    // Nome de raro é aleatório e o PoB o guarda em inglês: só o de única identifica a peça.
    if (snapshot.rarity === "unique" && snapshot.name) {
      return uniqueForTrade(snapshot.name).name;
    }

    return snapshot.baseType ? localizedBaseName(snapshot.baseType) : "";
  }

  const places = computed<ReplacePlace[]>(() => {
    if (!choice.value || slots.value.length < 2) {
      return [];
    }

    const names = slots.value.map((slot) => nameOf(slot.item));
    const alike = new Set(names).size < names.length;
    return slots.value.map(({ slot, item: current, mods }, index) => {
      const chosen = index === choice.value!.index;
      const lines = mods.map((mod) => tierModText(mod.text).text);
      return {
        slot,
        slotLabel: t(`build_checker.slot.${slot}`),
        name: names[index],
        icon:
          current?.rarity === "unique" && current.name
            ? uniqueIcon(current.name)
            : current?.baseType && itemIcon(current.baseType),
        mods: alike ? lines : [],
        chosen,
        badge:
          sync.value?.slot === slot
            ? "gone"
            : !chosen
              ? undefined
              : worn.value
                ? "worn"
                : swap.value === "better"
                  ? "out"
                  : current && "compared",
        hint: [...lines, chosen ? "" : t("quality.replace.pick_hint")]
          .filter(Boolean)
          .join("\n"),
      };
    });
  });

  function pick(slot: EquipmentSlot) {
    picked.value = { item: item().rawText, slot };
  }

  /** "Sai: Anel direito, Anel de Safira", quando há mais de um lugar. */
  const replacesText = computed(() => {
    const place = places.value.find((place) => place.chosen);

    if (!place || worn.value || !comparison.value) {
      return "";
    }

    if (swap.value === "empty") {
      return t("quality.replace.goes_to", [place.slotLabel]);
    }

    return t(
      swap.value === "better"
        ? "quality.replace.goes_out"
        : "quality.replace.against",
      [place.slotLabel, place.name],
    );
  });

  const equippedName = computed(() => {
    // Nome de raro é aleatório e o PoB o guarda em inglês: só o de única identifica a peça.
    const snapshot = replaced.value?.item;
    return snapshot?.rarity === "unique" && snapshot.name
      ? uniqueForTrade(snapshot.name).name
      : undefined;
  });
  const equippedBaseLabel = computed(() => {
    const base = replaced.value?.item?.baseType;
    return equippedName.value ?? (base ? localizedBaseName(base) : "");
  });
  const equippedText = computed(() => {
    const slot = replaced.value?.item?.slot;

    if (!slot) {
      return "";
    }

    const label = t(`build_checker.slot.${slot}`);
    const name = equippedBaseLabel.value;
    return name ? t("quality.compare.vs", { slot: label, name }) : label;
  });

  const rows = computed(() => {
    const current = replaced.value?.item;
    const currentMods = current ? modsOf(current) : [];
    return (comparison.value?.rows ?? [])
      .filter((row) => fromGuide.value || row.current || row.candidate)
      .map(({ priority, current, candidate }) => {
        const present = (mods: readonly CompareMod[]) =>
          mods.some((mod) => priorityFor(mod.text, [priority]));
        const hasCurrent = present(currentMods);
        const hasCandidate = present(candidateMods.value);
        const diff = Math.round((candidate - current) * 10) / 10;
        const unit = priorityUnit(priority);
        return {
          key: priority.template,
          rank: fromGuide.value ? priority.rank : undefined,
          label: plainPriority(priorityLabel(priority)),
          hasCurrent,
          hasCandidate,
          current: formatCompareValue(
            current,
            hasCurrent,
            unit,
            num,
            t("quality.compare.present"),
          ),
          candidate: formatCompareValue(
            candidate,
            hasCandidate,
            unit,
            num,
            t("quality.compare.present"),
          ),
          delta: formatCompareDelta(diff, unit, num),
          direction: Math.sign(diff),
        };
      });
  });

  /** Mods da peça em uso com que se compara; `undefined` = lugar vazio. */
  const currentMods = computed(() =>
    replaced.value?.item ? replaced.value.mods : undefined,
  );

  return {
    active,
    candidateMods,
    currentMods,
    comparison,
    fromGuide,
    priorities,
    swap,
    replacedSlot,
    replacedSlotLabel,
    worn,
    wornBy,
    sync,
    updateBuild,
    places,
    pick,
    replacesText,
    equippedBaseLabel,
    equippedName,
    equippedText,
    rows,
  };
}
