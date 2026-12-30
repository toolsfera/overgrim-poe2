import { reactive } from "vue";
import {
  loadOwnedTabs,
  saveOwnedTabs,
} from "../../adapters/storage/stash-tabs";
import { defineExtStore } from "../stores/define-ext-store";

export const STASH_GUIDE_TABS = ["buy", "layouts", "affinity"] as const;

/** O que estava aberto, mantido entre aberturas da janela, e as abas que a pessoa já tem. */
export const { stashGuide } = defineExtStore("stash-guide", {
  scope: "session",
  state: () => ({
    stashGuide: reactive({
      tab: "buy" as (typeof STASH_GUIDE_TABS)[number],
      style: "campaign",
      layout: "free",
      owned: loadOwnedTabs(),
    }),
  }),
});

export function toggleOwnedTab(id: string): void {
  stashGuide.owned = stashGuide.owned.includes(id)
    ? stashGuide.owned.filter((other) => other !== id)
    : [...stashGuide.owned, id];
  saveOwnedTabs(stashGuide.owned);
}
