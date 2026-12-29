import type {
  BodyLine,
  FilterBlock,
  FilterMinimapIcon,
  FilterVisuals,
  Rgba,
} from "./types";

function readColor(args: string[]): Rgba | undefined {
  const [r, g, b, a] = args.map(Number);

  if ([r, g, b].some((n) => !Number.isFinite(n))) {
    return undefined;
  }

  return Number.isFinite(a) ? { r, g, b, a } : { r, g, b };
}

/** Lê o visual de linhas de bloco (as comentadas são ignoradas). */
export function readVisuals(lines: BodyLine[]): FilterVisuals {
  const out: FilterVisuals = {};

  for (const line of lines) {
    if (line.commented) {
      continue;
    }

    const [kw, ...args] = line.text.trim().split(/\s+/);

    switch (kw) {
      case "SetFontSize":
        out.fontSize = Number(args[0]);
        break;
      case "SetTextColor":
        out.textColor = readColor(args);
        break;
      case "SetBorderColor":
        out.borderColor = readColor(args);
        break;
      case "SetBackgroundColor":
        out.backgroundColor = readColor(args);
        break;
      case "PlayAlertSound":
      case "PlayAlertSoundPositional":
        out.sound = { id: Number(args[0]), volume: Number(args[1] ?? 300) };
        break;
      case "PlayEffect":
        out.effect = { color: args[0], temp: args[1] === "Temp" };
        break;
      case "MinimapIcon":
        out.minimapIcon = {
          size: Number(args[0]) as FilterMinimapIcon["size"],
          color: args[1],
          shape: args[2],
        };
        break;
      case "DisableDropSound":
        out.disableDropSound = true;
        break;
    }
  }

  return out;
}

export function blockVisuals(block: FilterBlock): FilterVisuals {
  return readVisuals(block.lines);
}

function colorText(c: Rgba): string {
  return [c.r, c.g, c.b, ...(c.a === undefined ? [] : [c.a])].join(" ");
}

/** Escreve o texto (sem tab) de cada linha visual, na ordem do NeverSink. */
export function visualLineTexts(v: FilterVisuals): string[] {
  const out: string[] = [];

  if (v.fontSize !== undefined) {
    out.push(`SetFontSize ${v.fontSize}`);
  }

  if (v.textColor) {
    out.push(`SetTextColor ${colorText(v.textColor)}`);
  }

  if (v.borderColor) {
    out.push(`SetBorderColor ${colorText(v.borderColor)}`);
  }

  if (v.backgroundColor) {
    out.push(`SetBackgroundColor ${colorText(v.backgroundColor)}`);
  }

  if (v.sound) {
    out.push(`PlayAlertSound ${v.sound.id} ${v.sound.volume}`);
  }

  if (v.disableDropSound) {
    out.push("DisableDropSound");
  }

  if (v.effect) {
    out.push(`PlayEffect ${v.effect.color}${v.effect.temp ? " Temp" : ""}`);
  }

  if (v.minimapIcon) {
    const i = v.minimapIcon;
    out.push(`MinimapIcon ${i.size} ${i.color} ${i.shape}`);
  }

  return out;
}

/** Valores entre aspas de uma linha de condição (`BaseType == "A" "B"`). */
export function quotedValues(text: string): string[] {
  return [...text.matchAll(/"([^"]*)"/g)].map((m) => m[1]);
}
