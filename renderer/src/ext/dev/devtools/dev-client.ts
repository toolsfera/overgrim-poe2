import { EXT_CLIENT_HEADER } from "@ipc/ext/ai";
import { DEV_ROUTE, type CommandInfo, type JobStatus } from "./job";
import type { Status } from "./status-view.mjs";

async function ask<T>(route: string, method: "GET" | "POST"): Promise<T> {
  const response = await fetch(DEV_ROUTE + route, {
    method,
    headers: { [EXT_CLIENT_HEADER]: "1" },
  });
  const body = await response.json();

  if (!response.ok) {
    throw new Error(body?.error ?? `HTTP ${response.status}`);
  }

  return body as T;
}

export interface JobAnswer {
  commands: CommandInfo[];
  job: JobStatus | null;
}

export const fetchStatus = (fresh: boolean) =>
  ask<Status>(`status${fresh ? "?fresh" : ""}`, "GET");
export const fetchJob = () => ask<JobAnswer>("job", "GET");
export const runCommand = (id: string) =>
  ask<JobAnswer>(`run?id=${encodeURIComponent(id)}`, "POST");
export const stopCommand = () => ask<JobAnswer>("stop", "POST");
