import { computed } from "vue";
import { expMultiplier } from "../../core/reference/campaign-progress";
import { goodXpAreas, xpAdvice } from "../../core/reference/xp-range";
import type { Resting } from "../../core/reference/areas";
import { formatNumber, useExtI18n } from "../i18n";

export interface XpProps {
  level: number;
  /** O nível veio do log ou do jogador; sem isso ele é só o padrão (1). */
  known: boolean;
  /** 0 enquanto o log não disse em que área o personagem está. */
  area: number;
  /** Na cidade ou no refúgio não há monstros: o ganho da última área não vale ali. */
  resting?: Resting;
  /** Overlay aberto: dá para mexer com o mouse. */
  editable?: boolean;
}

/** Quanto a área rende de XP, em textos e cor; o painel e a linha fina mostram o mesmo. */
export function useXpView(props: XpProps) {
  const { t, locale } = useExtI18n();
  const ready = computed(() => props.known && props.area > 0 && !props.resting);
  const exp = computed(() => expMultiplier(props.level, props.area));
  const expText = computed(() => {
    const value = exp.value;
    // Perto de 100 sem chegar lá não vira "100%": ainda há penalidade.
    const shown = value < 100 && value > 99 ? 99 : value;
    return `${shown < 10 ? formatNumber(shown, locale.value) : Math.round(shown)}%`;
  });
  /** Quanto da experiência se perde, em %; 0 quando a área rende tudo. */
  const lost = computed(() =>
    exp.value >= 100 ? 0 : Math.max(1, Math.round(100 - exp.value)),
  );
  /** O que o número quer dizer, com os níveis da pessoa. */
  const explain = computed(() =>
    lost.value
      ? t("xp.explain_lost", {
          lost: lost.value,
          level: props.level,
          area: props.area,
        })
      : t("xp.explain_full"),
  );
  const advice = computed(() => xpAdvice(props.level, props.area));
  const rangeText = computed(() => {
    const { low, high } = goodXpAreas(props.level);
    return t("xp.range", [low, high]);
  });
  const tone = computed(() => {
    if (!ready.value) {
      return undefined;
    }

    if (advice.value === "good") {
      return "good";
    }

    return exp.value >= 50 ? "warn" : "bad";
  });
  const headline = computed(() => {
    if (!props.known) {
      return t("xp.need_level");
    }

    if (props.resting) {
      return t(`xp.resting.${props.resting}`);
    }

    if (!props.area) {
      return t("xp.need_area");
    }

    return t(`xp.advice.${advice.value}`);
  });
  return { ready, expText, explain, rangeText, tone, headline };
}
