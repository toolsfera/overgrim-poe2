import { ref } from "vue";
import type {
  UniqueModLine as ModLineData,
  UniqueMods,
} from "../../core/uniques/unique-mods";
import { loadUniqueMods } from "../../adapters/ext-data/load-crafting-data";
import { tierModText } from "../../adapters/ee2-data/crafting-text";
import type { UniqueModLineView } from "./UniqueModLine.vue";

/** Busca sem acento e sem caixa: "eter" acha "Éter". */
export function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** Os mods de cada único, prontos para a ficha e para a busca. */
export function useUniqueMods() {
  // Mods de cada único (PoB); sem o arquivo, o ranking segue sem eles.
  const uniqueMods = ref<Map<string, UniqueMods>>(new Map());
  loadUniqueMods()
    .then((r) => r.map((m) => (uniqueMods.value = m)))
    .catch(() => undefined);
  const modView = (l: ModLineData): UniqueModLineView => ({
    ...tierModText(l.text),
    variant: l.variant,
  });
  const modsCache = new Map<string, ReturnType<typeof viewMods>>();
  function viewMods(u: UniqueMods) {
    const implicits = u.implicits.map(modView);
    // Linhas que só valem numa das escolhas do item vão para um bloco à parte.
    const mods = u.mods.filter((l) => !l.variant).map(modView);
    const variants = u.mods
      .filter((l) => l.variant)
      .map((l) => {
        const view = modView(l);
        // "Legacy of Ruby (Legacy of Ruby)": o nome da variante repete a linha.
        return l.variant === l.text ? { ...view, variant: null } : view;
      });
    const all = [...u.implicits, ...u.mods].map((l) => l.text);
    return {
      implicits,
      mods,
      variants,
      league: u.league,
      source: u.source,
      haystack: fold(
        [
          ...all,
          ...implicits.map((l) => l.text),
          ...mods.map((l) => l.text),
        ].join("\n"),
      ),
    };
  }
  function modsOf(name: string) {
    const u = uniqueMods.value.get(name);
    if (!u) return undefined;
    let view = modsCache.get(name);
    if (!view) {
      view = viewMods(u);
      modsCache.set(name, view);
    }
    return view;
  }

  return { uniqueMods, modsOf };
}
