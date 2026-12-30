import pluginVue from "eslint-plugin-vue";
import {
  defineConfigWithVueTs,
  vueTsConfigs,
} from "@vue/eslint-config-typescript";
import { standard } from "@vue/eslint-config-standard-with-typescript";
import prettier from "eslint-config-prettier";

// https://github.com/vuejs/eslint-config-standard/pull/71
standard[standard.length - 1].files = ["**/*.ts", "**/*.vue"];

// [ext] Índice de laço, unidades, idiomas, siglas do domínio e nomes que vêm do Vue e do EE2 (`t`, `el`, `wm`).
const SHORT_NAMES = [
  ...["i", "_", "t", "el", "wm", "id", "to", "ok"],
  ...["pt", "en", "ms", "px", "fs", "ip", "ui", "db", "ai"],
];
// [ext]
const BLOCKS = ["function", "class", "if", "for", "while", "switch", "try"];

export default defineConfigWithVueTs(
  { ignores: ["src/*.d.ts"] },

  pluginVue.configs["flat/base"],
  vueTsConfigs.strict,
  standard,
  prettier,

  {
    files: ["src/main/**/*"],
    languageOptions: {
      globals: { node: true },
    },
  },

  {
    files: ["**/*.vue"],
    rules: {
      "import-x/first": "off",
      "import-x/no-duplicates": "off",
      "vue/dot-notation": "off",
      "vue/quote-props": "off",
    },
  },

  {
    rules: {
      "no-console": process.env.NODE_ENV === "production" ? "warn" : "off",
      "no-debugger": process.env.NODE_ENV === "production" ? "warn" : "off",
      "@stylistic/quote-props": ["error", "consistent-as-needed"],
      "no-labels": ["error", { allowLoop: true }],
      "@stylistic/multiline-ternary": "off",
      "@typescript-eslint/strict-boolean-expressions": "off",
      "@typescript-eslint/no-non-null-assertion": "off",
      "@typescript-eslint/explicit-function-return-type": "off",
      "@typescript-eslint/restrict-template-expressions": "off",
      "@typescript-eslint/prefer-nullish-coalescing": "off",
      "@typescript-eslint/prefer-optional-chain": "off",
      "@typescript-eslint/prefer-readonly": "off",
      "@typescript-eslint/no-floating-promises": "off",
      "@typescript-eslint/no-misused-promises": "off",
      "@typescript-eslint/prefer-reduce-type-parameter": "off",
      "@typescript-eslint/no-invalid-void-type": "off",
      "@typescript-eslint/consistent-indexed-object-style": "off",
      "func-call-spacing": "off",
      "object-shorthand": "off",

      // TODO: refactor IPC and enable
      "@typescript-eslint/consistent-type-assertions": "off",
    },
  },

  // [ext] Leitura do código do addon: chaves sempre, respiro entre blocos e saída cedo no lugar de `else`.
  {
    files: ["src/ext/**/*.{ts,vue}"],
    rules: {
      "id-length": [
        "error",
        { min: 3, properties: "never", exceptions: SHORT_NAMES },
      ],
      "curly": ["error", "all"],
      "no-else-return": ["error", { allowElseIf: false }],
      "no-lonely-if": "error",
      "max-depth": ["error", 4],
      "@stylistic/padding-line-between-statements": [
        "error",
        { blankLine: "always", prev: "*", next: BLOCKS },
        { blankLine: "always", prev: BLOCKS, next: "*" },
      ],
    },
  },
  {
    files: ["src/ext/**/*.test.ts"],
    rules: { "max-depth": "off" },
  },

  // [ext] As camadas do addon: ui → adapters → core (docs/dev/ARCHITECTURE.md, Regras de dependência).
  {
    files: ["src/ext/core/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "(^|/)(adapters|ui)/|^@/(?!ext/core/)|^(vue|electron)$",
              message:
                "O core é TypeScript puro: recebe dados e devolve dados. O que depende do EE2 vai em adapters.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/ext/adapters/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^(\\.\\./)+ui/|^@/ext/ui/",
              message: "adapters não conhece a tela.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/ext/ui/**/*.{ts,vue}"],
    ignores: ["**/*.test.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex: "^@/web/",
              message:
                "A interface fala com o EE2 pela fachada em adapters/ee2.",
            },
          ],
        },
      ],
      "no-restricted-globals": [
        "error",
        ...["fetch", "localStorage", "sessionStorage"].map((name) => ({
          name,
          message: "Rede e disco ficam em adapters.",
        })),
      ],
    },
  },
);
