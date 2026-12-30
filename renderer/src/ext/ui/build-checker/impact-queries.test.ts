import { effectScope, ref } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useImpactQueries } from "./impact-queries";

afterEach(() => vi.unstubAllGlobals());

describe("carregamento de O que ajuda", () => {
  it("encerra a espera se a resposta do PoB for inválida e permite tentar de novo", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ ok: true, result: {} }))
      .mockResolvedValueOnce(
        Response.json({ ok: true, result: { level: 68, skills: [] } }),
      );
    vi.stubGlobal("fetch", fetch);

    const scope = effectScope();

    try {
      const { skills, retry } = scope.run(() =>
        useImpactQueries(
          ref({ xml: "<PathOfBuilding2/>" }),
          ref(true),
          ref(null),
        ),
      )!;

      expect(skills.value.loading).toBe(true);
      await vi.waitFor(() => expect(skills.value.error?.kind).toBe("failed"));
      expect(skills.value.loading).toBe(false);

      retry();
      expect(skills.value.loading).toBe(true);
      await vi.waitFor(() => expect(skills.value.data?.skills).toEqual([]));
      expect(skills.value.loading).toBe(false);
      expect(skills.value.error).toBeNull();
    } finally {
      scope.stop();
    }
  });
});
