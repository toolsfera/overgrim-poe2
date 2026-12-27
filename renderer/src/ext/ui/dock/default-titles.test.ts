import fs from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { DEFAULT_SAVED_TITLES } from "./widget-icons";

/** Se o EE2 mudar o título que grava, o menu voltaria a mostrar texto no lugar do ícone. */
it.each([
  ["notepad", "notepad/WidgetNotepad.vue"],
  ["image-strip", "overlay/WidgetImageStrip.vue"],
])("o título padrão de %s é o que o widget grava ao nascer", (type, file) => {
  const source = fs.readFileSync(
    path.resolve(__dirname, "../../../web", file),
    "utf8",
  );
  expect(source).toMatch(
    new RegExp(`wmTitle(:| =) "${DEFAULT_SAVED_TITLES[type]}"`),
  );
});
