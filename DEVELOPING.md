# How this works

There are 2 main parts of the app:

1. renderer: this is the HTML/Javascript-based UI rendered within the Electron container. This runs Vue.js, a React-like Javascript framework for rendering front-end.
2. main: includes the main app (written in Electron). Handles keyboard shortcuts, brings up the UI and overlays.

Note that these 2 both depend on each other, and one cannot run without the other.

# How to develop

Use Node 24, the version CI uses. With Node 22 (npm 10), `npm ci` in `renderer` rejects the lock file.

From the repository root with dependencies installed in `renderer` and `main`:

| Command | Profile |
| --- | --- |
| `npm run dev` | Ongoing. Takes a fresh copy of the installed app's settings and saved tool state. |
| `npm run dev -- zero` | Starts from scratch to test welcome, tour and defaults. |
| `npm run dev -- upgrade "C:\backups\Overgrim"` | Opens a copy of a previous version's profile to test settings migration. The backup folder contains `apt-data/config.json`. |
| `npm run dev -- --help` | Shows these commands and the manual test steps. |

On Windows, use `npm.cmd` if PowerShell blocks `npm.ps1`.

1. Run the command for the profile you want to test. If the installed app stays open on Windows, choose **Sair** on its tray icon. The launcher waits for it to quit.
2. Open the game and try the feature under test. Each run prints the path of its temporary profile. Test filters and sounds go under `Documents` in that profile.
3. Press **Ctrl+C** in the terminal to stop dev. Use the packaged release candidate when testing the installer and updater.

Vite reloads changes in `renderer/`. Changes in `main/` or `ipc/` restart Electron.
The Windows shortcuts `dev-ongoing.cmd`, `dev-zero.cmd` and `dev-upgrade.cmd "C:\backups\Overgrim"` are also available.
For the persistent dev profile, quit the installed app first and run `node dev.mjs` or `dev.cmd`. It uses `%APPDATA%\Overgrim Dev`.

While it runs, Settings has a "Desenvolvedor" page with project warnings, versions and the
commands to update the game data and run every check. It is not part of the installed app.

The manual way, in two shells:

The most up-to-date instructions can always be derived from CI:

[.github/workflows/main.yml](https://github.com/Kvan7/exiled-exchange-2/blob/master/.github/workflows/main.yml)

Here's what that looks like as of 2023-12-03.

```shell
cd renderer
npm install
npm run make-index-files
npm run dev

# In a second shell
cd main
npm install
npm run dev
```

## Formatting

```shell
cd renderer
npm run format
```

# How to build

```shell
cd renderer
npm install
npm run make-index-files
npm run build

cd ../main
npm install
npm run build
# We want to sign with a distribution certificate to ensure other users can
# install without errors
CSC_NAME="Certificate name in Keychain" npm run package
```

# How to release a version

The whole path, from the branch to the release, is in [docs/dev/FLUXO.md](./docs/dev/FLUXO.md) (in Portuguese). Merging
into `main` never releases a version.

While you work, write what changed under `## Unreleased` in `CHANGELOG.md`, from the player's point of view.
Put the main points, in Portuguese and English, in `renderer/src/ext/dev/release/news/next.json` (same shape as
the other files there: up to 8 short lines). The site's updates page shows them when the version is published.

1. **Close the version**: `node renderer/src/ext/dev/release/release.mjs prepare 0.2.0`. It updates
   `main/package.json` and gives that name to the open part of the changelog. It stops if a site screenshot is out of date. Do it on a
   `release/0.2.0` branch and merge it.
2. **Build it**: on GitHub, Actions > Addon Release > Run workflow. In some minutes there is a draft in
   Releases with every file and the notes.
3. **Check and publish**: install it from the draft, play a little, and click *Publish release*.
   Installed apps update themselves.

Found a problem in the draft? Fix it, push and run the workflow again: the draft is replaced. A published
version is never rebuilt; release the next number instead. Never upload a file by hand: see
[CODE_SIGNING.md](./CODE_SIGNING.md).

New game data does not need a release: see `.claude/skills/atualizar-patch/ROTEIRO.md`.

# How to build yourself

```shell
sh testUpdate.sh
```

Read the contents of `testUpdate.sh` to understand what it does. Running random scripts from the internet is not recommended so you really should read the code before running it.
