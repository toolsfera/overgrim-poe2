<p align="center"><img src="../main/build/icons/128x128.png" width="96" alt=""></p>

# Overgrim — Path of Exile 2 Overlay by Toolsfera

A Path of Exile 2 overlay for Windows that keeps you in the game: price check, build checker, loot
filter, endgame and campaign guides, all on top of the game, in English and Portuguese. It does not
inject into the game, read its memory, press keys for you, or collect telemetry. It is a fork of
[Exiled Exchange 2](https://github.com/Kvan7/exiled-exchange-2) and keeps everything EE2 does.

[Website and manual](https://toolsfera.com/overgrim/poe2) ·
[Download](https://github.com/toolsfera/overgrim-poe2/releases) ·
[Leia em português](./README.pt-BR.md)

> This product isn't affiliated with or endorsed by Grinding Gear Games in any way.

![Overgrim with the menu and the build checker open](images/overlay-en.webp)

## What it adds to Exiled Exchange 2

### Is this item worth it?

![Price check and Campaign now](images/price-campaign-en.webp)

- **Price check** (`Ctrl+D` over an item): the tier of every mod in plain words, a local estimate for
  rares and what to do with the item (equip, craft, sell or disenchant).
- **Fits your build**: how much the item changes your damage and effective life, measured by the
  Path of Building you have installed.
- **Waystones**: danger marks on each mod, with presets per build.

### Your build against the guide

![Build checker](images/build-checker-en.webp)

- Reads your Path of Building file and an optional guide, and says **what to replace first**.
- **What helps**: support gems and mods ranked by the real gain, calculated by your Path of Building.
- Gem steps can stay fixed on the game screen while you level.

### Endgame and league

| | |
|---|---|
| ![Endgame](images/endgame-en.webp) | ![League mechanics](images/league-mechanics-en.webp) |
| **Endgame**: objectives in order, permanent bonuses, pinnacle bosses and how to reach them. | **League mechanics**: what to do in each one, what it gives and today's prices. |

### Loot, search and crafting

| | |
|---|---|
| ![Loot filter](images/loot-filter-en.webp) | ![Game search](images/game-search-en.webp) |
| **Loot filter**: based on NeverSink's, with strictness levels, your build's items highlighted and its own sounds. | **Game search**: tick what you want and paste the search text into the stash or vendor. |
| ![Runes, cores and idols](images/augments-en.webp) | **Guides**: runes, essences, omens, bases, mods by base, gems, unique ranking, currency exchange, campaign areas and the story without spoilers. One search box finds everything. |

The first launch asks for your language and league, and a tour shows each window.

## Default hotkeys

| Hotkey | Action |
|---|---|
| `Shift + Space` | Toggle the overlay |
| `Ctrl + D` | Price check (tiers, local estimate and listings) |
| `Alt + D` | Compare item against your build and guide |
| `Ctrl + T` | Price-only window |
| `Alt + R` | Before and after crafting log |
| `Ctrl + Alt + C` | Advanced item copy (used when a check needs modifier details) |

## Install

Windows 10 or 11, 64-bit. Download from
[Releases](https://github.com/toolsfera/overgrim-poe2/releases), the **only official source**:

| File | For whom |
|---|---|
| `Overgrim-PoE2-Setup-x.y.z.exe` | Most people. Installs and can **update itself** (optional, off by default in settings). |
| `Overgrim-PoE2-Portable-x.y.z.exe` | Runs without installing. Tells you about new versions, but you download them. |

- **Per-user install, no admin required.** Settings, saved searches and daily logs stay in
  `%APPDATA%\Overgrim` (delete that folder to reset everything; uninstall from Windows Apps).
- **Clean Windows footprint.** The only registry entry the app writes is startup with Windows, and
  only if you turn on **Start with Windows** (off by default).
- **Updates stay opt-in.** Automatic app update checks and downloads are **off by default**; nothing
  contacts GitHub for app updates unless you turn them on or click to check manually.
- It works next to Exiled Exchange 2, with its own settings, but close one before opening the other:
  they use the same hotkeys.

**Windows warning.** The files are not signed yet, so SmartScreen may show "Windows protected your PC".
Check the file first (below), then click *More info* and *Run anyway*.

### Check your download

Every release is built 100% by GitHub Actions from a public commit and ships with three independent
checks:

1. **`SHA256SUMS.txt`** — compare the file hash against the published checksum.
2. **GitHub build attestation** — proves the binary came from this repository's workflow.
3. **Automatic VirusTotal scan** — triggered automatically on publish by
   [`virustotal.yml`](../.github/workflows/virustotal.yml), with the report link added to the release notes.

```powershell
Get-FileHash .\Overgrim-PoE2-Setup-x.y.z.exe
gh attestation verify .\Overgrim-PoE2-Setup-x.y.z.exe --repo toolsfera/overgrim-poe2
```

More in [code signing and verification](../CODE_SIGNING.md).

## Privacy, fair play and quick audit

- **No telemetry, no accounts, no ads.** Your settings stay on your computer.
- **Nothing plays for you.** Each action starts from a key you press, one action per key.
- It does not read the game's memory or change its files. It uses the item text the game copies, and
  the game log if you turn that on.
- **Idle when the game is closed.** The global keyboard/mouse hook and `Client.txt` log watcher
  automatically stop whenever Path of Exile 2 is not running ([`main/src/main.ts`](../main/src/main.ts)).
- AI is optional and off by default. It runs a command you set up yourself.

### Quick code audit

Want to verify what the app touches without reading the whole repo? Start with these files:

- **Network and proxy:** [`main/src/proxy.ts`](../main/src/proxy.ts),
  [`main/src/AppUpdater.ts`](../main/src/AppUpdater.ts),
  [`main/src/ext/feedback/send.ts`](../main/src/ext/feedback/send.ts)
- **OS, files and hotkeys:** [`main/src/host-files/GameLogWatcher.ts`](../main/src/host-files/GameLogWatcher.ts),
  [`main/src/shortcuts/Shortcuts.ts`](../main/src/shortcuts/Shortcuts.ts),
  [`main/src/ext/startup/login-item.ts`](../main/src/ext/startup/login-item.ts)

Every address the app talks to, and why, is in [PRIVACY.md](../PRIVACY.md).

## Credits

- [Exiled Exchange 2](https://github.com/Kvan7/exiled-exchange-2) and
  [Awakened PoE Trade](https://github.com/SnosMe/awakened-poe-trade) (MIT): the app this is built on.
- [Path of Building Community (PoE 2)](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2)
  (MIT): build calculation and most of the game data.
- [NeverSink's filter](https://github.com/NeverSinkDev/NeverSink-Filter-for-PoE2) (MIT): base of the loot filter.
- [RePoE](https://github.com/repoe-fork/poe2), [poe.ninja](https://poe.ninja) and the
  [Path of Exile 2 Wiki](https://www.poe2wiki.net): game data, prices and story.
- Game data and art © Grinding Gear Games.

The full list, with licenses, is in [NOTICE.md](../NOTICE.md) and in the app (Settings > Addon > About).

## Made with AI

Most of the code was written with AI assistance ([Claude Code](https://claude.com/claude-code)), and
the icons and sounds were generated with AI models. Details in
[AI_POLICY.md](../AI_POLICY.md). Exiled Exchange 2 does not accept AI-made contributions, so this fork
never sends pull requests there.

## Contributing

Bug reports and ideas are welcome: [CONTRIBUTING.md](../CONTRIBUTING.md). Security issues:
[SECURITY.md](../SECURITY.md). To build from source: [DEVELOPING.md](../DEVELOPING.md). How the code is
organized: [docs/dev](../docs/dev) (in Portuguese).

## License

[GPL-3.0-or-later](../LICENSE). You can use, change, share and even sell it. If you distribute your own
version, you must publish its code under the same license and keep the credits. It comes with no warranty.

The parts that come from Exiled Exchange 2 and Awakened PoE Trade are under the [MIT license](../LICENSE-MIT).

If you publish your own version, please give it another name and icon, so nobody takes it for this one.
Game data and art belong to Grinding Gear Games and are not covered by the license.
