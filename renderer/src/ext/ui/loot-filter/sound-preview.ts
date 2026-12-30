/**
 * Prévia dos sons de alerta do filtro. Com os sons próprios ligados, toca o
 * mesmo arquivo que o jogo vai tocar; desligados, os sons são do jogo (não vêm
 * com o app) e cada número toca um carrilhão sintetizado, só para distinguir um
 * do outro.
 */
import { loadSound, SOUNDS_URL } from "../../adapters/ext-data/load-sound";
import { shallowRef } from "vue";
import { customSoundFile } from "../../core/loot-filter/custom-sounds";
import { customSounds } from "./loot-filter-store";

/** O arquivo que está tocando e quanto já tocou, de 0 a 1. */
export const nowPlaying = shallowRef<{ file: string; progress: number }>();

let playing: HTMLAudioElement | undefined;

let ctx: AudioContext | undefined;

/**
 * Semitons acima de Lá 440 para as notas de cada som; mais notas = alerta mais
 * chamativo.
 */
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
    playFile(customSoundFile(id, type), level);
    return;
  }

  playSynth(id, level);
}

function playFile(file: string, level: number): void {
  playing?.pause();
  const audio = new Audio(`${SOUNDS_URL}/${file}`);
  playing = audio;
  audio.volume = level;
  /** Outro som começou, ou este acabou: a onda deste para. */
  const follow = () => {
    if (playing !== audio) {
      return;
    }

    if (audio.ended || audio.error) {
      nowPlaying.value = undefined;
      return;
    }

    nowPlaying.value = {
      file,
      progress: audio.duration ? audio.currentTime / audio.duration : 0,
    };
    requestAnimationFrame(follow);
  };
  audio
    .play()
    .then(follow)
    .catch((error: unknown) => {
      if (playing !== audio) {
        return;
      }

      nowPlaying.value = undefined;
      console.warn(`[ext] som ${audio.src} não tocou:`, error);
    });
}

const BARS = 40;
const peaks = new Map<string, Promise<number[]>>();

async function readPeaks(file: string): Promise<number[]> {
  const audio = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(
    await loadSound(file),
  );
  const data = audio.getChannelData(0);
  const size = Math.max(1, Math.floor(data.length / BARS));
  const bars = Array.from({ length: BARS }, (_, i) => {
    let top = 0;

    for (let index = i * size; index < (i + 1) * size; index++) {
      top = Math.max(top, Math.abs(data[index] ?? 0));
    }

    return top;
  });
  const loudest = Math.max(...bars) || 1;
  return bars.map((bar) => bar / loudest);
}

/** A forma de onda do som, em 40 barras de 0 a 1; lida uma vez por arquivo. */
export function soundPeaks(file: string): Promise<number[]> {
  const known = peaks.get(file);

  if (known) {
    return known;
  }

  const reading = readPeaks(file).catch(() => {
    peaks.delete(file);
    return [];
  });
  peaks.set(file, reading);
  return reading;
}

function playSynth(id: number, level: number): void {
  const notes = PATTERNS[id];

  if (!notes) {
    return;
  }

  ctx ??= new AudioContext();
  const audio = ctx;
  audio.resume().catch((error: unknown) => {
    console.warn("[ext] áudio do overlay não liberou:", error);
  });
  const peak = level * 0.5;
  const start = audio.currentTime + 0.02;
  notes.forEach((semitone, i) => {
    const index = start + i * 0.09;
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
      gain.gain.setValueAtTime(0, index);
      gain.gain.linearRampToValueAtTime(peak * level, index + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, index + 0.6);
      osc.connect(gain).connect(audio.destination);
      osc.start(index);
      osc.stop(index + 0.65);
    }
  });
}
