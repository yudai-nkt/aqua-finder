import { expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { SupportMatrix } from "./PackagePage.tsx";

const Y = "supported";
const N = "not supported";

/** The matrix as its cells read (the header's first cell is the visually hidden "Architecture"). */
async function cells(envs: string[] | null): Promise<string[][]> {
  const screen = await render(<SupportMatrix envs={envs} />);
  const table = screen.getByRole("table").element() as HTMLTableElement;
  return Array.from(table.rows, (row) =>
    Array.from(row.cells, (cell) => cell.textContent?.trim() ?? ""),
  );
}

const header = ["Architecture", "macOS", "Linux", "Windows"];

test.each<[string, string[] | null, string[][]]>([
  ["absent (null): everything", null, [header, ["amd64", Y, Y, Y], ["arm64", Y, Y, Y]]],
  ["all", ["all"], [header, ["amd64", Y, Y, Y], ["arm64", Y, Y, Y]]],
  ["OS-only", ["darwin", "linux"], [header, ["amd64", Y, Y, N], ["arm64", Y, Y, N]]],
  ["arch-only", ["arm64"], [header, ["amd64", N, N, N], ["arm64", Y, Y, Y]]],
  [
    "OSes plus one os/arch pair, excluding windows/arm64",
    ["darwin", "linux", "windows/amd64"],
    [header, ["amd64", Y, Y, Y], ["arm64", Y, Y, N]],
  ],
  ["a single os/arch pair", ["linux/amd64"], [header, ["amd64", N, Y, N], ["arm64", N, N, N]]],
])("supported_envs %s", async (_, envs, expected) => {
  expect(await cells(envs)).toEqual(expected);
});

test("each cell shows a check or a cross, with the words only for screen readers", async () => {
  const screen = await render(<SupportMatrix envs={["darwin"]} />);
  await expect
    .element(screen.getByRole("heading", { name: "Supported environments" }))
    .toBeVisible();
  const [supported] = screen.getByText(Y, { exact: true }).elements();
  const [unsupported] = screen.getByText(N, { exact: true }).elements();
  // Visually hidden text: clipped to a 1px box, but still in the accessibility tree.
  for (const el of [supported!, unsupported!]) {
    expect(getComputedStyle(el).position).toBe("absolute");
    expect(el.getBoundingClientRect().width).toBeLessThanOrEqual(1);
  }
  expect(supported!.closest("td")!.querySelector("svg")).not.toBeNull();
  expect(unsupported!.closest("td")!.querySelector("svg")).not.toBeNull();
});
