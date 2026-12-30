export interface LoginItemOptions {
  platform: NodeJS.Platform;
  isPackaged: boolean;
  isPortable: boolean;
  setLoginItemSettings: (settings: { openAtLogin: boolean }) => void;
}

/**
 * Só registra inicialização no Windows quando o app está empacotado e instalado
 * (portátil muda de caminho e dev abriria o Electron cru).
 */
export function syncStartWithWindows(
  enabled: boolean,
  opts: LoginItemOptions,
): boolean {
  if (opts.platform !== "win32" || !opts.isPackaged || opts.isPortable) {
    return false;
  }

  opts.setLoginItemSettings({ openAtLogin: enabled });
  return true;
}
