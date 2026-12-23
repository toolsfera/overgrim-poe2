// Prévia dos sons de alerta do filtro. Com os sons próprios ligados, toca o mesmo
// arquivo que o jogo vai tocar; desligados, os sons são do jogo (não vêm com o app) e
// cada número toca um carrilhão sintetizado, só para distinguir um do outro.
import { customSoundFile } from "../../core/loot-filter/custom-sounds";
import { customSounds } from "./loot-filter-store";

/** Onde o app serve os sons próprios (pasta `public` do renderer). */
export const SOUNDS_URL = "/ext-data/loot-filter/sounds";

let playing: HTMLAudioElement | undefined;

let ctx: AudioContext | undefined;

// Semitons acima de Lá 440 para as notas de cada som; mais notas = alerta mais chamativo.
const PATTERNS: Record<number, number[]> = {
  1: [12, 19, 24],
  2: [7, 12, 16],
  3: [3, 10, 15],
  4: [0, 7],
  5: [5, 9, 12],
  6: [-2, 5, 10],
  7: [14, 19],
  8: [-5, 2],
  9: [10, 14, 17, 22],
  10: [-7, 0, 4],
  11: [16, 12],
  12: [9, 4, 0],
  13: [2, 9, 14, 21],
  14: [-3, 4],
  15: [19, 26],
  16: [-9, -2, 3],
};

/**
 * Toca a prévia do som `id` no volume do filtro (0–300). `type` é o `$type` do bloco:
 * no tier S (som 6) ele escolhe o som da categoria.
 */
export function playAlertPreview(
  id: number,
  volume = 100,
  type?: string | null,
): void {
  const level = Math.min(1, Math.max(0, volume / 300));
  if (customSounds.value) {
    playing?.pause();
    playing = new Audio(`${SOUNDS_URL}/${customSoundFile(id, type)}`);
    playing.volume = level;
    playing.play().catch((e: unknown) => {
      console.warn(`[ext] som ${playing?.src ?? ""} não tocou:`, e);
    });
    return;
  }
  playSynth(id, level);
}

function playSynth(id: number, level: number): void {
  const notes = PATTERNS[id];
  if (!notes) return;
  ctx ??= new AudioContext();
  const audio = ctx;
  audio.resume().catch((e: unknown) => {
    console.warn("[ext] áudio do overlay não liberou:", e);
  });
  const peak = level * 0.5;
  const start = audio.currentTime + 0.02;
  notes.forEach((semitone, i) => {
    const at = start + i * 0.09;
    const freq = 440 * 2 ** (semitone / 12);
    // Tom principal + um harmônico suave dão o timbre de sino.
    for (const [mult, level] of [
      [1, 1],
      [2.76, 0.25],
    ] as const) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = "sine";
      osc.frequency.value = freq * mult;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(peak * level, at + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.6);
      osc.connect(gain).connect(audio.destination);
      osc.start(at);
      osc.stop(at + 0.65);
    }
  });
}
