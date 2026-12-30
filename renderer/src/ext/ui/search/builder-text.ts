import {
  buildFromTerms,
  termFragment,
  type BuilderTerm,
} from "../../core/search/builder";
import { resolveStatText } from "../../adapters/ee2-data/stat-index";

/** O texto para o jogo dos termos do montador; termo com erro fica de fora. */
export const builderText = (terms: readonly BuilderTerm[]): string =>
  buildFromTerms(
    terms.flatMap((term) => {
      const result = termFragment(term, resolveStatText);
      return result.ok ? [{ role: term.role, fragment: result.fragment }] : [];
    }),
  );
