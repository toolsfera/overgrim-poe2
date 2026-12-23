/**
 * Identidade do app no código. Para trocar o nome: aqui, `main/electron-builder.yml`,
 * `main/package.json` e a arte do instalador (`main/build/ext-brand/generate.mjs`).
 */
export const APP_NAME = "Redmark";
export const APP_TITLE = "Redmark — Path of Exile 2 Overlay by Toolsfera";
export const APP_SITE_URL = "https://toolsfera.com/poe2/redmark";
/** Igual ao `appId` do electron-builder.yml: o Windows usa para identificar as notificações. */
export const APP_ID = "com.toolsfera.redmark.poe2";
/** Pasta de dados (`%APPDATA%`) de quando o app tinha outro nome; copiada na primeira abertura. */
export const OLD_APP_NAME = "PoE2 Addon";

export const APP_REPO_URL = "https://github.com/toolsfera/redmark-poe2";
export const APP_RELEASES_URL = `${APP_REPO_URL}/releases`;
export const APP_ISSUES_URL = `${APP_REPO_URL}/issues`;

/**
 * De onde o app baixa dados novos do jogo: a branch `data`, que o workflow addon-data.yml publica
 * depois dos testes. Sai do repositório acima, então uma cópia do projeto serve os próprios dados.
 */
export const GAME_DATA_URL = `${APP_REPO_URL.replace(
  "https://github.com/",
  "https://raw.githubusercontent.com/",
)}/data`;

/** Os endereços do projeto: os únicos para onde um aviso pode levar. */
export const PROJECT_URLS = [APP_SITE_URL, APP_REPO_URL];
/** Os avisos do painel, que o workflow project-status.yml publica na branch `status`. */
export const APP_NOTICES_URL = GAME_DATA_URL.replace(
  /\/data$/,
  "/status/notices.json",
);

/** Fork do Exiled Exchange 2 (MIT): crédito obrigatório na tela Sobre. */
export const UPSTREAM_NAME = "Exiled Exchange 2";
export const UPSTREAM_URL = "https://github.com/Kvan7/exiled-exchange-2";
/** A versão dele que o nosso código contém; muda só no merge. */
export const UPSTREAM_VERSION = "1.0.104";
