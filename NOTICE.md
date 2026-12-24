# Notices and third-party sources

Overgrim: a Path of Exile 2 overlay. Copyright (C) 2026 Overgrim contributors.

This program is free software: you can redistribute it and/or modify it under the terms of the
[GNU General Public License](./LICENSE) as published by the Free Software Foundation, either version 3
of the License, or (at your option) any later version. It comes WITHOUT ANY WARRANTY.

Overgrim is a fork of Exiled Exchange 2, itself a fork of Awakened PoE Trade. Their code is under the
[MIT license](./LICENSE-MIT) and stays available under it. This file lists the software and data the addon builds on, with their
licenses and what each one is used for. The same list is shown in the app (Settings > Addon > About)
from `renderer/public/ext-data/about/sources.json`.

## Not affiliated with Grinding Gear Games

This product isn't affiliated with or endorsed by Grinding Gear Games in any way. Path of Exile and
Path of Exile 2 are trademarks of Grinding Gear Games. Game data (item names, modifiers, areas,
quest rewards) and game art are © Grinding Gear Games.

- Overgrim adds no game art, logos, fonts or screenshots of the game to this repository. Item and gem
  icons are loaded at runtime from the official game CDN, the same way Exiled Exchange 2 does.
  Character portraits in the story window are loaded at runtime from the community wiki. The pictures
  in the README show the app's own windows, with those icons in them.
- A few small game images (item frames, sockets, orbs, in `renderer/public/images`, outside `ext`)
  came with Exiled Exchange 2 and Awakened PoE Trade. They are © Grinding Gear Games.
- Overgrim's own art in `renderer/public/images/ext` (icons, banners, skins, loot filter pictures) and the
  app icon were generated with AI models (FLUX.2), most of them running locally in
  [ComfyUI](https://github.com/comfyanonymous/ComfyUI). The
  window ornaments are SVGs drawn in code, the loot filter's ground is drawn by
  `renderer/src/ext/dev/art/ground-scene.py`, and `main/build/ext-brand/generate.mjs` builds the
  installer pictures.
- The loot filter's alert sounds (`renderer/public/ext-data/loot-filter/sounds/`) are original,
  generated locally with [Stable Audio 3 Small-SFX](https://huggingface.co/Comfy-Org/stable-audio-3) and, for
  `ec-07`, [Stable Audio Open 1.0](https://huggingface.co/stabilityai/stable-audio-open-1.0)
  (both under the Stability AI Community License). No game sound is stored in this repository; the filter only
  uses the game's own sounds when the user turns the app's sounds off.

## Software

| Project | License | Used for |
|---|---|---|
| [Awakened PoE Trade](https://github.com/SnosMe/awakened-poe-trade) | MIT | Original overlay app |
| [Exiled Exchange 2](https://github.com/Kvan7/exiled-exchange-2) | MIT | Base app: item parsing, game data in every language, price check, trade flow, price cache |
| [Path of Building Community (PoE 2)](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2) | MIT | "What helps" runs the engine of the copy the user installed; no PoB code is stored or shipped here |
| [Koffi](https://koffi.dev) | MIT | Loads that engine |
| npm dependencies of `renderer/` and `main/` | See each package | Listed in the `package-lock.json` files |

## Data

| Source | License | Used for |
|---|---|---|
| [Path of Building Community (PoE 2)](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2) | MIT (data © Grinding Gear Games) | Essences, runes, soul cores, idols, mod tiers, item bases, unique modifiers, gems, skill types, quest rewards |
| [RePoE (PoE 2)](https://github.com/repoe-fork/poe2) | Exported game data (© Grinding Gear Games) | Omens, campaign areas |
| [poe.ninja](https://poe.ninja) | Used through the Exiled Exchange 2 price cache; no direct calls from the app | Prices and listing counts |
| [Maxroll](https://maxroll.gg/poe2) | Files the user exports themselves | Build guides read by the build checker |
| [NeverSink Filter for PoE2 1.0.1a](https://github.com/NeverSinkDev/NeverSink-Filter-for-PoE2/releases/tag/1.0.1a) | MIT, Copyright (c) 2026 NeverSink | Preferred and alternative endgame crafting bases from the Regular filter's item-level 82+ equipment and jewellery rules |
| [poe2.re](https://poe2.re) | AGPL; consulted for facts only, no code copied | Checking the in-game search syntax |
| [Path of Exile 2 Wiki](https://www.poe2wiki.net) | Text CC BY-NC-SA; summarized in our own words with a link to each page. Portraits © Grinding Gear Games, loaded from the wiki at runtime, not stored here | Story window: act and character summaries, portraits |

The generators in `renderer/src/ext/dev/game-data/` rebuild the data files from these sources after
a game patch (`patch.mjs update`); each output file records the source commit it came from.
