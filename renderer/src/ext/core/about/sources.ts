import type { Result } from "neverthrow";
import {
  FieldError,
  asObject,
  optionalString,
  readJson,
  requiredString,
  type JsonReadError,
} from "../shared/json-reader";
import type { LocalizedText } from "../waystone/types";

/** Uma fonte de dados ou regras do addon, com o que ela alimenta. */
export interface DataSource {
  id: string;
  name: string;
  url: string;
  license?: string;
  feeds: LocalizedText;
}

export interface DataSources {
  /** Data da última revisão da lista (AAAA-MM-DD); revisar a cada patch. */
  reviewedAt: string;
  sources: DataSource[];
}

export function parseDataSources(
  json: string,
): Result<DataSources, JsonReadError> {
  return readJson(json, (raw) => {
    const root = asObject(raw, "$");
    const reviewedAt = requiredString(root, "reviewedAt", "$");

    if (!/^\d{4}-\d{2}-\d{2}$/.test(reviewedAt)) {
      throw new FieldError("$.reviewedAt", "date AAAA-MM-DD");
    }

    if (!Array.isArray(root.sources)) {
      throw new FieldError("$.sources", "array");
    }

    return {
      reviewedAt,
      sources: root.sources.map((s, i) => {
        const path = `$.sources[${i}]`;
        const o = asObject(s, path);
        const url = requiredString(o, "url", path);

        // Só links https: a lista abre no navegador do app.
        if (!url.startsWith("https://")) {
          throw new FieldError(`${path}.url`, "https URL");
        }

        const feeds = asObject(o.feeds, `${path}.feeds`);
        const source: DataSource = {
          id: requiredString(o, "id", path),
          name: requiredString(o, "name", path),
          url,
          feeds: {
            en: requiredString(feeds, "en", `${path}.feeds`),
            pt: optionalString(feeds, "pt", `${path}.feeds`),
          },
        };
        const license = optionalString(o, "license", path);

        if (license) {
          source.license = license;
        }

        return source;
      }),
    };
  });
}
