<template>
  <nav class="bench__tabs">
    <button
      v-for="tab in TABS"
      :key="tab"
      :class="{ active: view === tab }"
      @click="view = tab"
    >
      {{ tab }}
    </button>
    <label>
      Idioma da UI
      <select v-model="uiLang" @change="changeLang">
        <option value="en">en</option>
        <option value="pt">pt</option>
      </select>
    </label>
  </nav>
  <div v-if="view === 'build'" class="bench__build ext-theme">
    <BuildCheckerReport v-if="buildAnalysis" :analysis="buildAnalysis" />
    <p v-else>{{ buildError }}</p>
  </div>
  <div v-else-if="view === 'settings'" class="bench__settings">
    <SettingsLayout :config="appConfig" />
    <pre>{{
      JSON.stringify(
        {
          ext: (appConfig as any).ext,
          extWaystone: (
            appConfig.widgets.find((w) => w.wmType === "item-check") as any
          )?.maps?.extWaystone,
        },
        null,
        2,
      )
    }}</pre>
  </div>
  <div v-else class="bench">
    <section class="bench__input">
      <h1>Bancada do addon</h1>
      <textarea v-model="itemText" spellcheck="false" />
      <p v-if="parseError" class="bench__error">{{ parseError }}</p>
    </section>
    <section class="bench__output">
      <WaystoneVerdict v-if="item" :item="item" :config="mapConfig" />
      <RareEstimate v-if="item" :item="item" />
      <pre>{{ JSON.stringify(mapConfig, null, 2) }}</pre>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { parseClipboard } from "@/parser";
import * as I18n from "@/web/i18n";
import type { MapCheckConfig } from "@/web/map-check/common";
import { defaultConfig } from "@/web/Config";
import WaystoneVerdict from "../ui/waystone/WaystoneVerdict.vue";
import RareEstimate from "../ui/pricing/RareEstimate.vue";
import SettingsLayout from "../ui/settings/SettingsLayout.vue";
import BuildCheckerReport from "../ui/build-checker/BuildCheckerReport.vue";
import {
  analyzeBuild,
  type BuildAnalysis,
} from "../core/build-checker/analyze-build";
import { loadBuildCheckerRules } from "../adapters/ext-data/load-build-checker-rules";
import pobXml from "../../../../fixtures/pob/synthetic-witch-lvl68.xml?raw";
import planJson from "../../../../fixtures/build-plans/synthetic-minions.build.json?raw";

const buildAnalysis = ref<BuildAnalysis | null>(null);
const buildError = ref("…");
loadBuildCheckerRules()
  .then((rules) => {
    if (rules.isErr()) {
      buildError.value = rules.error;
      return;
    }

    analyzeBuild(pobXml, planJson, rules.value).match(
      (value) => (buildAnalysis.value = value),
      (error) => (buildError.value = error.detail),
    );
  })
  .catch((error: unknown) => (buildError.value = String(error)));

const TABS = ["waystone", "settings", "build"] as const;
const view = ref<(typeof TABS)[number]>("waystone");
/** Config inteira, como a janela de configurações do EE2 recebe. */
const appConfig = reactive(defaultConfig());

/** Waystone de exemplo (fixtures/items/en/waystones/rare-tier16-all-properties.txt). */
const SAMPLE =
  'Item Class: Waystones\nRarity: Rare\nBlasted Control\nWaystone (Tier 16)\n--------\nMonster Level: 80\nRevives Available: 0 (augmented)\nPack Size: +20% (augmented)\nMagic Monsters: +30% (augmented)\nRare Monsters: +71% (augmented)\nWaystone Drop Chance: +90% (augmented)\nItem Rarity: +17% (augmented)\nMonster Rarity: +32% (augmented)\nItem Rarity: +17% (augmented)\nMonster Effectiveness: +45% (augmented)\n--------\nItem Level: 79\n--------\n{ Prefix Modifier "Painful" (Tier: 1) }\n30(26-30)% increased Monster Damage\n{ Prefix Modifier "Enduring" (Tier: 1) }\nMonsters are Armoured\n{ Prefix Modifier "Slowing" (Tier: 1) }\nPlayers are periodically Cursed with Temporal Chains \u2014 Unscalable Value\n{ Suffix Modifier "of the Unwavering" (Tier: 1) }\nMonsters have 71(70-79)% increased Ailment Threshold\nMonsters have 72(70-79)% increased Stun Threshold\n{ Suffix Modifier "of Drought" (Tier: 1) }\nPlayers gain 33(35-30)% reduced Flask Charges\n{ Suffix Modifier "of Shattering" (Tier: 1) }\nMonsters Break Armour equal to 36(30-45)% of Physical Damage dealt\n--------\nCan be used in a Map Device, allowing you to enter a Map. Waystones can only be used once.\n--------\nCorrupted\n';

const itemText = ref(SAMPLE);
const uiLang = ref("en");
const mapConfig = reactive<MapCheckConfig>({
  profile: 1,
  showNewStats: false,
  selectedStats: [],
});

const parsed = computed(() => parseClipboard(itemText.value));
const item = computed(() => (parsed.value.isOk() ? parsed.value.value : null));
const parseError = computed(() =>
  parsed.value.isErr() ? parsed.value.error : null,
);

async function changeLang() {
  await I18n.loadLang(uiLang.value);
}
</script>

<style>
@import url("../../assets/font.css");

body {
  margin: 0;
  background: #0b0908;
  color: #e9e0d2;
  font-family: system-ui, sans-serif;
}
.bench__tabs {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  padding: 0.75rem 1.5rem 0;
}
.bench__tabs button {
  padding: 0.25rem 0.75rem;
  border: 1px solid #3a2f24;
}
.bench__tabs button.active {
  border-color: #a87a45;
  color: #e2b768;
}
.bench__tabs label {
  margin-left: auto;
}
.bench__build {
  max-width: 32rem;
  margin: 1.5rem;
  padding: 0.75rem;
  background: var(--ext-panel);
  border: var(--ext-frame);
}
.bench__settings {
  display: grid;
  grid-template-columns: minmax(0, 52rem) minmax(0, 1fr);
  gap: 1.5rem;
  padding: 1.5rem;
}
.bench__settings pre {
  font-size: 12px;
  color: #a89a86;
}
.bench {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 30rem);
  gap: 1.5rem;
  padding: 1.5rem;
}
.bench__input {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.bench__input textarea {
  min-height: 28rem;
  background: #15110e;
  color: inherit;
  font:
    13px/1.4 ui-monospace,
    monospace;
  border: 1px solid #3a2f24;
  padding: 0.75rem;
}
.bench__output pre {
  margin-top: 1rem;
  font-size: 12px;
  color: #a89a86;
}
.bench__error {
  color: #d0503c;
}
</style>
