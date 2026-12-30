import { computed } from "vue";
import { AppConfig, saveConfig } from "../../adapters/ee2/config";
import {
  getAddonSettings,
  setAddonSettings,
} from "../../adapters/ee2-config/addon-settings";
import { useToolStorage } from "../../adapters/host/tool-storage";
import { selectedBuild, selectedPlan } from "../build-checker/selected-build";
import { firstStepRows } from "../../core/onboarding/first-steps";
import { defineExtStore } from "../stores/define-ext-store";

/** O que só se sabe na hora em que acontece; o resto sai do estado do app. */
const stored = useToolStorage<{ price?: boolean; filter?: boolean }>(
  "first-steps",
  {},
);
defineExtStore("first-steps", {
  scope: "app",
  state: () => ({}),
  stored: ["first-steps"],
});

export const firstStepsOn = computed(
  () => getAddonSettings(AppConfig()).firstSteps,
);

export const firstSteps = computed(() =>
  firstStepRows({
    log: AppConfig().readClientLog,
    price: stored.value?.price === true,
    build: !!(selectedBuild.value ?? selectedPlan.value),
    filter: stored.value?.filter === true,
  }),
);

/** Um passo que a pessoa acabou de fazer. */
export function noteFirstStep(id: "price" | "filter"): void {
  if (firstStepsOn.value && !stored.value?.[id]) {
    stored.value = { ...stored.value, [id]: true };
  }
}

export function hideFirstSteps(): void {
  const config = AppConfig();
  setAddonSettings(config, { ...getAddonSettings(config), firstSteps: false });
  saveConfig();
}
