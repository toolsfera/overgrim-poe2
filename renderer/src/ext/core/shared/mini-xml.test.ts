import { describe, expect, it } from "vitest";
import { childNamed, childrenNamed, parseXml } from "./mini-xml";

describe("parseXml", () => {
  it("lê elementos, atributos, texto e entidades", () => {
    const root = parseXml(
      `<?xml version="1.0" encoding="UTF-8"?>
<!-- comentário -->
<A x="1" y='dois &amp; três'>
  <B/>
  <C z="&lt;&#65;&#x42;&gt;">texto &quot;c&quot;</C>
  <C><![CDATA[<cru & sem decodificar>]]></C>
</A>`,
    )._unsafeUnwrap();

    expect(root.name).toBe("A");
    expect(root.attrs).toEqual({ x: "1", y: "dois & três" });
    expect(childNamed(root, "B")?.children).toEqual([]);
    const list = childrenNamed(root, "C");
    expect(list[0].attrs.z).toBe("<AB>");
    expect(list[0].text).toBe('texto "c"');
    expect(list[1].text).toBe("<cru & sem decodificar>");
  });

  it("preserva quebras de linha do texto", () => {
    const root = parseXml(
      "<Item>\nRarity: RARE\nNome\n</Item>",
    )._unsafeUnwrap();
    expect(root.text).toBe("\nRarity: RARE\nNome\n");
  });

  it("recusa XML malformado", () => {
    expect(parseXml("<A><B></A>").isErr()).toBe(true);
    expect(parseXml("<A>").isErr()).toBe(true);
    expect(parseXml("<A/><B/>").isErr()).toBe(true);
    expect(parseXml("<!DOCTYPE x><A/>").isErr()).toBe(true);
    expect(parseXml("<A x=1/>").isErr()).toBe(true);
  });
});
