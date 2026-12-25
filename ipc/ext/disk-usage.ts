export const DISK_USAGE_ROUTE = "/ext-api/disk-usage";

/** Em bytes. Zero quando a pasta não existe, como a do programa no modo dev. */
export interface DiskUsage {
  program: number;
  /** O instalador que o atualizador guarda para baixar só a diferença da próxima versão. */
  updates: number;
  /** Configurações, progresso e o que mais a pessoa salvou. */
  saved: number;
  /** Cache do navegador do Electron, que se refaz sozinho. */
  cache: number;
}
