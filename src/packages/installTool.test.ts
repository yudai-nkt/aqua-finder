import { expect, test } from "vitest";
import { INSTALL_TOOLS } from "./commands.ts";
import { parseInstallTool } from "./installTool.ts";

test("missing or unknown values fall back to aqua", () => {
  expect(parseInstallTool(null)).toBe("aqua");
  expect(parseInstallTool("")).toBe("aqua");
  expect(parseInstallTool('"mise"')).toBe("aqua");
  expect(parseInstallTool("npm")).toBe("aqua");
});

test("each tool round-trips", () => {
  for (const t of INSTALL_TOOLS) expect(parseInstallTool(t)).toBe(t);
});
