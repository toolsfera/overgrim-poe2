export const settingsEn = {
  settings: {
    app: {
      title: "Startup and updates",
      start_with_windows: "Start with Windows",
      start_with_windows_hint:
        "Applies only to the installed Windows app (ignored in portable and dev builds).",
      auto_update: "Update the app automatically",
      auto_update_hint:
        "When enabled, checks and downloads new versions in the background to install on exit or in one click.",
    },
    /** The line under the title of each page. */
    pages: {
      hotkeys: "Click a field and press the key. Backspace clears it.",
      general: "Language, startup, game files and the overlay.",
      chat: "One key writes a command in the game chat.",
      skins: "How the app looks: theme, frames and the shape of each piece.",
      layout: "Where the windows open and what happens to the game.",
      xp: "The strip that says whether the area still gives good experience.",
      price:
        "What shows up when you check an item and how the price search works.",
      maps: "Which map mods deserve a warning.",
      waystone: "What makes a waystone dangerous for your build.",
      ai: "Optional. Uses an assistant installed on your PC (Claude, Gemini or Codex) to answer questions and translate notes.",
      help: "The tips that show up when you check a price.",
      debug: "To find out why something did not work.",
      about: "Version, updates, contact and where the data comes from.",
    },
    /** Títulos das páginas que vieram do EE2. */
    page: {
      commands: "Commands",
      record: "Record",
      tips: "Tips",
      map_mods: "Map mods",
      map_mods_intro: "For each mod: warn, treat as deadly or as good.",
      trade_load: "Requests to the trade site",
      trade_load_intro:
        "More requests give a more accurate price, but the site limits how many you can make.",
      fine: "Fine tuning",
      read_log: "Read the game log",
      read_log_hint:
        "It is Client.txt, a file the game writes on your computer. Area, level and deaths come from it. Nothing leaves your PC.",
      contact: "Links and contact",
      language: "Language and site",
      game_files: "Game files",
      overlay: "Overlay",
      experimental: "Experimental features",
      league: "League and account",
      search: "Search",
      listings: "Listings",
      log: "Reading the game",
      windows: "Windows",
      open_item: "Open the item on a site",
      item_hotkeys_note:
        "These fields set keyboard shortcuts used in game while hovering over an item. Click a field and press a key combination; press Backspace to clear.",
      find_item: "Find in stash",
      open_coe: "Open the base on Craft of Exile",
      open_filterblade: "Open on FilterBlade",
      open_filterblade_hint:
        "Opens with the startup filter you picked on FilterBlade.",
      previous: "Previous tip",
      next: "Next tip",
    },
    pieces: {
      title: "Pieces",
      intro:
        "Each choice only changes the example below it. Once saved, it applies to every screen of the app.",
      icons: "Icons",
      button: "Main button",
      rows: "Table rows",
      corners: "Corners",
      gear: "Build Checker pieces",
      banner: "Tab header",
      gap: "Spacing",
      frame: "Item art",
      titles: "Titles",
      surface: "Surface",
      sample_button: "Search the market",
      sample_other: "See mods",
      sample_item: "Omen",
      options: {
        icons: {
          "lamina": "Refined blade",
          "pena-lamina": "Quill and blade",
          "antigo": "Old ones",
        },
        button: {
          forjado: "Forged",
          ouro: "Gold",
          lamina: "Blade",
          brasa: "Ember",
          discreto: "Discreet",
        },
        rows: { faixas: "Stripes", caixas: "Boxes", linhas: "Lines" },
        corners: { reto: "Straight", arredondado: "Rounded" },
        gear: { grade: "Grid with art", lista: "Side list" },
        banner: { baixo: "Low", alto: "Tall" },
        gap: { junto: "Tight", normal: "Normal", solto: "Loose" },
        frame: { moldura: "Framed", solta: "Unframed" },
        titles: { dourado: "Gold", claro: "Light" },
        surface: { classico: "Classic", foco: "Focus" },
      },
    },
    skins: {
      name: "Skins",
      title: "Theme",
      intro:
        "The sample changes right away. The app only changes when you save.",
      ornate_frames: "Use painted ornate frames on floating windows",
      ornate_frames_hint:
        "Displays corner plates, crest, side strips, and footer from the active skin. When off, falls back to the light SVG frame.",
      texture_opacity: "Panel texture opacity",
      fade: "Time for windows to appear",
      fade_off: "instant",
      fade_hint:
        "Windows, tabs and notices fade in. Less time makes everything quicker; at zero they show at once.",
      fade_sample: "Sample",
      edge_padding: "Gap at the edges of the screen",
      edge_padding_hint:
        "Space between the windows and the edge of the monitor, on all four sides. The distance between windows does not change.",
      texture_opacity_hint:
        "0% keeps a completely flat background; low values (10–20%) add texture without hurting readability.",
      preview_title: "Example",
      memes_title: "Themed memes in this skin",
      active_badge: "Active",
      memes: {
        trash: "Trash",
        perfect: "Perfect",
        almost_perfect: "Almost perfect",
        bricked: "Bricked",
        rip_map: "RIP Map",
        empty: "Empty stash",
      },
      items: {
        "overgrim": {
          name: "Overgrim",
          tagline:
            "Cold engraved steel, crimson cloth, and the Hooded One's ember slit over neutral black.",
        },
        "forja-wraeclast": {
          name: "Wraeclast Forge",
          tagline:
            "Refined default rework: dark forged bronze, aged leather, ruby accents, and amber embers.",
        },
        "templo-vaal": {
          name: "Vaal Temple",
          tagline:
            "Carved mesoamerican stone, obsidian, blood-gold inlays, and emerald jade energy.",
        },
        "fenda-abismo": {
          name: "Abyssal Rift",
          tagline:
            "Fractured black basalt, dark iron, and ethereal violet energy inspired by Breach and Abyss.",
        },
        "catedral-templaria": {
          name: "Templar Cathedral",
          tagline:
            "Dark marble and cold slate, aged sterling silver, gothic filigree, and celestial sapphire.",
        },
        "alquimista-arcano": {
          name: "Arcane Alchemist",
          tagline:
            "Mossy dark leather, oxidized brass, copper tubing, and arcane emerald luminescence.",
        },
        "tatico-sombrio": {
          name: "Dark Damascus Steel",
          tagline:
            "Hand-forged Damascus steel, dark scrollwork, smoked brass rivets, and molten ember glow.",
        },
        "necromante-sangue": {
          name: "Blood & Bone",
          tagline:
            "Carved ivory bone, blackened wrought iron, blood crimson rubies, and necromantic mist.",
        },
        "cristal-glacial": {
          name: "Glacial Crystal",
          tagline:
            "Frosted silver steel, translucent ice crystals, rime filigree, and arctic cyan glow.",
        },
        "forja-lava": {
          name: "Lava & Fire Forge",
          tagline:
            "Cracked volcanic basalt, scorched iron, molten magma veins, and fierce Kitava embers.",
        },
        "sem-marca": {
          name: "The Unmarked",
          tagline:
            "Light skin. White porcelain, black steel and a single red. They swear there is not one crack.",
        },
      },
    },
    waystone: {
      title: "Waystones",
      presets: "Presets",
      intro: "Pick the presets that match your build's damage and defense.",
      overrides: "Your changes per mod",
      overrides_intro:
        "They override the presets. Mods are in the game language.",
      search: "Search a mod to change…",
      empty: "No changes yet. Search a mod above to change how it is treated.",
      no_match: "No mod matches this search.",
      preset_label: "Preset",
      preset_none: "nothing",
      decision_label: "What to do with this mod",
      decision: {
        preset: "Same as preset",
        ignore: "Ignore",
        warning: "Warn",
        deadly: "Deadly",
      },
      severity: "Severity",
      reset: "Undo my change | Undo my {n} changes",
      reset_done: "Changes undone.",
      undo: "Bring them back",
      results: "Showing {shown} of {total}. Refine the search to see the rest.",
    },
    layout: {
      name: "Windows",
      game: "With the game",
      title: "Tabbed panel",
      intro:
        "Large windows (build checker, mods by base, gems…) open together in a side panel, one tab each.",
      dock: "Open large windows in the tabbed panel",
      side: "Screen side",
      side_right: "Right",
      side_left: "Left",
      fill: "Fill the free width of the screen",
      fill_hint:
        "Loose windows get a column on the other side and the panel takes the rest. The gap at the edges is set in Skins.",
      width: "Minimum panel width",
      width_hint:
        "In % of the screen width (25 to 95). Wide tables, like Essences and Bases, open wider. You can also drag the panel's edge.",
      pause_game: "Pause the game when opening the overlay (Shift+Space)",
      pause_game_hint:
        "Sends Esc to the game when the overlay opens and another when you go back to it. Only pauses in solo play. With the inventory or another panel open, Esc closes that panel instead of pausing.",
    },
    price_check: {
      view: "What shows up on the item",
      view_intro: "Applies to Ctrl+D and the other item keys.",
      compact:
        "Compact mode for Ctrl+D and Alt+D: the call, the mods that matter and the price",
      ninja: "Show poe.ninja quick price and history",
      rare_estimate: "Show local estimate for rare items",
      unique_rank: "Show where unique items rank on the market",
      mod_tiers:
        "Show each modifier tier and how far the item level lets it go",
      side_views: "Open quality and before and after along with the price",
      potential: "Show the potential of unfinished gear in Alt+D",
      travel:
        "Button to travel to the seller's hideout (Ctrl+D and Next upgrade)",
      travel_hint:
        'At your own risk: it sends the same request as the trade site, which GGG does not document for apps. It only travels when you click. You must be signed in to trade: the "Sign in to trade" button shows up next to the listings.',
      fun_reactions:
        "Funny reactions (memes) when a piece is almost perfect, corrupted, etc.",
    },
    build_checker: {
      title: "Build checker",
      pob_folder: "Path of Building builds folder",
      pob_folder_hint: "Leave empty to use Path of Building's default folder.",
      game_folder: "Game build plans folder (.build)",
      game_folder_hint: "Leave empty to use the game's default folder.",
    },
    ai: {
      name: "AI",
      use: "Use AI",
      fine: "Fine tuning",
      fine_intro: "Only change it if the preset does not work for you.",
      test_title: "Test",
      enabled: "Use AI",
      model_preset: "Model preset",
      custom_model: "Custom configuration",
      model_preset_hint:
        "Needs the provider's CLI installed and signed in. Gemini runs through Antigravity.",
      models: {
        fast: "Fast · {0}",
        balanced: "Balanced · {0}",
        deep: "Thorough · {0}",
      },
      command: "Command",
      args: "Arguments",
      args_hint:
        'Separated by spaces; use quotes for spaces inside one: --model "x y"',
      timeout: "Timeout (seconds)",
      translate_notes: "Translate build guide notes to the UI language",
      test_preset: "Test scenario",
      tests: {
        connection: "Connection · expects OK",
        translation: "Translate a sample note to Brazilian Portuguese",
      },
      test: "Test",
      testing: "Testing…",
      save_to_test: "Save the settings to test these changes.",
      install_link: "How to install {0}",
      test_prompt: "Reply with exactly: OK",
      result: {
        "ok": "Answer: {0}",
        "empty": "(empty)",
        "unexpected_reply": "Expected OK. Received {0}",
        "invalid_translation":
          "Expected a JSON array with one translated note. Received {0}",
        "disabled": "AI is off in the saved settings.",
        "not-configured": "No command in the saved settings.",
        "bad-request": "Invalid request: {0}",
        "spawn-failed": "Could not start the command: {0}",
        "missing_cli":
          "{0} is not installed on this PC. I opened the official setup page; install it, sign in, then test again.",
        "timeout": "No answer within {0} s.",
        "exit-code": "The command failed (code {0}): {1}",
        "output-too-large": "The answer was too large.",
        "host-unreachable": "The app did not answer: {0}",
      },
    },
  },
  context_ai: {
    bases: {
      filter: "Which bases should I select for my crafting filter?",
      level: "What minimum item level makes sense for my filter?",
      missing: "Choose an item class or select bases to ask about.",
    },
    item: {
      fit: "How does this item fit my build?",
      equip: "Is this item worth equipping now?",
      priorities: "Which mods on this item address my build's priorities?",
      missing: "Load a PoB build in Build Checker to compare.",
    },
    title: "Ask AI",
    history: "Recent chats",
    history_clear: "Clear the saved chats for this topic",
    kinds: { step: "Step", risk: "Risk", tip: "Tip" },
    workshop: {
      plan: "Build a crafting plan for this item and my build",
      buy: "Is it better to craft this or buy a finished one?",
      risks: "What can go wrong in each step?",
      missing: "Pin an item in Ctrl+D to ask about it.",
    },
    preset: "Suggested question",
    custom: "Write a question",
    question: "Your question",
    ask: "Ask",
    asking: "Asking…",
    empty: "The AI returned no text.",
    build: {
      priorities:
        "What should I improve first to progress through the campaign?",
      defenses: "What are the biggest gaps in my defenses?",
      guide: "Where does my build differ most from the current guide stage?",
      missing: "Load a PoB build to analyze it.",
    },
    campaign: {
      next: "What should I do next in the campaign?",
      rewards:
        "Which permanent rewards are still missing and where do I get them?",
      missing: "Select a campaign area or adjust the search.",
    },
    lore: {
      recap: "What has happened in the story so far?",
      characters: "Who are the key characters so far?",
      missing: "No story content is available within this limit.",
    },
  },
  about: {
    based_on: "Based on",
    patrons: "Credits (Exiled Exchange 2)",
    site: "Website and manual",
    title: "About and sources",
    disk: {
      total: "Disk space: about {0}",
      program: "Program",
      updates: "Update installer",
      cache: "Temporary files",
      saved: "Your settings and progress",
      note: "Temporary files rebuild themselves and keep the app fast.",
    },
    disclaimer:
      "This addon is an independent fan project. It is not made, maintained or endorsed by Grinding Gear Games.",
    data_rights:
      "Path of Exile 2 and the game's names and texts belong to Grinding Gear Games and appear here for reference only. The window ornaments are the addon's own artwork.",
    sources: "Sources",
    sources_intro:
      "Where the data and rules come from. When in doubt, the game and the official patch notes win.",
    reviewed_at: "List reviewed on {0}. It is checked on every game patch.",
  },
  unsaved: {
    button_save: "Save",
    button_cancel: "Cancel",
    button_close: "Close",
    dot: "Changed, not saved yet",
    footer: "Unsaved changes",
    title: "Unsaved changes",
    body: "You changed settings that haven't been saved. What should happen to them?",
    save: "Save",
    discard: "Discard",
    back: "Keep editing",
  },
  xp: {
    strip: "Strip",
    how: "How the math works",
    how_loss:
      "If your level is far above or far below the area level, monsters give less experience.",
    how_target:
      "The safe range is 3 levels, plus 1 for every 16 levels you have. The green squares on the strip are the areas inside it.",
    how_limit:
      "Above level 95, or in areas above 70, the number may not be exact.",
    settings_name: "Experience",
    format: "XP bar format",
    format_full: "Full panel",
    format_thin: "Thin line",
    format_hint: "The thin line sits above the game's XP bar.",
    of_xp: "{0} XP",
    gain: "Experience gain",
    explain_lost:
      "The game cuts {lost}% of the experience because you are level {level} and the area is {area}.",
    explain_full: "You get all the experience the monsters here give.",
    value_hint: "How much of the normal experience you get in this area",
    gauge_hint:
      "One square per area level. Green ones give 90% or more; the tall one is the area you are in",
    level: "Level",
    level_down: "One level down",
    level_up: "One level up",
    level_hint: "Read from the game log. Fix it here if it is wrong",
    area: "Area {0}",
    range: "Best: {0} to {1}",
    thin: "Switch to the thin line, above the game's XP bar",
    full: "Back to the full panel",
    resting: { town: "In town", hideout: "In your hideout" },
    need_level: "Type your level",
    need_area: "Enter an area to see the XP gain",
    advice: {
      "good": "Worth staying in this area",
      "too-low": "Area too weak: move to a higher one",
      "too-high": "Area too strong: level up first",
    },
  },
  support: {
    label: "Support",
    hint: "Enjoying the addon? Buy its maker a coffee",
    title: "Support the addon",
    intro:
      "The addon is free, and nothing in it changes for supporters. If it helps you, a coffee helps keep it going.",
    pix: "Pix (Brazil)",
    pix_alt: "Pix QR code",
    pix_how: "Point your Brazilian bank app at it and choose the amount.",
    copy: "Copy code",
    copied: "Copied",
    copy_failed: "Could not copy. Use the QR code.",
    coffee: "Buy Me a Coffee",
    coffee_alt: "QR code of the Buy Me a Coffee page",
    coffee_how: "By card, from any country. On your phone or in the browser.",
    coffee_open: "Open the page",
  },
  hotkeys: {
    group: "Addon",
    item: "Item under the cursor",
    all: "Open everything",
    all_hint: "Build, before and after and price, side by side",
    price_only: "Price only",
    build_only: "Build only (or the map, for waystones)",
    craft_only: "Before and after only",
    xp_edit: "Edit the experience strip",
    xp_edit_hint:
      "Change your level and mark bosses, chests and rewards without opening Shift+Space. The same key, Esc or a click outside goes back to the game",
    hide_widgets: "Hide in-game widgets",
    hide_widgets_hint:
      "Hides and shows what stays on screen while the overlay is closed, like the experience strip. Everything still appears in the overlay",
    searches: "Saved game searches",
    searches_off: "Saved game searches (hotkeys off)",
    repeated: "Key already used elsewhere",
    current: "Hotkey:",
    change: "Change",
    set: "Set",
    where: "Opens Settings → Hotkeys",
  },
  controls: {
    scroll_top: "Back to the top",
    clear: "Clear",
    sort: "Sort by",
    sort_by: "Sort by {0}. Click again to reverse",
  },
  settings_nav: {
    search: "Search settings…",
    groups: {
      usage: "Usage",
      appearance: "Appearance",
      data: "Data & game",
      advanced: "Help & about",
    },
  },
};
