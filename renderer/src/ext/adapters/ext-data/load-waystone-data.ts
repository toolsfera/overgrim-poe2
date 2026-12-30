import { err, ok, type Result } from "neverthrow";
import {
  parseWaystonePreset,
  parseWaystoneWeights,
} from "../../core/waystone/parse-waystone-data";
import type {
  WaystonePreset,
  WaystoneWeights,
} from "../../core/waystone/types";
import type { JsonReadError } from "../../core/shared/json-reader";

export interface WaystoneData {
  presets: WaystonePreset[];
  weights: WaystoneWeights;
}

const BASE = `${import.meta.env.BASE_URL}ext-data/waystone`;

let cached: Promise<Result<WaystoneData, string>> | undefined;

/** Carrega uma vez os presets e pesos empacotados no app. */
export function loadWaystoneData(): Promise<Result<WaystoneData, string>> {
  cached ??= fetchWaystoneData();
  return cached;
}

async function fetchWaystoneData(): Promise<Result<WaystoneData, string>> {
  try {
    const index = (await (await fetch(`${BASE}/index.json`)).json()) as {
      presets: string[];
    };

    const presets: WaystonePreset[] = [];

    for (const id of index.presets) {
      const file = `presets/${id}.json`;
      const parsed = parseWaystonePreset(await fetchText(file));

      if (parsed.isErr()) {
        return err(describe(file, parsed.error));
      }

      presets.push(parsed.value);
    }

    const weights = parseWaystoneWeights(await fetchText("weights.json"));

    if (weights.isErr()) {
      return err(describe("weights.json", weights.error));
    }

    return ok({ presets, weights: weights.value });
  } catch (error) {
    return err(`ext-data/waystone: ${(error as Error).message}`);
  }
}

async function fetchText(file: string): Promise<string> {
  const response = await fetch(`${BASE}/${file}`);

  if (!response.ok) {
    throw new Error(`${file}: HTTP ${response.status}`);
  }

  return await response.text();
}

export function describe(file: string, error: JsonReadError): string {
  return error.kind === "invalid-json"
    ? `${file}: JSON inválido (${error.message})`
    : `${file}: ${error.path} deveria ser ${error.expected}`;
}
