import { applyVisuals, mergeVisuals } from "./customize";
import type {
  BodyLine,
  FilterBlock,
  FilterDocument,
  FilterVisuals,
  HighlightPurpose,
  HighlightStyles,
  PersonalHighlight,
  PersonalHighlights,
  Rgba,
  VisualOverride,
} from "./types";
import { quotedValues } from "./visuals";

export const HIGHLIGHT_BORDERS: Record<HighlightPurpose, Rgba> = {
  build: { r: 103, g: 171, b: 143, a: 255 },
  craft: { r: 111, g: 158, b: 190, a: 255 },
  market: { r: 162, g: 138, b: 185, a: 255 },
};

const ALERT_ACTIONS = new Set([
  "Continue",
  "SetTextColor",
  "PlayAlertSound",
  "PlayAlertSoundPositional",
  "CustomAlertSound",
  "CustomAlertSoundOptional",
  "PlayEffect",
  "MinimapIcon",
]);

/** Apenas regras genéricas de equipamento com visual comum, no ponto original do filtro. */
function isOrdinaryEquipment(block: FilterBlock): boolean {
  const { type, tier } = block;
  const fallback =
    (type === "hidelayer" &&
      (tier === "normalmagicendgame" || tier === "final")) ||
    (type === "lowstrictnessshowlayer" &&
      (tier === "normalmagicendgameany" || tier === "anyfinal"));
  const ordinaryGear =
    /(?:^|\s)!gear_unstyled(?:\s|$)/.test(block.headerRest) &&
    (type === "endgame->normalcraft->any" ||
      type?.startsWith("leveling->normalmagic->") ||
      type === "leveling->firstlevelsnormal");
  return (
    !block.commented &&
    Boolean(fallback || ordinaryGear) &&
    !block.lines.some(
      (line) =>
        !line.commented &&
        (ALERT_ACTIONS.has(line.keyword) ||
          (line.keyword === "SetBorderColor" &&
            !/^SetBorderColor\s+\d+\s+\d+\s+\d+\s+0\s*$/.test(line.text))),
    )
  );
}

export function supportsPersonalHighlights(doc: FilterDocument): boolean {
  return doc.items.some(
    (item) => item.kind === "block" && isOrdinaryEquipment(item),
  );
}

function validEntry(entry: PersonalHighlight): boolean {
  return (
    !!entry.baseType?.trim() &&
    !/["\\\r\n\t]/.test(entry.baseType) &&
    !!entry.itemClass?.trim() &&
    !/["\\\r\n\t]/.test(entry.itemClass) &&
    Number.isInteger(entry.minItemLevel) &&
    entry.minItemLevel >= 1 &&
    entry.minItemLevel <= 100 &&
    Object.hasOwn(HIGHLIGHT_BORDERS, entry.purpose)
  );
}

function line(text: string): BodyLine {
  return { keyword: text.split(" ", 1)[0], commented: false, text };
}

function personalBlock(
  block: FilterBlock,
  entry: PersonalHighlight,
  index: number,
  listStyle?: VisualOverride,
): FilterBlock | null {
  const active = block.lines.filter((condition) => !condition.commented);
  const bases = active.filter((condition) => condition.keyword === "BaseType");
  const rarities = active.filter((condition) => condition.keyword === "Rarity");
  const classes = active.filter((condition) => condition.keyword === "Class");
  const flags = active.filter(
    (condition) =>
      condition.keyword === "Corrupted" || condition.keyword === "Mirrored",
  );

  if (
    bases.some(
      (condition) =>
        !/^BaseType\s+==\s/.test(condition.text) ||
        !quotedValues(condition.text).includes(entry.baseType),
    ) ||
    rarities.some(
      (condition) =>
        !/^Rarity\s+(?:==\s+)?Normal(?:\s+Magic)?\s*$/.test(condition.text),
    ) ||
    classes.some(
      (condition) =>
        !/^Class\s+==\s/.test(condition.text) ||
        !quotedValues(condition.text).includes(entry.itemClass),
    ) ||
    flags.some((condition) => !/\s+False\s*$/.test(condition.text))
  ) {
    return null;
  }

  const {
    r: result,
    g: group,
    b: right,
    a: left,
  } = HIGHLIGHT_BORDERS[entry.purpose];
  const replaces = new Set([
    "BaseType",
    "Class",
    "Rarity",
    "Corrupted",
    "Mirrored",
    "SetBorderColor",
  ]);
  const revealed = block.action !== "Show";

  if (revealed) {
    replaces.add("SetFontSize");
    replaces.add("SetBackgroundColor");
  }

  const lines = active.filter((condition) => !replaces.has(condition.keyword));
  // O maior mínimo deve valer quando a regra de origem já pede um ItemLevel mínimo.
  let minItemLevel = entry.minItemLevel;
  const preserved = lines.filter((condition) => {
    const match = /^ItemLevel\s+>=\s+(\d+)\s*$/.exec(condition.text);

    if (!match) {
      return true;
    }

    minItemLevel = Math.max(minItemLevel, Number(match[1]));
    return false;
  });
  const highlight: FilterBlock = {
    kind: "block",
    key: `ec-personal|${entry.purpose}|${block.key}|${index}`,
    section: block.section,
    action: "Show",
    commented: false,
    headerRest: ` # Overgrim: ${entry.purpose}`,
    lines: [
      line(`Class == "${entry.itemClass}"`),
      line(`BaseType == "${entry.baseType}"`),
      line("Rarity Normal"),
      line("Corrupted False"),
      line("Mirrored False"),
      line(`ItemLevel >= ${minItemLevel}`),
      ...preserved,
      line(`SetBorderColor ${result} ${group} ${right} ${left}`),
      ...(revealed
        ? [line("SetFontSize 28"), line("SetBackgroundColor 16 16 16 235")]
        : []),
    ],
  };
  return applyVisuals(highlight, { ...listStyle, ...entry.visuals });
}

/** O rótulo de uma base destacada, como a lista mostra. */
export function personalHighlightVisuals(
  entry: Pick<PersonalHighlight, "purpose" | "visuals">,
  listStyle?: VisualOverride,
): FilterVisuals {
  return mergeVisuals(
    { borderColor: HIGHLIGHT_BORDERS[entry.purpose], fontSize: 28 },
    { ...listStyle, ...entry.visuals },
  );
}

export function applyPersonalHighlights(
  doc: FilterDocument,
  settings?: PersonalHighlights,
  styles: HighlightStyles = {},
): FilterDocument {
  if (!settings?.enabled) {
    return doc;
  }

  const entries = settings.entries.filter(validEntry);

  if (!entries.length) {
    return doc;
  }

  return {
    ...doc,
    items: doc.items.flatMap((block): FilterDocument["items"] => {
      if (block.kind !== "block" || !isOrdinaryEquipment(block)) {
        return [block];
      }

      const highlights = entries.flatMap((entry, index) => {
        const highlight = personalBlock(
          block,
          entry,
          index,
          styles[entry.purpose],
        );
        return highlight ? [highlight] : [];
      });
      return [...highlights, block];
    }),
  };
}
