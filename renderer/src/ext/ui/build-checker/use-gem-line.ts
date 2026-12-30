import { changes, isWeakGain } from "../../core/build-checker/impact";
import { useExtI18n } from "../i18n";
import { useGainText } from "./impact-text";
import type { useGemPlan } from "./use-gem-plan";
import type { SwapGain } from "./use-swap-gains";

export type GemCard = ReturnType<typeof useGemPlan>["todo"]["value"][number];
export type GemStepView = GemCard["steps"][number];

/** O que a troca rende, pronto para mostrar. */
export interface GemGainText {
  text: string;
  way: "up" | "down";
  hint: string;
}

interface GemFace {
  name: string;
  icon?: string;
}

/** Uma troca de gema numa linha: quem entra, no lugar de quem, e o que muda. */
export interface GemLine {
  name: string;
  icon?: string;
  /** "No lugar de Excesso I", "Ponha no encaixe livre", "Precisa de 4 encaixes". */
  why: string;
  /** Quem sai e quem entra. Sem um dos lados, o encaixe aparece vazio. */
  pair?: { take?: GemFace; put?: GemFace };
  gain?: GemGainText;
  /** Sem ganho para mostrar, para que a gema serve. */
  role?: string;
  roleHint?: string;
  flags: Array<{ label: string; hint?: string }>;
  /** A gema sai e nada entra: a linha recua. */
  leaving?: boolean;
}

type Gain = Pick<SwapGain, "damage" | "life"> & Partial<SwapGain>;

/** Os textos de uma troca de gema, iguais no Verificador, na lista fixa, no Modo Corte e no Ctrl+D. */
export function useGemLine() {
  const { t } = useExtI18n();
  const gainText = useGainText();

  /** O dano ou, quando ele não muda, a vida efetiva. Sem mudança, não há o que dizer. */
  function gainOf(gain?: Gain): GemGainText | undefined {
    if (!gain) {
      return undefined;
    }

    const isLife = !changes(gain.damage) && changes(gain.life);
    const value = isLife ? gain.life : gain.damage;

    if (!changes(value)) {
      return undefined;
    }

    const measured = gain.own !== undefined && gain.share !== undefined;
    const hints = [
      t("item_impact.source"),
      !isLife && measured
        ? t(`build_checker.gems.gain.${gain.own ? "own" : "main"}_hint`)
        : "",
      !isLife && measured && isWeakGain(gain as SwapGain)
        ? t("build_checker.gems.gain.weak_hint", {
            share: gainText(gain.share!),
          })
        : "",
      value < 0 ? t("build_checker.gems.gain.down_hint") : "",
    ];
    return {
      text: `${gainText(value)} ${t(`build_checker.gems.gain.${isLife ? "life" : "damage"}`)}`,
      way: value > 0 ? "up" : "down",
      hint: hints.filter(Boolean).join("\n"),
    };
  }

  /** "Utilidade" é o que sobra quando nada descreve a gema: só vale dizer se o PoB mediu zero. */
  function roleOf(role?: string, gain?: Gain) {
    if (!role || (role === "utility" && !gain)) {
      return {};
    }

    return {
      role: t(`build_checker.gems.role.${role}`),
      roleHint: gain ? t("build_checker.gems.gain.same_hint") : undefined,
    };
  }

  function flagsOf(step: Pick<GemStepView, "incompatibleGuide" | "attrAlert">) {
    const flags: GemLine["flags"] = [];

    if (step.incompatibleGuide) {
      flags.push({
        label: t("build_checker.gems.guide_incompatible_badge"),
        hint: t(
          step.incompatibleGuide === "undamageable_minions"
            ? "build_checker.gems.guide_incompatible_undamageable"
            : "build_checker.gems.guide_incompatible_generic",
        ),
      });
    }

    if (step.attrAlert) {
      flags.push({
        label: t("build_checker.gems.attr_full", {
          attr: t(`build_checker.gems.attr_short.${step.attrAlert}`),
        }),
      });
    }

    return flags;
  }

  function whyOf(step: GemStepView): string {
    if (step.socket) {
      return t("build_checker.gems.open_socket", [
        step.socket.number,
        step.socket.name,
      ]);
    }

    if (!step.take) {
      return t("build_checker.gems.put_free");
    }

    if (!step.put) {
      return t(
        `build_checker.gems.take_out.${step.useless ? "useless" : "unused"}`,
      );
    }

    return t(
      `build_checker.gems.guide.${step.kind === "upgrade" ? "upgrade" : "swap"}`,
      [step.take.name],
    );
  }

  function lineOf(step: GemStepView): GemLine {
    const gem = step.put ?? step.take!;
    return {
      name: gem.name,
      icon: gem.icon,
      why: whyOf(step),
      pair: { take: step.take ?? step.socket, put: step.put },
      gain: gainOf(step.gain),
      ...roleOf(step.role, step.gain),
      flags: flagsOf(step),
      leaving: !step.put,
    };
  }

  /** Tudo que pede cuidado na linha, num texto só: vai na dica do ícone de alerta. */
  const alertOf = ({ gain, flags }: Pick<GemLine, "gain" | "flags">) =>
    [
      gain?.way === "down"
        ? [gain.text, t("build_checker.gems.gain.down_hint")].join("\n")
        : "",
      ...flags.map(({ label, hint }) =>
        [label, hint].filter(Boolean).join("\n"),
      ),
    ]
      .filter(Boolean)
      .join("\n\n");

  const shortLevel = (tier?: number) =>
    tier ? t("build_checker.gems.short_level", [tier]) : "";

  return { gainOf, roleOf, lineOf, alertOf, shortLevel };
}
