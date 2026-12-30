import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";

export interface LocalFunctionOptions {
  enabled?: boolean;
  rootDir?: string;
  timeoutMs?: number;
}

export type LocalFunction = <T = unknown>(
  name: string,
  payload?: unknown,
  opts?: Pick<LocalFunctionOptions, "timeoutMs">,
) => Promise<T | null>;

const VALID_NAME = /^[a-z0-9-]+$/i;
const DEFAULT_TIMEOUT_MS = 10_000;

/**
 * Executa um gancho opcional em `local-assets/local-functions/<name>.mjs` apenas em dev.
 * Devolve `null` fora de dev, se o arquivo não existir ou se falhar.
 */
export async function localFunction<T = unknown>(
  name: string,
  payload?: unknown,
  opts: LocalFunctionOptions = {},
): Promise<T | null> {
  const enabled = opts.enabled ?? Boolean(process.env.VITE_DEV_SERVER_URL);

  if (!enabled || !VALID_NAME.test(name)) {
    return null;
  }

  const rootDir = opts.rootDir ?? path.resolve(__dirname, "../..");
  const script = path.join(
    rootDir,
    "local-assets",
    "local-functions",
    `${name}.mjs`,
  );

  try {
    await fs.access(script);
  } catch {
    return null;
  }

  return await new Promise<T | null>((resolve) => {
    execFile(
      process.execPath,
      [script],
      {
        env: {
          ...process.env,
          ELECTRON_RUN_AS_NODE: "1",
          LOCAL_FUNCTION_PAYLOAD: JSON.stringify(payload ?? null),
        },
        windowsHide: true,
        timeout: opts.timeoutMs ?? DEFAULT_TIMEOUT_MS,
      },
      (error, stdout) => {
        if (error) {
          resolve(null);
          return;
        }

        const lines = stdout
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter((line) => line.length > 0);
        const last = lines[lines.length - 1];

        if (!last || last === "null") {
          resolve(null);
          return;
        }

        try {
          resolve(JSON.parse(last) as T);
        } catch {
          resolve(null);
        }
      },
    );
  });
}
