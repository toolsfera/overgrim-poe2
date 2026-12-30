import type {
  BodyLine,
  FilterBlock,
  FilterMinimapIcon,
  FilterVisuals,
  Rgba,
} from "./types";

function readColor(args: string[]): Rgba | undefined {
  const [red, green, blue, alpha] = args.map(Number);

  if ([red, green, blue].some((channel) => !Number.isFinite(channel))) {
    return undefined;
  }

  return Number.isFinite(alpha)
    ? { r: red, g: green, b: blue, a: alpha }
    : { r: red, g: green, b: blue };
}

/** Lê o visual de linhas de bloco (as comentadas são ignoradas). */
export function readVisuals(lines: BodyLine[]): FilterVisuals {
  const out: FilterVisuals = {};

  for (const line of lines) {
    if (line.commented) {
      continue;
    }

    const [text, ...args] = line.text.trim().split(/\s+/);

    switch (text) {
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

function colorText(rgba: Rgba): string {
  return [
    rgba.r,
    rgba.g,
    rgba.b,
    ...(rgba.a === undefined ? [] : [rgba.a]),
  ].join(" ");
}

/** Escreve o texto (sem tab) de cada linha visual, na ordem do NeverSink. */
export function visualLineTexts(visuals: FilterVisuals): string[] {
  const out: string[] = [];

  if (visuals.fontSize !== undefined) {
    out.push(`SetFontSize ${visuals.fontSize}`);
  }

  if (visuals.textColor) {
    out.push(`SetTextColor ${colorText(visuals.textColor)}`);
  }

  if (visuals.borderColor) {
    out.push(`SetBorderColor ${colorText(visuals.borderColor)}`);
  }

  if (visuals.backgroundColor) {
    out.push(`SetBackgroundColor ${colorText(visuals.backgroundColor)}`);
  }

  if (visuals.sound) {
    out.push(`PlayAlertSound ${visuals.sound.id} ${visuals.sound.volume}`);
  }

  if (visuals.disableDropSound) {
    out.push("DisableDropSound");
  }

  if (visuals.effect) {
    out.push(
      `PlayEffect ${visuals.effect.color}${visuals.effect.temp ? " Temp" : ""}`,
    );
  }

  if (visuals.minimapIcon) {
    const i = visuals.minimapIcon;
    out.push(`MinimapIcon ${i.size} ${i.color} ${i.shape}`);
  }

  return out;
}

/** Valores entre aspas de uma linha de condição (`BaseType == "A" "B"`). */
export function quotedValues(text: string): string[] {
  return [...text.matchAll(/"([^"]*)"/g)].map((match) => match[1]);
}
