import type { IconName } from "../icons/icons";

interface SettingsPage {
  /** A frase embaixo do título, em `ext.settings.pages.<id>`. */
  id: string;
  icon: IconName;
  /** O que há dentro dela, para a busca achar a opção e não só o nome da página. */
  finds: readonly string[];
}

/** As páginas da janela de configurações, pelo `name` do componente, que é também a chave do título. */
export const SETTINGS_PAGES: Readonly<Record<string, SettingsPage>> = {
  "settings.hotkeys": {
    id: "hotkeys",
    icon: "key",
    finds: [
      "ext.settings.page.windows",
      "ext.settings.page.open_item",
      "ext.settings.page.find_item",
      "settings.stash_scroll",
    ],
  },
  "settings.general": {
    id: "general",
    icon: "settings",
    finds: [
      "ext.language.app",
      "ext.settings.app.start_with_windows",
      "ext.settings.app.auto_update",
      "ext.game_data.auto",
      "settings.poe_log_file",
      "settings.poe_cfg_file",
      "settings.read_client_log",
      "ext.settings.build_checker.pob_folder",
      "ext.settings.build_checker.game_folder",
      "settings.font_size",
      "settings.overlay_bg",
      "settings.restore_clipboard",
      "settings.show_overlay_ready",
      "settings.window_title",
      "settings.enable_alphas",
    ],
  },
  "settings.chat": {
    id: "chat",
    icon: "chat",
    finds: ["settings.chat_cmd_add"],
  },
  "ext.settings.skins.name": {
    id: "skins",
    icon: "palette",
    finds: [
      "ext.settings.skins.ornate_frames",
      "ext.settings.skins.texture_opacity",
      "ext.settings.skins.fade",
      "ext.settings.skins.edge_padding",
      "ext.settings.pieces.icons",
      "ext.settings.pieces.button",
      "ext.settings.pieces.rows",
      "ext.settings.pieces.corners",
      "ext.settings.pieces.gear",
      "ext.settings.pieces.titles",
    ],
  },
  "ext.settings.layout.name": {
    id: "layout",
    icon: "windows",
    finds: [
      "ext.settings.layout.title",
      "ext.settings.layout.side",
      "ext.settings.layout.fill",
      "ext.settings.layout.pause_game",
    ],
  },
  "ext.xp.settings_name": {
    id: "xp",
    icon: "gauge",
    finds: ["ext.xp.format", "leveling.show_exp"],
  },
  "price_check.name": {
    id: "price",
    icon: "coins",
    finds: [
      "ext.settings.page.league",
      "settings.private_league",
      "settings.account_name",
      "ext.settings.price_check.compact",
      "ext.settings.price_check.ninja",
      "ext.settings.price_check.rare_estimate",
      "ext.settings.price_check.unique_rank",
      "ext.settings.price_check.mod_tiers",
      "ext.settings.price_check.side_views",
      "ext.settings.price_check.potential",
      "ext.settings.price_check.travel",
      "ext.settings.price_check.fun_reactions",
      "price_check.fill_rolls",
      "price_check.default_settings",
      "price_check.show_item_check_links",
      "price_check.enable_browser",
      "price_check.show_seller",
      "price_check.show_volume",
      "price_check.auto_search",
    ],
  },
  "map_check.name": {
    id: "maps",
    icon: "map",
    finds: ["map_check.new_mods_icon"],
  },
  "ext.settings.waystone.title": {
    id: "waystone",
    icon: "waystone",
    finds: ["ext.settings.waystone.presets", "ext.settings.waystone.overrides"],
  },
  "ext.settings.ai.name": {
    id: "ai",
    icon: "wand",
    finds: [
      "ext.settings.ai.enabled",
      "ext.settings.ai.model_preset",
      "ext.settings.ai.command",
      "ext.settings.ai.timeout",
      "ext.settings.ai.translate_notes",
      "ext.settings.ai.test_title",
    ],
  },
  "settings.help": {
    id: "help",
    icon: "question",
    finds: ["settings.show_tips_frequency", "settings.tips_header"],
  },
  "settings.debug": {
    id: "debug",
    icon: "warning",
    finds: ["settings.debug_hotkeys"],
  },
  "settings.about": {
    id: "about",
    icon: "info",
    finds: [
      "updates.check_now",
      "app.release_notes",
      "ext.feedback.open",
      "ext.about.sources",
      "ext.about.patrons",
    ],
  },
};
