import { expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { page } from "vitest/browser";
import { testPackage } from "../packages/testPackage.ts";
import { Aliases, RegistryFacts, Verification } from "./PackagePage.tsx";

const facts = (
  commands: string[],
  latestVersion: Promise<string | null> = Promise.resolve("16.0.0"),
) => (
  <RegistryFacts
    pkg={testPackage("BurntSushi/ripgrep", {
      repo: { owner: "BurntSushi", name: "ripgrep" },
      latestCommands: commands,
    })}
    latestVersion={latestVersion}
  />
);

test("the facts table has a Commands column with the newest version's commands as code", async () => {
  await page.viewport(1024, 800);
  const screen = await render(facts(["rg", "rg-helper"]));
  const headers = screen.getByRole("columnheader").elements();
  expect(headers.map((th) => th.textContent)).toEqual([
    "Repository",
    "Latest version",
    "Install type",
    "Commands",
  ]);
  const items = screen.getByRole("cell").nth(3).getByRole("listitem").elements();
  expect(items.map((li) => li.textContent)).toEqual(["rg", "rg-helper"]);
  expect(items.every((li) => li.querySelector("code"))).toBe(true);
  // One row of four cells, side by side.
  const tops = screen
    .getByRole("cell")
    .elements()
    .map((td) => td.getBoundingClientRect().top);
  expect(new Set(tops).size).toBe(1);
});

test("at 375px the facts stack, keep their labels and never scroll sideways", async () => {
  await page.viewport(375, 800);
  const screen = await render(
    <div style={{ padding: "0 16px" }}>
      {facts(["kubectl", "kubeadm", "kubelet", "kube-proxy"])}
    </div>,
  );
  const cells = screen.getByRole("cell").elements();
  expect(cells).toHaveLength(4);
  const lefts = cells.map((td) => Math.round(td.getBoundingClientRect().left));
  expect(new Set(lefts).size).toBe(1);
  const table = screen.getByRole("table").element();
  const box = table.parentElement!;
  expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(375);
  // The column headers stay in the accessibility tree.
  expect(screen.getByRole("columnheader").elements()).toHaveLength(4);
});

test("the facts table states its roles explicitly, so WebKit keeps them when display changes", async () => {
  const screen = await render(facts(["rg"]));
  const table = screen.getByRole("table").element();
  expect(table.getAttribute("role")).toBe("table");
  const roles = (selector: string) =>
    [...table.querySelectorAll(selector)].map((el) => el.getAttribute("role"));
  expect(roles("thead, tbody")).toEqual(["rowgroup", "rowgroup"]);
  expect(roles("tr")).toEqual(["row", "row"]);
  expect(roles("th")).toEqual(["columnheader", "columnheader", "columnheader", "columnheader"]);
  expect(roles("td")).toEqual(["cell", "cell", "cell", "cell"]);
});

test("the Latest version cell shows the version from pkg.yaml as code", async () => {
  const screen = await render(facts(["rg"], Promise.resolve("16.0.0")));
  const cell = screen.getByRole("cell").nth(1);
  await expect.element(cell).toHaveTextContent("16.0.0");
  expect(cell.getByText("16.0.0", { exact: true }).element().tagName).toBe("CODE");
});

test("the Latest version cell shows a dash when pkg.yaml gives no version", async () => {
  const screen = await render(facts(["rg"], Promise.resolve(null)));
  const cell = screen.getByRole("cell").nth(1);
  // Seen as a dash; heard as "Unknown" (the accessible name itself is checked in e2e: this
  // environment folds the stacked layout's ::before label into it).
  await expect.element(cell.getByText("Unknown", { exact: true })).toBeInTheDocument();
  expect(cell.getByText("—", { exact: true }).element().getAttribute("aria-hidden")).toBe("true");
});

test("while pkg.yaml loads, only the Latest version cell waits", async () => {
  const screen = await render(facts(["rg"], new Promise<string | null>(() => {})));
  const cell = screen.getByRole("cell").nth(1);
  await expect.element(cell.getByText("Checking", { exact: true })).toBeInTheDocument();
  expect(cell.element().querySelector("[aria-busy='true']")).not.toBeNull();
  // Distinct from the page-level "Loading…" that tests use to tell the page is still loading.
  expect(cell.element().textContent).not.toContain("Loading…");
  await expect.element(screen.getByRole("link", { name: "BurntSushi/ripgrep" })).toBeVisible();
  await expect.element(screen.getByText("rg", { exact: true })).toBeVisible();
});

test("Aliases reads 'Also known as' with each alias, and renders nothing without any", async () => {
  const screen = await render(<Aliases aliases={["stedolan/jq"]} />);
  await expect
    .element(screen.getByText(/^Also known as/))
    .toHaveTextContent("Also known as stedolan/jq");
  expect(screen.getByText("stedolan/jq", { exact: true }).element().tagName).toBe("CODE");

  const empty = await render(<Aliases aliases={[]} />);
  expect(empty.container.textContent).toBe("");
});

const DOCS = "https://aquaproj.github.io/docs/reference/security";

test("Verification shows all five methods in a fixed order, each linked to aqua's docs and saying its state", async () => {
  const screen = await render(
    <Verification methods={["checksum", "github_artifact_attestations"]} />,
  );
  await expect.element(screen.getByRole("heading", { name: "Verification" })).toBeVisible();
  expect(screen.getByRole("list").elements()).toHaveLength(1);
  const links = screen.getByRole("link").elements() as HTMLAnchorElement[];
  const names = [
    "Checksum: configured",
    "Cosign: not configured",
    "SLSA provenance: not configured",
    "Artifact Attestations: configured",
    "Minisign: not configured",
  ];
  // The state is in the accessible name, through visually hidden text.
  expect(links).toHaveLength(names.length);
  for (const [i, name] of names.entries()) {
    await expect.element(screen.getByRole("link").nth(i)).toHaveAccessibleName(name);
  }
  await expect.element(screen.getByRole("link", { name: "Cosign: not configured" })).toBeVisible();
  await expect.element(screen.getByRole("link", { name: "Checksum: configured" })).toBeVisible();
  expect(links.map((a) => a.href)).toEqual([
    `${DOCS}/checksum/`,
    `${DOCS}/cosign-slsa/#verify-packages-with-cosign`,
    `${DOCS}/cosign-slsa/#verify-packages-with-slsa-verifier`,
    `${DOCS}/github-artifact-attestations/`,
    `${DOCS}/minisign/`,
  ]);
  // Not color alone: the two states use different icons.
  const icon = (a: HTMLAnchorElement) => a.querySelector("svg")?.getAttribute("class");
  expect(icon(links[0]!)).toContain("shield-check");
  expect(icon(links[1]!)).toContain("shield-off");
  expect(icon(links[3]!)).toContain("shield-check");
});

test("Verification text passes WCAG AA contrast in both states", async () => {
  const screen = await render(<Verification methods={["checksum"]} />);
  const [on, off] = screen.getByRole("link").elements() as HTMLAnchorElement[];
  for (const a of [on!, off!]) {
    const style = getComputedStyle(a);
    expect(contrast(style.color, style.backgroundColor)).toBeGreaterThanOrEqual(4.5);
  }
  // Configured: accent-soft teal (#ecfeff); not configured: neutral grey (#f4f4f5).
  expect(getComputedStyle(on!).backgroundColor).toBe("rgb(236, 254, 255)");
  expect(getComputedStyle(off!).backgroundColor).toBe("rgb(244, 244, 245)");
});

/** WCAG 2 contrast ratio of two opaque rgb() colors. */
function contrast(a: string, b: string): number {
  const lum = (c: string) => {
    const [r, g, bl] = c
      .match(/\d+(\.\d+)?/g)!
      .slice(0, 3)
      .map(Number)
      .map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

test("Verification badges share one row when they fit and wrap when they don't", async () => {
  await page.viewport(1024, 800);
  const wide = await render(
    <Verification methods={["checksum", "github_artifact_attestations"]} />,
  );
  const wideTops = wide
    .getByRole("link")
    .elements()
    .map((a) => Math.round(a.getBoundingClientRect().top));
  expect(new Set(wideTops).size).toBe(1);
  wide.unmount();

  await page.viewport(375, 800);
  const narrow = await render(
    <Verification
      methods={["checksum", "cosign", "slsa_provenance", "github_artifact_attestations"]}
    />,
  );
  const links = narrow.getByRole("link").elements();
  const narrowTops = links.map((a) => Math.round(a.getBoundingClientRect().top));
  expect(new Set(narrowTops).size).toBeGreaterThan(1);
  expect(new Set(narrowTops).size).toBeLessThan(links.length);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(375);
});

test("Verification without any method shows five not-configured badges and no sentence", async () => {
  const screen = await render(<Verification methods={[]} />);
  const links = screen.getByRole("link").elements();
  expect(links).toHaveLength(5);
  for (const i of links.keys()) {
    await expect
      .element(screen.getByRole("link").nth(i))
      .toHaveAccessibleName(/^[A-Za-z ]+: not configured$/);
  }
  expect(screen.container.textContent).not.toContain("No checksum");
});
