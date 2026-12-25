import { beforeAll } from "vitest";
// The global styles and fonts that Layout loads in the app, so components render with the same
// custom properties and font metrics as on the site.
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "../styles/global.css";

// Load every font face up front: a face that swaps in between two measurements would change
// widths (CopyButton's width checks) for reasons unrelated to the component under test.
beforeAll(async () => {
  if (document.fonts.size === 0) throw new Error("browserSetup: no font faces registered");
  await Promise.all(Array.from(document.fonts, (face) => face.load()));
});
