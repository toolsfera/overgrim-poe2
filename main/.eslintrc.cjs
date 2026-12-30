// [ext]
const SHORT_NAMES = [
  "i",
  "_",
  "id",
  "to",
  "ok",
  "pt",
  "en",
  "ms",
  "px",
  "fs",
  "ip",
  "os",
  "ui",
  "db",
  "ai",
];
const BLOCKS = ["function", "class", "if", "for", "while", "switch", "try"];

module.exports = {
  root: true,
  env: {
    node: true,
  },
  plugins: [
    "@typescript-eslint",
    // 'only-warn'
  ],
  extends: ["standard-with-typescript", "prettier"],
  rules: {
    "no-console": process.env.NODE_ENV === "production" ? "warn" : "off",
    "no-debugger": process.env.NODE_ENV === "production" ? "warn" : "off",
    "quote-props": ["error", "consistent-as-needed"],
    "no-labels": ["error", { allowLoop: true }],
    "multiline-ternary": "off",
    "no-unused-vars": "off",
    "no-undef": "off",
    "@typescript-eslint/no-unused-vars": ["error"],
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
    "import/first": "off",
    "import/no-duplicates": "off",
    "func-call-spacing": "off",
    // TODO: refactor IPC and enable
    "@typescript-eslint/consistent-type-assertions": "off",
  },
  overrides: [
    {
      files: ["src/main/**/*"],
      env: {
        node: true,
      },
    },
    {
      files: ["*.ts"],
      parserOptions: {
        project: "./tsconfig.json",
      },
    },
    // [ext] As mesmas regras de leitura do renderer (renderer/eslint.config.mjs).
    {
      files: ["src/ext/**/*.ts"],
      rules: {
        "id-length": [
          "error",
          { min: 3, properties: "never", exceptions: SHORT_NAMES },
        ],
        "curly": ["error", "all"],
        "no-else-return": ["error", { allowElseIf: false }],
        "no-lonely-if": "error",
        "max-depth": ["error", 4],
        "padding-line-between-statements": [
          "error",
          { blankLine: "always", prev: "*", next: BLOCKS },
          { blankLine: "always", prev: BLOCKS, next: "*" },
        ],
      },
    },
  ],
  parserOptions: {
    parser: "@typescript-eslint/parser",
    extraFileExtensions: [".vue"],
  },
};
