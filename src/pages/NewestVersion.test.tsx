import { expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { page } from "vitest/browser";
import { testPackage } from "../packages/testPackage.ts";
import { Aliases, RegistryFacts, Verification } from "./PackagePage.tsx";

const facts = (commands: string[]) => (
  <RegistryFacts
    pkg={testPackage("BurntSushi/ripgrep", {
      repo: { owner: "BurntSushi", name: "ripgrep" },
      latestCommands: commands,
    })}
  />
);

test("the facts table has a Commands column with the newest version's commands as code", async () => {
  await page.viewport(1024, 800);
  const screen = await render(facts(["rg", "rg-helper"]));
  const headers = screen.getByRole("columnheader").elements();
  expect(headers.map((th) => th.textContent)).toEqual([
    "Repository",
    "Install type",
    "Commands newest version",
  ]);
  const items = screen.getByRole("cell").nth(2).getByRole("listitem").elements();
  expect(items.map((li) => li.textContent)).toEqual(["rg", "rg-helper"]);
  expect(items.every((li) => li.querySelector("code"))).toBe(true);
  // One row of three cells, side by side.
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
  expect(cells).toHaveLength(3);
  const lefts = cells.map((td) => Math.round(td.getBoundingClientRect().left));
  expect(new Set(lefts).size).toBe(1);
  const table = screen.getByRole("table").element();
  const box = table.parentElement!;
  expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(375);
  // The column headers stay in the accessibility tree.
  expect(screen.getByRole("columnheader").elements()).toHaveLength(3);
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

test("Verification links each method to aqua's docs, in a fixed order", async () => {
  const screen = await render(
    <Verification
      methods={[
        "checksum",
        "cosign",
        "slsa_provenance",
        "github_artifact_attestations",
        "minisign",
      ]}
    />,
  );
  await expect
    .element(screen.getByRole("heading", { name: "Verification newest version" }))
    .toBeVisible();
  const links = screen.getByRole("link").elements() as HTMLAnchorElement[];
  expect(links.map((a) => [a.textContent, a.href])).toEqual([
    ["Checksum", "https://aquaproj.github.io/docs/reference/security/checksum/"],
    [
      "Cosign",
      "https://aquaproj.github.io/docs/reference/security/cosign-slsa/#verify-packages-with-cosign",
    ],
    [
      "SLSA provenance",
      "https://aquaproj.github.io/docs/reference/security/cosign-slsa/#verify-packages-with-slsa-verifier",
    ],
    [
      "GitHub Artifact Attestations",
      "https://aquaproj.github.io/docs/reference/security/github-artifact-attestations/",
    ],
    ["Minisign", "https://aquaproj.github.io/docs/reference/security/minisign/"],
  ]);
});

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

test("Verification without any method says so plainly, with no links", async () => {
  const screen = await render(<Verification methods={[]} />);
  await expect
    .element(screen.getByText("No checksum or signature verification is configured."))
    .toBeVisible();
  expect(screen.getByRole("link").elements()).toHaveLength(0);
});
