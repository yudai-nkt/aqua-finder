import { expect, test } from "vitest";
import { installTypeInfo } from "./installType.ts";

test.each([
  ["github_release", "GitHub Release"],
  ["github_content", "File in a GitHub repo"],
  ["github_archive", "GitHub archive"],
  ["http", "HTTP download"],
  ["go_install", "go install"],
  ["go_build", "Go build"],
  ["cargo", "cargo install"],
])("%s is labelled %s", (type, label) => {
  expect(installTypeInfo(type).label).toBe(label);
});

test("unknown types fall back to the type text", () => {
  expect(installTypeInfo("something_new").label).toBe("something_new");
});

test("missing type is Unknown", () => {
  expect(installTypeInfo(null).label).toBe("Unknown");
});
