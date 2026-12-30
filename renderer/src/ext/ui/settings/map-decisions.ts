import type { IconName } from "../icons/icons";

/** O que se faz com um mod de mapa, na ordem das colunas. A letra é a que a configuração guarda. */
export const MAP_DECISIONS = [
  { id: "w", key: "warn", icon: "warning" },
  { id: "d", key: "deadly", icon: "boss" },
  { id: "g", key: "good", icon: "check" },
] as const satisfies ReadonlyArray<{ id: string; key: string; icon: IconName }>;
