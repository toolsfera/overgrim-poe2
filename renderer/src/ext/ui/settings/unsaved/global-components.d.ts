/** [ext] Tipos do <unsaved-dot>, registrado globalmente em src/main.ts. */
import type UnsavedDot from "./UnsavedDot.vue";

declare module "@vue/runtime-core" {
  interface GlobalComponents {
    UnsavedDot: typeof UnsavedDot;
  }
}

export {};
