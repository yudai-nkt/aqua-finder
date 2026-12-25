import { route, RouteDisplay, type RouteComponentProps } from "@funstack/router";
import { expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { testPackage } from "../packages/testPackage.ts";
import { FakeRegistryProvider, fakeRegistry } from "../test/fakeRegistry.tsx";
import { PackagePage, type PackageRouteState } from "./PackagePage.tsx";

vi.mock("../registry/RegistryProvider.tsx", () => import("../test/fakeRegistry.tsx"));

type Props = RouteComponentProps<{ name: string }, PackageRouteState>;

/** Renders cli/cli from a loaded registry, with the given route props. */
async function renderPage({ state, info }: Pick<Props, "state" | "info">) {
  const setStateSync = vi.fn<Props["setStateSync"]>();
  const props: Props = {
    route: {} as Props["route"],
    params: { name: "cli/cli" },
    state,
    setState: async () => {},
    setStateSync,
    resetState: async () => {},
    resetStateSync: () => {},
    info,
    isPending: false,
  };
  // A router supplies the location (useLocation's entryId is this page's current entry); the
  // route props are the test's own, so each case controls state and info directly.
  const routes = [route({ path: "/*", component: () => <PackagePage {...props} /> })];
  const screen = await render(
    <FakeRegistryProvider
      value={fakeRegistry({ status: "done", packages: [testPackage("cli/cli")] })}
    >
      <RouteDisplay routes={routes} />
    </FakeRegistryProvider>,
  );
  await expect.element(screen.getByRole("heading", { level: 1 })).toHaveTextContent("cli/cli");
  return { screen, setStateSync };
}

test("arriving from Random offers Pull again and keeps the mark in the entry's state", async () => {
  const { screen, setStateSync } = await renderPage({
    state: undefined,
    info: { arrivedVia: "random" },
  });
  await expect.element(screen.getByRole("link", { name: "Pull again" })).toBeVisible();
  expect(setStateSync).toHaveBeenCalledExactlyOnceWith({ arrivedVia: "random" });
});

test("revisiting an entry marked in its state offers Pull again without writing it again", async () => {
  const { screen, setStateSync } = await renderPage({
    state: { arrivedVia: "random" },
    info: undefined,
  });
  await expect.element(screen.getByRole("link", { name: "Pull again" })).toBeVisible();
  expect(setStateSync).not.toHaveBeenCalled();
});

test("an entry marked in its state and by info writes nothing more", async () => {
  const { screen, setStateSync } = await renderPage({
    state: { arrivedVia: "random" },
    info: { arrivedVia: "random" },
  });
  await expect.element(screen.getByRole("link", { name: "Pull again" })).toBeVisible();
  expect(setStateSync).not.toHaveBeenCalled();
});

test.for([
  ["no info", undefined],
  ["another info", { arrivedVia: "search" }],
  ["a bare string", "random"],
  ["null", null],
] as const)("%s offers no Pull again and writes nothing", async ([, info]) => {
  const { screen, setStateSync } = await renderPage({ state: undefined, info });
  await expect.element(screen.getByRole("link", { name: "Pull again" })).not.toBeInTheDocument();
  expect(setStateSync).not.toHaveBeenCalled();
});
