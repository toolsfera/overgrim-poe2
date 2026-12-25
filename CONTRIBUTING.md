# Contributing

Thanks for wanting to help. Issues and pull requests are welcome in English or Portuguese.

## Reporting a bug

Open an issue with the bug report form. The most useful things to include:

- what you did, what you expected and what happened;
- the item text when it is about an item (in game, hover the item and press Ctrl+Alt+C, then paste);
- your game language and the app version (Settings > Addon > About);
- a screenshot of the addon window, if it helps. Please crop out other players' names.

Before opening, check whether the problem also happens in [Exiled Exchange 2](https://github.com/Kvan7/exiled-exchange-2).
If it does, it belongs to EE2 and should be reported there, following its rules.

## Suggesting a feature

Use the feature request form and describe the situation in the game where it would help. Features
that automate gameplay (more than one game action per key press) will not be accepted: they break
the game's terms of use.

## Pull requests

Work on a branch from `main` (`feat/...` or `fix/...`) and do not change the version number: releases are a separate step
([docs/dev/FLUXO.md](./docs/dev/FLUXO.md), in Portuguese).

1. Read [docs/dev/ARCHITECTURE.md](./docs/dev/ARCHITECTURE.md) (in Portuguese). Addon code lives in
   `renderer/src/ext`, `main/src/ext` and `ipc/ext`; files from Exiled Exchange 2 are only touched at
   points marked `// [ext]`. This keeps merging upstream updates easy.
2. Keep the layers: `ui` → `adapters` → `core`. `core` is plain TypeScript with tests.
3. Every text shown to the user goes through the addon i18n (`renderer/src/ext/ui/i18n/pt.ts` and
   `en.ts`, same keys in both). Game terms come from game data; do not hand-translate them.
4. Data comes from a named source (see [NOTICE.md](./NOTICE.md)). No invented numbers, chances or
   lore: if there is no source, leave it out.
5. Before pushing, from `renderer/`:

   ```shell
   npx vitest run
   npm run check-types
   npx eslint src/ext
   npx prettier --check src/ext ../ipc/ext ../tests/main-ext
   ```

6. Do not commit game screenshots, game art, logos or fonts.

For a new window, see [docs/dev/DESIGN.md](./docs/dev/DESIGN.md) (in Portuguese) and reuse the pieces of a
similar one: `renderer/src/ext/ui/design.test.ts` checks the visual rules. Keep texts short, contrast readable and every control reachable with the keyboard.

## License of your contribution

By sending a pull request you agree to publish it under the project's license, the
[GPL-3.0-or-later](./LICENSE). You keep your copyright.

## AI-assisted code

Much of this project was written with AI assistance and contributions made that way are fine here,
as long as you have read and tested what you send. Exiled Exchange 2 does not accept AI-made
contributions: never open pull requests upstream from this fork.

## Code of conduct

Participation follows the [code of conduct](./CODE_OF_CONDUCT.md).
