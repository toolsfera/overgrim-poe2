// @ts-check
/** A parte da situação que a tela também usa: sem nada do Node. */

/**
 * @typedef {"urgent" | "attention" | "info"} Level
 * @typedef {{ id: string; level: Level; title: string; text: string; ask?: string }} Notice
 *   `ask` é o pedido pronto para colar numa IA.
 * @typedef {"current" | "behind" | "unknown"} VersionState
 * @typedef {{ id: string; label: string; ours: string | null; latest: string | null; state: VersionState; note?: string }} Version
 * @typedef {{ id: string; title: string; stage: "doing" | "backlog" }} Spec
 * @typedef {{ branch: string; unpushed: number | null; uncommitted: number }} Git
 * @typedef {{ updatedAt: string; pending: boolean; text: string }} Report
 * @typedef {{
 *   schema: number; collectedAt: string; checkedAt: string;
 *   versions: Version[]; notices: Notice[]; specs: Spec[];
 *   local?: { notices: Notice[]; git: Git; report: Report | null };
 * }} Status
 */

const ORDER = /** @type {Level[]} */ (["urgent", "attention", "info"]);

/** Do mais ao menos urgente; empate fica na ordem em que veio. */
export const byUrgency = (/** @type {Notice[]} */ notices) =>
  [...notices].sort((a, b) => ORDER.indexOf(a.level) - ORDER.indexOf(b.level));
