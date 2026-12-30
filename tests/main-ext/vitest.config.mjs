// Também evita que o Vitest procure uma configuração nas pastas acima do projeto e ache a de outro.
import { fileURLToPath } from "node:url";

export default {
  resolve: {
    // O Electron de verdade não roda no Node dos testes.
    alias: {
      electron: fileURLToPath(new URL("./electron-stub.ts", import.meta.url)),
      // Módulo nativo do main, que o CI dos testes não instala.
      "electron-overlay-window": fileURLToPath(
        new URL("./overlay-window-stub.ts", import.meta.url),
      ),
    },
  },
};
