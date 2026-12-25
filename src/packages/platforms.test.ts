import { expect, test } from "vitest";
import { supportedPlatforms } from "./platforms.ts";

const both = ["amd64", "arm64"];

test("null means every OS on both arches", () => {
  expect(supportedPlatforms(null)).toEqual([
    { os: "darwin", arches: both },
    { os: "linux", arches: both },
    { os: "windows", arches: both },
  ]);
});

test("OS entries support every arch; unlisted OSes are absent", () => {
  expect(supportedPlatforms(["darwin", "linux"])).toEqual([
    { os: "darwin", arches: both },
    { os: "linux", arches: both },
  ]);
});

test("an arch entry adds that arch on every OS", () => {
  expect(supportedPlatforms(["darwin", "linux", "amd64"])).toEqual([
    { os: "darwin", arches: both },
    { os: "linux", arches: both },
    { os: "windows", arches: ["amd64"] },
  ]);
});

test("os/arch pairs add only that combination", () => {
  expect(supportedPlatforms(["linux/amd64"])).toEqual([{ os: "linux", arches: ["amd64"] }]);
  expect(supportedPlatforms(["darwin", "linux", "windows/amd64"])).toEqual([
    { os: "darwin", arches: both },
    { os: "linux", arches: both },
    { os: "windows", arches: ["amd64"] },
  ]);
});

test("order is always darwin, linux, windows", () => {
  expect(supportedPlatforms(["linux/amd64", "darwin"]).map((p) => p.os)).toEqual([
    "darwin",
    "linux",
  ]);
});

test("isSupported answers per OS/arch cell, including unsupported ones", async () => {
  const { isSupported } = await import("./platforms.ts");
  const envs = ["darwin", "linux", "amd64"];
  expect(isSupported(envs, "windows", "amd64")).toBe(true);
  expect(isSupported(envs, "windows", "arm64")).toBe(false);
  expect(isSupported(envs, "darwin", "arm64")).toBe(true);
  expect(isSupported(null, "windows", "arm64")).toBe(true);
  expect(isSupported(["linux/amd64"], "linux", "arm64")).toBe(false);
});
