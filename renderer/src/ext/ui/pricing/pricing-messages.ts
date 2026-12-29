import { computed } from "vue";
import { useExtI18n } from "../i18n";

export const PRICING_MESSAGES = {
  pt: {
    runes_button: "Runas",
    catalysts_button: "Catalisadores",
    runes_hint: "Simular runas, Soul Cores ou catalisadores nesta peça",
    workshop_runes_title: "Runas e encaixes",
    rare_estimate_explain:
      "Nota rápida dos tiers e tags da peça, sem consultar o mercado. Clique em Buscar para ver anúncios reais.",
    combo: {
      "sceptre-minion-gem": "nível de gemas + lacaios",
      "sceptre-minion-pair": "dois mods de lacaios",
    } as Record<string, string>,
    endgame: {
      heading: "Acabamento e fim de build",
      locked_note: "Peça travada (corrompida, espelhada ou santificada).",
      quality: "Subir qualidade até 20% com moeda de qualidade",
      sockets: "Abrir e preencher os encaixes com runas ou Soul Cores úteis",
      catalysts:
        "Aplicar catalisadores (até 20%) no atributo principal do anel/amuleto",
      anoint:
        "Ungir o amuleto (Delirium / Emoções Destiladas) com notável da build",
      desecrate: "Considerar mod profanado (Abismo) se ainda faltar um ajuste",
      vaal_title: "Orbe Vaal (risco alto)",
      vaal_body:
        "Pode dar encaixe extra, implícito/encantamento ou melhorar tiers — mas trava a peça e pode piorar. Use Presságio da Corrupção se quiser evitar resultado neutro.",
    },
    tier: {
      best: "Melhor tier deste mod ({total} no total).",
      worst: "Tier {rank} de {total} — pior tier deste mod (T1 é o melhor).",
      mid: "Tier {rank} de {total} — {above} acima deste (T1 é o melhor).",
      one_above: "1 tier acima",
      many_above: "{n} tiers acima",
      cap: "Nível do item já permite o melhor tier (T{rank}).",
      reach:
        "Nível do item permite até T{rank} · Próximo tier (T{next}) pede ilvl {level}.",
      roll: "Roll: {pct}% da faixa",
    },
  },
  en: {
    runes_button: "Runes",
    catalysts_button: "Catalysts",
    runes_hint: "Simulate runes, Soul Cores, or catalysts on this item",
    workshop_runes_title: "Runes & sockets",
    rare_estimate_explain:
      "Quick offline score from mod tiers and tags — not a market lookup. Click Search to see real listings.",
    combo: {
      "sceptre-minion-gem": "gem levels + minion",
      "sceptre-minion-pair": "two minion mods",
    } as Record<string, string>,
    endgame: {
      heading: "Finishing & endgame",
      locked_note: "Item is locked (corrupted, mirrored, or sanctified).",
      quality: "Raise quality to 20% with quality currency",
      sockets: "Open and fill sockets with useful runes or Soul Cores",
      catalysts:
        "Apply catalysts (up to 20%) matching your main ring/amulet stat",
      anoint:
        "Anoint the amulet (Delirium / Distilled Emotions) with a build notable",
      desecrate:
        "Consider a desecrated mod (Abyss) if the item still lacks one",
      vaal_title: "Vaal Orb (high risk)",
      vaal_body:
        "Can add a socket, implicit/enchant, or boost tiers — but locks the item and can brick it. Pair with Omen of Corruption to avoid a no-effect outcome.",
    },
    tier: {
      best: "Best tier for this mod ({total} total).",
      worst: "Tier {rank} of {total} — lowest tier for this mod (T1 is best).",
      mid: "Tier {rank} of {total} — {above} (T1 is best).",
      one_above: "1 tier above",
      many_above: "{n} tiers above",
      cap: "Item level already allows the highest reachable tier (T{rank}).",
      reach:
        "Item level allows up to T{rank} · Next tier (T{next}) needs ilvl {level}.",
      roll: "Roll: {pct}% of range",
    },
  },
} as const;

export function usePricingMessages() {
  const { locale } = useExtI18n();
  return computed(() =>
    locale.value === "pt" ? PRICING_MESSAGES.pt : PRICING_MESSAGES.en,
  );
}

export function formatTierTooltipBody(
  row: {
    gradeText: string;
    rank?: number;
    total: number;
    status: "best" | "cap" | "reach" | "none";
    statusHint?: string;
    bestRankAtLevel?: number;
    nextLevel?: number;
    rollPct?: number;
    rollHint?: string;
  },
  locale: string,
): string {
  const msg = (locale === "pt" ? PRICING_MESSAGES.pt : PRICING_MESSAGES.en)
    .tier;
  const paragraphs: string[] = [];

  if (row.rank && row.total) {
    let rankText: string;
    if (row.rank === 1) {
      rankText = msg.best.replace("{total}", String(row.total));
    } else if (row.rank >= row.total) {
      rankText = msg.worst
        .replace("{rank}", String(row.rank))
        .replace("{total}", String(row.total));
    } else {
      const aboveCount = row.rank - 1;
      const above =
        aboveCount === 1
          ? msg.one_above
          : msg.many_above.replace("{n}", String(aboveCount));
      rankText = msg.mid
        .replace("{rank}", String(row.rank))
        .replace("{total}", String(row.total))
        .replace("{above}", above);
    }
    paragraphs.push(
      row.gradeText ? `${row.gradeText} · ${rankText}` : rankText,
    );
  } else if (row.gradeText) {
    paragraphs.push(row.gradeText);
  }

  if (
    row.status === "reach" &&
    row.bestRankAtLevel &&
    row.rank &&
    row.rank > 1
  ) {
    paragraphs.push(
      msg.reach
        .replace("{rank}", String(row.bestRankAtLevel))
        .replace("{next}", String(row.rank - 1))
        .replace("{level}", String(row.nextLevel ?? "?")),
    );
  } else if (row.status === "cap" && row.rank && row.rank > 1) {
    paragraphs.push(msg.cap.replace("{rank}", String(row.rank)));
  }

  if (row.rollPct !== undefined) {
    const line = msg.roll.replace("{pct}", String(row.rollPct));
    paragraphs.push(row.rollHint ? `${line} (${row.rollHint})` : line);
  }

  return paragraphs.join("\n\n");
}
