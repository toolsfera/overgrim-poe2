<template>
  <ExtSection
    :title="t('settings.price_check.view')"
    :intro="t('settings.price_check.view_intro')"
  >
    <div class="ext-settings__switches">
      <ExtSwitch v-model="view.compact"
        >{{ t("settings.price_check.compact")
        }}<unsaved-dot :dirty="changed('compact')"
      /></ExtSwitch>
      <ExtSwitch v-model="view.showNinjaPrice"
        >{{ t("settings.price_check.ninja")
        }}<unsaved-dot :dirty="changed('showNinjaPrice')"
      /></ExtSwitch>
      <ExtSwitch v-model="view.showRareEstimate"
        >{{ t("settings.price_check.rare_estimate")
        }}<unsaved-dot :dirty="changed('showRareEstimate')"
      /></ExtSwitch>
      <ExtSwitch v-model="view.showUniqueRank"
        >{{ t("settings.price_check.unique_rank")
        }}<unsaved-dot :dirty="changed('showUniqueRank')"
      /></ExtSwitch>
      <ExtSwitch v-model="view.showModTiers"
        >{{ t("settings.price_check.mod_tiers")
        }}<unsaved-dot :dirty="changed('showModTiers')"
      /></ExtSwitch>
      <ExtSwitch v-model="view.showPotential"
        >{{ t("settings.price_check.potential")
        }}<unsaved-dot :dirty="changed('showPotential')"
      /></ExtSwitch>
      <ExtSwitch v-model="view.showSideViews"
        >{{ t("settings.price_check.side_views")
        }}<unsaved-dot :dirty="changed('showSideViews')"
      /></ExtSwitch>
      <ExtSwitch v-model="view.travelToHideout"
        >{{ t("settings.price_check.travel")
        }}<unsaved-dot :dirty="changed('travelToHideout')"
      /></ExtSwitch>
      <ExtSwitch v-model="view.funReactions"
        >{{ t("settings.price_check.fun_reactions")
        }}<unsaved-dot :dirty="changed('funReactions')"
      /></ExtSwitch>
    </div>
    <p v-if="view.travelToHideout" class="ext-settings__hint">
      {{ t("settings.price_check.travel_hint") }}
    </p>
  </ExtSection>
</template>

<script lang="ts">
export default { name: "ExtPriceViewSection" };
</script>

<script setup lang="ts">
import type { Config } from "../../adapters/ee2/config";
import { ExtSection, ExtSwitch } from "../components";
import { useExtI18n } from "../i18n";
import { useAddonSection } from "./use-addon-section";

/** O que a janela do item mostra além do preço. */
const props = defineProps<{ config: Config }>();
const { t } = useExtI18n();
const { value: view, changed } = useAddonSection(props.config, "priceCheck");
</script>
