import { computed } from "vue";
import { useExtI18n } from "../i18n";

export const PRICING_MESSAGES = {
  pt: {
    runes_button: "Runas",
    catalysts_button: "Catalisadores",
    runes_hint: "Simular runas, Soul Cores ou catalisadores nesta peça",
    workshop_runes_title: "Runas e encaixes",
    search: {
      title: "Filtros da busca",
      scope_only: "Só escopo do item",
      mods_one: "1 mod",
      mods_many: "{n} mods",
      extras_one: "1 filtro",
      extras_many: "{n} filtros",
      toggle_scope_hint:
        "Ativo na busca · clique para alternar entre categoria e base exata",
      toggle_corrupt_hint:
        "Ativo na busca · clique para alternar corrompido / não corrompido",
      active_hint: "Ativo na busca · clique para desativar",
      inactive_hint: "Fora da busca · clique para ativar",
    },
    why: {
      res: "faltam {n}%",
      pool: "falta vida/ES",
      spirit: "faltam {n}",
      skill: "sobe 1 skill",
      skills_n: "sobe {n} skills",
      minions: "lacaios",
      skills: "dano",
      attribute: "requisitos",
      sells: "vende bem",
      base: "base do guia",
    },
    compare: {
      worn_prefix: "Sua peça equipada · {slot}: {name}",
      worn_slot_only: "Sua peça equipada · {slot}",
      guide_base_match: "Base do guia: {base} (mesma base)",
      guide_base_other: "Base recomendada pelo guia: {base}",
    },
    rare_calc: {
      title: "Como a estimativa foi calculada",
      intro:
        "Nota offline (sem consultar o mercado). Cada mod T1–T4 multiplica pontos do tier ({tiers}) pelo peso da melhor tag para esta peça.",
      mod_line: "• {label}: T{tier} ({tp}) × {tag} ({tw}) = {pts} pts",
      default_tag: "padrão",
      zero_one: "• +1 mod em T5+ ou sem tier (0 pts)",
      zero_many: "• +{n} mods em T5+ ou sem tier (0 pts)",
      combos: "Combos (até T{maxTier}): {list}",
      open_affixes: "Afixos livres: +{pts} pts ({open} livres)",
      open_full: "Afixos livres: 0 ({max}/{max} ocupados)",
      open_locked: "Afixos livres: 0 (item travado)",
      total:
        "Total: {score} pts → {verdict} (Pouco valor < {check} · Vale consultar {check}–{promisingMax} · Promissor ≥ {promising}).",
    },
    tag_names: {
      "life": "vida",
      "energy shield": "escudo de energia",
      "defences": "defesas",
      "resistance": "resistência",
      "elemental": "elemental",
      "chaos": "caos",
      "speed": "velocidade",
      "critical": "crítico",
      "damage": "dano",
      "physical": "físico",
      "caster": "conjurador",
      "minion": "lacaio",
      "gem": "gemas",
      "attribute": "atributo",
      "mana": "mana",
    } as Record<string, string>,
    combo: {
      "life-res": "vida + duas resistências",
      "es-res": "escudo de energia + duas resistências",
      "boots-speed-life-res": "botas com velocidade, vida e resistência",
      "martial-phys-speed": "arma física + velocidade",
      "caster-gem-damage": "nível de gemas + conjurador",
      "double-crit": "duplo crítico",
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
        "Pode dar encaixe extra, implícito/encantamento ou melhorar tiers, mas trava a peça e pode piorar. Use Presságio da Corrupção se quiser evitar resultado neutro.",
    },
    tier: {
      best: "Melhor tier deste mod ({total} no total).",
      worst: "Tier {rank} de {total}: pior tier deste mod (T1 é o melhor).",
      mid: "Tier {rank} de {total}: {above} acima deste (T1 é o melhor).",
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
    search: {
      title: "Search filters",
      scope_only: "Item scope only",
      mods_one: "1 mod",
      mods_many: "{n} mods",
      extras_one: "1 filter",
      extras_many: "{n} filters",
      toggle_scope_hint:
        "Active in search · click to switch between category and exact base",
      toggle_corrupt_hint:
        "Active in search · click to toggle corrupted / uncorrupted",
      active_hint: "Active in search · click to turn off",
      inactive_hint: "Not in search · click to enable",
    },
    why: {
      res: "{n}% short",
      pool: "needs life/ES",
      spirit: "{n} short",
      skill: "1 skill up",
      skills_n: "{n} skills up",
      minions: "minions",
      skills: "damage",
      attribute: "requirements",
      sells: "sells well",
      base: "guide base",
    },
    compare: {
      worn_prefix: "Your equipped piece · {slot}: {name}",
      worn_slot_only: "Your equipped piece · {slot}",
      guide_base_match: "Guide base: {base} (matching base)",
      guide_base_other: "Guide recommended base: {base}",
    },
    rare_calc: {
      title: "How this estimate was calculated",
      intro:
        "Offline score (no market lookup). Each T1–T4 mod multiplies tier points ({tiers}) by the best tag weight for this slot.",
      mod_line: "• {label}: T{tier} ({tp}) × {tag} ({tw}) = {pts} pts",
      default_tag: "default",
      zero_one: "• +1 mod at T5+ or untiered (0 pts)",
      zero_many: "• +{n} mods at T5+ or untiered (0 pts)",
      combos: "Combos (up to T{maxTier}): {list}",
      open_affixes: "Open affixes: +{pts} pts ({open} open)",
      open_full: "Open affixes: 0 ({max}/{max} filled)",
      open_locked: "Open affixes: 0 (item locked)",
      total:
        "Total: {score} pts → {verdict} (Low < {check} · Worth checking {check}–{promisingMax} · Promising ≥ {promising}).",
    },
    tag_names: {
      "life": "life",
      "energy shield": "energy shield",
      "defences": "defences",
      "resistance": "resistance",
      "elemental": "elemental",
      "chaos": "chaos",
      "speed": "speed",
      "critical": "critical",
      "damage": "damage",
      "physical": "physical",
      "caster": "caster",
      "minion": "minion",
      "gem": "gem",
      "attribute": "attribute",
      "mana": "mana",
    } as Record<string, string>,
    combo: {
      "life-res": "life + two resistances",
      "es-res": "energy shield + two resistances",
      "boots-speed-life-res": "boots with speed, life & resistance",
      "martial-phys-speed": "physical weapon + speed",
      "caster-gem-damage": "gem levels + caster",
      "double-crit": "double critical",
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
        "Can add a socket, implicit/enchant, or boost tiers, but locks the item and can brick it. Pair with Omen of Corruption to avoid a no-effect outcome.",
    },
    tier: {
      best: "Best tier for this mod ({total} total).",
      worst: "Tier {rank} of {total}: lowest tier for this mod (T1 is best).",
      mid: "Tier {rank} of {total}: {above} (T1 is best).",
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

function fmtNum(value: number, locale: string): string {
  return value.toLocaleString(locale === "pt" ? "pt-BR" : "en-US", {
    maximumFractionDigits: 1,
  });
}

export function formatRareEstimateTooltip(
  estimate: {
    score: number;
    reasons: Array<{
      label: string;
      points: number;
      tier?: number;
      tierPoints: number;
      tag?: string;
      tagWeight: number;
    }>;
    comboDetails: Array<{ id: string; bonus: number }>;
    craftScore: number;
    zeroPointMods: number;
    openPrefixes: number;
    openSuffixes: number;
  },
  weights: {
    tierPoints: Record<string, number>;
    maxAffixesPerType: number;
    comboMaxTier: number;
    verdict: { checkAt: number; promisingAt: number };
  },
  input: { canCraft: boolean },
  locale: string,
  comboLabel: (id: string) => string,
  verdictLabel: string,
): { title: string; body: string } {
  const lang = locale === "pt" ? PRICING_MESSAGES.pt : PRICING_MESSAGES.en;
  const rareCalc = lang.rare_calc;
  const count = (value: number) => fmtNum(value, locale);

  const tiersList = Object.entries(weights.tierPoints)
    .sort(([left], [right]) => Number(left) - Number(right))
    .map(([tier, pts]) => `T${tier}=${count(pts)}`)
    .join(", ");

  const paragraphs: string[] = [rareCalc.intro.replace("{tiers}", tiersList)];

  const modLines = estimate.reasons.map((reason) => {
    const tagText = reason.tag
      ? (lang.tag_names[reason.tag] ?? reason.tag)
      : rareCalc.default_tag;
    return rareCalc.mod_line
      .replace("{label}", reason.label)
      .replace("{tier}", String(reason.tier ?? "?"))
      .replace("{tp}", count(reason.tierPoints))
      .replace("{tag}", tagText)
      .replace("{tw}", count(reason.tagWeight))
      .replace("{pts}", count(reason.points));
  });

  if (estimate.zeroPointMods === 1) {
    modLines.push(rareCalc.zero_one);
  } else if (estimate.zeroPointMods > 1) {
    modLines.push(
      rareCalc.zero_many.replace("{n}", String(estimate.zeroPointMods)),
    );
  }

  if (modLines.length) {
    paragraphs.push(modLines.join("\n"));
  }

  const bonusLines: string[] = [];

  if (estimate.comboDetails.length) {
    const list = estimate.comboDetails
      .map((detail) => `${comboLabel(detail.id)} (+${count(detail.bonus)})`)
      .join(", ");
    bonusLines.push(
      rareCalc.combos
        .replace("{maxTier}", String(weights.comboMaxTier))
        .replace("{list}", list),
    );
  }

  const openCount = estimate.openPrefixes + estimate.openSuffixes;
  const maxTotal = weights.maxAffixesPerType * 2;

  if (!input.canCraft) {
    bonusLines.push(rareCalc.open_locked);
  } else if (openCount > 0) {
    bonusLines.push(
      rareCalc.open_affixes
        .replace("{pts}", count(estimate.craftScore))
        .replace("{open}", String(openCount)),
    );
  } else {
    bonusLines.push(rareCalc.open_full.replaceAll("{max}", String(maxTotal)));
  }

  if (bonusLines.length) {
    paragraphs.push(bonusLines.join("\n"));
  }

  const promisingMax =
    Math.round((weights.verdict.promisingAt - 0.1) * 10) / 10;
  paragraphs.push(
    rareCalc.total
      .replace("{score}", count(estimate.score))
      .replace("{verdict}", verdictLabel)
      .replaceAll("{check}", count(weights.verdict.checkAt))
      .replace("{promisingMax}", count(promisingMax))
      .replace("{promising}", count(weights.verdict.promisingAt)),
  );

  return { title: rareCalc.title, body: paragraphs.join("\n\n") };
}
