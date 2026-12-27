import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

const svg = readFileSync(new URL("./teardrops.svg", import.meta.url), "utf8");
const css = readFileSync(new URL("../pages/Layout.module.css", import.meta.url), "utf8");

/** The tile as drawn: the SVG's viewBox scaled to the CSS background-size. */
function renderedTips(): [number, number][] {
  const [, , vw, vh] = svg
    .match(/viewBox="([^"]+)"/)![1]!
    .split(/\s+/)
    .map(Number);
  const [, bw, bh] = css.match(/background-size:\s*([\d.]+)px\s+([\d.]+)px/)!.map(Number);
  // Each drop's path starts at its tip.
  return [...svg.matchAll(/<path d="M\s*([-\d.]+)[ ,]+([-\d.]+)/g)].map(([, x, y]) => [
    (Number(x) * bw!) / vw!,
    (Number(y) * bh!) / vh!,
  ]);
}

test("the teardrops sit on an equilateral triangle grid, within 1%", () => {
  const [top, left, right] = renderedTips();
  const dist = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const sides = [dist(left!, right!), dist(top!, left!), dist(top!, right!)];
  for (const side of sides) expect(Math.abs(side / sides[0]! - 1)).toBeLessThan(0.01);
});

test("the tile is a whole number of pixels, so drops split across its edges line up", () => {
  const [, bw, bh] = css.match(/background-size:\s*([\d.]+)px\s+([\d.]+)px/)!.map(Number);
  expect(Number.isInteger(bw)).toBe(true);
  expect(Number.isInteger(bh)).toBe(true);
});

test("the teardrops are 8% aqua", () => {
  expect(svg).toContain('fill="#0e7490"');
  expect(svg).toContain('fill-opacity="0.08"');
});
