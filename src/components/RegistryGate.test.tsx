import { useState } from "react";
import { expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { testPackage } from "../packages/testPackage.ts";
import { HttpError } from "../registry/errorMessage.ts";
import { FakeRegistryProvider, fakeRegistry } from "../test/fakeRegistry.tsx";
import { PageErrorBoundary } from "./PageErrorBoundary.tsx";
import { RegistryGate } from "./RegistryGate.tsx";

vi.mock("../registry/RegistryProvider.tsx", () => import("../test/fakeRegistry.tsx"));

const packages = [testPackage("cli/cli"), testPackage("junegunn/fzf"), testPackage("jqlang/jq")];

function Throw({ error }: { error: unknown }): never {
  throw error;
}

test('status "error" shows the registry error box with Retry instead of the page', async () => {
  const retry = vi.fn();
  const screen = await render(
    <FakeRegistryProvider
      value={fakeRegistry({ status: "error", error: new HttpError(503), retry })}
    >
      <RegistryGate>
        <p>Page</p>
      </RegistryGate>
    </FakeRegistryProvider>,
  );
  const alert = screen.getByRole("alert");
  await expect.element(alert.getByText("Couldn't load the registry.")).toBeVisible();
  await expect
    .element(alert.getByText("raw.githubusercontent.com answered HTTP 503."))
    .toBeVisible();
  await expect.element(screen.getByText("Page")).not.toBeInTheDocument();

  await alert.getByRole("button", { name: "Retry" }).click();
  expect(retry).toHaveBeenCalledOnce();
});

test('a child throwing the current load failure before "error" arrives shows the same box', async () => {
  // The snapshot React sees still says "loading", but the store already knows the failure.
  const failure = new TypeError("network error");
  const screen = await render(
    <PageErrorBoundary>
      <FakeRegistryProvider
        value={fakeRegistry({
          status: "loading",
          packages,
          isLoadFailure: (error) => error === failure,
        })}
      >
        <RegistryGate>
          <Throw error={failure} />
        </RegistryGate>
      </FakeRegistryProvider>
    </PageErrorBoundary>,
  );
  const alert = screen.getByRole("alert");
  await expect.element(alert.getByText("Couldn't load the registry.")).toBeVisible();
  await expect
    .element(
      alert.getByText(
        "The connection to raw.githubusercontent.com was interrupted after 3 packages.",
      ),
    )
    .toBeVisible();
  await expect.element(alert.getByRole("button", { name: "Retry" })).toBeVisible();
  await expect
    .element(screen.getByText("Something went wrong on this page."))
    .not.toBeInTheDocument();
});

test("any other error propagates to the outer (page) boundary", async () => {
  const failure = new TypeError("network error");
  const screen = await render(
    <PageErrorBoundary>
      <FakeRegistryProvider
        value={fakeRegistry({ status: "loading", isLoadFailure: (error) => error === failure })}
      >
        <RegistryGate>
          <Throw error={new Error("render bug")} />
        </RegistryGate>
      </FakeRegistryProvider>
    </PageErrorBoundary>,
  );
  const alert = screen.getByRole("alert");
  await expect.element(alert.getByText("Something went wrong on this page.")).toBeVisible();
  await expect.element(alert.getByText("Error: render bug", { exact: true })).toBeVisible();
  await expect.element(screen.getByRole("button", { name: "Retry" })).not.toBeInTheDocument();
});

test("Retry calls retry and, with the new attempt, renders the page again", async () => {
  const failure = new TypeError("network error");
  const attempts = [new Promise<never>(() => {}), new Promise<never>(() => {})] as const;
  const retry = vi.fn();

  function Harness() {
    const [attempt, setAttempt] = useState<0 | 1>(0);
    const value = fakeRegistry({
      status: "loading",
      complete: attempts[attempt],
      isLoadFailure: (error) => attempt === 0 && error === failure,
      retry: () => {
        retry();
        setAttempt(1);
      },
    });
    return (
      <FakeRegistryProvider value={value}>
        <RegistryGate>{attempt === 0 ? <Throw error={failure} /> : <p>Page</p>}</RegistryGate>
      </FakeRegistryProvider>
    );
  }

  const screen = await render(<Harness />);
  await screen.getByRole("button", { name: "Retry" }).click();
  expect(retry).toHaveBeenCalledOnce();
  await expect.element(screen.getByText("Page")).toBeVisible();
  await expect.element(screen.getByRole("alert")).not.toBeInTheDocument();
});
