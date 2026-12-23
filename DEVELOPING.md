# How this works

There are 2 main parts of the app:

1. renderer: this is the HTML/Javascript-based UI rendered within the Electron container. This runs Vue.js, a React-like Javascript framework for rendering front-end.
2. main: includes the main app (written in Electron). Handles keyboard shortcuts, brings up the UI and overlays.

Note that these 2 both depend on each other, and one cannot run without the other.

# How to develop

Use Node 24, the version CI uses. With Node 22 (npm 10), `npm ci` in `renderer` rejects the lock file.

Quick way (one command, from the repo root, after `npm install` in `renderer` and `main`):

```shell
node dev.mjs   # or double-click dev.cmd on Windows
```

It starts Vite, waits for it, then starts Electron. Changes in `renderer/` hot-reload;
changes in `main/` or `ipc/` restart Electron. Ctrl+C stops everything. Close the
installed app first, since both would grab the same hotkeys. In dev mode the app keeps
its settings in its own folder (`%APPDATA%\Redmark Dev`), apart from the installed app.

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

# How to release a build

1. Bump the version in `main/package.json` (and `npm install` in `main` to update the lock file)
2. Commit, then create and push the tag: `git tag vX.X.X` and `git push origin vX.X.X`
3. The `Addon Release` workflow builds the files and creates a draft release
4. Check the draft and publish it. Never upload a file by hand: see [CODE_SIGNING.md](./CODE_SIGNING.md)

# How to build yourself

```shell
sh testUpdate.sh
```

Read the contents of `testUpdate.sh` to understand what it does. Running random scripts from the internet is not recommended so you really should read the code before running it.
