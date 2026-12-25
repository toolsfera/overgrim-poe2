import { EXT_CLIENT_HEADER } from "@ipc/ext/ai";
import { DISK_USAGE_ROUTE, type DiskUsage } from "@ipc/ext/disk-usage";

/** `null` fora do app (vitrine). */
export async function fetchDiskUsage(): Promise<DiskUsage | null> {
  try {
    const response = await fetch(DISK_USAGE_ROUTE, {
      headers: { [EXT_CLIENT_HEADER]: "1" },
    });
    return response.ok ? ((await response.json()) as DiskUsage) : null;
  } catch {
    return null;
  }
}
