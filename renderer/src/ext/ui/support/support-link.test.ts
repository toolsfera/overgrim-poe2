import { expect, it } from "vitest";
import { readPublicFile } from "../../test-support/fixtures";
import { PIX_CODE } from "./support-link";

/** CRC-16/CCITT-FALSE, o dígito verificador do Pix (campo 63). */
function crc16(text: string): string {
  let crc = 0xffff;

  for (const char of text) {
    crc ^= char.charCodeAt(0) << 8;

    for (let bit = 0; bit < 8; bit++) {
      crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
    }
  }

  return crc.toString(16).toUpperCase().padStart(4, "0");
}

it("o código Pix está inteiro, com chave aleatória e sem valor fixo", () => {
  expect(crc16(PIX_CODE.slice(0, -4))).toBe(PIX_CODE.slice(-4));
  expect(PIX_CODE).toMatch(
    /PIX0136[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/,
  );
  expect(PIX_CODE).toMatch(/53039865802BR/);
});

it("o QR foi gerado a partir deste código", () => {
  expect(readPublicFile("images/ext/pix-qr.svg")).toContain(
    `<desc>${PIX_CODE}</desc>`,
  );
});
