<template>
  <div class="showcase" :class="`showcase--${scene}`">
    <!-- Item-check do EE2 (componente real) com o veredito de waystone embutido. -->
    <div v-if="scene === 'waystone' && waystone" class="showcase__waystone">
      <MapCheck :item="waystone" :config="mapConfig" />
    </div>

    <!-- Janela de price check do EE2 com o componente real (CheckedItem). Os dados vêm
         do /proxy/, que a captura responde: poe.ninja real e ofertas de exemplo. -->
    <div v-else-if="priceItem" class="showcase__pricewin">
      <AppTitlebar :title="SHOWCASE_LEAGUE" />
      <div class="layout-column min-h-0 grow bg-gray-800">
        <CheckedItem
          v-if="leagueReady"
          :item="priceItem"
          :advanced-check="false"
        />
      </div>
    </div>

    <!-- Galeria do modo zoeira: todas as legendas, para revisão. -->
    <div v-else-if="scene === 'memes'" class="showcase__memes ext-theme">
      <FunReaction
        v-for="r in MEME_GALLERY"
        :key="`${r.kind}-${r.variant}`"
        :reaction="r"
      />
    </div>

    <!-- Widget do build checker (o relatório é o componente real). -->
    <div v-else-if="scene === 'build'" class="showcase__build ext-theme">
      <BuildCheckerReport v-if="build" :analysis="build" />
    </div>

    <!-- Janela do ranking de únicos (painel real, dados do retrato embutido). -->
    <AppWindowFrame
      v-else-if="scene.startsWith('ranking')"
      class="showcase__frame showcase__frame--right"
    >
      <div class="showcase__ranking ext-theme">
        <UniqueRankingPanel v-model:category="rankingCategory" />
      </div>
    </AppWindowFrame>

    <!-- Guia de essências (painel real), rolado até o meio na cena "essences-scroll". -->
    <AppWindowFrame
      v-else-if="scene.startsWith('essences')"
      class="showcase__frame"
    >
      <EssencesPanel class="showcase__wide" />
    </AppWindowFrame>

    <!-- Guia de presságios (painel real, preços reais do poe.ninja). -->
    <AppWindowFrame
      v-else-if="scene.startsWith('omens')"
      class="showcase__frame"
    >
      <OmensPanel class="showcase__narrow" />
    </AppWindowFrame>
    <AppWindowFrame
      v-else-if="scene.startsWith('augments')"
      class="showcase__frame"
    >
      <AugmentsPanel class="showcase__wide" />
    </AppWindowFrame>
    <AppWindowFrame v-else-if="scene === 'stash'" class="showcase__frame">
      <StashGuidePanel class="showcase__wide" />
    </AppWindowFrame>

    <!-- Mods por base: base e nível de um item checado, com os mods dele marcados. -->
    <AppWindowFrame
      v-else-if="scene.startsWith('mods')"
      class="showcase__frame"
    >
      <ModsByBasePanel class="showcase__narrow showcase__mods" />
    </AppWindowFrame>

    <!-- Guia de bases. -->
    <AppWindowFrame v-else-if="scene === 'bases'" class="showcase__frame">
      <GameDataNotice />
      <BasesPanel class="showcase__wide" />
    </AppWindowFrame>

    <!-- Guia de gemas. -->
    <AppWindowFrame
      v-else-if="scene.startsWith('gems')"
      class="showcase__frame"
    >
      <GemsPanel class="showcase__wide" />
    </AppWindowFrame>

    <!-- Guia da campanha. -->
    <AppWindowFrame v-else-if="scene === 'campaign'" class="showcase__frame">
      <CampaignPanel class="showcase__narrow showcase__mods" />
    </AppWindowFrame>

    <!-- Campanha ao vivo, como se o log do jogo tivesse dito a área. -->
    <AppWindowFrame
      v-else-if="scene === 'campaign-now'"
      class="showcase__frame"
    >
      <CampaignNowPanel class="showcase__now" />
    </AppWindowFrame>

    <!-- História do jogo, aberta até onde o personagem de exemplo chegou. -->
    <AppWindowFrame
      v-else-if="scene.startsWith('lore')"
      class="showcase__frame"
    >
      <LorePanel class="showcase__lore" />
    </AppWindowFrame>

    <!-- Busca geral nos guias. -->
    <AppWindowFrame v-else-if="scene === 'lookup'" class="showcase__frame">
      <LookupPanel class="showcase__lookup" />
    </AppWindowFrame>

    <!-- Gerador de busca do jogo (painel real, textos dos dados do EE2). -->
    <AppWindowFrame
      v-else-if="scene.startsWith('game-search')"
      class="showcase__frame"
    >
      <GameSearchPanel class="showcase__narrow" />
    </AppWindowFrame>

    <!-- Galeria dos componentes compartilhados. -->
    <div v-else-if="scene === 'controls'" class="showcase__loose">
      <ControlsGallery />
    </div>

    <!-- Simulador de runas, com a build de exemplo carregada. -->
    <div v-else-if="scene === 'sockets' && socketItem" class="showcase__loose">
      <SocketSimulator class="showcase__pop" :item="socketItem" />
    </div>

    <!-- Antes e depois de cada orbe, com um craft de exemplo. -->
    <AppWindowFrame v-else-if="scene === 'craft-log'" class="showcase__frame">
      <CraftLogPanel />
    </AppWindowFrame>

    <div
      v-else-if="scene.startsWith('price-window')"
      style="position: fixed; inset: 0; --game-panel: 61.625vh"
    >
      <PriceCheckWindow :config="priceWindow" />
    </div>
    <WidgetCraftLog
      v-else-if="scene === 'craft-log-window'"
      :config="craftWindow"
    />

    <AppWindowFrame v-else-if="scene === 'exchange'" class="showcase__frame">
      <CurrencyExchange />
    </AppWindowFrame>
    <!-- "-menu" mostra a faixa junto do menu, como na tela do jogo. -->
    <template v-else-if="scene.startsWith('build-step')">
      <WidgetMenuView v-if="scene.includes('-menu')" :config="menuConfig" />
      <BuildStepCard />
    </template>
    <div
      v-else-if="scene.startsWith('area-card')"
      class="showcase__loose"
      style="width: max-content"
    >
      <XpThin
        v-if="scene.includes('thin')"
        :level="43"
        known
        :area="41"
        show-exp
        :editable="areaOpen"
      />
      <XpStrip
        v-else
        :level="43"
        known
        :area="41"
        show-exp
        :editable="areaOpen"
      />
    </div>

    <!-- Menu do overlay com o catálogo; as janelas são de mentira. -->
    <WidgetMenuView v-else-if="scene.startsWith('menu')" :config="menuConfig" />

    <!-- Widget de XP em cada situação. -->
    <div
      v-else-if="scene.startsWith('quality') && allySceptre && build"
      class="showcase__loose"
      style="width: 36rem"
    >
      <ItemInfo v-if="scene.includes('window')" :item="allySceptre" />
      <ItemQuality v-else :item="allySceptre" />
    </div>
    <WidgetBuildChecker
      v-else-if="scene === 'build-worn'"
      :config="buildWidget"
    />
    <!-- "Meus destaques": quem captura responde a rota do filtro de origem. -->
    <div
      v-else-if="scene.startsWith('loot-')"
      class="showcase__loose ext-theme"
      style="
        width: 78rem;
        max-height: 1000px;
        padding: 0.75rem;
        overflow-y: auto;
        background: var(--ext-panel-surface);
      "
    >
      <PersonalHighlightsTab v-if="scene === 'loot-highlights'" />
      <BuildTab v-else-if="scene === 'loot-build'" />
      <HomeTab v-else-if="scene === 'loot-home'" />
      <CustomizeTab v-else-if="scene === 'loot-customize'" />
    </div>
    <!-- Faixa presa perto das bordas: tem que aparecer inteira. -->
    <template v-else-if="scene === 'xp-edge'">
      <OverlayWidget
        v-for="config in edgeWidgets"
        :key="config.wmId"
        :config="config"
        keep-size
      >
        <XpStrip :level="42" known :area="44" show-exp :editable="false" />
      </OverlayWidget>
    </template>
    <div v-else-if="scene === 'xp'" class="showcase__loose showcase__stack">
      <XpStrip :level="36" known :area="40" show-exp />
      <XpStrip :level="42" known :area="1" show-exp :editable="false" />
      <XpStrip :level="67" known :area="58" show-exp />
      <XpStrip :level="30" known :area="41" show-exp />
      <XpStrip :level="1" :known="false" :area="40" show-exp />
      <XpStrip :level="80" known :area="79" :show-exp="false" />
      <XpThin :level="42" known :area="46" show-exp />
      <XpThin :level="42" known :area="42" show-exp :editable="false" />
      <XpThin :level="49" known :area="47" show-exp :editable="false" />
      <XpThin :level="1" :known="false" :area="0" show-exp :editable="false" />
      <SightCard v-if="shownChips[0]" :chip="shownChips[0]" :at="cardAt" />
    </div>

    <!-- Janela de configurações: moldura no estilo do EE2, página do addon real. -->
    <div v-else-if="scene.startsWith('settings')" class="showcase__settings">
      <div class="flex bg-gray-900 px-4 py-2 text-gray-300">
        <span class="flex-1">{{
          t("settings.title").replace(UPSTREAM_NAME, APP_NAME)
        }}</span>
        <AppIcon name="close" class="text-gray-500" />
      </div>
      <div class="flex min-h-0 flex-1">
        <ul class="w-48 shrink-0 bg-gray-900 py-2 text-gray-400">
          <li v-for="entry in SETTINGS_MENU" :key="entry" class="px-4 py-1">
            {{ t(entry) }}
          </li>
          <li class="bg-gray-700 px-4 py-1 text-gray-100">
            {{ t("ext.settings.layout.name") }}
          </li>
        </ul>
        <div class="showcase__settings-body min-h-0 flex-1 overflow-hidden p-4">
          <SettingsSkins
            v-if="scene === 'settings-skins'"
            :config="appConfig"
          />
          <SettingsHotkeys
            v-else-if="scene === 'settings-hotkeys'"
            :config="appConfig"
          />
          <component
            :is="settingsPage"
            v-else-if="settingsPage"
            :config="appConfig"
          />
          <SettingsLayout v-else :config="appConfig" />
        </div>
      </div>
    </div>
    <AppScrollTop />
  </div>
</template>

<script setup lang="ts">
import AppIcon from "../../ui/components/ui/AppIcon.vue";
import { computed, onMounted, provide, reactive, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { APP_NAME, UPSTREAM_NAME } from "@ipc/ext/brand";
import { parseClipboard } from "@/parser";
import { Host } from "@/web/background/IPC";
import { defaultConfig } from "@/web/Config";
import type { ItemCheckWidget } from "@/web/item-check/widget";
import { findWidget } from "@/web/settings/utils";
import { setWaystoneSettings } from "../../adapters/ee2-config/waystone-settings";
import type { MapCheckConfig } from "@/web/map-check/common";
import MapCheck from "@/web/map-check/MapCheck.vue";
import SettingsLayout from "../../ui/settings/SettingsLayout.vue";
import BuildTab from "../../ui/loot-filter/BuildTab.vue";
import CustomizeTab from "../../ui/loot-filter/CustomizeTab.vue";
import HomeTab from "../../ui/loot-filter/HomeTab.vue";
import PersonalHighlightsTab from "../../ui/loot-filter/PersonalHighlightsTab.vue";
import {
  curatableDrops,
  loadSource,
  overrides as lootOverrides,
} from "../../ui/loot-filter/loot-filter-store";
import ItemQuality from "../../ui/pricing/ItemQuality.vue";
import WidgetBuildChecker from "../../ui/build-checker/WidgetBuildChecker.vue";
import type { BuildCheckerWidget } from "../../ui/build-checker/widget";
import OverlayWidget from "@/web/overlay/Widget.vue";
import SettingsHotkeys from "@/web/settings/hotkeys.vue";
import SettingsAbout from "@/web/settings/about.vue";
import SettingsChat from "@/web/settings/chat.vue";
import SettingsDebug from "@/web/settings/debug.vue";
import SettingsGeneral from "@/web/settings/general.vue";
import SettingsHelp from "@/web/settings/help.vue";
import SettingsItem from "@/web/item-check/settings-item-check.vue";
import SettingsLeveling from "@/web/leveling/settings-leveling.vue";
import SettingsLibrary from "@/web/library/settings-library.vue";
import SettingsMaps from "@/web/map-check/settings-maps.vue";
import SettingsPrice from "@/web/price-check/settings-price-check.vue";
import SettingsSkins from "../../ui/settings/SettingsSkins.vue";
import { DEFAULT_SAVED_ICONS } from "../../ui/dock/widget-icons";
import BuildCheckerReport from "../../ui/build-checker/BuildCheckerReport.vue";
import UniqueRankingPanel from "../../ui/uniques/UniqueRankingPanel.vue";
import EssencesPanel from "../../ui/crafting/EssencesPanel.vue";
import OmensPanel from "../../ui/crafting/OmensPanel.vue";
import AugmentsPanel from "../../ui/crafting/AugmentsPanel.vue";
import StashGuidePanel from "../../ui/stash-guide/StashGuidePanel.vue";
import GameSearchPanel from "../../ui/search/GameSearchPanel.vue";
import AppWindowFrame from "../../ui/layouts/AppWindowFrame.vue";
import ModsByBasePanel from "../../ui/crafting/ModsByBasePanel.vue";
import GameDataNotice from "../../ui/game-data/GameDataNotice.vue";
import { setGameDataForPreview } from "../../ui/game-data/game-data-store";
import BasesPanel from "../../ui/reference/BasesPanel.vue";
import { basesState } from "../../ui/reference/bases-store";
import GemsPanel from "../../ui/reference/GemsPanel.vue";
import { gemsState } from "../../ui/reference/gems-store";
import CampaignPanel from "../../ui/reference/CampaignPanel.vue";
import CampaignNowPanel from "../../ui/reference/CampaignNowPanel.vue";
import LorePanel from "../../ui/lore/LorePanel.vue";
import { loreState } from "../../ui/lore/lore-store";
import {
  campaignLive,
  setCampaignLiveForPreview,
} from "../../ui/reference/campaign-live";
import { useClientLog } from "@/web/client-log/client-log";
import LookupPanel from "../../ui/lookup/LookupPanel.vue";
import { lookupState } from "../../ui/lookup/lookup-store";
import { showItemInModsByBase } from "../../ui/crafting/mods-by-base-store";
import {
  analyzeBuild,
  type BuildAnalysis,
} from "../../core/build-checker/analyze-build";
import { loadBuildCheckerRules } from "../../adapters/ext-data/load-build-checker-rules";
import pobXml from "../../../../../fixtures/pob/synthetic-witch-lvl68.xml?raw";
import planJson from "../../../../../fixtures/build-plans/synthetic-minions.build.json?raw";
import AppTitlebar from "@/web/ui/AppTitlebar.vue";
import CheckedItem from "@/web/price-check/CheckedItem.vue";
import { AppConfig } from "@/web/Config";
import type { PriceCheckWidget } from "@/web/overlay/widgets";
import { useLeagues } from "@/web/background/Leagues";
import { usePoeninja } from "@/web/background/Prices";
import FunReaction from "../../ui/fun/FunReaction.vue";
import type { Reaction, ReactionKind } from "../../core/fun/reactions";
import {
  ALLY_SCEPTRE,
  WEAK_FRACTURED_BOOTS,
  ALMOST_PERFECT_BOOTS,
  CRAFT_STEPS,
  LEVELING_ROBE,
  RARE_BOOTS,
  RING,
  SHOWCASE_LEAGUE,
  SKILL_GEM,
  SOCKET_SCEPTRE,
  UNIQUE_AMULET,
  WAYSTONE,
} from "./samples";

import ControlsGallery from "./ControlsGallery.vue";
import WidgetMenuView from "@/web/overlay/WidgetMenu.vue";
import CurrencyExchange from "../../ui/tools/CurrencyExchange.vue";
import BuildStepCard from "../../ui/build-checker/BuildStepCard.vue";
import { overlayOpenedByHotkey } from "../../ui/dock/dock-store";
import ItemInfo from "@/web/item-check/ItemInfo.vue";
import PriceCheckWindow from "@/web/price-check/PriceCheckWindow.vue";
import CraftLogPanel from "../../ui/craft-log/CraftLogPanel.vue";
import WidgetCraftLog from "../../ui/craft-log/WidgetCraftLog.vue";
import { craftLogWindow } from "../../adapters/ee2-config/craft-log-window";
import { captureCraftItem } from "../../ui/craft-log/craft-log-store";
import SocketSimulator from "../../ui/pricing/SocketSimulator.vue";
import { selectedBuild } from "../../ui/build-checker/selected-build";
import { noteItemPlace } from "../../ui/build-checker/item-place-store";
import AppScrollTop from "../../ui/components/ui/AppScrollTop.vue";
import XpStrip from "../../ui/leveling/XpStrip.vue";
import SightCard from "../../ui/area/SightCard.vue";
import { shownChips } from "../../ui/area/sight-chips";
import XpThin from "../../ui/leveling/XpThin.vue";
import { registry } from "@/web/overlay/widget-registry";
import type { WidgetMenu } from "@/web/overlay/widgets";

const props = defineProps<{ scene: string }>();
const { t } = useI18n();

/** Chaves de tradução das páginas do EE2, como o menu real mostra. */
const SETTINGS_MENU = [
  "settings.general",
  "settings.hotkeys",
  "price_check.name",
  "item.info",
];

const parse = (text: string) => {
  const result = parseClipboard(text);
  return result.isOk() ? result.value : null;
};
const waystone = computed(() => parse(WAYSTONE));

/** Cenas "price-rare" e "price-unique": item checado na janela real do EE2. */
const PRICE_ITEMS: Record<string, string> = {
  "price-rare": RARE_BOOTS,
  "price-unique": UNIQUE_AMULET,
  "price-meme": ALMOST_PERFECT_BOOTS,
  "price-tiers": LEVELING_ROBE,
  "price-gem": SKILL_GEM,
};

const MEME_KINDS: ReactionKind[] = [
  "almost-perfect",
  "perfect",
  "bricked",
  "trash",
];
const MEME_GALLERY: Reaction[] = MEME_KINDS.flatMap((kind) =>
  [0, 1, 2].map((variant) => ({
    kind,
    variant,
    best: "30% increased Movement Speed",
    dud: "35% reduced Attribute Requirements",
  })),
);
const priceItem = computed(() => {
  const text = PRICE_ITEMS[props.scene];
  return text ? parse(text) : null;
});
const leagueReady = ref(false);
// A janela real do EE2 fornece o navegador embutido; aqui links não abrem nada.
provide<(url: string) => void>("builtin-browser", () => undefined);

if (["price-gem", "build", "campaign-now"].includes(props.scene)) {
  // Gerenciador de janelas de mentira: os atalhos para os guias aparecem como no overlay.
  provide("wm", {
    widgets: ref([]),
    create: () => undefined,
    show: () => undefined,
    bringToTop: () => undefined,
  });
}

if (props.scene === "craft-log") {
  CRAFT_STEPS.forEach(captureCraftItem);
}

const socketItem = ref(
  props.scene === "sockets" ? parse(SOCKET_SCEPTRE) : null,
);
const menuConfig = reactive({
  wmId: 1,
  wmType: "menu",
  wmTitle: "",
  wmWants: "show",
  wmZorder: 1,
  wmFlags: ["menu::skip"],
  anchor: { pos: "tl", x: 2, y: 3 },
  alwaysShow: true,
}) as WidgetMenu;
const allySceptre = props.scene.startsWith("quality")
  ? parse(
      props.scene.includes("ring")
        ? RING
        : props.scene === "quality-weak"
          ? WEAK_FRACTURED_BOOTS
          : ALLY_SCEPTRE,
    )
  : null;
/** O verificador inteiro; quem captura responde as rotas dos arquivos do PoB. */
const buildWidget = reactive({
  ...menuConfig,
  wmType: "ext-build-checker",
  wmFlags: ["ext-undocked"],
  pobFile: "Witch.xml",
  planFile: null,
}) as unknown as BuildCheckerWidget;
/** A janela de preço de verdade, com as colunas que ela abre ao lado. */
const priceWindow = reactive(
  findWidget<PriceCheckWidget>("price-check", defaultConfig())!,
);

if (props.scene.startsWith("price-window")) {
  provide("wm", {
    widgets: ref([
      priceWindow,
      findWidget<ItemCheckWidget>("item-check", defaultConfig()),
    ]),
    size: ref({ width: window.innerWidth, height: window.innerHeight }),
    poePanelWidth: ref((window.innerHeight * 986) / 1600),
    active: ref(true),
    show: () => undefined,
    hide: () => undefined,
    setFlag: () => undefined,
  });
  onMounted(() =>
    (props.scene.startsWith("price-window-ring")
      ? [RING]
      : props.scene === "price-window-first"
        ? CRAFT_STEPS.slice(0, 1)
        : CRAFT_STEPS
    ).forEach((clipboard) => {
      captureCraftItem(clipboard);
      Host.selfDispatch({
        name: "MAIN->CLIENT::item-text",
        payload: {
          target: props.scene.endsWith("only")
            ? "ext-price-only"
            : "price-check",
          clipboard,
          position: {
            x: props.scene.endsWith("stash") ? 100 : window.innerWidth - 100,
            y: 600,
          },
          focusOverlay: true,
        },
      });
      // Na mochila ou no dedo direito, em 16:9.
      noteItemPlace({
        target: "",
        clipboard,
        focusOverlay: false,
        position: props.scene.endsWith("ring-worn")
          ? { x: window.innerWidth * 0.877, y: window.innerHeight * 0.278 }
          : { x: window.innerWidth * 0.7, y: window.innerHeight * 0.614 },
      });
    }),
  );
}

if (props.scene.startsWith("build-step")) {
  setCampaignLiveForPreview({
    areaId: "G1_town",
    areaLevel: 15,
    charName: "",
    taken: [],
  });
  overlayOpenedByHotkey.value = props.scene.endsWith("open");
}

if (props.scene.startsWith("area-card-open")) {
  provide("wm", { widgets: ref([]), create: () => undefined });
}

/**
 * "area-card:G3_5" escolhe a área; "area-card-open:…" mostra com o overlay
 * aberto.
 */
const areaOpen = props.scene.startsWith("area-card-open");

if (props.scene.startsWith("area-card")) {
  const areaId = props.scene.split(":")[1] ?? "G3_9";
  setCampaignLiveForPreview({
    areaId,
    areaLevel: 41,
    charName: "Vitrine",
    taken: [],
  });
  campaignLive.fights = {
    Vitrine: {
      "sight:G3_9:Mektul, the Forgemaster": "likely",
      "sight:G3_3:Vaal Beacon": "likely",
    },
  };
}

/** A janela de verdade: a captura manda o item pelo mesmo evento da tecla. */
const craftWindow = reactive(craftLogWindow(1));

if (props.scene === "craft-log-window") {
  const show = (wants: "show" | "hide") => () => {
    craftWindow.wmWants = wants;
  };
  provide("wm", {
    widgets: ref([craftWindow]),
    size: ref({ width: window.innerWidth, height: window.innerHeight }),
    poePanelWidth: ref((window.innerHeight * 986) / 1600),
    active: ref(true),
    show: show("show"),
    hide: show("hide"),
  });
  onMounted(() =>
    CRAFT_STEPS.forEach((clipboard) =>
      Host.selfDispatch({
        name: "MAIN->CLIENT::item-text",
        payload: {
          target: "ext-craft-log",
          clipboard,
          position: { x: window.innerWidth - 100, y: 600 },
          focusOverlay: true,
        },
      }),
    ),
  );
}

if (props.scene === "build-worn") {
  provide("wm", {
    widgets: ref([]),
    size: ref({ width: window.innerWidth, height: window.innerHeight }),
    active: ref(true),
  });
}

if (["loot-build", "loot-home", "loot-customize"].includes(props.scene)) {
  loadSource("default").catch(() => undefined);
}

if (props.scene === "loot-highlights") {
  loadSource("default")
    .then(() => {
      const names = [
        "Chaos Orb",
        "Orb of Chance",
        "Perfect Orb of Transmutation",
        "Perfect Orb of Augmentation",
        "Essence of Opulence",
        "Greater Essence of Opulence",
        "Essence of the Abyss",
      ];
      lootOverrides.value = {
        ...lootOverrides.value,
        curatedDrops: curatableDrops.value
          .filter((drop) => names.includes(drop.baseType))
          .map((drop) => ({
            blockKey: drop.blockKey,
            baseType: drop.baseType,
            style: "label",
          })),
        personalHighlights: {
          enabled: true,
          entries: [
            {
              baseType: "Suede Bracers",
              itemClass: "Gloves",
              minItemLevel: 80,
              purpose: "craft",
            },
          ],
        },
      };
    })
    .catch(() => undefined);
}

const edgeWidgets = [
  { pos: "tl", x: 70, y: 97 },
  { pos: "bc", x: 99, y: 3 },
  { pos: "bc", x: 40, y: 98 },
].map((anchor, i) => ({
  ...menuConfig,
  wmId: i + 1,
  wmType: "experience-tracker",
  anchor,
}));

if (props.scene === "xp-edge") {
  provide("wm", {
    widgets: ref([]),
    size: ref({ width: window.innerWidth, height: window.innerHeight }),
    active: ref(false),
  });
}

if (props.scene.startsWith("menu") || props.scene.includes("-menu")) {
  const OPEN = ["ext-build-checker", "ext-bases", "stash-search"];
  const SKIP = ["menu", "delve-grid", "price-check", "item-check"];
  const shown = ref(
    registry.widgets
      .map(({ widget }) => widget)
      .filter(
        (spec) =>
          !SKIP.includes(spec.type) && spec.type !== "ext-crafting-bench",
      )
      .slice(0, 30)
      .map((spec, i) => ({
        wmId: i + 10,
        wmType: spec.type,
        wmTitle: DEFAULT_SAVED_ICONS[spec.type]
          ? `{icon=${DEFAULT_SAVED_ICONS[spec.type]}}`
          : "",
        wmWants: OPEN.includes(spec.type) ? "show" : "hide",
        wmFlags: ["ext-gem-steps", "experience-tracker"].includes(spec.type)
          ? []
          : ["invisible-on-blur"],
        anchor: { pos: "tl", x: 0, y: 0 },
      })),
  );
  const change = (wmId: number, wmWants: "show" | "hide") => {
    shown.value.find((widget) => widget.wmId === wmId)!.wmWants = wmWants;
  };
  provide("wm", {
    widgets: shown,
    size: ref({ width: 1920, height: 1080 }),
    poePanelWidth: ref(600),
    active: ref(true),
    create: () => undefined,
    show: (wmId: number) => change(wmId, "show"),
    hide: (wmId: number) => change(wmId, "hide"),
    setFlag(wmId: number, flag: string, enabled: boolean) {
      const widget = shown.value.find((widget) => widget.wmId === wmId)!;
      widget.wmFlags = widget.wmFlags.filter((wmFlag) => wmFlag !== flag);

      if (enabled) {
        widget.wmFlags.push(flag);
      }
    },
    bringToTop: () => undefined,
  });
}

// Cenas "-search": buscas salvas de exemplo; a captura clica na primeira.
if (props.scene.endsWith("-search")) {
  (AppConfig() as unknown as Record<string, unknown>).ext = {
    guides: {
      savedSearches: {
        essences: ["vida", "resistência", "ataque"],
        omens: ["caos", "exaltado sufixo", "profanação"],
        augments: ["vida", "núcleo", "ídolo cetro"],
      },
    },
  };
}

/**
 * `&patch=` em qualquer cena: o que a pessoa vê em cada etapa de um patch do
 * jogo.
 */
const patchStage = new URLSearchParams(location.search).get("patch");

if (patchStage) {
  onMounted(async () => {
    const now = await (await fetch("/ext-data/manifest.json")).json();
    const old = { ...now, game: "1.0.0c", builtAt: "2026-12-23", changes: [] };
    const updated = patchStage === "updated";
    setGameDataForPreview(
      {
        installed: null,
        latest: now.game,
        using: updated ? now : old,
        ready: patchStage === "ready" ? now : null,
        needsApp: patchStage === "app",
        checkedAt: null,
        error: null,
      },
      old.builtAt,
    );
  });
}

if (props.scene === "bases") {
  // Arcos do mais forte para o mais fraco: mostra dano por tipo e DPS.
  basesState.itemClass = "Bow";
  basesState.sort = "dps";
  basesState.direction = "desc";
}

if (props.scene === "gems-supports") {
  // O atalho "Suportes que servem" do price check, numa Bola de Fogo.
  gemsState.supportsFor = "Fireball";
  gemsState.attribute = "dex";
}

if (props.scene === "gems") {
  // Suportes de Inteligência: mostra o filtro e as descrições.
  gemsState.kind = "support";
  gemsState.attribute = "int";
}

if (props.scene.startsWith("campaign") || props.scene.startsWith("lore")) {
  // Personagem no ato 2, com o primeiro ato quase todo pego.
  AppConfig().readClientLog = true;
  useClientLog().setPlayerLevel(19);
  setCampaignLiveForPreview({
    areaId: "g2_3a",
    areaLevel: 22,
    charName: "Exemplo",
    taken: [
      "G1_2:Beira",
      "G1_11:Crowbell",
      "G1_12:King In The Mists",
      "G1_15:Candlemass",
      "G2_6:Medallion",
    ],
  });
}

if (props.scene === "lore-act2") {
  // Rola até o chefe da área em que o personagem de exemplo está.
  loreState.focus = "jamanra";
}

if (props.scene === "lookup") {
  // Uma palavra que acha linhas de vários guias.
  lookupState.query = "gelo";
}

if (props.scene.startsWith("mods")) {
  // Botas de nível 78 com vida, velocidade de movimento e resistência a fogo.
  showItemInModsByBase(
    "Lattice Sandals",
    78,
    [3299347043, 2250533757, 3372524247],
  );
}

if (props.scene.startsWith("game-search")) {
  // Buscas salvas de exemplo; a de botas saiu do montador e volta para ele em "Editar".
  (AppConfig() as unknown as Record<string, unknown>).ext = {
    gameSearch: {
      hotkeysEnabled: true,
      saved: [
        {
          name: "Botas de campanha",
          text: '"movimento"',
          hotkey: "F2",
          terms: [
            {
              kind: "stat",
              role: "all",
              value: "#% increased Movement Speed",
              min: 25,
            },
            { kind: "stat", role: "any", value: "# to maximum Life", min: 60 },
            {
              kind: "stat",
              role: "any",
              value: "# to maximum Energy Shield",
              min: 40,
            },
            { kind: "text", role: "none", value: "Corrompido" },
          ],
        },
        {
          name: "Mapas T15+",
          text: '"nível 1[5-6]\\)" "!lacaios|máximas"',
          hotkey: "F3",
        },
        { name: "Moedas", text: "moeda", hotkey: null },
      ],
    },
  };
}

if (
  props.scene === "sockets" ||
  props.scene.startsWith("price-window") ||
  props.scene.startsWith("omens") ||
  props.scene.startsWith("augments")
) {
  AppConfig().leagueId = SHOWCASE_LEAGUE;
  useLeagues()
    .load()
    .then(() => usePoeninja().queuePricesFetch())
    .catch(() => undefined);
}

if (props.scene in PRICE_ITEMS) {
  AppConfig().leagueId = SHOWCASE_LEAGUE;

  if (props.scene === "price-unique") {
    // Sem busca automática no trade: a cena mostra só o preço real do poe.ninja.
    AppConfig<PriceCheckWidget>("price-check")!.smartInitialSearch = false;
  }

  const ninja = usePoeninja();
  // No app os preços já estão carregados quando o item é checado: espera o mesmo aqui.
  watch(
    () => ninja.xchgRate.value,
    (rate) => {
      if (rate != null) {
        leagueReady.value = true;
      }
    },
  );
  useLeagues()
    .load()
    .then(() => ninja.queuePricesFetch())
    .catch(() => undefined);
}

const mapConfig = reactive<MapCheckConfig>({
  profile: 1,
  showNewStats: false,
  selectedStats: [],
});
const appConfig = reactive(defaultConfig());
/** Cartão do primeiro lugar da área, solto à direita das faixas. */
const cardAt = new DOMRect(620, 400, 0, 0);
/** `settings-page-<nome>`: as páginas que vieram do EE2. */
const SETTINGS_PAGES: Record<string, unknown> = {
  about: SettingsAbout,
  chat: SettingsChat,
  debug: SettingsDebug,
  general: SettingsGeneral,
  help: SettingsHelp,
  item: SettingsItem,
  leveling: SettingsLeveling,
  library: SettingsLibrary,
  maps: SettingsMaps,
  price: SettingsPrice,
};
const settingsPage = SETTINGS_PAGES[props.scene.replace("settings-page-", "")];

// Configurações com duas mudanças por mod, para a cena mostrar o editor em uso.
if (props.scene === "settings-hotkeys") {
  // F5 já é do /hideout: mostra o aviso de tecla repetida.
  (appConfig as unknown as Record<string, unknown>).ext = {
    lookup: { hotkey: "F5" },
    craftLog: { hotkey: "Alt + X" },
    gameSearch: {
      hotkeysEnabled: true,
      saved: [
        { name: "Mapas T15+", text: "nível 15", hotkey: "F3" },
        { name: "Moedas", text: "moeda", hotkey: null },
      ],
    },
  };
}

const itemCheck = findWidget<ItemCheckWidget>("item-check", appConfig);

if (itemCheck) {
  setWaystoneSettings(itemCheck.maps, {
    damagePresetId: null,
    defensePresetId: null,
    overrides: [
      { statRef: "#% increased Monster Damage", decision: "ignore" },
      {
        statRef: "Monsters have #% increased Critical Hit Chance",
        decision: "warning",
        severity: 3,
      },
    ],
  });
}

const rankingCategory = ref<string | null>(null);

const build = ref<BuildAnalysis | null>(null);
loadBuildCheckerRules()
  .then((rules) => {
    if (rules.isOk()) {
      // O XML de exemplo é sintético; aqui troca o suporte inventado por dois reais, um que
      // serve no Volcano e um que não serve, para a vitrine mostrar as duas dicas.
      const xml = pobXml.replace(
        '<Gem gemId="Metadata/Items/Gems/SupportGemOverabundance" nameSpec="Overabundance" level="1" quality="0" enabled="true"/>',
        '<Gem gemId="Metadata/Items/Gems/SupportGemPierce" nameSpec="Pierce I" level="1" quality="0" enabled="true"/>' +
          '<Gem gemId="Metadata/Items/Gems/SupportGemRapidAttacks" nameSpec="Rapid Attacks I" level="1" quality="0" enabled="true"/>',
      );
      const analysis = analyzeBuild(xml, planJson, rules.value).unwrapOr(null);

      if (analysis && props.scene.includes("ring")) {
        analysis.character.items = [
          ...analysis.character.items.filter((i) => !i.slot.startsWith("ring")),
          {
            slot: "ring1",
            rarity: "rare",
            name: "Dread Knuckle",
            baseType: "Ruby Ring",
            implicits: ["+24% to Fire Resistance"],
            mods: [
              "+72 to maximum Life",
              "+31% to Lightning Resistance",
              "+28% to Cold Resistance",
            ],
          },
          {
            slot: "ring2",
            rarity: "rare",
            name: "Viper Band",
            ...(props.scene.endsWith("ring-old")
              ? {
                  baseType: "Sapphire Ring",
                  implicits: ["+26% to Cold Resistance"],
                  mods: [
                    "+58 to maximum Life",
                    "+24% to Fire Resistance",
                    "+23% to Lightning Resistance",
                  ],
                }
              : {
                  baseType: props.scene.endsWith("same")
                    ? "Ruby Ring"
                    : "Iron Ring",
                  implicits: ["Adds 2 to 5 Physical Damage to Attacks"],
                  mods: ["+18 to maximum Life", "+9% to Fire Resistance"],
                }),
          },
        ];
      }

      // Respec do guia no nível 45, com a build importada um nível antes. "-only": sem gemas.
      if (analysis?.plan && props.scene.startsWith("build-step-respec")) {
        const passive = (nodeId: string, min: number, max: number) => ({
          nodeId,
          levels: { min, max },
        });
        analysis.plan.passives = [
          passive("slowed_enemies6", 1, 44),
          passive("slowed_enemies8", 1, 44),
          passive("slowed_enemies10", 1, 44),
          passive("intelligence41__", 1, 100),
          passive("minion_reservation6", 1, 100),
          passive("minion_reservation2___", 45, 100),
          passive("minion_reservation7_", 45, 100),
          passive("minion_reservation8", 45, 100),
        ];

        if (props.scene.includes("only")) {
          analysis.plan.gems = [];
        }

        analysis.character.level = 44;
        analysis.character.passives = [44495, 20718, 13294, 39990];
        campaignLive.charLevel = 45;
        campaignLive.charClass = "Witch";
      }

      build.value = analysis;
      selectedBuild.value = analysis;
    }
  })
  .catch(() => undefined);
</script>

<style lang="postcss">
@import url("../../../assets/font.css");
@import url("@fortawesome/fontawesome-free/css/all.min.css");
@tailwind base;
@tailwind components;
@tailwind utilities;

.btn {
  @apply rounded bg-gray-700 px-2 py-1 leading-none text-gray-400;
}

body {
  margin: 0;
}

/* 1920×1080 fixos; o fundo (print do jogo) vem de fora em --showcase-bg. */
.showcase {
  position: relative;
  width: 1920px;
  height: 1080px;
  overflow: hidden;
  background: var(--showcase-bg, #1a1612) center / cover no-repeat;
  @apply font-poe-sc text-sm;
  --game-panel: 0px;
}
.showcase__waystone {
  position: absolute;
  left: 760px;
  top: 150px;
}
/* Como no EE2: janela de 42rem colada no painel do jogo (inventário à direita). */
.showcase__pricewin {
  position: absolute;
  top: 0;
  right: 664px;
  width: 42rem;
  height: 1080px;
  display: flex;
  flex-direction: column;
  @apply text-gray-200;
}
.layout-column {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.showcase__memes {
  position: absolute;
  left: 160px;
  top: 60px;
  width: 1600px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.75rem 1.25rem;
}
.showcase__loose {
  position: absolute;
  left: 50px;
  top: 40px;
}
.showcase__pop {
  border: var(--ext-frame);
  background: var(--ext-panel-surface);
}
.showcase__stack {
  display: grid;
  gap: 1rem;
}
/* Moldura do addon: o painel fica 14px abaixo e 10px à direita da borda dela. */
.showcase__frame {
  /* A moldura se posiciona como relativa; aqui ela flutua sobre o fundo. */
  position: absolute !important;
  left: 50px;
  top: 26px;
}
.showcase__frame--right {
  left: auto;
  right: 50px;
  top: 76px;
}
.showcase__ranking {
  width: 40rem;
  max-height: 880px;
  overflow-y: auto;
  border: var(--ext-frame);
}
.showcase__wide,
.showcase__narrow {
  max-height: 1000px;
  overflow-y: auto;
  border: var(--ext-frame);
}
.showcase__wide {
  width: 1800px;
}
.showcase__narrow {
  width: 64rem;
}
.showcase__mods {
  width: 84rem;
}
.showcase__now {
  width: 30rem;
}
.showcase__lore {
  width: 40rem;
}
.showcase__lookup {
  width: 44rem;
  max-height: 85vh;
  overflow-y: auto;
}
.showcase__build {
  position: absolute;
  left: 40px;
  top: 120px;
  width: 30rem;
  max-height: 780px;
  overflow-y: auto;
  padding: 0.75rem;
  background: var(--ext-panel);
  border: var(--ext-frame);
  box-shadow: 0 8px 32px rgb(0 0 0 / 60%);
}
.showcase__settings {
  position: absolute;
  left: 360px;
  top: 100px;
  width: 1200px;
  height: 820px;
  display: flex;
  flex-direction: column;
  @apply border-4 border-gray-900 bg-gray-800 text-gray-200;
  box-shadow: 0 12px 48px rgb(0 0 0 / 70%);
}
</style>
