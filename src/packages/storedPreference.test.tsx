import { afterEach, expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { storedPreference } from "./storedPreference.ts";

afterEach(() => {
  vi.restoreAllMocks();
});

test("when localStorage throws, changes still apply for the session", async () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new DOMException("denied", "SecurityError");
  });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("denied", "SecurityError");
  });
  const usePreference = storedPreference("test:pref", (raw) => raw ?? "a", "a");
  function Probe() {
    const [value, setRaw] = usePreference();
    return (
      <button type="button" onClick={() => setRaw("b")}>
        value {value}
      </button>
    );
  }
  const screen = await render(<Probe />);
  await expect.element(screen.getByRole("button")).toHaveTextContent("value a");
  await screen.getByRole("button").click();
  await expect.element(screen.getByRole("button")).toHaveTextContent("value b");
});
