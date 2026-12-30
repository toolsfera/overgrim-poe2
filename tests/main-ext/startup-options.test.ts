import { describe, expect, it, vi } from "vitest";
import { resolveAutoUpdatePolicy } from "../../main/src/ext/startup/auto-update-policy";
import { syncStartWithWindows } from "../../main/src/ext/startup/login-item";

describe("resolveAutoUpdatePolicy", () => {
  it("desliga download, instalação ao sair e checagem automática quando a opção está desligada", () => {
    expect(
      resolveAutoUpdatePolicy({
        enabled: false,
        isPortable: false,
        platform: "win32",
        hasNoUpdatesFlag: false,
      }),
    ).toEqual({
      noDownloadReason: "disabled-by-setting",
      autoDownload: false,
      autoInstallOnAppQuit: false,
      allowAutoCheck: false,
    });
  });

  it("habilita download e instalação ao sair quando instalado no Windows e opção ligada", () => {
    expect(
      resolveAutoUpdatePolicy({
        enabled: true,
        isPortable: false,
        platform: "win32",
        hasNoUpdatesFlag: false,
      }),
    ).toEqual({
      noDownloadReason: null,
      autoDownload: true,
      autoInstallOnAppQuit: true,
      allowAutoCheck: true,
    });
  });

  it("respeita build portátil e macOS sem download automático", () => {
    expect(
      resolveAutoUpdatePolicy({
        enabled: true,
        isPortable: true,
        platform: "win32",
        hasNoUpdatesFlag: false,
      }),
    ).toEqual({
      noDownloadReason: "not-supported",
      autoDownload: false,
      autoInstallOnAppQuit: false,
      allowAutoCheck: true,
    });
    expect(
      resolveAutoUpdatePolicy({
        enabled: false,
        isPortable: false,
        platform: "darwin",
        hasNoUpdatesFlag: false,
      }),
    ).toEqual({
      noDownloadReason: "not-supported",
      autoDownload: false,
      autoInstallOnAppQuit: false,
      allowAutoCheck: false,
    });
  });

  it("respeita flag --no-updates mesmo com a opção ligada", () => {
    expect(
      resolveAutoUpdatePolicy({
        enabled: true,
        isPortable: false,
        platform: "win32",
        hasNoUpdatesFlag: true,
      }),
    ).toEqual({
      noDownloadReason: "disabled-by-flag",
      autoDownload: false,
      autoInstallOnAppQuit: false,
      allowAutoCheck: false,
    });
  });
});

describe("syncStartWithWindows", () => {
  it("não altera o sistema fora do Windows, em dev ou no portátil", () => {
    const setLoginItemSettings = vi.fn();
    expect(
      syncStartWithWindows(true, {
        platform: "linux",
        isPackaged: true,
        isPortable: false,
        setLoginItemSettings,
      }),
    ).toBe(false);
    expect(
      syncStartWithWindows(true, {
        platform: "win32",
        isPackaged: false,
        isPortable: false,
        setLoginItemSettings,
      }),
    ).toBe(false);
    expect(
      syncStartWithWindows(true, {
        platform: "win32",
        isPackaged: true,
        isPortable: true,
        setLoginItemSettings,
      }),
    ).toBe(false);
    expect(setLoginItemSettings).not.toHaveBeenCalled();
  });

  it("aplica openAtLogin no app instalado no Windows", () => {
    const setLoginItemSettings = vi.fn();
    expect(
      syncStartWithWindows(true, {
        platform: "win32",
        isPackaged: true,
        isPortable: false,
        setLoginItemSettings,
      }),
    ).toBe(true);
    expect(setLoginItemSettings).toHaveBeenLastCalledWith({
      openAtLogin: true,
    });

    expect(
      syncStartWithWindows(false, {
        platform: "win32",
        isPackaged: true,
        isPortable: false,
        setLoginItemSettings,
      }),
    ).toBe(true);
    expect(setLoginItemSettings).toHaveBeenLastCalledWith({
      openAtLogin: false,
    });
  });
});
