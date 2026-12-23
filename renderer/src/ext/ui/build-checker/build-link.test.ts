import { buildLinkUrl } from "./widget";

it("opens only complete web links without embedded credentials", () => {
  expect(buildLinkUrl(" https://example.com/guide#campaign ")).toBe(
    "https://example.com/guide#campaign",
  );
  expect(buildLinkUrl("javascript:alert(1)")).toBeNull();
  expect(buildLinkUrl("file:///C:/guide.html")).toBeNull();
  expect(buildLinkUrl("https://user:password@example.com")).toBeNull();
  expect(buildLinkUrl("example.com/guide")).toBeNull();
});
