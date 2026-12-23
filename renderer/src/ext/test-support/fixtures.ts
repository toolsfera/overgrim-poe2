import fs from "fs";
import path from "path";

/** Pasta `fixtures/` na raiz do repositório. Só para testes. */
const FIXTURES_DIR = path.resolve(__dirname, "../../../../fixtures");

/** Pasta `renderer/public/`, com os dados empacotados no app. */
const PUBLIC_DIR = path.resolve(__dirname, "../../../public");

export function readFixture(relativePath: string): string {
  return fs.readFileSync(path.join(FIXTURES_DIR, relativePath), "utf-8");
}

export function readPublicFile(relativePath: string): string {
  return fs.readFileSync(path.join(PUBLIC_DIR, relativePath), "utf-8");
}

export function listPublicDir(relativePath: string): string[] {
  return fs.readdirSync(path.join(PUBLIC_DIR, relativePath));
}

/** Stats conhecidos pelo EE2 em inglês, por texto de referência (`ref`). */
export function readKnownStats(): Map<string, { fromAreaMods: boolean }> {
  const lines = readPublicFile("data/en/stats.ndjson").split("\n");
  return new Map(
    lines
      .filter((line) => line.trim())
      .map(
        (line) => JSON.parse(line) as { ref: string; fromAreaMods?: boolean },
      )
      .map((stat) => [stat.ref, { fromAreaMods: stat.fromAreaMods === true }]),
  );
}
