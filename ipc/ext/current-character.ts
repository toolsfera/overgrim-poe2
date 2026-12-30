/**
 * Personagem que o jogador está usando agora, tirado do log do jogo (`Client.txt`).
 * O log só diz nome, classe e nível quando o personagem sobe de nível; a última
 * dessas linhas é o melhor palpite de quem está jogando.
 */
export const CURRENT_CHARACTER_ROUTE = "/ext-api/current-character";

export interface CurrentCharacter {
  name: string;
  /** Como o log escreve: classe base ou, depois de ascender, a ascendência. */
  className: string;
  level: number;
}

export type CurrentCharacterResponse =
  | { ok: true; enabled: false }
  | { ok: true; enabled: true; character: CurrentCharacter | null }
  | { ok: false; error: "log-not-found" | "read-failed" };

/**
 * Linha de subida de nível em cada idioma do cliente (as mesmas de
 * `renderer/public/data/<idioma>/client_strings.js`, `LOG_LEVEL_UP`).
 */
const LEVEL_UP: readonly RegExp[] = [
  /^(?<name>.*) \((?<cls>.*)\) is now level (?<level>\d+)$/,
  /^(?<name>.*) \((?<cls>.*)\) chegou ao nível (?<level>\d+)$/,
  /^(?<name>.*) \((?<cls>.*)\) es ahora nivel (?<level>\d+)$/,
  /^(?<name>.*) \((?<cls>.*)\) ist jetzt Stufe (?<level>\d+)$/,
  /^(?<name>.*) \((?<cls>.*)\) vient de passer au niveau (?<level>\d+).$/,
  /^(?<name>.*) \((?<cls>.*)\) достигает (?<level>\d+) уровня$/,
  /^(?<name>.*) \((?<cls>.*)\) ขึ้นเลเวล (?<level>\d+) แล้ว$/,
  /^(?<name>.*) \((?<cls>.*)\) 現在等級 (?<level>\d+)$/,
  /^(?<name>.*) \((?<cls>.*)\)は現在レベル(?<level>\d+)です$/,
  /^(?<name>.*) \((?<cls>.*)\)의 레벨이 (?<level>\d+)이\(가\) 되었습니다$/,
];

/** Separador entre o cabeçalho da linha (data, `[INFO Client …]`) e a mensagem. */
const MESSAGE_START = "] : ";
const LOAD_ZONE = /\] Generating level \d+ area "([^"]+)"/;
const SAFE_ZONE = /town|hideout/i;

/** A subida de nível escrita numa mensagem do sistema (já sem o "] : "), em qualquer idioma. */
export function levelUpOf(message: string): CurrentCharacter | null {
  for (const pattern of LEVEL_UP) {
    const groups = message.match(pattern)?.groups;

    // Mensagem de chat ("#Fulano: … is now level 5") não é subida de nível.
    if (!groups || /[:@#$%&]/.test(groups.name)) {
      continue;
    }

    return {
      name: groups.name,
      className: groups.cls,
      level: Number(groups.level),
    };
  }

  return null;
}

/**
 * Último personagem que subiu de nível no trecho do log, ou `null`.
 * Prefere subidas fora de cidades/esconderijos para não trocar de personagem quando
 * outro jogador sobe de nível na cidade.
 */
export function lastLevelUp(logText: string): CurrentCharacter | null {
  const lines = logText.split("\n");
  let zone = "";
  let lastAny: CurrentCharacter | null = null;
  let lastCombat: CurrentCharacter | null = null;

  for (const raw of lines) {
    const line = raw.trim();
    const area = LOAD_ZONE.exec(line);

    if (area) {
      zone = area[1];
      continue;
    }

    const start = line.indexOf(MESSAGE_START);

    if (start < 0) {
      continue;
    }

    const found = levelUpOf(line.slice(start + MESSAGE_START.length));

    if (!found) {
      continue;
    }

    lastAny = found;

    if (!zone || !SAFE_ZONE.test(zone)) {
      lastCombat = found;
    }
  }

  return lastCombat ?? lastAny;
}
