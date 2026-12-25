import { describe, expect, test } from "vitest";
import { analyticsRoute, stripUrl } from "./analytics.ts";

describe("analyticsRoute", () => {
  test.each([
    ["/", "/"],
    ["/packages/BurntSushi/ripgrep", "/packages/[...name]"],
    ["/packages/NetApp/trident/tridentctl/", "/packages/[...name]"],
    ["/packages/a%20b/c", "/packages/[...name]"],
    ["/privacy", "/privacy"],
    ["/privacy/", "/privacy"],
  ])("%s → %s", (path, route) => {
    expect(analyticsRoute(path)).toBe(route);
  });

  test.each(["/packages/", "/random", "/random/", "/pakages/x"])("%s is not tracked", (path) => {
    expect(analyticsRoute(path)).toBeNull();
  });
});

describe("stripUrl", () => {
  test("drops query string and hash", () => {
    expect(stripUrl({ type: "pageview", url: "https://aqua-finder.vercel.app/?q=rg#x" }).url).toBe(
      "https://aqua-finder.vercel.app/",
    );
  });

  test("keeps other fields", () => {
    expect(
      stripUrl({ type: "pageview", url: "https://aqua-finder.vercel.app/privacy?x=1" }),
    ).toEqual({
      type: "pageview",
      url: "https://aqua-finder.vercel.app/privacy",
    });
  });

  test("falls back to cutting at ? or # when the URL does not parse", () => {
    expect(stripUrl({ type: "pageview", url: "/relative?q=1" }).url).toBe("/relative");
  });
});
