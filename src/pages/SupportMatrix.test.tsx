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

test.each([
  {
    name: "absent (null): everything",
    envs: null,
    expected: [header, ["amd64", Y, Y, Y], ["arm64", Y, Y, Y]],
  },
  { name: "all", envs: ["all"], expected: [header, ["amd64", Y, Y, Y], ["arm64", Y, Y, Y]] },
  {
    name: "OS-only",
    envs: ["darwin", "linux"],
    expected: [header, ["amd64", Y, Y, N], ["arm64", Y, Y, N]],
  },
  {
    name: "arch-only",
    envs: ["arm64"],
    expected: [header, ["amd64", N, N, N], ["arm64", Y, Y, Y]],
  },
  {
    name: "OSes plus one os/arch pair, excluding windows/arm64",
    envs: ["darwin", "linux", "windows/amd64"],
    expected: [header, ["amd64", Y, Y, Y], ["arm64", Y, Y, N]],
  },
  {
    name: "a single os/arch pair",
    envs: ["linux/amd64"],
    expected: [header, ["amd64", N, Y, N], ["arm64", N, N, N]],
  },
])("supported_envs $name", async ({ envs, expected }) => {
  expect(await cells(envs)).toEqual(expected);
});

test("each cell shows a check or a cross, with the words only for screen readers", async () => {
  const screen = await render(<SupportMatrix envs={["darwin"]} />);
  await expect
    .element(screen.getByRole("heading", { name: "Supported environments newest version" }))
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
