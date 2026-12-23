import { beforeEach, describe, expect, it } from "vitest";
import type { AppNotice, AppNoticeLevel } from "@ipc/ext/app-notices";
import {
  currentAppNotice,
  dismissAppNotice,
  setAppNoticesForPreview,
} from "./app-notices-store";

const notice = (id: string, level: AppNoticeLevel): AppNotice => ({
  id,
  level,
  title: { pt: id, en: id },
  text: { pt: id, en: id },
  url: "",
  since: "",
  until: "",
  expiresAt: "",
});

describe("aviso no painel", () => {
  beforeEach(() =>
    setAppNoticesForPreview([notice("a", "info"), notice("b", "urgent")]),
  );

  it("mostra um por vez, o mais urgente primeiro", () => {
    expect(currentAppNotice.value?.id).toBe("b");
  });

  it("dispensar passa para o próximo e depois some", () => {
    dismissAppNotice();
    expect(currentAppNotice.value?.id).toBe("a");
    dismissAppNotice();
    expect(currentAppNotice.value).toBeNull();
  });
});
