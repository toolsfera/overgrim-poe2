import { describe, expect, it } from "vitest";

/**
 * O que o ESLint não vê. As camadas (quem importa quem) ficam no `eslint.config.mjs`.
 * Exceção entra na lista com o motivo.
 */
const files = import.meta.glob("./**/*.{ts,vue}", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;
const paths = Object.keys(files);

/** Telas acima do teto: dividir mais separaria o que se lê junto. */
const LARGE_SCREENS: Record<string, string> = {};
const MAX_LINES = 450;

describe("stores", () => {
  const stores = paths.filter(
    (path) => path.endsWith("-store.ts") && !path.includes("/stores/"),
  );

  it("toda store usa defineExtStore, com um id só dela", () => {
    const ids = stores.map(
      (path) => /defineExtStore\(\s*"([\w-]+)"/.exec(files[path])?.[1] ?? path,
    );
    expect(ids.filter((id) => id.includes("/"))).toEqual([]);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("nomes", () => {
  it("componente e layout compartilhado começam com App", () => {
    const shared = paths.filter((path) =>
      /^\.\/ui\/(components|layouts)\/.*\.vue$/.test(path),
    );
    expect(shared.length).toBeGreaterThan(40);
    expect(shared.filter((path) => !/\/App\w+\.vue$/.test(path))).toEqual([]);
  });

  it("arquivo não tem acento nem os termos em português que já saíram", () => {
    const wrong = paths.filter(
      (path) => !/^[\w./-]+$/.test(path) || /decisor|no-rola/i.test(path),
    );
    expect(wrong).toEqual([]);
  });

  it("identificador não tem acento", () => {
    const declared =
      /\b(?:const|let|function|class|interface|type|enum)\s+([^\s(:=<{,;]+)/g;
    const wrong = paths
      .filter((path) => !path.endsWith(".test.ts"))
      .flatMap((path) => {
        const code = files[path]
          .slice(Math.max(0, files[path].indexOf("<script")))
          .replace(/\/\*[^]*?\*\/|\/\/.*$/gm, "")
          .replace(/`[^`]*`|"[^"\n]*"/g, "");
        return [...code.matchAll(declared)]
          .map(([, name]) => name)
          .filter((name) => /[^\x20-\x7e]/.test(name))
          .map((name) => `${path}: ${name}`);
      });
    expect(wrong).toEqual([]);
  });
});

describe("tamanho", () => {
  const lines = (path: string) => files[path].trimEnd().split("\n").length;

  it(`tela com mais de ${MAX_LINES} linhas se divide em partes`, () => {
    const large = paths.filter(
      (path) =>
        path.startsWith("./ui/") &&
        path.endsWith(".vue") &&
        lines(path) > MAX_LINES,
    );
    expect(large.filter((path) => !(path in LARGE_SCREENS))).toEqual([]);
  });

  it("exceção que já encolheu sai da lista", () => {
    const stale = Object.keys(LARGE_SCREENS).filter(
      (path) => !(path in files) || lines(path) <= MAX_LINES,
    );
    expect(stale).toEqual([]);
  });
});
