import type { useExtI18n } from "../i18n";
import { gameName } from "../game-names";
import { localize } from "../i18n";
import type {
  SightKind,
  SightRow,
  SightState,
} from "../../core/reference/area-sights";
import { rewardText } from "../reference/reward-text";

export interface SightChip {
  key: string;
  state: SightState;
  icon: string;
  name: string;
  /** "Mektul, o Mestre da Forja" vira "Mektul". */
  shortName: string;
  /** Vale o nome escrito mesmo onde falta espaço. */
  main: boolean;
  title: string;
}

const MAIN: ReadonlySet<SightKind> = new Set([
  "boss",
  "chest",
  "gift",
  "battle",
]);

export const sightIcon = (kind: SightKind) =>
  `${import.meta.env.BASE_URL}images/ext/sights/${kind}.webp`;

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
  const stateKey = state === "likely" && reward ? "likely_reward" : state;
  return {
    key,
    state,
    icon: sightIcon(kind),
    name,
    shortName: name.split(",")[0],
    main: MAIN.has(kind) || !!reward,
    title: [
      `${t(`area_card.kinds.${kind}`)}: ${name}`,
      gain ?? hint,
      t(`area_card.state.${stateKey}`),
    ]
      .filter(Boolean)
      .join("\n"),
  };
}
