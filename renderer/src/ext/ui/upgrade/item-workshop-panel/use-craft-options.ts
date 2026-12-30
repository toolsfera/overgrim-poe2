import { computed } from "vue";
import {
  itemIcon,
  localItemName,
} from "../../../adapters/ee2-data/crafting-text";
import {
  craftOptions,
  type CraftOptionId,
} from "../../../core/crafting/craft-options";
import type { Advice, Diagnosis } from "../../../core/crafting/item-diagnosis";
import { useExtI18n } from "../../i18n";
import type { UpgradeCandidate } from "../upgrade-candidates";
import { CURRENCY, OPTION_ITEM } from "../workshop-steps";

const NAMED_OPTIONS = new Set<CraftOptionId>([
  "essence",
  "desecrate",
  "temple",
]);
/** Passo do plano → método da lista, para destacar o que já está no plano. */
const PLAN_OPTION: Partial<Record<Advice["kind"], CraftOptionId>> = {
  "make-magic": "transmute",
  "essence": "essence",
  "regal": "regal",
  "fracture": "fracture",
  "exalt": "exalted",
  "desecrate": "desecrate",
  "annul": "annul",
  "quality": "quality",
  "socket": "socket",
  "vaal": "vaal",
};

/** Todos os métodos de craft da peça, com o que está bloqueado e o que o plano usa. */
export function useCraftOptions(
  candidate: () => UpgradeCandidate,
  diagnosis: () => Diagnosis,
) {
  const { t } = useExtI18n();
  const options = computed(() => {
    const item = candidate().diagnosis;

    if (!item) {
      return [];
    }

    const planned = new Set(
      diagnosis().advice.flatMap((advice) => {
        const id = PLAN_OPTION[advice.kind];
        return id ? [id] : [];
      }),
    );
    return craftOptions(item).map(({ id, block }) => {
      const source =
        id === "quality" && item.qualityClass
          ? CURRENCY[item.qualityClass]
          : OPTION_ITEM[id];
      const plan = !block && planned.has(id);
      return {
        id,
        blocked: Boolean(block),
        plan,
        icon: itemIcon(source),
        name: NAMED_OPTIONS.has(id)
          ? t(`upgrade.workshop.option_names.${id}`)
          : localItemName(source),
        title: block
          ? t(`upgrade.workshop.block.${block}`)
          : t(
              plan
                ? "upgrade.workshop.option_plan"
                : "upgrade.workshop.option_ok",
            ),
      };
    });
  });

  return options;
}
