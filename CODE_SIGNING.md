# Code signing and verification

## Current state

Releases are **not signed yet**, so Windows may warn before opening them. Until then, use the two checks
below.

## Check a download

1. **Hash.** Compare the result with `SHA256SUMS.txt` in the same release:

   ```powershell
   Get-FileHash .\Overgrim-PoE2-Setup-x.y.z.exe
   ```

2. **Origin.** Proves the file was built by this repository's workflow from a public commit. Needs the
   [GitHub CLI](https://cli.github.com):

   ```powershell
   gh attestation verify .\Overgrim-PoE2-Setup-x.y.z.exe --repo toolsfera/overgrim-poe2
   ```

## How a release is made

- Only [`addon-release.yml`](./.github/workflows/addon-release.yml) builds releases, on GitHub's
  machines, from a public commit. No file is built or uploaded by hand.
- The workflow publishes a draft. The maintainer checks it before making it public.

## Code signing policy

- Certificate: none yet. The project plans to apply to the [SignPath Foundation](https://signpath.org),
  which signs open source projects for free.
- Committers, reviewers and approvers: the maintainers of the
  [toolsfera](https://github.com/toolsfera) account.
- Privacy: see [PRIVACY.md](./PRIVACY.md).
