import { expect, it } from "vitest";
import { fileSize } from "./file-size";

it("escolhe a unidade e a vírgula do idioma", () => {
  const mb = 1024 * 1024;
  expect(fileSize(900, "pt")).toBe("1 KB");
  expect(fileSize(1.26 * mb, "pt")).toBe("1,3 MB");
  expect(fileSize(381.4 * mb, "en")).toBe("381 MB");
  expect(fileSize(1.5 * 1024 * mb, "en")).toBe("1.5 GB");
});
