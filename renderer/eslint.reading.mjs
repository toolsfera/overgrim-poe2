/** Índice de laço, unidades, idiomas, siglas do domínio e nomes que vêm do Vue e do EE2 (`t`, `el`, `wm`). */
const SHORT_NAMES = [
  ...["i", "_", "t", "el", "wm", "id", "to", "ok"],
  ...["pt", "en", "ms", "px", "fs", "ip", "os", "ui", "db", "ai"],
];
const BLOCKS = ["function", "class", "if", "for", "while", "switch", "try"];

/** Leitura do código do addon: chaves sempre, respiro entre blocos e saída cedo no lugar de `else`. */
export const READING_RULES = {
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
};
