import { describe, expect, it } from "vitest";
import { APP_NOTICES_URL } from "@ipc/ext/brand";
import { collectNotices } from "./publish-notices.mjs";

const SITE = "https://site.test/api/project/notices";
const notice = (id: string) => ({
  id,
  level: "info",
  title: { pt: id, en: id },
  text: { pt: id, en: id },
  url: "",
  since: "",
  until: "",
  expiresAt: "",
});
const newest = async () => ({ game: "1.0.1" });
const answers = (byUrl: Record<string, unknown>) =>
  (async (url: string) =>
    url in byUrl
      ? Response.json(byUrl[url])
      : new Response("", { status: 503 })) as unknown as typeof fetch;

describe("cópia dos avisos do site", () => {
  it("publica o que o site tem, já conferido", async () => {
    const { fresh, file } = await collectNotices(
      SITE,
      answers({
        [SITE]: { schema: 1, notices: [notice("n1"), { id: "quebrado" }] },
      }),
      newest,
    );
    expect(fresh).toBe(true);
    expect(file).toEqual({
      schema: 1,
      game: "1.0.1",
      notices: [notice("n1")],
    });
  });

  it("site fora do ar mantém o que já estava publicado", async () => {
    const { fresh, file } = await collectNotices(
      SITE,
      answers({ [APP_NOTICES_URL]: { schema: 1, notices: [notice("n2")] } }),
      newest,
    );
    expect(fresh).toBe(false);
    expect(file.notices).toEqual([notice("n2")]);
  });

  it("sem nada em lugar nenhum, sai vazio", async () => {
    const { file } = await collectNotices(SITE, answers({}), async () => {
      throw new Error("RePoE fora do ar");
    });
    expect(file).toEqual({ schema: 1, notices: [] });
  });
});
