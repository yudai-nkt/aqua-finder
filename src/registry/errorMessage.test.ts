import { expect, test } from "vitest";
import { HttpError, registryErrorDetail } from "./errorMessage.ts";

test("HTTP errors name the status", () => {
  expect(registryErrorDetail(new HttpError(404), 0)).toBe(
    "raw.githubusercontent.com answered HTTP 404.",
  );
});

test("failures before any package say the registry could not be reached", () => {
  expect(registryErrorDetail(new TypeError("Failed to fetch"), 0)).toBe(
    "Couldn't reach raw.githubusercontent.com. Check your connection.",
  );
});

test("failures mid-stream say how far loading got", () => {
  expect(registryErrorDetail(new TypeError("network error"), 1362)).toBe(
    "The connection to raw.githubusercontent.com was interrupted after 1,362 packages.",
  );
});
