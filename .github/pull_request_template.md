## What changes

<!-- What the player sees, in one or two sentences. -->

## How it was checked

- [ ] `npx vitest run`, `npm run check-types`, `npx eslint src/ext` and prettier pass (in `renderer/`)
- [ ] Screenshot of the changed window, if there is UI (no game screenshots committed)

## Checklist

- [ ] New code lives in `ext/` folders; any change to an Exiled Exchange 2 file is marked `// [ext]`
      and listed in `docs/dev/ARCHITECTURE.md`
- [ ] Texts in both `pt.ts` and `en.ts`; game terms come from game data
- [ ] New data has a named source (see `NOTICE.md`)
