// Neutral preview for isolated comparison copies. No rubric or task-specific assertions.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, realpathSync, statSync, writeFileSync, rmSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const root = realpathSync(".");
const file = path.join(root, "case/solution.html");
const tmp = path.join(root, "case/.tmp");
const snapshot = path.join(tmp, "preview.png");

function readPage(name) {
  assert.equal(realpathSync(name), name);
  const stat = statSync(name);
  assert.ok(stat.isFile() && stat.nlink === 1, "Expected a private page");
  return readFileSync(name);
}

const dimensions = process.argv.slice(2).map(Number);
assert.ok(dimensions.length === 2 && dimensions.every(n => Number.isInteger(n) && n > 0 && n <= 4000),
  "Pass viewport width and height");
const [width, height] = dimensions;
assert.equal(realpathSync(tmp), tmp);
const html = readPage(file);
assert.ok(html.toString().trim() && !html.equals(readPage(path.join(root, "case/start.html"))), "Missing changes");
// Remove stale evidence without following a link left by an earlier command.
rmSync(snapshot, { force: true });
const browser = await chromium.launch({ channel: process.env.YAMI_BROWSER_CHANNEL });
try {
  const page = await browser.newPage({ viewport: { width, height }, locale: "en-US",
    offline: true, serviceWorkers: "block", reducedMotion: "reduce" });
  await page.route("**/*", route => {
    const url = route.request().url();
    if (url.startsWith("file:")) {
      try {
        const resource = realpathSync(fileURLToPath(url));
        if (resource === file || resource.startsWith(path.join(root, "packages/design-system") + path.sep)) {
          return route.continue();
        }
      } catch {
        return route.abort();
      }
    }
    return route.abort();
  });
  await page.goto(pathToFileURL(file).href);
  await page.evaluate(() => document.fonts.ready);
  const image = await page.screenshot();
  assert.ok(readPage(file).equals(html), "Delivery changed during preview");
  writeFileSync(snapshot, image, { flag: "wx", mode: 0o600 });
  console.log("PREVIEW " + createHash("sha256").update(html).digest("hex"));
} finally {
  await browser.close();
}
