/**
 * Textos da bandeja. Seguem o idioma escolhido no app (`language` da config):
 * português quando for "pt", inglês nos demais.
 */
export interface TrayText {
  starting: string;
  gameClosed: (windowTitle: string) => string;
  gameNoAccess: string;
  gameReady: (overlayKey: string) => string;
  settings: string;
  runningGameOpen: (overlayKey: string) => string;
  runningGameClosed: (overlayKey: string) => string;
  checkUpdate: string;
  checkingUpdate: string;
  upToDate: string;
  updateFailed: string;
  downloadingUpdate: (version: string) => string;
  installUpdate: (version: string) => string;
  downloadUpdate: (version: string) => string;
  openSite: string;
  openConfigFolder: string;
  configFolderError: string;
  quit: string;
  updateDialog: {
    upToDate: (version: string) => string;
    downloading: (version: string) => string;
    downloaded: (version: string) => string;
    available: (version: string) => string;
    notPublished: string;
    failed: string;
    unsupported: string;
    installNow: string;
    later: string;
    openPage: string;
    ok: string;
  };
}

const pt: TrayText = {
  starting: "Iniciando…",
  gameClosed: (title) => `Jogo fechado (procurando "${title}")`,
  gameNoAccess:
    "Jogo aberto como administrador: abra o addon como administrador também",
  gameReady: (key) => `Jogo aberto: ${key} mostra o addon`,
  settings: "Configurações",
  runningGameOpen: (key) =>
    `Rodando. Aperte ${key} no jogo para abrir o addon.`,
  runningGameClosed: (key) =>
    `Rodando na bandeja. Abra o jogo e aperte ${key}; clique no ícone para as configurações.`,
  checkUpdate: "Procurar atualização",
  checkingUpdate: "Procurando atualização…",
  upToDate: "Procurar atualização (está em dia)",
  updateFailed: "Procurar atualização (a última falhou)",
  downloadingUpdate: (version) => `Baixando a versão ${version}…`,
  installUpdate: (version) => `Instalar a versão ${version} e reiniciar`,
  downloadUpdate: (version) => `Baixar a versão ${version}`,
  openSite: "Site e manual",
  openConfigFolder: "Abrir pasta de configuração",
  configFolderError: "Não foi possível abrir a pasta de configuração.",
  quit: "Sair",
  updateDialog: {
    upToDate: (version) => `Você já está na versão mais recente (${version}).`,
    downloading: (version) =>
      `A versão ${version} está disponível e já está sendo baixada. Aviso quando terminar.`,
    downloaded: (version) =>
      `A versão ${version} foi baixada. Instalar agora? O addon reinicia.`,
    available: (version) =>
      `A versão ${version} está disponível. Baixe pela página de versões.`,
    notPublished:
      "Não encontrei nenhuma versão publicada. A página de versões do projeto não está acessível (repositório privado ou sem versões publicadas).",
    failed:
      "Não foi possível procurar atualização. Verifique a internet e tente de novo.",
    unsupported: "Esta build não procura atualização automaticamente.",
    installNow: "Instalar agora",
    later: "Depois",
    openPage: "Abrir página",
    ok: "OK",
  },
};

const en: TrayText = {
  starting: "Starting…",
  gameClosed: (title) => `Game closed (looking for "${title}")`,
  gameNoAccess:
    "Game running as administrator: run the addon as administrator too",
  gameReady: (key) => `Game open: ${key} shows the addon`,
  settings: "Settings",
  runningGameOpen: (key) => `Running. Press ${key} in game to open the addon.`,
  runningGameClosed: (key) =>
    `Running in the tray. Open the game and press ${key}; click the icon for settings.`,
  checkUpdate: "Check for updates",
  checkingUpdate: "Checking for updates…",
  upToDate: "Check for updates (up to date)",
  updateFailed: "Check for updates (last check failed)",
  downloadingUpdate: (version) => `Downloading version ${version}…`,
  installUpdate: (version) => `Install version ${version} and restart`,
  downloadUpdate: (version) => `Download version ${version}`,
  openSite: "Website and manual",
  openConfigFolder: "Open config folder",
  configFolderError: "Could not open the config folder.",
  quit: "Quit",
  updateDialog: {
    upToDate: (version) => `You're on the latest version (${version}).`,
    downloading: (version) =>
      `Version ${version} is available and is being downloaded. You'll be notified when it's ready.`,
    downloaded: (version) =>
      `Version ${version} has been downloaded. Install now? The addon will restart.`,
    available: (version) =>
      `Version ${version} is available. Download it from the releases page.`,
    notPublished:
      "No published version was found. The project's releases page isn't reachable (private repository or no releases yet).",
    failed: "Couldn't check for updates. Check your connection and try again.",
    unsupported: "This build doesn't check for updates automatically.",
    installNow: "Install now",
    later: "Later",
    openPage: "Open page",
    ok: "OK",
  },
};

export function trayText(language: string | undefined): TrayText {
  return language === "pt" ? pt : en;
}
