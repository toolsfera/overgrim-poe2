# Changelog

All notable changes to Overgrim. The base app changes are in the [Exiled Exchange 2 releases](https://github.com/Kvan7/exiled-exchange-2/releases).

## Unreleased

- The overlay returns in the state you left it when you switch back to the game. Build updates show progress until the build is read again.
- Windows: one structure for every panel window (header, filters, body, side column and a footer that stays in view), four button weights with a single highlighted action per screen, and neutral secondary buttons.
- Story: chapters with their names at the top, larger portraits on real cards, and a faceless figure in place of the crest until a portrait loads. A portrait that loaded or failed is not requested again.
- Campaign: each act shows how much is done, areas follow a path with your position marked, and what you left behind became cards to tick off.
- Bases: your base and the next one face each other at the top, and numbers carry a bar to compare at a glance.
- Mods by base: every mod shows its subject and a ladder with the tiers your item level already allows.
- Map check: a proper table with Warn, Deadly and Good columns always in view, and filters by what you marked.
- Ctrl+D: price, build and craft are three separate panels with their own title bars. Price takes the full height on the left, so listings have room; the build sits on the right with the craft status pinned below it, no taller than it needs.
- Ctrl+D: once you search, the estimate shrinks to one line and the mods fold when space is short, so many more listings fit.
- Quick price: main currencies show their price and 7-day change before you search, a pin chooses what stays on screen in-game, and search also finds English names.
- Experience strip over the game: names are never cut: what does not fit becomes an icon. In town and in your hideout it shrinks to your level, and the hide button sits inside the strip.
- Tooltips now look like the game's: near black, a thin faint border and centered text. Buttons over the game use them too, beside the list instead of on top of it, in place of the Windows tooltip. The card for bosses, chests and places and the enlarged Story portrait share the same look.
- Fixed the title cut at the top of the "Pinned in game" and "All windows" boxes, and the row highlight in Essences spilling over the whole family.
- Endgame, new "Where to start" tab: seven stages from the first map to picking a mechanic, which map to open now, how to prepare each waystone and how much to risk.
- Endgame, new "Atlas passives" tab: the whole tree drawn with a numbered route checked against the game's data, what each passive does, which options to pick and where points come from. Tick what you took and it shows the next step.
- Ascendancy: each notable now has its picture and what it does.
- Experience strip: bosses first, then rare monsters, then the rest, with a portrait of our own for each of the 110 campaign bosses and rares.
- Story: summaries use the full width with larger text, and the detailed view puts the summary and the full story side by side.
- Lists in columns (Search everything, Item Workshop, build templates, map tips) now have a box per item.
- Windows list: tabs keep their place, and "More" opens every window by subject, always in the same order, with the closed ones dimmed and one click away.
- Top bar: open windows get a line below the icon instead of a box around it, and every group fits on notebook screens.
- Buying: the market box shows the price first and one line per listing, and the Build Checker market search now opens in it instead of at the bottom of the page.
- Opening the app: while your build is being read, the windows show a loader instead of the "bring your build" screen. The loader keeps moving even with Windows animations turned off.
- Buying: listings of a unique became a table with one column per mod that varies. Sort by any of them, the best value stands out, and mods that are the same in all show once. Going to the hideout now says it needs your trade account, next to the sign in button.
- Gems over the game: a button opens Path of Building in front of the game (or brings it back), and the build you saved is read as soon as you return.
- Ctrl+D: the window takes the full height of the screen, with the craft status pinned at the bottom. In the build column, what helps and the guide comparison share the first tab, next orb and tiers have their own, and the list of mods is half as tall: the mod on one side, a one or two word reason, the guide rank and the tier in aligned columns, with the full sentence on hover. Fractured, desecrated, corrupted, rune and implicit mods show the icon of what gave them.
- Build Checker: the defences have more room around them and a faint outline in the colour of their status. Defences and Upgrades now have a title each.
- New skin, The Unmarked: the first light one. Pure white porcelain, black steel and a single red, with its own frames, icons, banners and reactions.
- The logo is now the hooded one in every skin, inside a frame made for it, and each card in Settings, Skins shows its skin in its own colours.
- Quick price: clicking a name opens the market box over the panel, and closing the Ctrl+D window you opened from the panel no longer closes everything.
- Buying: currency and materials that nobody lists one by one show the rate for the amount you want and the link to the bulk trade, instead of saying nobody sells them.
- Menus that open over the content (pieces, all windows, the build step and the bars) darken what is behind, and the piece menu closes as soon as the mouse leaves the pieces.
- Outlines: thin red lines are gone from windows, boxes, buttons and tabs. They are now a faint light line, brighter under the mouse and on the chosen one. Red around something means only an error.
- Names follow the game: with the game in Portuguese, the English name no longer shows up beside every item, gem, area and character.
- New: if you turned on "Show item names in English" or "Show skill names in English" in the game options, the addon follows each one on its own, reads items copied that way and looks for them by the right name. There is a switch for each in Settings, General.
- Loot filter, new "Sounds" board: each of our sounds with its name, its waveform, a click to hear it and what sets it off in your filter. The style editor shows the waveform too.
- Loot filter, new "Map icons": one shape per subject on the in-game map (omens are a moon, essences a pentagon, runes an upside-down house), and you can change any of them. Colour and size still tell the value. Off by default.
- Build Checker: a file that never answers becomes a message instead of an endless loader.
- The loader now always sits in the middle of the space it fills.
- UI improvements: every window shares the same shell and one spacing scale, so tables fit a little more on screen.
- Backend improvements: the app's internals were reorganized and are checked on every change.
- If a window breaks, only that window shows a message with a "Try again" button; the rest of the overlay keeps working.
- Runes, Essences and Omens: when the data fails to load, a "Try again" button replaces restarting the app.
- Fixed the pinned side column, which forgot your choice when the app restarted.
- Fixed "Changed your gear?" in the Build Checker: the undo button stays on the same line as the piece.
- Fixed thin outlines and the empty affix slot in the Item Workshop, which did not show inside the overlay.
- Fixed Item Workshop: a side with no useful mod now stands out as the warning it was meant to be.
- Fixed Search everything, which could fail to open when the recent searches file was damaged.
- Loot filter: in My highlights, click an item to change its look, with the remove button always in view, and opening the level comparison no longer pushes the page down.
- Tables: the row under the mouse and the chosen row now stand out in every skin. Cart, check and close icons also react to a click on the space around them.
- Essences: the sheet shows what each version gives on the chosen piece, instead of only the strongest one.
- Story: opening spoilers (the whole campaign, an act you have not reached or the first game) now asks first and keeps your confirmation on this computer, with date and time.
- Settings: every page has a title and one line saying what it is for, the Addon page was split by subject (Windows, Waystones, AI, General, Price check and About), and the search now finds the option inside the page. The settings window from the tray fills its whole space.
- Ctrl+D: the answer comes first with the item art, each part breathes, crafting advice sits under the price when the search is closed, and the window is only as tall as its content instead of covering the screen.
- Campaign now, Experience and Gem swaps over the game: clearer order, larger numbers and more room between rows.
- Contact form: larger choices for bug, suggestion or praise, one question per band, errors next to the field, the send button always in view and a code you can copy at the end. Support uses the same box.
- Welcome, tour and First steps: a clearer three-step start with flags and larger choices, and a one-minute tour of the essentials first. The full tour of every window is now a choice.
- First contact: with no build or with the game log off, each window says what is missing, what you gain and has the button that solves it. The Build Checker start is a step-by-step with one band per way to load a build.
- Endgame, League mechanics, Campaign, Lore, Stash and Map Session: the next step sits at the top, each subject gets its own band with room to breathe, and everything rearranges in small floating windows.
- Gems, Bases, Mods by base, Runes, Essences, Omens, Unique ranking and Search everything: search first, a leaner table and a sheet beside it with everything about the chosen row. In narrow windows the sheet slides up from the bottom.
- Gems: filter by the gems your build or guide uses, and see where each one goes. Omens: filter by prefix, suffix or removal, with when and how to use each one.
- Castles: a larger map with the castle under attack already open beside it.
- Item Workshop and Exchange Favorites: pick on the left, read on the right. The craft steps are always open, and the rate, the converter and a full-width chart share one screen.
- Loot filter: the ground preview stays in view while you change the filter, Customize picks one group at a time with Show all and Hide all, and Test puts the answer first.
- Game search: every option is grouped by purpose, the finished text and Paste in game stay in the footer, saved searches show where they are used, and the builder has one column for must have, may have and must not have.
- Endgame bosses and mechanics: a list on the left with the full sheet on the right, and the total cost of the entry keys.
- Campaign: what you left behind is always open, and All acts lists only the areas with permanent bonuses until you ask for the rest.
- Build Checker: your piece and the guide's now face each other, each with its own mods below it, and the sheet stays next to the list in small windows.
- Build Checker: defences sit in one row at the top, the chosen tab flows into its content, only the three most urgent pieces use color, and the piece, what it lacks and the market search fit without scrolling.
- Gems tab and What helps: pick a skill on the left and read it on the right. Both tabs open on the same skill, and its name stays in view.
- Gems over the game: the pinned list shrinks to the current swap and the next three. In both the list and Cut mode each skill is a painted band with its name, with its supports below and the uncut gem level on each row.
- Gem swaps show the gem going out pointing at the one going in, and cautions are a yellow icon with the reason on hover.
- Fixed the button in Game search, Saved, showing an internal code instead of "Waystones".
- Fixed the gem list saying a skill had a free socket when it could not know that: it now says how many sockets you need and which Jeweller's Orb gives them.
- Fixed the tick button over the game turning into a blank white box.
- Fixed the gem list asking to put in a support the guide wants and then to take it out again.
- Price check: the verdict shows once at the top, the build column is no longer clipped on the right, and filter numbers are no longer cut off.
- Map Session: currency and the start, pause and finish buttons stay in the footer.
- Fixed Cut mode getting stuck after restarting the app, support results from another skill replacing the current ones, and Ctrl+D failing when the clipboard held unreadable content.
- Build Checker: responsive gem columns, mod sources on hover, compact gear alternatives, and a retry when the PoB engine stalls.
- Find the XP bar format at the top of Experience settings or switch it from the widget header.
- Show Edit only on widgets with an editor.
- League mechanics: every mechanic now explains its rewards and how to use them, with inline item icons and a full Expedition guide (runeshapes, Verisium Anvil, Sagas, Crests, Fluxes, Starlit Ore and Alloys).
- Endgame: added See mechanic links, Atziri's Temple objective, Sevira's signet keys, Atlas master specialties, boss notes, Fate icons and new map tips.
- Lore: added 33 verified characters and bosses across Acts 2-6 (with wiki portraits, including Lumerius) and Quick-mode summaries for all 46 places.
- Lore: stacked characters, bosses, and places in full-width horizontal grids and stacked place titles above their descriptions.
- Before and after: show a clear note (including corrupted-only) instead of an empty Before/After table when no mods or values changed, and show a clear Corrupted/locked notice without the orb prompt on corrupted or locked items.
- Item recognition: fixed 14 previously nameless unique items (including Horns of Brynden / Chifres de Brynden) across all 10 languages so they are no longer reported as unknown items.
- Lore progress: ignore other players' level-ups in towns/hideouts so they no longer reset the active character or lock Acts 2–6, keep the furthest campaign area on replay, fall back to character level when the log has no campaign area yet, and ensure `apt-data/csv-data/client-log.ndjson` is created and awaited before writing.
- Guide comparison: show explicit units (`%`, `%/s`, `/s`, `+N`) on values and deltas, and clean stat labels without raw `#` placeholders in Portuguese and English.
- Lore portraits: added the 9 approved silhouette cards (`512×768` WebP) as local fallback when a character has no wiki portrait or fails to load.
- Hideout travel button: converted `HideoutTravelButton` to `<ExtButton class="ext-theme">` inheriting the active skin (no hardcoded colors), unified the fallback buy action in Guide Upgrade search, and made the toggle hint in Trade dialog compact once enabled.
- UI standardization: migrated `UnsavedDialog` off Tailwind `@apply` to skin tokens and `<ExtButton>`, converted raw icon/button elements in `PobInstallGuide`, `ItemQuality`, `CompactToggle`, `ItemDecision`, `ExtToaster`, `WidgetMapSession`, `GuideUpgradeSearch`, and `ContextualAi` to `<ExtButton>`, replaced hardcoded colors (`UnsavedDot`, `ModGroupRow`, `ModTiers`, `CampaignPanel`, `VisualEditor`) with skin tokens, and added guardrails in `design.test.ts`.
- Startup and updates: added `Start with Windows` and `Update the app automatically` switches in Addon settings, both off by default (`autoUpdate` disables automatic checks/downloads/install-on-quit until enabled; manual check remains available).
- Layout: pinned in-game HUD widgets (such as Gem swaps, XP strip, or pinned Notes) are now excluded from the window magnet / Organize windows obstacles and sit dimmed behind the overlay when it is open.
- Overlay V3: comfortable 4-zone layout with horizontal top menu bar (labels and build-step row on 1080p+, compact single line on 1680 and notebooks), dedicated side column for companion widgets, and The Decider footer bar with grouped miniatures and HUD shortcuts.
- HUD widgets: unified `[icon + eye]` visibility toggles across all pinned in-game overlays and added a clickable wallet stack effect when multiple fixed overlays overlap.

## 0.1.1

- Explain Windows folder blocks when saving the loot filter, with a way to copy it manually.
- Open the matching AI setting directly from loot-filter warnings.
- Keep the First Steps checklist clear of floating widgets.

## 0.1.0

First public version, built on Exiled Exchange 2 1.0.104.

- **Price check** that also says if the item fits your build and what to do with it.
- **Build checker**: compares your Path of Building with a guide and says what to replace first.
- **Loot filter**, **endgame** and **league** guides, game search, runes, gems, campaign and more.
- **Set up your stash**: which stash tab to buy next for the way you play, with layouts to copy.
- **Skins** for the windows, including the new **Overgrim**: cold steel, crimson cloth and an ember slit.
- English and Portuguese, with a tour on the first launch.

**Em português:** primeira versão pública. Price check que diz se o item serve na sua build, verificador que compara o seu Path of Building com um guia, filtro de loot, guias de endgame, da liga e da campanha, ajuda para organizar o baú e um tour na primeira abertura.

### Safety and data

- The app's internal server only answers the app itself: websites open in a browser can no longer read settings or send commands to it.
- Electron 45, Vue 3.5 and other libraries updated to versions without known vulnerabilities.
- Waystones from the current game version are read again: the game added a Monster Level line to them.
- Releases come with checksums and a build attestation. New privacy page.
- Skins: every option has its own example right below it. Trying one only changes the example; the app changes when you save.
- Every settings page uses the same boxes, switches and fields, all of them in Portuguese too.
- The strip with experience and area takes clicks while you play: mark bosses and chests and fix your level. Hover a mark to see its full name, the reward and what the game says about it.
- **Pinned**: one place in the menu to choose what stays on screen while you play: gem swaps, area and experience, campaign, notes and reference images.
- Yseld is now recognized in the Portuguese game log, which calls her by another name.
- Calmer colors in nine of the ten skins. New installs start with **Overgrim**.
- The menu keeps its size when windows open, and starts without the English stash searches and the old cheat sheet.
- The build checker opens Path of Building from the character box, finds it in more folders, and explains how to install it when it is missing. The note about the guide you follow can be dismissed.
- Notes, timer and image strip follow the skin like every other window.
- Small laptop screens (1366×768 and 1280×720): text and icons shrink a little so the menu and the panel fit together.
- Without a guide, the build checker no longer says your gems are "like the guide", and gems below your level count as pending.
- Comparing items: a guide mod that neither item has, or that the base cannot roll, no longer makes a real gain look like a tie.
- Crafting a piece the guide does not use in that slot (a focus where it wants a shield) now comes with a warning before you spend.
- What helps: the hover shows how much damage a support really adds, and warns when the skill deals little damage or the support you take out is there to protect.
- League mechanics: Forgemarks are explained better. They erase the modifier you mark and give a random one; three items keep it and raise its tier, in acts 1 and 2 only.
- Items the game renamed are recognized and priced again, such as Sanguar Resin, Thread and Oil.
- Normal items with quality are recognized again in Portuguese.
- Arrange windows: a window that misses the free space by a little narrows to fit instead of covering the others.
- The About page shows about how much disk space the app uses, and on what.
- The app keeps its log in one file per day, for 3 days, with errors from the windows too and never what you type.
- When a patch comes out before the app's data, the crafting, gem and endgame screens and the item decision say so until the new data arrives. If the new data needs a newer app, it asks you to update instead of breaking.
- What changed in the app and in the game data is on the site, one click from the panel.
- Short notices from the project (a known problem, an important version) show up on the panel. They come from this repository and follow the same switch as new game data.

### Price check

- Tier of every mod in words (Weak, Fair, Good, Best), the best tier the item level allows and where the roll landed in the range.
- Mods the guide does not ask for but that still help the build (or help to sell) get their own group with the reason.
- Market rating in the item window no longer calls a weak fractured item promising, and shows the real price once you have searched it with the price check.
- Item quality window: one line per mod with its guide rank and tier, and a box with what an unfinished piece could become (can be turned off).
- Next upgrade search closes when the item changes, and each result links to its own listing. Optional button to travel to the seller's hideout (off by default).
- One hotkey for everything: half of the space is the price; the other half says whether the item fits your build and, below it, what the last orb changed. On narrow screens it becomes a tab. Each part also has its own hotkey, and opening them together can be turned off.
- Opened together, a strip on top gives one decision for the item (equip, craft, sell, disenchant…) with the reason, and the search starts folded for items worth little.
- The strip also shows how much the item changes your damage and effective life, measured by the Path of Building you have installed against the piece it would replace. Pieces swapped with the hotkey count, and for the piece you already wear it shows what you would lose without it.
- Compact mode for Ctrl+D and Alt+D: a narrow window with the call, the mods that matter and the price. A button in the corner goes back to the full window, and the choice is remembered. Off by default.
- Each part of the item window says what it answers: selling the item, the item for your build and the crafting status. Without a build loaded, it says what you gain by loading one and takes you there.
- No build yet? Pick a type (minions, lightning, fire, cold, chaos, bow, melee or crit) in the item window or in the Build checker and see which mods to look for on each piece. A chosen guide counts first, and your own build above all.
- That type also comes with a path by level: main skill, helpers and supports in the order they gave most when measured in Path of Building, notables near your class start, the word to search in the in-game tree and two ascendancies that fit. The app tells you when you reach the next stage and always shows what it is following.
- The build column only says whether the piece suits the build; selling or discarding stays in the other parts.
- Local estimate for rares, with free affixes, item level and where the item is worth taking.
- Unique rank by market value.
- Gems: tier, tags and shortcuts to the gems guide (the gem and the supports that fit it).
- Shortcut from an item to "Mods by base" with its own mods marked.

- Sort listings, bulk offers and next-upgrade results by price (in any currency), fit for the build, value for money, item level or age.
- Socket simulator: try runes, soul cores and idols on the checked item, with price and build fit.

### Before and after

- New window that compares an item before and after each orb, step by step, and says whether it got better for the loaded build. It opens next to the item with its own hotkey (Alt + R by default), like the price check, and items you price check count as steps too.
- The window also says whether another orb is worth it or it is time to stop, compared with your current item.

### Buying without leaving the game

- A cart next to every rune, omen, essence, gem, unique and base opens the trade listings on top of the window, with quantity, price of each and the button to travel to the seller's hideout.
- Prices show the icon of the orb and are always in the last column, with the cart beside them.

### Build and campaign

- Build checker, one piece at a time: pick it on the left and see what you wear, what the guide wears, the mods that are missing and the ones it already has, alternatives for now (bases you can wear, uniques that fit, improving yours) and a button next to its title to search the market.
- Gems in the build checker as a list of swaps, take this out and put that in, in order of importance, with one single notice for gems below your level.
- "What helps" in the build checker: the Path of Building you have installed measures, for each skill, what every support gives today, which ones would give more in its place and which mods raise your damage or effective life. It runs in the background, without opening PoB or changing your build.
- Each gem swap shows how much damage or effective life it gives in your build, and the list starts with the ones that give more.
- Gem swaps can stay pinned over the game with the overlay closed, always behind the other windows, and a button in the bottom left corner shows only what stays on the game, to arrange it.
- The app now tells you when the game was patched and its own data is behind, and downloads new data without a reinstall.
- Fixed: 69 uniques from 1.0 were missing from the uniques data, and 125 had modifiers from before 1.0.
- New Endgame window: what to do on the Atlas in order, how to reach each pinnacle boss with the key and the uniques priced, how many ascendancy points your build still misses, and map tips.
- New League mechanics window: what each mechanic is, what to do, what it gives and the Atlas passives that help.
- Gems and "What helps" follow the same colors: the swaps that give most stand out, and what gives nothing steps back.
- Build checker colors now show urgency: the three pieces to change first and the defences far below stand out in red, the other pieces to change are amber, and what is fine steps back.
- Mark a gem swap as done, in the build checker or in the pinned list while you play: the list and every number are measured again. New data from PoB always replaces your marks.
- Importing your character in PoB is enough: the app reads it without waiting for you to save the build.
- The list of widgets to add opens over a dark background instead of pushing every window down.
- The pinned gem list says when the saved build is behind your character.
- Move any window by holding its border. A button in the corner turns on the move mode, where everything on the screen can be dragged from any point, with Undo; click outside or press Esc to finish. What stays on the game can be hidden there without closing it, and the gem list has that button while you play too.
- "What helps" marks the supports and mods your guide uses, and always lists the guide supports.
- One picker for item types in Runes, Essences, Bases, Mods by base and the loot filter: every piece that fits is one click away, and the rest opens under its own group.
- Dialogs close when you leave the overlay with Esc.
- Bases and Mods by base: pick the piece by its picture, starting from what you wear. Bases shows yours against the next one; Mods by base puts the guide mods first and filters by subject.
- Item workshop opens with the pieces you wear, says whether each is worth crafting and what to do now.
- Unique ranking: tabs for the most valuable, the ones for your build and the ones going up, with a card for the chosen unique.
- "Search everything" (was Lookup) answers in the search itself: what it does, the price and where to buy.
- Campaign guide opens with an overview: permanent bonuses, weapon set points and Spirit you have, progress per act and the bonuses you left behind, ready to check off.
- Map session has an overview of past sessions: averages, deaths, profit per hour and your most played maps, with the names the game uses.
- Campaign now spreads its content across the card instead of leaving one side empty.
- Gems: Portuguese descriptions, the uncut gem level and group each one needs, and the gem to cut when the name is not in the game list (Spectre is Bind Spectre, Companion is Tame Beast).
- Loot filter: new first tab, and a Test tab that says whether any item shows, why, and at which level it disappears.
- Quick price, Craft counter and Stash searches redone, with a lighter frame.
- Build stage notice: when your level reaches a new stage of the guide, the first town you enter shows which gems come in, which go out and the supports to swap, with a button to open Path of Building.
- The same notice now covers the passive tree: when your level reaches one where the guide swaps nodes, a short message says so right away, and in town the notice lists what to refund, what to take instead and which nodes to take first when there is no path yet. It also works with only a guide selected, without a Path of Building file.
- The notice is a wide strip next to the overlay menu instead of a tall card over the game. It never covers the item windows, shows up by itself only once per stage and can be put off for 4 hours.
- Gem names always match the game: 351 names that were missing or different in Portuguese were fixed ("Spectre" is now "Espectro"), nothing is cut short, and the English name used by most guides is shown next to the translated one.
- Windows no longer open on top of each other: a new one goes to the closest free space, two large ones share the screen in columns, and dropping a window over another one places it beside it (hold Alt to keep it on top).
- Build checker with less on screen: once a build is chosen, one line says which one it is and the form opens with "Change build".
- The tab panel takes the whole width and height of the screen, and every tab fills it. Loose windows get a column on the other side, only as wide as they need; "Organize windows" puts the small ones in the menu row, so the panel spans the full width. Dragging the panel's edge goes back to a chosen width. The experience strip hides behind the panel and is back when the overlay closes.
- Gap between the windows and the edge of the monitor on all four sides, 10 px by default, set in Skins.
- Every window keeps its corner ornaments; the ones in the middle of a side only show where the window touches the edge of the monitor.
- Bases comes first and Mods by base right after it, in the menu and in the tabs. Tabs follow the menu categories, and with more than three only the active one shows its name. They always fit in one line: what is left of each group opens below it on hover.
- Removing something (a gem swap, a saved search, a highlight, a window from the menu...) can be undone for 5 seconds.
- Guided tour: the first time the overlay opens, the screen goes dark and each part of the addon lights up in turn, one step per window, with sample content for what stays over the game. A bar with every step lets you jump to any of them. The help button in the menu opens it again. On a new install it also fills the menu with the addon windows.
- "Organize windows" button in the menu: puts the menu back in its corner, docks the tab panel to its side and stacks the loose windows in the free space, widest first. The tab panel can no longer end up under the menu, and a shaky click no longer undocks it.
- "Which window do I use?" button at the start of the tab panel: write what you want to see and the AI says which window has it, with a button that opens it. With the AI off, it answers from the window descriptions.
- Game search in tabs (saved, waystones, vendor and stash, build from scratch, test): typing a minimum already ticks the option, and the text for the game stays in view with its buttons.
- Story, one act at a time, opened on the act you are in, with character and area names as the game writes them in Portuguese and the English beside. Bosses you have not met become one line. Quick mode keeps the summaries; Detailed adds the characters' past and the places you have reached. Hovering a portrait shows it at full size.
- Path of Exile 1 for those who did not play it, as the first tab of the Story: the least you need to know, the story in order and who is who.
- Build checker shows every piece you wear, with icon and English name: the better bases your level allows, in the defence type your guide uses, and the mods the guide looks for on it. Findings and gems use columns when the panel is wide. Sceptres are no longer reported as low level gear.
- "Organize windows" puts Campaign now across the top of the free space, at up to half its height, and stacks the other windows below it. Campaign now shows areas and bosses in Portuguese.
- Loose windows always open above the tab panel.
- Castles of Wraeclast with a map: factions by color and shape, neighbors linked, owner search, and when each castle was taken.
- Windows, tabs and notices fade in with the same timing, adjustable from instant to half a second in Settings, Skins.
- The menu ends where its icons end, and organize, tour and support sit in their own Shortcuts group.
- Support button in the menu, with Pix (QR code or copy and paste) and Buy Me a Coffee.
- With the settings open, the build notice no longer covers them, and the "press the key to continue editing" notice follows the active skin.
- The Campaign guide now lists everything the game marks on each act's map, with the names in the interface language: bosses, chests, rare monsters, permanent rewards and the 22 league battles. Each one can be marked as done, and "Only what is missing" hides the rest.
- "Check for changes" in the Campaign guide asks the AI to search the web for what changed in an act. Nothing enters the list unless you accept it, and you can go back to the original.
- Rings and one-handed weapons used in pairs: the comparison shows both pieces you wear and which one goes out, and a click compares with the other. An empty slot is used first, and a piece you already wear is recognised instead of being compared with its pair.
- The item window tells a worn piece from one in the bag or stash by where the mouse was. When the loaded build is behind, it says so: a piece you wear can be put in the build with one click. The buttons to open Path of Building and to read the saved build again are there too, and with Path of Building open the saved build is read by itself.
- Loot filter: the Customize tab says in plain words what each rule covers ("Scroll of Wisdom, area up to 17") instead of the code in the filter file, with section names in Portuguese.
- Loot filter: the strictness preview can show a campaign area besides endgame, and says which levels still show scrolls and ordinary gear there.
- Every text field waits for a short pause in typing before the screen reacts. Enter, leaving the field or clicking a button applies the text at once.
- An arrow in the lower right corner of a scrolled window goes back to the top.
- The experience panel has a thin one-line version that fits above the game's XP bar.
- The experience panel now shows what the campaign area has: its boss, chests, permanent rewards and the other places the game marks on the world map. Bosses that speak are marked as probably done from the game log, including the ones you beat before opening the app; chests are marked with a click
- Highlight what is worth it (hotkey): searches the open stash for the mods your guide asks for.
- Support gems in the Build Checker now show their real names.
- Deaths and quest rewards are read from the log with the game in Portuguese too.

### Currency exchange

- Every favorite pair is listed with its rate, change and trend; a click on a row shows it in the chart on top. Rates below 1 no longer show as 0.

### Hotkeys

- With a dialog open (market, support, unsaved changes, tour, add widget), Esc and the overlay key close only the dialog. Press again to go back to the game.
- Ctrl + B makes only the experience strip clickable: change your level and mark bosses, chests and rewards without opening the whole overlay. The thin strip now has the level too.
- Every addon hotkey is now in Settings → Hotkeys, with a warning when a key is already in use.
- New hotkey that hides and shows the widgets left on screen while the overlay is closed.

### Look

- New icon family in two styles, drawn for the addon, also used in the Exiled Exchange 2 windows.
- Settings → Skins → Pieces: choose icons, main button, table rows, corners, tab header, spacing, item frames and title colour once and every screen follows, with a live preview.
- Tab icons as large as the menu ones, and more breathing room in Build Checker, where the side that is closed (Equipment or Gems) now shows an Open button.
- Item Workshop, Game search, Campaign and Lore follow the same boxes, titles and states as the other tabs.
- Lighter highlight on the table row under the mouse.
- One look for each kind of control in every tab: screen switches, options, art tiles, item chips, boxes, titles, lists and "show more". Icons sit on the line of their text, and a second line starts under the text instead of under the icon.
- Lower tab headers, with the title and its explanation on one line.
- Bases: the chosen base opens on the side with large art, compared with yours. Lore shows characters and bosses side by side, Map session starts from a painted box, exchange pairs are boxes and settings are grouped in boxes.
- Loot filter: the save button stays in sight on every tab that changes the filter.
- One table for every tab: the group title is a full band and the rows are striped.
- The main action of each window stands out; what is already fine no longer uses colour.
- Build Checker shows the equipment as a grid with the item art, next to the details of the chosen piece (the old side list is one click away in Pieces).
- Essences and Runes: pick the item slot by its art and see only what works on it.
- Loot filter: weapons and defences picked by art, item art on every category, and an empty highlight list says what to do next. Omens highlight what sets each one apart.
- Stash search editor in the addon look, one row per search, with a preview of the buttons in game.
- Every skin has its own icon set in the menu, the tabs and the skin picker.
- New app icon in red and black, the same in every skin.
- Secondary text, warnings and disabled buttons are easier to read in every skin.
- About 850 items, uniques and gems that had no icon now show it.
- On/off switches look like switches: a pill with a round knob, filled when on.

### Loot filter

- Loot filter generator built on NeverSink's PoE2 filter (MIT): strictness from Soft to Uber+, NeverSink's styles, per-tier show or hide, moving bases between tiers and visual edits.
- Item simulator: paste an item and see the rule that decides how it drops.
- My Highlights: pick the look of all drops or of each category (colors, font size, sound, light beam, minimap icon) and a special look for single items.
- My Highlights: your list grouped by type, AI picks and the resale bases the filter already tracks.
- Anything worth 10 div or more (you choose the value) always shows, at every strictness. The list follows the league prices and has a button to refresh them.
- Build tab: shows the good rares and the uniques your build uses even when the strictness would hide them, and hides ordinary gear of other weapon classes and defences. It never overrides pricey items, highlights or your own changes.
- Saves the `.filter` straight into the game folder; downloads the latest filter from GitHub and works offline with a bundled copy.

### Waystones

- Danger marks on each mod line inside the EE2 map check, run or skip verdict and presets per build.

### Build checker

- "I am wearing this item": one hotkey puts the item under the mouse in the loaded build, without opening Path of Building. Life, resistances and spirit are estimated until the next import.
- Reads a Path of Building file or code and an optional build guide (`.build.json`).
- Findings by priority: resistances, life and energy shield, gem levels, empty slots, campaign items, differences from the guide stage.
- Hints from the guides: supports that fit each skill and the ones that do not, better bases your level already allows.

### Guides

- Campaign: reopening the app in the middle of a game shows where you are and what you left behind again, without waiting for the next area.
- Unique ranking with modifiers, essences, omens, runes, soul cores and idols, item bases, gems, campaign areas and quest rewards, mods by base. All searchable, with saved searches.
- Set up your stash: says which stash tab to buy next for the way you play, skipping the ones you own, with layouts to copy and the steps to set up affinity.
- One search box for every guide, with its own hotkey.

### Story

- Story window: a short, friendly summary of each act and cards for characters and bosses, with a link to the community wiki. It opens as far as your character got (from the game log), so no spoilers; pick an act by hand or show everything. Texts are a first draft, to be checked.
- Live campaign tracker from the game log: current area, area level against yours, experience penalty and the permanent rewards still missing, marked per character.

### Game search

- Builder for the stash and vendor search text, from game mods, free text and regex, with a tester against an item, saved searches and hotkeys.

### App

- New installs start with a short welcome (languages, league, game log and the two main keys) and a "First steps" card that ticks itself. The build checker without a build now leads with pasting the build link.
- The addon language (English or Portuguese) is now separate from the game language, which is read from the game's own settings. Item, gem and area names follow the game; explanations follow the addon.
- Own identity and installer next to Exiled Exchange 2 (separate settings).
- Talk to us: send a bug, a suggestion or praise from the menu or the About page, without an account. The window shows everything that goes, nothing leaves before you click Send, and you get a code for your report.
- Addon settings page with theme, about page with every data source.
- Portuguese and English interface.
