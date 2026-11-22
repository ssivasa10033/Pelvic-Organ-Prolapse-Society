/**
 * Generates public/og.png, the social sharing card.
 *
 * Run with `npm run og`. The output is committed to the repo, so the
 * satori/resvg devDependencies are only needed by whoever regenerates the
 * image, not by CI or by a normal build. Keeping it out of the build also
 * keeps deploys fast and the production dependency surface small.
 */
import { readFileSync, writeFileSync } from "node:fs";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";

const font = (p) => readFileSync(new URL(`../node_modules/${p}`, import.meta.url));
const fraunces = font("@fontsource/fraunces/files/fraunces-latin-600-normal.woff");
const atkinson = font(
  "@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff",
);

const PAPER = "#fbf9f5";
const INK = "#1b221e";
const CLAY = "#8d4a5d";
const FOREST = "#2b4a3a";

const el = (type, props, ...children) => ({
  type,
  props: { ...props, children: children.length > 1 ? children : children[0] },
});

const svg = await satori(
  el(
    "div",
    {
      style: {
        width: "1200px",
        height: "630px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        background: PAPER,
        padding: "80px 96px",
        borderBottom: `16px solid ${CLAY}`,
      },
    },
    el(
      "div",
      {
        style: {
          fontFamily: "Atkinson",
          fontSize: "22px",
          letterSpacing: "4px",
          textTransform: "uppercase",
          color: CLAY,
          marginBottom: "28px",
        },
      },
      "Pelvic Organ Prolapse Support Society",
    ),
    el(
      "div",
      {
        style: {
          fontFamily: "Fraunces",
          fontSize: "76px",
          lineHeight: 1.12,
          color: INK,
          letterSpacing: "-2px",
          maxWidth: "900px",
        },
      },
      "You are not alone in this. And you never were.",
    ),
    el("div", {
      style: { width: "110px", height: "3px", background: FOREST, margin: "44px 0 32px" },
    }),
    el(
      "div",
      { style: { fontFamily: "Atkinson", fontSize: "28px", color: "#515c56", maxWidth: "820px" } },
      "Plain language information and real community support.",
    ),
  ),
  {
    width: 1200,
    height: 630,
    fonts: [
      { name: "Fraunces", data: fraunces, weight: 600, style: "normal" },
      { name: "Atkinson", data: atkinson, weight: 400, style: "normal" },
    ],
  },
);

const png = new Resvg(svg, { fitTo: { mode: "width", value: 1200 } }).render().asPng();
writeFileSync(new URL("../public/og.png", import.meta.url), png);
console.log(`public/og.png written (${(png.length / 1024).toFixed(0)} kB)`);
