import { expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { testPackage } from "../packages/testPackage.ts";
import { FakeRegistryProvider, fakeRegistry } from "../test/fakeRegistry.tsx";
import { LoadStatus } from "./LoadStatus.tsx";

vi.mock("../registry/RegistryProvider.tsx", () => import("../test/fakeRegistry.tsx"));

const packages = Array.from({ length: 1234 }, (_, i) => testPackage(`owner/tool-${i}`));

test("shows the running count while loading, with no Loading text", async () => {
  const screen = await render(
    <FakeRegistryProvider value={fakeRegistry({ status: "loading", packages })}>
      <LoadStatus />
    </FakeRegistryProvider>,
  );
  await expect.element(screen.getByText("1,234 packages", { exact: true })).toBeVisible();
  await expect.element(screen.getByText(/Loading/)).not.toBeInTheDocument();
});

test("shows the total once loaded", async () => {
  const screen = await render(
    <FakeRegistryProvider value={fakeRegistry({ status: "done", packages })}>
      <LoadStatus />
    </FakeRegistryProvider>,
  );
  await expect.element(screen.getByText("1,234 packages", { exact: true })).toBeVisible();
  await expect.element(screen.getByText(/Loading/)).not.toBeInTheDocument();
});

test("shows nothing on error", async () => {
  const screen = await render(
    <FakeRegistryProvider value={fakeRegistry({ status: "error", packages, error: new Error() })}>
      <LoadStatus />
    </FakeRegistryProvider>,
  );
  expect(screen.container.textContent).toBe("");
});
