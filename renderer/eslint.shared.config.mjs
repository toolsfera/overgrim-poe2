import stylistic from "@stylistic/eslint-plugin";
import tseslint from "typescript-eslint";
import { READING_RULES } from "./eslint.reading.mjs";

/**
 * O que fica fora de renderer/ e main/. Rode na raiz do repositório:
 * renderer/node_modules/.bin/eslint -c renderer/eslint.shared.config.mjs ipc/ext tests/main-ext
 */
export default [
  {
    files: ["ipc/ext/**/*.ts", "tests/main-ext/**/*.ts"],
    languageOptions: { parser: tseslint.parser },
    plugins: {
      "@stylistic": stylistic,
      "@typescript-eslint": tseslint.plugin,
    },
    rules: {
      ...READING_RULES,
      "@typescript-eslint/no-unused-vars": "error",
    },
  },
  {
    files: ["tests/main-ext/**/*.ts"],
    rules: { "max-depth": "off" },
  },
];
