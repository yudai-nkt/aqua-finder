import { expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { page, userEvent } from "vitest/browser";
import { Suspense, use } from "react";
import { testPackage } from "../packages/testPackage.ts";
import type { VerificationMethod } from "../registry/types.ts";
import { Aliases, PackageTitle, RegistryFacts, Verification } from "./PackagePage.tsx";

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
  expect(headers.map((th) => th.textContent)).toEqual(["Repository", "Install type", "Commands"]);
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

test("at 375px each fact is one line, its label beside its value, and nothing scrolls sideways", async () => {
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
  // Label and value share a row: two grid tracks, and the value starts right of the label.
  for (const td of cells) {
    expect(getComputedStyle(td).gridTemplateColumns.split(" ")).toHaveLength(2);
    const value = td.firstElementChild!.getBoundingClientRect();
    expect(value.left - td.getBoundingClientRect().left).toBeGreaterThan(80);
  }
  // A one-line fact (Install type) stays about one pill high.
  expect(cells[1]!.getBoundingClientRect().height).toBeLessThan(56);
  const table = screen.getByRole("table").element();
  const box = table.parentElement!;
  expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(375);
  // The column headers stay in the accessibility tree.
  expect(screen.getByRole("columnheader").elements()).toHaveLength(3);
});

test("at 375px a long repository and link wrap inside the value column", async () => {
  await page.viewport(375, 800);
  const screen = await render(
    <div style={{ padding: "0 16px" }}>
      <RegistryFacts
        pkg={testPackage("GoogleCloudPlatform/cloud-sql-proxy", {
          repo: { owner: "GoogleCloudPlatform", name: "cloud-sql-proxy" },
          link: "https://cloud.google.com/sql/docs/mysql/sql-proxy",
        })}
      />
    </div>,
  );
  const box = screen.getByRole("table").element().parentElement!;
  expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(375);
});

test("the facts table states its roles explicitly, so WebKit keeps them when display changes", async () => {
  const screen = await render(facts(["rg"]));
  const table = screen.getByRole("table").element();
  expect(table.getAttribute("role")).toBe("table");
  const roles = (selector: string) =>
    [...table.querySelectorAll(selector)].map((el) => el.getAttribute("role"));
  expect(roles("thead, tbody")).toEqual(["rowgroup", "rowgroup"]);
  expect(roles("tr")).toEqual(["row", "row"]);
  expect(roles("th")).toEqual(["columnheader", "columnheader", "columnheader"]);
  expect(roles("td")).toEqual(["cell", "cell", "cell"]);
});

const title = (latestVersion: Promise<string | null>) => (
  <PackageTitle name="BurntSushi/ripgrep" latestVersion={latestVersion} />
);

test("the latest version sits beside the name as a badge, read as 'Latest version'", async () => {
  await page.viewport(1024, 800);
  const screen = await render(title(Promise.resolve("16.0.0")));
  const heading = screen.getByRole("heading", { level: 1 });
  const version = screen.getByText("16.0.0", { exact: true });
  await expect.element(version).toBeVisible();
  expect(heading.element().textContent).toBe("BurntSushi/ripgrep");
  expect(version.element().tagName).toBe("CODE");
  await expect.element(version.element().parentElement!).toHaveTextContent("Latest version 16.0.0");
  // Outside the heading, on the same line at desktop width.
  expect(heading.element().contains(version.element())).toBe(false);
  const mid = (el: Element) => {
    const r = el.getBoundingClientRect();
    return r.top + r.height / 2;
  };
  expect(Math.abs(mid(version.element()) - mid(heading.element()))).toBeLessThan(8);
});

/** Renders once `promise` has settled, after the badge (same promise) has had its turn. */
function Settled({ promise }: { promise: Promise<unknown> }) {
  use(promise);
  return <i data-testid="settled" />;
}

test("without a version from pkg.yaml there is no badge", async () => {
  const version = Promise.resolve(null);
  const screen = await render(
    <>
      {title(version)}
      <Suspense fallback={null}>
        <Settled promise={version} />
      </Suspense>
    </>,
  );
  await expect.element(screen.getByTestId("settled")).toBeInTheDocument();
  expect(screen.container.textContent).toBe("BurntSushi/ripgrep");
});

test("while pkg.yaml loads, the name shows alone and nothing stands in for the badge", async () => {
  const screen = await render(title(new Promise<string | null>(() => {})));
  await expect.element(screen.getByRole("heading", { level: 1 })).toBeVisible();
  expect(screen.container.textContent).toBe("BurntSushi/ripgrep");
});

test("at 375px the badge's line is kept while pkg.yaml loads, so the page doesn't shift", async () => {
  await page.viewport(375, 800);
  let resolve!: (v: string | null) => void;
  const version = new Promise<string | null>((r) => (resolve = r));
  const screen = await render(
    <div style={{ padding: "0 16px" }}>
      {title(version)}
      <p data-testid="below">below</p>
    </div>,
  );
  const top = () => screen.getByTestId("below").element().getBoundingClientRect().top;
  await expect.element(screen.getByRole("heading", { level: 1 })).toBeVisible();
  const before = top();
  resolve("16.0.0");
  await expect.element(screen.getByText("16.0.0", { exact: true })).toBeVisible();
  expect(top()).toBe(before);
});

/** The heading's text, one string per rendered line. */
function renderedLines(el: Element): string[] {
  const lines = new Map<number, string>();
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    for (let i = 0; i < node.textContent!.length; i++) {
      const range = document.createRange();
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const top = Math.round(range.getBoundingClientRect().top);
      lines.set(top, (lines.get(top) ?? "") + node.textContent![i]);
    }
  }
  return [...lines.entries()].sort(([a], [b]) => a - b).map(([, text]) => text);
}

// Both names are 22 characters, longer than the 343px line at 28px Geist Mono (about 20 fit).
test.each([
  // Breaking at the owner's hyphen would leave "suzuki-" alone on the first line.
  ["suzuki-shunsuke/pinact", ["suzuki-shunsuke/", "pinact"]],
  // A hyphen after the slash is no break either while the name's part fits a line.
  ["hashicorp/terraform-ls", ["hashicorp/", "terraform-ls"]],
])("at 375px %s breaks after the slash, not at a hyphen", async (name, lines) => {
  await page.viewport(375, 800);
  const screen = await render(
    <div style={{ padding: "0 16px" }}>
      <PackageTitle name={name} latestVersion={new Promise(() => {})} />
    </div>,
  );
  const heading = screen.getByRole("heading", { level: 1 });
  await expect.element(heading).toBeVisible();
  expect(renderedLines(heading.element())).toEqual(lines);
  // Still one name to copy and read aloud. (Find in page can't match across the parts.)
  expect(heading.element().textContent).toBe(name);
  expect((heading.element() as HTMLElement).innerText).toBe(name);
  await expect.element(heading).toHaveAccessibleName(name);
});

test("at 375px a part longer than a line still wraps instead of scrolling sideways", async () => {
  await page.viewport(375, 800);
  const name = "example/kubernetes-engine-cluster-autoscaler-operator";
  const screen = await render(
    <div style={{ padding: "0 16px" }}>
      <PackageTitle name={name} latestVersion={new Promise(() => {})} />
    </div>,
  );
  const heading = screen.getByRole("heading", { level: 1 });
  await expect.element(heading).toBeVisible();
  const lines = renderedLines(heading.element());
  expect(lines[0]).toBe("example/");
  expect(lines.length).toBeGreaterThan(2);
  expect(lines.join("")).toBe(name);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(375);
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

test("Verification shows all five methods in a fixed order, each a button saying its state", async () => {
  const screen = await render(
    <Verification methods={["checksum", "github_artifact_attestations"]} />,
  );
  await expect
    .element(screen.getByRole("heading", { name: "Supply chain security" }))
    .toBeVisible();
  expect(screen.getByRole("list").elements()).toHaveLength(1);
  const buttons = screen.getByRole("button").elements() as HTMLButtonElement[];
  const names = [
    "Checksum: configured",
    "Cosign: not configured",
    "SLSA provenance: not configured",
    "Artifact Attestations: configured",
    "Minisign: not configured",
  ];
  // The state is in the accessible name, through visually hidden text.
  expect(buttons).toHaveLength(names.length);
  for (const [i, name] of names.entries()) {
    await expect.element(screen.getByRole("button").nth(i)).toHaveAccessibleName(name);
  }
  expect(screen.getByRole("link").query()).toBeNull();
  // Not color alone: the two states use different icons.
  const icon = (b: HTMLButtonElement) => b.querySelector("svg")?.getAttribute("class");
  expect(icon(buttons[0]!)).toContain("shield-check");
  expect(icon(buttons[1]!)).toContain("shield-off");
  expect(icon(buttons[3]!)).toContain("shield-check");
});

const ABOUT = {
  Checksum:
    "A checksum is a fingerprint of a file. aqua compares each download with the checksum it expects, so a corrupted or swapped file is rejected.",
  Cosign:
    "Cosign, part of Sigstore, signs a release's files, usually its checksum list, either with the project's private key or keylessly, with a short-lived certificate issued to the OIDC identity of the CI workflow that built them. aqua checks that signature against the key or identity aqua-registry expects; a signed checksum list is checked only when checksum verification is on.",
  "SLSA provenance":
    "A signed record, made by the build system, of which repository, commit and workflow built the file. aqua checks it with slsa-verifier, so a file built anywhere else is rejected.",
  "Artifact Attestations":
    "GitHub's signed record that a file, a release asset or its checksum list, was built in GitHub Actions by the workflow aqua-registry expects. aqua checks it, so a file built anywhere else is rejected.",
  Minisign:
    "A lightweight signing tool. The project signs its release files, or only their checksum list, with its private key, and aqua checks the signature against the project's public key recorded in aqua-registry.",
};
const CHECKSUM_SOURCE = {
  configured: "aqua takes the expected checksums from the list the project publishes.",
  "not configured":
    "The project publishes no checksum list aqua reads, so aqua takes the first download's checksum as the expected one.",
};
const CHECKSUM_ON =
  "aqua checks checksums only when checksum verification is on (checksum.enabled: true in aqua.yaml).";
const STATE_LINE = {
  configured: "Configured for this package.",
  "not configured": "Not configured for this package.",
};

test.each([
  ["Checksum", "configured", `${DOCS}/checksum/`],
  ["Checksum", "not configured", `${DOCS}/checksum/`],
  ["Cosign", "not configured", `${DOCS}/cosign-slsa/#verify-packages-with-cosign`],
  ["SLSA provenance", "not configured", `${DOCS}/cosign-slsa/#verify-packages-with-slsa-verifier`],
  ["Artifact Attestations", "configured", `${DOCS}/github-artifact-attestations/`],
  ["Minisign", "not configured", `${DOCS}/minisign/`],
] as const)(
  "the %s badge opens a popover explaining it, saying it is %s, and linking to aqua's docs",
  async (label, state, href) => {
    const methods = state === "configured" ? ["checksum", "github_artifact_attestations"] : [];
    const screen = await render(<Verification methods={methods as VerificationMethod[]} />);
    const dialog = screen.getByRole("dialog", { name: label });
    expect(dialog.query()).toBeNull();
    await screen.getByRole("button", { name: `${label}: ${state}` }).click();
    await expect.element(dialog).toBeVisible();
    // Checksum also says where aqua's expected checksum comes from, and that it is off by default.
    const lines = [
      STATE_LINE[state],
      ABOUT[label],
      ...(label === "Checksum" ? [CHECKSUM_SOURCE[state], CHECKSUM_ON] : []),
    ];
    for (const line of lines) {
      await expect.element(dialog.getByText(line, { exact: true })).toBeVisible();
    }
    if (label !== "Checksum") expect(dialog.getByText(CHECKSUM_ON).query()).toBeNull();
    await expect
      .element(dialog.getByRole("link", { name: `aqua's docs on ${label}` }))
      .toHaveAttribute("href", href);
    // All of it is the dialog's description, so a screen reader announces it on open (focus
    // lands on the docs link, the last thing in it).
    await expect.element(dialog).toHaveAccessibleDescription(lines.join(" "));

    // JS-free popovers stay in the DOM while closed, so check that it closed, not that it's gone.
    const popup = dialog.element();
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => popup.matches(":popover-open")).toBe(false);
    expect(popup.isConnected).toBe(true);
  },
);

test("Verification text passes WCAG AA contrast in both states", async () => {
  const screen = await render(<Verification methods={["checksum"]} />);
  const [on, off] = screen.getByRole("button").elements() as HTMLButtonElement[];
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
    .getByRole("button")
    .elements()
    .map((a) => Math.round(a.getBoundingClientRect().top));
  expect(new Set(wideTops).size).toBe(1);
  await wide.unmount();

  await page.viewport(375, 800);
  const narrow = await render(
    <Verification
      methods={["checksum", "cosign", "slsa_provenance", "github_artifact_attestations"]}
    />,
  );
  const links = narrow.getByRole("button").elements();
  const narrowTops = links.map((a) => Math.round(a.getBoundingClientRect().top));
  expect(new Set(narrowTops).size).toBeGreaterThan(1);
  expect(new Set(narrowTops).size).toBeLessThan(links.length);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(375);
});

test("Verification without any method shows five not-configured badges and no sentence", async () => {
  const screen = await render(<Verification methods={[]} />);
  const links = screen.getByRole("button").elements();
  expect(links).toHaveLength(5);
  for (const i of links.keys()) {
    await expect
      .element(screen.getByRole("button").nth(i))
      .toHaveAccessibleName(/^[A-Za-z ]+: not configured$/);
  }
  expect(screen.container.textContent).not.toContain("No checksum");
});

test("at 375px a popover from the row's last badge stays inside the page's gutters", async () => {
  await page.viewport(375, 800);
  const screen = await render(
    <div style={{ paddingInline: "24px" }}>
      <Verification methods={["checksum", "github_artifact_attestations"]} />
    </div>,
  );
  await screen.getByRole("button", { name: "Minisign: not configured" }).click();
  const dialog = screen.getByRole("dialog", { name: "Minisign" });
  await expect.element(dialog).toBeVisible();
  const box = dialog.element().getBoundingClientRect();
  expect(box.left).toBeGreaterThanOrEqual(24);
  expect(box.right).toBeLessThanOrEqual(375 - 24);
  // The badge sits further right than the popup can start: the browser pushed it back.
  const badge = screen.getByRole("button", { name: "Minisign: not configured" }).element();
  expect(box.left).toBeLessThan(badge.getBoundingClientRect().left);
  await page.viewport(1024, 800);
});

test("at 375px a popover with no room below opens above its badge without scrolling the page", async () => {
  await page.viewport(375, 667);
  // The badges sit near the bottom of the viewport, on a page long enough to scroll.
  const screen = await render(
    <div style={{ padding: "500px 24px 2000px" }}>
      <Verification methods={[]} />
    </div>,
  );
  window.scrollTo(0, 0);
  await screen.getByRole("button", { name: "Cosign: not configured" }).click();
  const dialog = screen.getByRole("dialog", { name: "Cosign" });
  await expect.element(dialog).toBeVisible();
  const box = dialog.element().getBoundingClientRect();
  const badge = screen.getByRole("button", { name: "Cosign: not configured" }).element();
  expect(window.scrollY).toBe(0);
  expect(box.bottom).toBeLessThanOrEqual(badge.getBoundingClientRect().top);
  expect(box.top).toBeGreaterThanOrEqual(0);
  expect(box.left).toBeGreaterThanOrEqual(24);
  expect(box.right).toBeLessThanOrEqual(375 - 24);
  await page.viewport(1024, 800);
});
