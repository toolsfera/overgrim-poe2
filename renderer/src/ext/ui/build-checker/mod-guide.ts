import { computed, shallowRef, type ComputedRef } from "vue";
import { AppConfig } from "../../adapters/ee2/config";
import {
  getAddonSettings,
  setAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import {
  categorySlot,
  guidePrioritiesFor,
} from "../../adapters/ee2-item/item-slot";
import { loadBuildTemplates } from "../../adapters/ext-data/load-build-templates";
import type { BuildTemplate } from "../../core/build-plan/build-templates";
import { slotRecommendations } from "../../core/build-plan/slot-priorities";
import type { StatPriority } from "../../core/build-plan/stat-priority";
import { useExtI18n } from "../i18n";
import { campaignLive } from "../reference/campaign-live";
import { selectedBuild, selectedPlan } from "./selected-build";

/** Os modelos são fixos: carregam uma vez para todas as janelas. */
const templates = shallowRef<BuildTemplate[]>([]);
let started = false;

/** Sem saber o nível do personagem, vale a última etapa do guia. */
const LAST_STAGE = 100;

export interface ModGuide {
  kind: "plan" | "template";
  name: string;
  /** Mods que ele pede nesta peça; vazio = não fala dela. */
  priorities: StatPriority[];
}

/**
 * O que diz quais mods servem quando não há build carregada: o guia escolhido ou, sem ele, um
 * modelo de build. Com a build, nenhum dos dois entra.
 */
export function useModGuide(category: () => string | undefined): {
  guide: ComputedRef<ModGuide | undefined>;
  options: ComputedRef<Array<{ value: string; label: string }>>;
  templateId: ComputedRef<string>;
  /** O modelo escolhido inteiro, para mostrar o que procurar em cada peça. */
  template: ComputedRef<BuildTemplate | undefined>;
  pickTemplate: (id: string) => void;
} {
  const { locale } = useExtI18n();

  if (!started) {
    started = true;
    loadBuildTemplates()
      .then((result) => (templates.value = result.unwrapOr([])))
      .catch(() => (started = false));
  }

  const nameOf = (template: BuildTemplate) =>
    template.name[locale.value === "pt" ? "pt" : "en"];

  const templateId = computed(() => {
    const { template } = getAddonSettings(AppConfig()).buildChecker;
    return templates.value.some(
      (buildTemplate) => buildTemplate.id === template,
    )
      ? template
      : "";
  });
  const template = computed(() =>
    templates.value.find((template) => template.id === templateId.value),
  );

  const guide = computed<ModGuide | undefined>(() => {
    if (selectedBuild.value) {
      return undefined;
    }

    const plan = selectedPlan.value;

    if (plan) {
      return {
        kind: "plan",
        name: plan.name,
        priorities: guidePrioritiesFor(
          category(),
          slotRecommendations(plan, campaignLive.charLevel || LAST_STAGE),
        ),
      };
    }

    const picked = template.value;
    return (
      picked && {
        kind: "template",
        name: nameOf(picked),
        priorities: picked.slots[categorySlot(category()) ?? ""] ?? [],
      }
    );
  });

  return {
    guide,
    options: computed(() =>
      templates.value.map((template) => ({
        value: template.id,
        label: nameOf(template),
      })),
    ),
    templateId,
    template,
    // Só na memória, como o modo compacto: o overlay salva quando a janela do item fecha.
    pickTemplate(id) {
      const config = AppConfig();
      const settings = getAddonSettings(config);
      setAddonSettings(config, {
        ...settings,
        buildChecker: { ...settings.buildChecker, template: id },
      });
    },
  };
}
