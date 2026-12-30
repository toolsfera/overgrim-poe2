import { deflateSync } from "zlib";
import { describe, expect, it } from "vitest";
import { readFixture } from "../../test-support/fixtures";
import { decodePobCode } from "./decode-pob-code";
import { parsePobXml, readItemText } from "./parse-pob-xml";

const XML = readFixture("pob/synthetic-witch-lvl68.xml");

describe("parsePobXml", () => {
  const build = parsePobXml(XML)._unsafeUnwrap();

  it("lê nível, classe e os stats conhecidos", () => {
    expect(build.level).toBe(68);
    expect(build.className).toBe("Witch");
    expect(build.ascendancy).toBe("Infernalist");
    expect(build.stats).toEqual({
      life: 1650,
      energyShield: 420,
      fireResist: 75,
      coldResist: 61,
      lightningResist: 75,
      chaosResist: -12,
      spirit: 160,
      spiritUnreserved: 45,
    });
  });

  it("lê grupos e gemas, normalizando o id e marcando supports", () => {
    expect(build.skills.map((skill) => [skill.label, skill.enabled])).toEqual([
      ["Main", true],
      ["Minions", true],
      ["Disabled", false],
    ]);
    expect(build.skills[0].gems).toEqual([
      {
        gemId: "SkillGemVolcano",
        name: "Volcano",
        level: 11,
        quality: 0,
        isSupport: false,
        enabled: true,
      },
      {
        gemId: "SupportGemOverabundance",
        name: "Overabundance",
        level: 1,
        quality: 0,
        isSupport: true,
        enabled: true,
      },
    ]);
    // `Gem/` e `Gems/` no caminho dão o mesmo id.
    expect(build.skills[1].gems[0].gemId).toBe("SkillGemUnearth");
  });

  it("lê os itens equipados, ignorando slots vazios e fora do escopo", () => {
    expect(build.items).toMatchObject([
      {
        slot: "helmet",
        rarity: "rare",
        name: "Doom Visor",
        baseType: "Expert Hood",
        requiredLevel: 65,
      },
      {
        slot: "boots",
        rarity: "magic",
        name: undefined,
        baseType: "Plated Greaves of the Fox",
        requiredLevel: 22,
      },
      {
        slot: "body",
        rarity: "unique",
        name: "Enfolding Dawn",
        baseType: "Silk Robe",
        requiredLevel: 50,
      },
    ]);
  });

  it("recusa o que não é PoB", () => {
    expect(parsePobXml("<Other/>").isErr()).toBe(true);
    expect(parsePobXml("<PathOfBuilding/>").isErr()).toBe(true);
    expect(
      parsePobXml(
        '<PathOfBuilding><Build level="0"/></PathOfBuilding>',
      ).isErr(),
    ).toBe(true);
    expect(parsePobXml("não é xml <").isErr()).toBe(true);
  });

  it("aceita o formato antigo, sem SkillSet e sem ItemSet", () => {
    const old = parsePobXml(`<PathOfBuilding>
      <Build level="10" className="Ranger" ascendClassName="None"/>
      <Skills><Skill><Gem gemId="Metadata/Items/Gems/SkillGemX" level="2"/></Skill></Skills>
      <Items><Item id="1">Rarity: NORMAL
Iron Ring</Item><Slot name="Ring 1" itemId="1"/></Items>
    </PathOfBuilding>`)._unsafeUnwrap();
    expect(old.ascendancy).toBeUndefined();
    expect(old.skills[0].gems[0]).toMatchObject({
      gemId: "SkillGemX",
      level: 2,
    });
    expect(old.items).toEqual([
      {
        slot: "ring1",
        rarity: "normal",
        name: undefined,
        baseType: "Iron Ring",
        requiredLevel: undefined,
      },
    ]);
  });

  it("marca skills concedidas por item (atributo source)", () => {
    const withItemSkill = parsePobXml(`<PathOfBuilding2>
      <Build level="60" className="Witch" ascendClassName="Lich"/>
      <Skills>
        <Skill source="Item:1:Vigilant Shield" enabled="true">
          <Gem gemId="Metadata/Items/Gems/SkillGemRaiseShield" nameSpec="Raise Shield" level="14"/>
        </Skill>
        <Skill enabled="true">
          <Gem gemId="Metadata/Items/Gems/SkillGemFrostBomb" nameSpec="Frost Bomb" level="15"/>
        </Skill>
      </Skills>
    </PathOfBuilding2>`)._unsafeUnwrap();
    expect(withItemSkill.skills[0].fromItem).toBe(true);
    expect(withItemSkill.skills[1].fromItem).toBeUndefined();
  });
});

describe("readItemText", () => {
  it("lê implícitos e explícitos sem as marcas do PoB", () => {
    const item = readItemText(
      [
        "Rarity: RARE",
        "Doom Hold",
        "Rapture Crusher",
        "Item Level: 27",
        "Quality: +12",
        "LevelReq: 0",
        "Implicits: 1",
        "{tags:spirit}+100 to Spirit",
        "{range:0.5}+(10-20) to maximum Mana",
        "{crafted}+1 to Level of all Minion Skills",
        "Corrupted",
      ].join("\n"),
    );
    expect(item).toMatchObject({
      itemLevel: 27,
      quality: 12,
      implicits: ["+100 to Spirit"],
      mods: ["+15 to maximum Mana", "+1 to Level of all Minion Skills"],
    });
  });

  it("aceita 'Requires Level' além de 'LevelReq'", () => {
    expect(
      readItemText("Rarity: Rare\nA\nB\nRequires Level 40").requiredLevel,
    ).toBe(40);
  });
});

describe("decodePobCode", () => {
  it("decodifica o código (zlib + base64 de URL) de volta no XML", async () => {
    const code = deflateSync(Buffer.from(XML))
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");
    expect((await decodePobCode(code))._unsafeUnwrap()).toBe(XML);
  });

  it("recusa texto que não é código", async () => {
    expect((await decodePobCode("isto não é código!")).isErr()).toBe(true);
    expect((await decodePobCode("AAAA")).isErr()).toBe(true);
  });
});
