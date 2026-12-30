import {
  DISK_USAGE_ROUTE,
  type DiskUsage,
} from "../../../../ipc/ext/disk-usage";
import type { Route } from "../http/router";

export function diskUsageRoutes(measure: () => Promise<DiskUsage>): Route[] {
  return [{ method: "GET", path: DISK_USAGE_ROUTE, handle: measure }];
}
