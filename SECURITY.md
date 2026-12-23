# Security policy

## Supported versions

Only the latest release receives fixes. The app updates itself from the releases of this
repository.

## Reporting a vulnerability

Please do not open a public issue. Use GitHub's private reporting instead: on this repository, go
to **Security > Report a vulnerability**. Include the steps to reproduce and the version you used.
You should get an answer within a week.

Things that are especially worth reporting:

- anything that lets a web page, an item text or a file make the app run commands or read files;
- the local server of the app (`main/src/server.ts`, `/ext-api/` routes) answering to other origins;
- the AI command running anything other than the command the user saved in settings;
- downloads or updates that could be replaced by someone else.

## Official downloads

The only official downloads are the releases of this repository. Builds from anywhere else may be
modified. How to check a download: [CODE_SIGNING.md](./CODE_SIGNING.md).
