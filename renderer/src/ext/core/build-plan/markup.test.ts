import { markupToPlainText, parseMarkup } from "./markup";

describe("parseMarkup", () => {
  it("texto sem marcação vira um único nó de texto", () => {
    expect(parseMarkup("Staunching Charm")).toEqual([
      { type: "text", text: "Staunching Charm" },
    ]);
  });

  it("reconhece negrito, itálico e cor", () => {
    expect(parseMarkup("a <b>{b} <i>{i} <rgb(27, 162, 155)>{Unearth}")).toEqual(
      [
        { type: "text", text: "a " },
        {
          type: "styled",
          style: { kind: "bold" },
          children: [{ type: "text", text: "b" }],
        },
        { type: "text", text: " " },
        {
          type: "styled",
          style: { kind: "italic" },
          children: [{ type: "text", text: "i" }],
        },
        { type: "text", text: " " },
        {
          type: "styled",
          style: { kind: "color", rgb: [27, 162, 155] },
          children: [{ type: "text", text: "Unearth" }],
        },
      ],
    );
  });

  it("aninha marcas e preserva marcas desconhecidas como 'other'", () => {
    expect(parseMarkup("<b>{<m>{Step}}")).toEqual([
      {
        type: "styled",
        style: { kind: "bold" },
        children: [
          {
            type: "styled",
            style: { kind: "other", tag: "m" },
            children: [{ type: "text", text: "Step" }],
          },
        ],
      },
    ]);
  });

  it("trata '<' que não abre marca como texto", () => {
    expect(markupToPlainText("vida < 50% e <x sem chave")).toBe(
      "vida < 50% e <x sem chave",
    );
  });

  it("fecha implicitamente uma marca sem '}'", () => {
    expect(markupToPlainText("<b>{sem fim")).toBe("sem fim");
  });
});

describe("markupToPlainText", () => {
  it("remove a marcação e normaliza quebras de linha", () => {
    const source =
      "<b>{<m>{Allocation Step #1}}\r\n<s>{- }<i>{<s>{Next node: Spell Damage}}";
    expect(markupToPlainText(source)).toBe(
      "Allocation Step #1\n- Next node: Spell Damage",
    );
  });
});
