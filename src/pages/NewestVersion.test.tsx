import { expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { Aliases, Commands, Verification } from "./PackagePage.tsx";

test("Commands lists each command as code, under a heading that says it is the newest version", async () => {
  const screen = await render(<Commands commands={["rg", "rg-helper"]} />);
  await expect
    .element(screen.getByRole("heading", { name: "Commands newest version" }))
    .toBeVisible();
  const items = screen.getByRole("listitem").elements();
  expect(items.map((li) => li.textContent)).toEqual(["rg", "rg-helper"]);
  expect(items.every((li) => li.querySelector("code"))).toBe(true);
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

test("Verification without any method says so plainly, with no links", async () => {
  const screen = await render(<Verification methods={[]} />);
  await expect
    .element(screen.getByText("No checksum or signature verification is configured."))
    .toBeVisible();
  expect(screen.getByRole("link").elements()).toHaveLength(0);
});
