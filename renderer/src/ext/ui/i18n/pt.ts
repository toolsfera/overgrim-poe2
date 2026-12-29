import { firstStepsPt, welcomePt } from "../welcome/welcome-messages";
import { languagePt } from "../language/language-messages";
import { tourPt } from "../tour/tour-messages";
import { undoPt } from "../toast/undo-messages";
import type { ExtMessages } from "./en";
import { mapSessionPt } from "../map-session/map-session-messages";
import { lootFilterPt } from "../loot-filter/loot-filter-messages";
import { lootFilterBuildPt } from "../loot-filter/build-tab-messages";
import { lootFilterTabsPt } from "../loot-filter/loot-filter-tabs-messages";
import { endgamePt, leagueMechanicsPt } from "../endgame/endgame-messages";
import { stashGuidePt } from "../stash-guide/stash-guide-messages";
import { gameDataPt } from "../game-data/game-data-messages";
import { appNoticesPt } from "../app-notices/app-notices-messages";
import { feedbackPt } from "../feedback/feedback-messages";
import { toolsPt } from "../tools/tools-messages";
import { floatingPt } from "../floating/floating-messages";
import { tradePt } from "../trade/trade-messages";
import { upgradePt } from "../upgrade/upgrade-messages";
import { missingPt } from "../missing/missing-messages";
import { craftingPt } from "./pt/crafting";
import { itemsPt } from "./pt/items";
import { referencePt } from "./pt/reference";
import { buildCheckerPt } from "./pt/build-checker";
import { settingsPt } from "./pt/settings";
import { mapsPt } from "./pt/maps";
import { shellPt } from "./pt/shell";

/** Textos do addon em português (locale `pt` do EE2). */
export const pt: ExtMessages = {
  ...craftingPt,
  ...itemsPt,
  ...referencePt,
  ...buildCheckerPt,
  ...settingsPt,
  ...mapsPt,
  ...shellPt,
  alert: "Alerta",
  close_sheet: "Fechar",
  map_session: mapSessionPt,
  loot_filter: lootFilterPt,
  loot_filter_tabs: lootFilterTabsPt,
  loot_filter_build: lootFilterBuildPt,
  tools_new: toolsPt,
  game_data: gameDataPt,
  app_notices: appNoticesPt,
  feedback: feedbackPt,
  endgame: endgamePt,
  league_mechanics: leagueMechanicsPt,
  stash_guide: stashGuidePt,
  upgrade: upgradePt,
  missing: missingPt,
  floating: floatingPt,
  trade_dialog: tradePt,
  undo: undoPt,
  welcome: welcomePt,
  first_steps: firstStepsPt,
  language: languagePt,
  tour: tourPt,
};
