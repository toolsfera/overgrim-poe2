const PERMANENT = new Set(["Standard", "Hardcore", "標準模式", "專家模式"]);
const OTHER_MODE = /^(HC|SSF|Hardcore|Solo Self-Found)\b|\b(SSF|Ruthless)\b/;

/**
 * A liga que vale para quem ainda não escolheu: a temporária comum. Vai pelo nome, porque a ordem
 * da lista da GGG muda; entre ligas, sem nenhuma temporária, fica a Standard.
 */
export function currentLeague(ids: readonly string[]): string | undefined {
  return (
    ids.find((id) => !PERMANENT.has(id) && !OTHER_MODE.test(id)) ??
    ids.find((id) => id === "Standard") ??
    ids[0]
  );
}
