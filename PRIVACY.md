# Privacy

[Em português](./PRIVACY.pt-BR.md)

Overgrim has no telemetry, no account and no server of its own. We receive nothing about you or how you use the app.

## What stays on your computer

- Settings, saved searches and window layout: `%APPDATA%\Overgrim`. Uninstalling keeps this folder; delete it to erase everything. The Windows startup registry entry is written only if you enable **Start with Windows** (off by default).
- The game log (`Client.txt`), read only if you turn it on, to know your area and level.
- Path of Building files, read to analyse your build. The app never writes to that folder.
- The app's own log: one file per day, for 3 days, in `%APPDATA%\Overgrim\apt-data\logs`. It never records what you type.
- The loot filter, written to the game's own folder when you save it.
- The clipboard, read when you press an item hotkey. The app uses it only if it is item text from the game.

## Who the app talks to

As with any site, each one sees your IP address and the request.

| Address | When | What is sent |
| --- | --- | --- |
| `pathofexile.com` and its regional sites | Trade searches and leagues | The search, and your session if you signed in to trade |
| `web.poecdn.com` | Game icons, currency exchange, castles | The file name |
| `api.exiledexchange2.dev` | Prices | The league |
| `poe.ninja`, `pobb.in`, Maxroll and similar | Only when you paste a build link | The link |
| `poeprices.info` | Only if you turn on its price prediction (off by default) | The item text |
| `poe2wiki.net` | Portraits in the story window | The file name |
| `cdn.poe2db.tw` | Pictures of Atlas and ascendancy passives | The file name |
| `toolsfera.com` | Only when you send a bug, suggestion or praise through the app | What you wrote and what the window shows |
| `github.com` | App updates (only if you enable automatic updates, off by default, or check manually), new game data, project notices and the loot filter base | Nothing about you |

**Trade sign-in** opens the official site in a window. The app never sees your password; the session cookie stays in the folder above, as in a browser, and goes only to the official site.

**Reports** (bug, suggestion or praise) go only when you click Send. The window shows everything that goes: app version, languages, league and, if you leave it ticked, today's log without your Windows user, account, character, e-mails or sessions. The site keeps the log for 30 days and the report for 12 months. To erase one earlier, ask through the same form with its code.

**AI** is off by default. If you turn it on, the app runs the command you configured and gives it the item or build you asked about. What happens to that text depends on the AI service you chose.

## Protections

- The app's internal server accepts only the app itself: no website open in your browser can read your settings or send commands.
- Updates come only from this repository, over HTTPS, and are checked against the published hash.
- To report a problem, see [SECURITY.md](./SECURITY.md).
