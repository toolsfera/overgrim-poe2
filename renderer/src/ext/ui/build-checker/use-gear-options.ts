import { computed, type Ref } from "vue";
import type { GearRow } from "../../core/build-checker/gear-report";
import { usableBases } from "../../core/build-checker/usable-bases";
import type { BaseItem } from "../../core/reference/bases";
import { itemIcon, tierModText } from "../../adapters/ee2-data/crafting-text";
import { localBaseName } from "../../adapters/ee2-data/known-uniques";
import { formatNumber, useExtI18n } from "../i18n";
import { selectedBuild } from "./selected-build";
import { joinNote, useGearBaseText } from "./use-gear-base-text";
import { useSlotUniques } from "./use-slot-uniques";

export interface GearBaseOption {
  ref: string;
  name: string;
  icon?: string;
  /** Os números da base ou, sem eles, os implícitos. */
  lines: string[];
  skills: { variant: string; range: string; name: string }[];
  /** Preenchido quando todas as habilidades têm os mesmos níveis. */
  sharedRange: string;
  skillLabel: string;
  summary: string;
}

/** O que serve no lugar da peça enquanto não se chega na do guia: bases e únicas. */
export function useGearOptions(
  row: Readonly<Ref<GearRow>>,
  itemClass: Readonly<Ref<BaseItem["type"] | undefined>>,
  bases: Readonly<Ref<readonly BaseItem[]>>,
) {
  const { t, locale } = useExtI18n();
  const { baseStats, levelText, skillLevels } = useGearBaseText();

  /** Base sem ícone nos dados do jogo ainda não existe na liga. */
  const knownBases = computed(() =>
    bases.value.filter(
      (base) => base.type !== itemClass.value || itemIcon(base.name),
    ),
  );
  const baseOptions = computed((): GearBaseOption[] => {
    const character = selectedBuild.value?.character;

    if (!character) {
      return [];
    }

    return usableBases(row.value, knownBases.value, character).map(
      ({ base, gain }) => {
        const summary = joinNote(
          gain
            ? t("build_checker.gear.gain", [formatNumber(gain, locale.value)])
            : "",
          levelText(base),
        );
        const stats = baseStats(base);
        const implicits = [];
        const skills = [];

        for (const implicit of base.implicits) {
          const match =
            /^\{variant:(\d+)\}Grants Skill: Level \(([\d-]+)\) (.+)$/i.exec(
              implicit,
            );

          if (match) {
            const [, variant, range, name] = match;
            skills.push({ variant, range, name });
          } else {
            implicits.push(
              tierModText(implicit.replace(/^\{variant:\d+\}/, "")).text,
            );
          }
        }

        const range = skills[0]?.range;
        const sharedRange =
          range && skills.every((skill) => skill.range === range) ? range : "";
        return {
          ref: base.name,
          name: localBaseName(base.name),
          icon: itemIcon(base.name),
          lines: stats.length ? stats : implicits,
          skills,
          sharedRange,
          skillLabel: joinNote(
            t(
              "build_checker.gear.variant_skills",
              { n: skills.length },
              skills.length,
            ),
            sharedRange ? skillLevels(sharedRange) : "",
          ),
          summary,
        };
      },
    );
  });
  const uniquesFor = useSlotUniques();
  const uniqueOptions = computed(() =>
    itemClass.value
      ? uniquesFor(itemClass.value, [
          row.value.guideUnique,
          row.value.item?.name,
        ])
      : [],
  );

  return { baseOptions, uniqueOptions };
}
