import { firstStepsEn, welcomeEn } from "../welcome/welcome-messages";
import { languageEn } from "../language/language-messages";
import { tourEn } from "../tour/tour-messages";
import { undoEn } from "../toast/undo-messages";
import { mapSessionEn } from "../map-session/map-session-messages";
import { lootFilterEn } from "../loot-filter/loot-filter-messages";
import { lootFilterBuildEn } from "../loot-filter/build-tab-messages";
import { lootFilterTabsEn } from "../loot-filter/loot-filter-tabs-messages";
import { endgameEn, leagueMechanicsEn } from "../endgame/endgame-messages";
import { stashGuideEn } from "../stash-guide/stash-guide-messages";
import { gameDataEn } from "../game-data/game-data-messages";
import { appNoticesEn } from "../app-notices/app-notices-messages";
import { feedbackEn } from "../feedback/feedback-messages";
import { toolsEn } from "../tools/tools-messages";
import { floatingEn } from "../floating/floating-messages";
import { tradeEn } from "../trade/trade-messages";
import { upgradeEn } from "../upgrade/upgrade-messages";
import { missingEn } from "../missing/missing-messages";
import { craftingEn } from "./en/crafting";
import { itemsEn } from "./en/items";
import { referenceEn } from "./en/reference";
import { buildCheckerEn } from "./en/build-checker";
import { settingsEn } from "./en/settings";
import { mapsEn } from "./en/maps";
import { shellEn } from "./en/shell";

/** Textos do addon em inglês. É a referência: `pt.ts` precisa ter as mesmas chaves. */
export const en = {
  ...craftingEn,
  ...itemsEn,
  ...referenceEn,
  ...buildCheckerEn,
  ...settingsEn,
  ...mapsEn,
  ...shellEn,
  alert: "Alert",
  close_sheet: "Close",
  map_session: mapSessionEn,
  loot_filter: lootFilterEn,
  loot_filter_tabs: lootFilterTabsEn,
  loot_filter_build: lootFilterBuildEn,
  tools_new: toolsEn,
  game_data: gameDataEn,
  app_notices: appNoticesEn,
  feedback: feedbackEn,
  endgame: endgameEn,
  league_mechanics: leagueMechanicsEn,
  stash_guide: stashGuideEn,
  upgrade: upgradeEn,
  missing: missingEn,
  floating: floatingEn,
  trade_dialog: tradeEn,
  undo: undoEn,
  welcome: welcomeEn,
  first_steps: firstStepsEn,
  language: languageEn,
  tour: tourEn,
};

/** Forma dos textos: os outros idiomas são checados contra ela. */
export type ExtMessages = typeof en;
