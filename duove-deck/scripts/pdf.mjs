import { pathToFileURL } from "node:url";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { launch } from "./browser.mjs";

// out/duove-deck.pdf: one 1920 x 1080 page per click, each slide finished, for organizers who collect slides
const html = pathToFileURL(resolve("dist/index.html")).href;
mkdirSync("out", { recursive: true });
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto(`${html}?print`);
await page.waitForTimeout(1500); // the QR code and fonts settle
await page.pdf({ path: "out/duove-deck.pdf", width: "1920px", height: "1080px", printBackground: true, preferCSSPageSize: true });
await browser.close();
console.log("out/duove-deck.pdf");
