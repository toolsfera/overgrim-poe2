export type AutoUpdateDisabledReason =
  "not-supported" | "disabled-by-flag" | "disabled-by-setting";

export interface AutoUpdatePolicyInput {
  enabled: boolean;
  isPortable: boolean;
  platform: NodeJS.Platform;
  hasNoUpdatesFlag: boolean;
}

export interface AutoUpdatePolicy {
  noDownloadReason: AutoUpdateDisabledReason | null;
  autoDownload: boolean;
  autoInstallOnAppQuit: boolean;
  allowAutoCheck: boolean;
}

export function resolveAutoUpdatePolicy(
  opts: AutoUpdatePolicyInput,
): AutoUpdatePolicy {
  if (opts.isPortable || opts.platform === "darwin") {
    return {
      noDownloadReason: "not-supported",
      autoDownload: false,
      autoInstallOnAppQuit: false,
      allowAutoCheck: opts.enabled,
    };
  }

  if (opts.hasNoUpdatesFlag) {
    return {
      noDownloadReason: "disabled-by-flag",
      autoDownload: false,
      autoInstallOnAppQuit: false,
      allowAutoCheck: false,
    };
  }

  if (!opts.enabled) {
    return {
      noDownloadReason: "disabled-by-setting",
      autoDownload: false,
      autoInstallOnAppQuit: false,
      allowAutoCheck: false,
    };
  }

  return {
    noDownloadReason: null,
    autoDownload: true,
    autoInstallOnAppQuit: true,
    allowAutoCheck: true,
  };
}
