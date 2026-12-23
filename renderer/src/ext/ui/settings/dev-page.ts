import { defineAsyncComponent, type Component } from "vue";

/**
 * A aba Desenvolvedor, só com o servidor de desenvolvimento. No build a condição é falsa e o código
 * dela não entra; se entrar, o build falha (`noDevInBuildPlugin`). O nome não passa pela tradução,
 * que vai no app instalado.
 */
export const devPages: Component[] = import.meta.env.DEV
  ? [
      Object.assign(
        defineAsyncComponent(
          () => import("@/ext/dev/devtools/SettingsDev.vue"),
        ),
        { name: "Desenvolvedor" },
      ),
    ]
  : [];
