/** Sons do filtro de loot que vão com o app. */
export const SOUNDS_URL = "/ext-data/loot-filter/sounds";

/** Os bytes de um som, para desenhar a onda dele. */
export async function loadSound(file: string): Promise<ArrayBuffer> {
  const response = await fetch(`${SOUNDS_URL}/${file}`);
  return await response.arrayBuffer();
}
