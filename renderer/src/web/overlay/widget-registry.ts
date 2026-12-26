import type { Component } from "vue";
import type { WidgetSpec } from "./interfaces";
import WidgetTimer from "../stopwatch/WidgetTimer.vue";
import WidgetStashSearch from "../stash-search/WidgetStashSearch.vue";
import WidgetMenu from "./WidgetMenu.vue";
import PriceCheckWindow from "@/web/price-check/PriceCheckWindow.vue";
import WidgetItemCheck from "@/web/item-check/WidgetItemCheck.vue";
import WidgetImageStrip from "./WidgetImageStrip.vue";
import WidgetDelveGrid from "./WidgetDelveGrid.vue";
import WidgetItemSearch from "../item-search/WidgetItemSearch.vue";
import WidgetSettings from "../settings/SettingsWindow.vue";
import WidgetXpTracker from "../leveling/WidgetXpTracker.vue";
import WidgetNotepad from "../notepad/WidgetNotepad.vue";
import WidgetLibrary from "../library/WidgetLibrary.vue";
// [ext] widgets do addon
import WidgetBuildChecker from "@/ext/ui/build-checker/WidgetBuildChecker.vue";
import WidgetGemSteps from "@/ext/ui/build-checker/WidgetGemSteps.vue";
import WidgetUniqueRanking from "@/ext/ui/uniques/WidgetUniqueRanking.vue";
import WidgetEssences from "@/ext/ui/crafting/WidgetEssences.vue";
import WidgetOmens from "@/ext/ui/crafting/WidgetOmens.vue";
import WidgetAugments from "@/ext/ui/crafting/WidgetAugments.vue";
import WidgetGameSearch from "@/ext/ui/search/WidgetGameSearch.vue";
import WidgetModsByBase from "@/ext/ui/crafting/WidgetModsByBase.vue";
import WidgetBases from "@/ext/ui/reference/WidgetBases.vue";
import WidgetGems from "@/ext/ui/reference/WidgetGems.vue";
import WidgetCampaign from "@/ext/ui/reference/WidgetCampaign.vue";
import WidgetCampaignNow from "@/ext/ui/reference/WidgetCampaignNow.vue";
import WidgetLore from "@/ext/ui/lore/WidgetLore.vue";
import WidgetLookup from "@/ext/ui/lookup/WidgetLookup.vue";
import WidgetCraftingBench from "@/ext/ui/tools/WidgetCraftingBench.vue";
import WidgetCurrencyExchange from "@/ext/ui/tools/WidgetCurrencyExchange.vue";
import WidgetEndgame from "@/ext/ui/endgame/WidgetEndgame.vue";
import WidgetLeagueMechanics from "@/ext/ui/endgame/WidgetLeagueMechanics.vue";
import WidgetStashGuide from "@/ext/ui/stash-guide/WidgetStashGuide.vue";
import WidgetEndgameCastles from "@/ext/ui/tools/WidgetEndgameCastles.vue";
import WidgetMapSession from "@/ext/ui/map-session/WidgetMapSession.vue";
import WidgetLootFilter from "@/ext/ui/loot-filter/WidgetLootFilter.vue";
import WidgetUpgrade from "@/ext/ui/upgrade/WidgetUpgrade.vue";
import WidgetCraftLog from "@/ext/ui/craft-log/WidgetCraftLog.vue";

type WidgetComponent = Component & { widget: WidgetSpec };

export const registry = {
  widgets: [] as WidgetComponent[],

  getWidgetComponent(wmType: string) {
    return this.widgets.find((component) => component.widget.type === wmType);
  },
};

// Core
registry.widgets.push(WidgetMenu as unknown as WidgetComponent);
registry.widgets.push(WidgetSettings as unknown as WidgetComponent);
// Extra
registry.widgets.push(WidgetItemSearch as unknown as WidgetComponent);
registry.widgets.push(WidgetXpTracker as unknown as WidgetComponent);
registry.widgets.push(WidgetTimer as unknown as WidgetComponent);
registry.widgets.push(WidgetStashSearch as unknown as WidgetComponent);
registry.widgets.push(PriceCheckWindow as unknown as WidgetComponent);
registry.widgets.push(WidgetItemCheck as unknown as WidgetComponent);
registry.widgets.push(WidgetImageStrip as unknown as WidgetComponent);
registry.widgets.push(WidgetDelveGrid as unknown as WidgetComponent);
registry.widgets.push(WidgetNotepad as unknown as WidgetComponent);
registry.widgets.push(WidgetLibrary as unknown as WidgetComponent);
// [ext]
registry.widgets.push(WidgetBuildChecker as unknown as WidgetComponent);
registry.widgets.push(WidgetGemSteps as unknown as WidgetComponent);
registry.widgets.push(WidgetUniqueRanking as unknown as WidgetComponent);
registry.widgets.push(WidgetEssences as unknown as WidgetComponent);
registry.widgets.push(WidgetOmens as unknown as WidgetComponent);
registry.widgets.push(WidgetAugments as unknown as WidgetComponent);
registry.widgets.push(WidgetGameSearch as unknown as WidgetComponent);
registry.widgets.push(WidgetModsByBase as unknown as WidgetComponent);
registry.widgets.push(WidgetBases as unknown as WidgetComponent);
registry.widgets.push(WidgetGems as unknown as WidgetComponent);
registry.widgets.push(WidgetCampaign as unknown as WidgetComponent);
registry.widgets.push(WidgetCampaignNow as unknown as WidgetComponent);
registry.widgets.push(WidgetLore as unknown as WidgetComponent);
registry.widgets.push(WidgetLookup as unknown as WidgetComponent);
registry.widgets.push(WidgetCraftingBench as unknown as WidgetComponent);
registry.widgets.push(WidgetCurrencyExchange as unknown as WidgetComponent);
registry.widgets.push(WidgetEndgameCastles as unknown as WidgetComponent);
registry.widgets.push(WidgetEndgame as unknown as WidgetComponent);
registry.widgets.push(WidgetLeagueMechanics as unknown as WidgetComponent);
registry.widgets.push(WidgetStashGuide as unknown as WidgetComponent);
registry.widgets.push(WidgetMapSession as unknown as WidgetComponent);
registry.widgets.push(WidgetLootFilter as unknown as WidgetComponent);
registry.widgets.push(WidgetUpgrade as unknown as WidgetComponent);
registry.widgets.push(WidgetCraftLog as unknown as WidgetComponent);
