import path from "node:path";
import type * as nodeFs from "node:fs";
import type { DiskUsage } from "../../../../ipc/ext/disk-usage";

type Fs = Pick<typeof nodeFs.promises, "readdir" | "lstat">;

export interface AppFolders {
  program?: string;
  updates?: string;
  userData: string;
}

/**
 * `fs` vem de fora porque o do Electron lê um `.asar` como pasta e erraria o tamanho; no app é o
 * `original-fs`.
 */
export async function measureDiskUsage(
  folders: AppFolders,
  fs: Fs,
): Promise<DiskUsage> {
  const [program, updates, saved, all] = await Promise.all([
    folderSize(folders.program, fs),
    folderSize(folders.updates, fs),
    folderSize(path.join(folders.userData, "apt-data"), fs),
    folderSize(folders.userData, fs),
  ]);
  return { program, updates, saved, cache: Math.max(0, all - saved) };
}

/** Arquivo que some ou não abre no meio da conta vale zero: o número é uma estimativa. */
async function folderSize(folder: string | undefined, fs: Fs): Promise<number> {
  if (!folder) {
    return 0;
  }

  const entries = await fs
    .readdir(folder, { withFileTypes: true })
    .catch(() => []);
  const sizes = await Promise.all(
    entries.map(async (entry) => {
      const full = path.join(folder, entry.name);

      if (entry.isDirectory()) {
        return await folderSize(full, fs);
      }

      if (!entry.isFile()) {
        return 0;
      }

      return await fs.lstat(full).then(
        ({ size }) => size,
        () => 0,
      );
    }),
  );
  return sizes.reduce((sum, size) => sum + size, 0);
}
