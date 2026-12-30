import { describe, expect, it } from "vitest";
import {
  filesOf,
  readCaptures,
  staleCaptures,
  visiblePart,
} from "./captures.mjs";

describe("capturas do site", () => {
  it("todo caminho que desenha uma imagem existe", () => {
    const { shared, images } = readCaptures();

    for (const { sources } of Object.values(images)) {
      expect(filesOf([...shared, ...sources]).length).toBeGreaterThan(0);
    }

    expect(() => filesOf(["src/ext/ui/nao-existe"])).toThrow("não existe");
  });
  it("acusa a imagem cuja impressão não bate", () => {
    const { shared, images } = readCaptures();
    const old = { ...images.mods, print: "0" };
    expect(staleCaptures({ shared, images: { mods: old } })).toEqual(["mods"]);
  });
  it("de um .vue só conta o que se vê", () => {
    const page = (script: string, tag: string) =>
      `<template><${tag} /></template>\n<script setup lang="ts">\n${script}\n</script>\n<style>a{}</style>`;
    const seen = (script: string, tag: string) =>
      visiblePart("A.vue", page(script, tag));
    expect(seen("let a", "b")).toBe(seen("let c", "b"));
    expect(seen("let a", "b")).not.toBe(seen("let a", "i"));
    expect(visiblePart("a.css", "a\r\n")).toBe("a\n");
  });
});
