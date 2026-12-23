import { ref, type Ref } from "vue";
import type { Result } from "neverthrow";
import { gameName } from "../game-names";
import { localize, useExtI18n } from "../i18n";
import type { LocalizedText } from "../../core/waystone/types";

/** Um arquivo de dados do app na tela: o conteúdo ou o erro de leitura. */
export function useLoaded<T>(load: () => Promise<Result<T, string>>): {
  data: Ref<T | null>;
  error: Ref<string>;
} {
  const data = ref(null) as Ref<T | null>;
  const error = ref("");
  load()
    .then((result) =>
      result.match(
        (value) => (data.value = value),
        (e) => (error.value = e),
      ),
    )
    .catch((e: unknown) => (error.value = String(e)));
  return { data, error };
}

/** `say` explica, no idioma do addon; `name` é como o jogo escreve, com o inglês ao lado para achar em guia e mercado. */
export function useNames() {
  const { locale } = useExtI18n();
  const say = (text: LocalizedText) => localize(text, locale.value);
  const english = (text: LocalizedText) =>
    gameName(text) === text.en ? "" : text.en;
  return { say, name: gameName, english };
}

export const endgameArt = (slug: string) =>
  `${import.meta.env.BASE_URL}images/ext/endgame/${slug}.webp`;
