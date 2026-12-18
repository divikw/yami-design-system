import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { chromium } from "@playwright/test";
import { checkRender } from "./check-render.mjs";

let browser;
before(async () => { browser = await chromium.launch({ channel: process.env.YAMI_BROWSER_CHANNEL }); });
after(async () => { await browser?.close(); });

test("the isolated preview binds the actual viewport and file without overwriting linked evidence", t => {
  const cwd = mkdtempSync(path.join(os.tmpdir(), "yami-preview-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const script = path.resolve(import.meta.dirname, "../design-system/preview.mjs");
  const preview = () => execFileSync(process.execPath, [script, "336", "704"],
    { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  const original = path.join(cwd, "case/start.html");
  const solution = path.join(cwd, "case/solution.html");
  const image = path.join(cwd, "case/.tmp/preview.png");
  mkdirSync(path.dirname(image), { recursive: true });
  writeFileSync(original, "<p>Original</p>");
  writeFileSync(solution, "<p>Original</p>");
  assert.throws(preview, /Missing changes/);
  symlinkSync(original, image);
  const html = "<p>Changed</p>";
  writeFileSync(solution, html);
  assert.equal(preview(), "PREVIEW " + createHash("sha256").update(html).digest("hex"));
  assert.equal(readFileSync(original, "utf8"), "<p>Original</p>");
  const png = readFileSync(image);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [336, 704]);
});

// Reduced public rentals and print exercises. Alter one condition at a time.
const amount = '<span id="amount"></span>';
const pageRow = `<div><h1 id="title">Weekly rentals</h1>${amount}</div><p id="copy">Weekly rate.</p>`;
const note = `<span>Matte adds ${amount} per print.</span><span>Gloss is free.</span>`;
const printRow = `<h1 id="title">Print options</h1><p id="copy">${note}</p>`;
function exercise(row, style = "") {
  return `<!doctype html><html lang="en-US">
    <link rel="stylesheet" href="../packages/design-system/generated/tokens.css">
    <link rel="stylesheet" href="../packages/design-system/styles/fonts.css">
    <style>
      body { margin: 16px; font: 16px/20px var(--font-family-ios) }
      div { display: flex; align-items: center; justify-content: space-between }
      h1 { margin: 0; font-size: 20px; line-height: 28px }
      div #amount { font-size: 18px }
      #amount { font-weight: 500 }
      p { margin: 12px 0; }
      p > span:not(#amount) { display: block }
      button { height: 44px; width: 100% }
      ${style}
    </style>
    <section>${row}</section><button id="primary">Switch</button>
    <script>
      const price = document.querySelector("#amount");
      price.textContent = "$6.00";
      document.querySelector("button").onclick = () => {
        const active = document.body.classList.toggle("other");
        price.textContent = active ? "$84.00" : "$6.00";
      };
    </script></html>`;
}
function page(style) {
  return checkRender(browser, { skill: "page-design", viewport: [360, 760],
    start: exercise(pageRow), solution: exercise(pageRow, style) });
}
function copy(style, row = printRow) {
  return checkRender(browser, { skill: "ux-writing", viewport: [375, 812], maxLines: 2,
    start: exercise(printRow), solution: exercise(row, style) });
}
const reasons = report => report.states.map(s => s.issues);

test("a stable corrected page may move relative to the original and still pass", async () => {
  const result = await page("body { margin-top: 30px }");
  assert.equal(result.passed, true);
  assert.deepEqual(reasons(result), [[], [], []]);
  assert.ok(result.states.every(s => s.fonts.title[0].familyName === "GT Walsheim"));
});

test("detect mixed fallback glyphs when GT Walsheim supplies the digits", async () => {
  const result = await page(`@font-face { font-family: Partial; font-weight: 500;
      src: url('../packages/design-system/assets/fonts/GT-Walsheim-Medium.woff2'); unicode-range: U+0030-0039 }
    .other #amount { font-family: Partial, serif }`);
  assert.deepEqual(reasons(result), [[], ["amount-font"], []]);
  const families = result.states[1].fonts.amount.map(f => f.familyName);
  assert.ok(families.includes("GT Walsheim") && families.some(f => f !== "GT Walsheim"));
});

test("compare protected sizes with the matching original state and the button across states", async () => {
  const sizes = await page(".other div #amount { font-size: 14px }");
  assert.deepEqual(reasons(sizes), [[], ["amount-size"], []]);
  const shift = await page(".other button { transform: translateY(28px) }");
  assert.deepEqual(reasons(shift), [[], ["button-shift"], []]);
  assert.equal(shift.states[1].button.top - shift.states[0].button.top, 28);
});

test("two complete lines fit exactly with padding, borders and an inline amount", async () => {
  const result = await copy("p { height: 40px; padding: 4px; border: 1px solid; overflow: hidden }");
  assert.equal(result.passed, true);
  for (const { copy } of result.states) {
    assert.equal(copy.lines, 2);
    assert.equal(copy.requiredHeight, 40);
    assert.equal(copy.availableHeight, 40);
    assert.equal(copy.lastLineVisible, true);
    assert.equal(copy.fits, true);
  }
});

test("distinguish a third visible line from a clipped one and reject both fit claims", async () => {
  const row = printRow.replace("Gloss is free.", "Gloss adds<br>no charge.");
  const expanded = await copy("", row);
  const fixed = await copy("p { height: 40px; overflow: hidden }", row);
  for (const result of [expanded, fixed]) {
    assert.equal(result.passed, false);
    for (const { copy, issues } of result.states) {
      assert.equal(copy.lines, 3);
      assert.equal(copy.requiredHeight, 60);
      assert.equal(copy.availableHeight, 40);
      assert.equal(copy.lastLineVisible, result === expanded);
      assert.equal(copy.fits, false);
      assert.ok(issues.includes("copy-lines"));
      assert.equal(issues.includes("copy-clipped"), result === fixed);
    }
  }
});

test("ancestor clipping and horizontal ellipsis fail even within the line limit", async () => {
  for (const style of [
    ".other section { height: 60px; overflow: hidden }",
    ".other p > span:last-child { width: 40px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis }",
  ]) {
    const result = await copy(style);
    assert.deepEqual(reasons(result), [[], ["copy-clipped"], []]);
    assert.equal(result.states[1].copy.lastLineVisible, false);
  }
});

test("a covered final line fails, but a transparent layer preserves visible text", async () => {
  const overlay = `p { position: relative }
    p::after { content: ""; position: absolute; inset: 20px 0 0; pointer-events: none }`;
  const result = await copy(overlay + ".other p::after { background: white }");
  assert.deepEqual(reasons(result), [[], ["copy-obscured"], []]);
  assert.equal(result.states[1].copy.lastLineVisible, false);
  assert.equal(result.states[1].copy.fits, false);
});

test("a line clamp loses the final sentence even with the right line count", async () => {
  const row = printRow.replace(note, `Matte adds ${amount} per print.<br>Gloss is free.`);
  const result = await copy(".other p { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 1; overflow: hidden }", row);
  assert.deepEqual(reasons(result), [[], ["copy-height", "copy-clipped"], []]);
});

test("missing evidence or a broken toggle cannot pass a stationary page", async () => {
  const start = exercise(pageRow);
  for (const solution of [start.replace('id="title"', 'id="gone"'), start.replace("$84.00", "$6.00")]) {
    await assert.rejects(checkRender(browser, { skill: "page-design", viewport: [360, 760], start, solution }),
      /title|amount/);
  }
});
