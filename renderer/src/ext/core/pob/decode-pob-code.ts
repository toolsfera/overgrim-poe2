import { err, ok, type Result } from "neverthrow";

/**
 * Um código de build do PoB é o XML comprimido com zlib e codificado em base64
 * no alfabeto de URL (`-` e `_`). Usa o DecompressionStream da plataforma
 * (Electron e Node), sem dependência nova.
 */
export async function decodePobCode(
  code: string,
): Promise<Result<string, string>> {
  const clean = code
    .trim()
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .replace(/\s+/g, "");

  if (!/^[A-Za-z0-9+/]+=*$/.test(clean)) {
    return err("not a build code");
  }

  let bytes: Uint8Array;

  try {
    const binary = atob(clean.padEnd(Math.ceil(clean.length / 4) * 4, "="));
    bytes = Uint8Array.from(binary, (text) => text.charCodeAt(0));
  } catch {
    return err("not a build code");
  }

  try {
    const stream = new Blob([bytes])
      .stream()
      .pipeThrough(new DecompressionStream("deflate"));
    return ok(await new Response(stream).text());
  } catch {
    return err("could not decompress the build code");
  }
}
