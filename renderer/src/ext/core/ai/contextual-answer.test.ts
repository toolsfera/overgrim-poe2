import { AI_MAX_PROMPT_CHARS } from "@ipc/ext/ai";
import { aiAnswerText, contextualPrompt } from "./contextual-answer";

describe("aiAnswerText", () => {
  it("removes game markup and common Markdown while preserving paragraphs and comparisons", () => {
    expect(
      aiAnswerText(
        [
          "```text",
          "## Defesa",
          "",
          "<b>{Melhore <i>{sua arma}}.",
          "- **Vida** < 50%",
          "```",
        ].join("\n"),
      ),
    ).toBe("Defesa\n\nMelhore sua arma.\n- Vida < 50%");
  });
});

describe("contextualPrompt", () => {
  it("keeps the question, language and story limit when game data is too large", () => {
    const prompt = contextualPrompt(
      "O que aconteceu?",
      "a".repeat(AI_MAX_PROMPT_CHARS),
      "pt",
      "lore",
    );
    expect(prompt.length).toBe(AI_MAX_PROMPT_CHARS);
    expect(prompt).toContain("O que aconteceu?");
    expect(prompt).toContain("Brazilian Portuguese");
    expect(prompt).toContain("absent from the supplied story context");
  });

  it("distinguishes build fit from an upgrade when equipped modifiers are missing", () => {
    const prompt = contextualPrompt("Should I equip this?", "{}", "en", "item");
    expect(prompt).toContain("equippedInSameSlot");
    expect(prompt).toContain("compare the new item against it mod by mod");
    expect(prompt).toContain("without claiming a confirmed upgrade");
  });
});
