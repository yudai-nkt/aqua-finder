import { route, RouteDisplay, type RouteComponentProps } from "@funstack/router";
import { expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { testPackage } from "../packages/testPackage.ts";
import { ArrivedViaRandomContext } from "../random/arrivedViaRandom.ts";
import { FakeRegistryProvider, fakeRegistry } from "../test/fakeRegistry.tsx";
import { PackagePage } from "./PackagePage.tsx";

vi.mock("../registry/RegistryProvider.tsx", () => import("../test/fakeRegistry.tsx"));

type Props = RouteComponentProps<{ name: string }>;

/** Renders cli/cli from a loaded registry, as the layout says it was or wasn't reached via Random. */
async function renderPage({ arrivedViaRandom }: { arrivedViaRandom: boolean }) {
  const props: Props = {
    route: {} as Props["route"],
    params: { name: "cli/cli" },
    state: undefined,
    setState: async () => {},
    setStateSync: () => {},
    resetState: async () => {},
    resetStateSync: () => {},
    info: undefined,
    isPending: false,
  };
  const routes = [route({ path: "/*", component: () => <PackagePage {...props} /> })];
  const screen = await render(
    <FakeRegistryProvider
      value={fakeRegistry({ status: "done", packages: [testPackage("cli/cli")] })}
    >
      <ArrivedViaRandomContext value={arrivedViaRandom}>
        <RouteDisplay routes={routes} />
      </ArrivedViaRandomContext>
    </FakeRegistryProvider>,
  );
  await expect.element(screen.getByRole("heading", { level: 1 })).toHaveTextContent("cli/cli");
  return { screen };
}

test("a page reached via Random says so above the name", async () => {
  const { screen } = await renderPage({ arrivedViaRandom: true });
  await expect.element(screen.getByText("Random pick")).toBeVisible();
  // Rolling again lives in the header, not on the page.
  await expect.element(screen.getByRole("link", { name: /again/i })).not.toBeInTheDocument();
});

test("a page reached any other way does not", async () => {
  const { screen } = await renderPage({ arrivedViaRandom: false });
  await expect.element(screen.getByText("Random pick")).not.toBeInTheDocument();
});
