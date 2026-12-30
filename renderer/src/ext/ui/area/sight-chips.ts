import { shallowRef } from "vue";
import type { useExtI18n } from "../i18n";
import { gameName } from "../game-names";
import { localize } from "../i18n";
import {
  portraitSlug,
  type SightKind,
  type SightRow,
  type SightState,
} from "../../core/reference/area-sights";
import { rewardText } from "../reference/reward-text";

export interface SightChip {
  key: string;
  state: SightState;
  icon: string;
  /** O desenho do tipo, para quando o retrato ainda não existe. */
  fallback: string;
  /** Chefe ou raro: tem retrato, e o nome aparece se couber. */
  fight: boolean;
  name: string;
  /** "Mektul, o Mestre da Forja" vira "Mektul". */
  shortName: string;
  title: string;
  /** O mesmo da dica, em partes, para o cartão que abre com o mouse durante o jogo. */
  kind: string;
  /** A frase do jogo sobre ele: uma pista, não o lugar. */
  hint?: string;
  gain?: string;
  stateText: string;
}

/** Os lugares da área que estão na faixa agora. */
export const shownChips = shallowRef<SightChip[]>([]);

export const sightIcon = (kind: SightKind) =>
  `${import.meta.env.BASE_URL}images/ext/sights/${kind}.webp`;
const portrait = (name: string) =>
  `${import.meta.env.BASE_URL}images/ext/sights/heads/${portraitSlug(name)}.webp`;

/** Chefe novo no jogo, ainda sem retrato: fica o desenho do tipo. */
export function useFallback(event: Event, src: string): void {
  const img = event.target as HTMLImageElement;

  if (img.getAttribute("src") !== src) {
    img.src = src;
  }
}

/** Um lugar da área pronto para a tela, com a dica completa. */
export function sightChip(
  { key, kind, state, sight, reward }: SightRow,
  t: ReturnType<typeof useExtI18n>["t"],
  locale: string,
): SightChip {
  const name = sight ? gameName(sight.name) : (reward?.quest ?? "");
  const hint = sight?.hint && localize(sight.hint, locale);
  const gain =
    reward &&
    rewardText(reward.stats, reward.options, t("reference.campaign.now.or"))
      .text;
  const stateText = t(
    `area_card.state.${state === "likely" && reward ? "likely_reward" : state}`,
  );
  const kindText = t(`area_card.kinds.${kind}`);
  const fight = kind === "boss" || kind === "rare";
  return {
    key,
    state,
    icon: fight && sight ? portrait(sight.name.en) : sightIcon(kind),
    fallback: sightIcon(kind),
    fight,
    name,
    shortName: name.split(",")[0],
    title: [`${kindText}: ${name}`, gain ?? hint, stateText]
      .filter(Boolean)
      .join("\n"),
    kind: kindText,
    hint: hint || undefined,
    gain: gain || undefined,
    stateText,
  };
}
