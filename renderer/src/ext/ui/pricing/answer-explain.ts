import type { ItemComparison } from "../../core/build-checker/item-compare";
import type { SwapLevel } from "../../core/crafting/item-answer";

export interface AnswerExplainRow {
  key: string;
  rank?: number;
  label: string;
  hasCurrent: boolean;
  hasCandidate: boolean;
  current: string;
  candidate: string;
  weight?: number;
  contribution?: number;
}

export interface AnswerExplainInput {
  worn?: boolean;
  wornBy?: "slot" | "mods";
  slotLabel?: string;
  equippedLabel?: string;
  swap?: SwapLevel;
  comparison?: ItemComparison;
  rows?: readonly AnswerExplainRow[];
  fromGuide?: boolean;
  potentialBeats?: boolean;
  fitUseful?: number;
  fitTotal?: number;
  guideName?: string;
}

export interface AnswerExplain {
  title: string;
  body: string;
}

const COPY = {
  pt: {
    wornTitle: "Como foi identificado",
    wornBySlot: (slot: string) =>
      `Detectada como peça já equipada em ${slot || "este lugar"} pela posição do cursor.`,
    wornByMods: (slot: string) =>
      `≥80% dos mods batem com a peça equipada no PoB em ${slot || "este lugar"}.`,
    wornPriorities: (list: string, hits: number, total: number) =>
      `Prioridades do guia presentes: ${list} — ${hits} de ${total}.`,
    wornNoPriorities:
      "Esta peça ainda não cobre as prioridades listadas pelo guia para este lugar.",
    wornRule: (pct: number) =>
      `Ao comparar uma peça nova com esta, cada prioridade pesa pela posição (#1 vale peso N, #2 vale N-1...). Uma peça só é indicada para equipar quando supera a atual em mais de ${pct}% do peso comparado (dentro de ±${pct}% é empate técnico).`,
    compareTitle: "Cálculo da decisão",
    emptyBody: (slot: string) =>
      `O lugar ${slot || "desta peça"} está vazio no PoB — qualquer peça útil melhora a build.`,
    compareIntro: (equipped: string, source: string, pct: number) =>
      `Comparação contra ${equipped || "a peça equipada"} usando ${source} (#1 pesa mais; margem de empate ±${pct}%).`,
    sourceGuide: "as prioridades do guia",
    sourceDefault: "defesa básica",
    statLine: (
      prefix: string,
      label: string,
      weight: string,
      candidate: string,
      current: string,
      contrib: string,
    ) =>
      `• ${prefix}${label} (peso ${weight}): ${candidate} vs ${current} → ${contrib}`,
    summary: (
      score: string,
      maxWeight: string,
      pct: string,
      marginPct: number,
      verdict: string,
    ) =>
      `Saldo: ${score} de ${maxWeight} (${pct}%) · precisa > +${marginPct}% para trocar, < -${marginPct}% para manter → ${verdict}.`,
    verdictBetter: "vale equipar",
    verdictEven: "empate técnico",
    verdictWorse: "manter a peça atual",
    potentialBeats:
      "Com afixos livres em tier médio, esta peça ainda pode superar a atual.",
    fitTitle: "Como foi avaliado",
    fitBody: (useful: number, total: number, guide: string) =>
      `${useful} de ${total} mods servem ${guide ? `ao guia "${guide}"` : "à build"}. Regra: ≥3 mods úteis ou ≥2 úteis com ≥50% = boa; 1+ = parcial; 0 = não serve.`,
  },
  en: {
    wornTitle: "How this was identified",
    wornBySlot: (slot: string) =>
      `Detected as your equipped piece in ${slot || "this slot"} from cursor position.`,
    wornByMods: (slot: string) =>
      `≥80% of mods match the equipped item in PoB for ${slot || "this slot"}.`,
    wornPriorities: (list: string, hits: number, total: number) =>
      `Guide priorities covered: ${list} — ${hits} of ${total}.`,
    wornNoPriorities:
      "This item does not currently match any guide priorities listed for this slot.",
    wornRule: (pct: number) =>
      `When comparing a new item against this one, each priority is weighted by rank (#1 has weight N, #2 has N-1...). A new item is only recommended to equip if it beats the current one by more than ${pct}% of the compared weight (within ±${pct}% is a tie).`,
    compareTitle: "Decision calculation",
    emptyBody: (slot: string) =>
      `Your ${slot || "item"} slot is empty in PoB — any useful item upgrades the build.`,
    compareIntro: (equipped: string, source: string, pct: number) =>
      `Compared against ${equipped || "your equipped item"} using ${source} (#1 weighs more; tie margin ±${pct}%).`,
    sourceGuide: "guide priorities",
    sourceDefault: "basic defenses",
    statLine: (
      prefix: string,
      label: string,
      weight: string,
      candidate: string,
      current: string,
      contrib: string,
    ) =>
      `• ${prefix}${label} (weight ${weight}): ${candidate} vs ${current} → ${contrib}`,
    summary: (
      score: string,
      maxWeight: string,
      pct: string,
      marginPct: number,
      verdict: string,
    ) =>
      `Net: ${score} of ${maxWeight} (${pct}%) · needs > +${marginPct}% to equip, < -${marginPct}% to keep current → ${verdict}.`,
    verdictBetter: "worth equipping",
    verdictEven: "tie",
    verdictWorse: "keep current item",
    potentialBeats:
      "With open affixes rolling average tiers, this item can still beat your current one.",
    fitTitle: "How this was evaluated",
    fitBody: (useful: number, total: number, guide: string) =>
      `${useful} of ${total} mods fit ${guide ? `guide "${guide}"` : "your build"}. Rule: ≥3 useful mods or ≥2 useful at ≥50% = good; 1+ = partial; 0 = not a fit.`,
  },
} as const;

function fmt(value: number, locale: string, maxDecimals = 2): string {
  return value.toLocaleString(locale === "pt" ? "pt-BR" : "en-US", {
    maximumFractionDigits: maxDecimals,
  });
}

function fmtSigned(value: number, locale: string, maxDecimals = 2): string {
  const formatted = fmt(Math.abs(value), locale, maxDecimals);

  if (value > 0) {
    return `+${formatted}`;
  }

  if (value < 0) {
    return `-${formatted}`;
  }

  return "0";
}

export function formatAnswerExplain(
  input: AnswerExplainInput,
  locale: string,
): AnswerExplain | undefined {
  const msg = locale === "pt" ? COPY.pt : COPY.en;
  const rows = input.rows ?? [];
  const marginPct = Math.round((input.comparison?.evenMargin ?? 0.15) * 100);

  if (input.worn) {
    const paragraphs: string[] = [
      input.wornBy === "slot"
        ? msg.wornBySlot(input.slotLabel ?? "")
        : msg.wornByMods(input.slotLabel ?? ""),
    ];

    if (rows.length) {
      const covered = rows.filter((row) => row.hasCandidate);

      if (covered.length) {
        const list = covered
          .map(
            (row) =>
              `${row.rank ? `#${row.rank} ` : ""}${row.label} (${row.candidate})`,
          )
          .join(", ");
        paragraphs.push(msg.wornPriorities(list, covered.length, rows.length));
      } else {
        paragraphs.push(msg.wornNoPriorities);
      }
    }

    paragraphs.push(msg.wornRule(marginPct));
    return { title: msg.wornTitle, body: paragraphs.join("\n\n") };
  }

  if (input.swap === "empty") {
    return {
      title: msg.compareTitle,
      body: msg.emptyBody(input.slotLabel ?? ""),
    };
  }

  if (input.swap && input.comparison) {
    const comp = input.comparison;
    const paragraphs: string[] = [
      msg.compareIntro(
        input.equippedLabel ?? input.slotLabel ?? "",
        input.fromGuide ? msg.sourceGuide : msg.sourceDefault,
        marginPct,
      ),
    ];

    const statLines: string[] = [];
    rows.forEach((row) => {
      if (!row.hasCurrent && !row.hasCandidate) {
        return;
      }

      const compRow = comp.rows.find(
        (compareRow) => compareRow.priority.template === row.key,
      );
      const weight = row.weight ?? compRow?.weight ?? 1;
      const contrib = row.contribution ?? compRow?.contribution ?? 0;
      statLines.push(
        msg.statLine(
          row.rank ? `#${row.rank} ` : "",
          row.label,
          fmt(weight, locale, 1),
          row.candidate,
          row.current,
          fmtSigned(contrib, locale, 2),
        ),
      );
    });

    if (statLines.length) {
      paragraphs.push(statLines.join("\n"));
    }

    const pct =
      comp.maxWeight > 0 ? Math.round((comp.score / comp.maxWeight) * 100) : 0;
    const verdict =
      comp.verdict === "better"
        ? msg.verdictBetter
        : comp.verdict === "worse"
          ? msg.verdictWorse
          : msg.verdictEven;
    paragraphs.push(
      msg.summary(
        fmtSigned(comp.score, locale, 2),
        fmt(comp.maxWeight, locale, 1),
        `${pct > 0 ? "+" : ""}${pct}`,
        marginPct,
        verdict,
      ),
    );

    if (input.potentialBeats) {
      paragraphs.push(msg.potentialBeats);
    }

    return { title: msg.compareTitle, body: paragraphs.join("\n\n") };
  }

  if (
    input.fitUseful !== undefined &&
    input.fitTotal !== undefined &&
    input.fitTotal > 0
  ) {
    return {
      title: msg.fitTitle,
      body: msg.fitBody(input.fitUseful, input.fitTotal, input.guideName ?? ""),
    };
  }

  return undefined;
}
