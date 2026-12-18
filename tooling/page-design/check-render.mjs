// Offline Chromium checks for public two-state exercises with English UI and fixed line heights.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { chromium, expect } from "@playwright/test";
import { expectInView } from "./visible.mjs";

const design = path.resolve(import.meta.dirname, "../../packages/design-system");
const origin = "https://practice.invalid";
const assets = new Set([
  "generated/tokens.css", "styles/fonts.css", "styles/base.css",
  ...["Regular", "Medium", "Bold"].map(weight => "assets/fonts/GT-Walsheim-" + weight + ".woff2"),
]);

// Query text nodes, so a nested amount cannot mask a fallback in the surrounding prose.
async function renderedFonts(session, targets) {
  const { root } = await session.send("DOM.getDocument", { depth: -1 });
  const fonts = Object.fromEntries(targets.map(id => [id, []]));
  async function visit(node, owner) {
    const attrs = node.attributes ?? [];
    for (let i = 0; i < attrs.length; i += 2) {
      if (attrs[i] === "id" && targets.includes(attrs[i + 1])) owner = attrs[i + 1];
    }
    if (owner && node.nodeType === 3 && node.nodeValue.trim()) {
      const result = await session.send("CSS.getPlatformFontsForNode", { nodeId: node.nodeId });
      fonts[owner].push(...result.fonts.filter(font => font.glyphCount > 0));
    }
    for (const child of node.children ?? []) await visit(child, owner);
  }
  await visit(root);
  return fonts;
}

// Runs inside Chromium. Count lines across all sentences, not per text node or inline amount.
function measureCopy(copy, maxLines) {
  const style = getComputedStyle(copy);
  const lineHeight = parseFloat(style.lineHeight);
  if (!(lineHeight > 0)) throw new Error("Expected an explicit copy line height");
  const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
  const boxHeight = copy.clientHeight - padding;
  const availableHeight = Math.min(boxHeight, maxLines * lineHeight);
  const parts = [];
  const walker = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let missing = false, lastMissing = false;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent.trim()) continue;
    const parent = node.parentElement;
    range.selectNodeContents(node);
    const boxes = [...range.getClientRects()].filter(r => r.width && r.height);
    lastMissing = !boxes.length;
    missing ||= lastMissing;
    const shown = parent.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    // A fixed or clamped ancestor can cut off a line even when #copy fits its own box.
    let left = 0, top = 0, right = innerWidth, bottom = innerHeight;
    for (let el = parent; el; el = el.parentElement) {
      const css = getComputedStyle(el);
      if (css.display === "inline") continue;
      const rect = el.getBoundingClientRect();
      if (css.overflowX !== "visible") {
        const x = rect.left + el.clientLeft;
        left = Math.max(left, x);
        right = Math.min(right, x + el.clientWidth);
      }
      if (css.overflowY !== "visible") {
        const y = rect.top + el.clientTop;
        top = Math.max(top, y);
        bottom = Math.min(bottom, y + el.clientHeight);
      }
    }
    for (const r of boxes) {
      const visible = shown && r.top >= top - 0.5 && r.bottom <= bottom + 0.5 &&
        r.left >= left - 0.5 && r.right <= right + 0.5;
      parts.push({ center: (r.top + r.bottom) / 2, visible, rect: r });
    }
  }
  if (!parts.length) throw new Error("Missing copy text measurements");
  const rows = [];
  for (const part of parts.sort((a, b) => a.center - b.center)) {
    if (!rows.length || part.center - rows.at(-1).center > lineHeight / 2) {
      rows.push({ center: part.center, rects: [], visible: true });
    }
    rows.at(-1).rects.push(part.rect);
    rows.at(-1).visible &&= part.visible;
  }
  const lines = rows.length;
  // scrollHeight includes unused space in a tall fixed box. Use it only for actual overflow.
  const requiredHeight = Math.max(lines * lineHeight,
    Math.round(rows.at(-1).center - rows[0].center + lineHeight),
    copy.scrollHeight > copy.clientHeight ? copy.scrollHeight - padding : 0);
  const last = rows.at(-1);
  const lastLineVisible = !lastMissing && last.visible;
  const clipped = missing || rows.some(row => !row.visible);
  const x = Math.max(0, Math.floor(Math.min(...last.rects.map(r => r.left))));
  const y = Math.max(0, Math.floor(Math.min(...last.rects.map(r => r.top))));
  const width = Math.ceil(Math.max(...last.rects.map(r => r.right))) - x;
  const height = Math.ceil(Math.max(...last.rects.map(r => r.bottom))) - y;
  return { lines, maxLines, requiredHeight, boxHeight, availableHeight, lastLineVisible, clipped,
    clip: { x, y, width, height } };
}

async function inspectCopy(page, maxLines) {
  const { clip, ...copy } = await page.locator("#copy").evaluate(measureCopy, maxLines);
  // An opaque overlay can leave every Range intact. Compare the same pixels with only the ink removed.
  if (copy.lastLineVisible) {
    const ink = await page.screenshot({ clip });
    const style = "#copy, #copy * { -webkit-text-fill-color: transparent !important; text-shadow: none !important }";
    const blank = await page.screenshot({ clip, style });
    copy.lastLineVisible = !ink.equals(blank);
  }
  copy.fits = !copy.clipped && copy.lastLineVisible && copy.lines <= maxLines &&
    copy.requiredHeight <= copy.availableHeight + 0.5;
  return copy;
}

async function replay(browser, html, viewport, targets, maxLines) {
  const page = await browser.newPage({ viewport, offline: true, locale: "en-US",
    reducedMotion: "reduce", serviceWorkers: "block" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.setDefaultTimeout(2500);
  try {
    // Both documents use the same virtual case directory. Never serve adjacent files.
    const url = origin + "/case/index.html";
    await page.route("**/*", route => {
      const request = route.request().url();
      if (request === url) return route.fulfill({ contentType: "text/html; charset=utf-8", body: html });
      const prefix = origin + "/packages/design-system/";
      const file = request.slice(prefix.length);
      if (request.startsWith(prefix) && assets.has(file)) return route.fulfill({ path: path.join(design, file) });
      return route.abort();
    });
    await page.goto(url);
    const session = await page.context().newCDPSession(page);
    await session.send("DOM.enable");
    await session.send("CSS.enable");
    const states = [];
    const action = page.locator("#primary");
    for (const name of ["initial", "switched", "returned"]) {
      if (states.length) await action.click();
      await page.evaluate(async () => {
        await new Promise(requestAnimationFrame);
        await document.fonts.ready;
        await new Promise(requestAnimationFrame);
      });
      await expectInView(expect.configure({ timeout: 1500 }), action);
      const state = await page.evaluate(() => {
        const sizes = {};
        for (const id of ["title", "amount", "copy", "primary"]) {
          const nodes = document.querySelectorAll("#" + id);
          if (nodes.length !== 1 || !nodes[0].textContent.trim()) throw new Error("Expected one nonempty #" + id);
          sizes[id] = getComputedStyle(nodes[0]).fontSize;
        }
        const { top, left } = document.querySelector("#primary").getBoundingClientRect();
        return { sizes, button: { top, left }, amount: document.querySelector("#amount").textContent.trim() };
      });
      if (maxLines) state.copy = await inspectCopy(page, maxLines);
      states.push({ name, ...state, fonts: await renderedFonts(session, targets) });
    }
    assert.deepEqual(errors, [], "Page script error");
    const [first, other, last] = states;
    assert.ok(first.amount !== other.amount && first.amount === last.amount, "Expected amount switch and return");
    return states;
  } finally {
    await page.close();
  }
}

export async function checkRender(browser, { skill, viewport, start, solution, maxLines }) {
  const page = skill === "page-design";
  assert.ok(page || skill === "ux-writing", "Unknown skill");
  assert.ok(viewport.length === 2 && viewport.every(n => Number.isInteger(n) && n > 0 && n <= 4000), "Invalid viewport");
  assert.ok(page ? maxLines === undefined : Number.isInteger(maxLines) && maxLines > 0, "Specify max lines for copy only");
  const [width, height] = viewport;
  const targets = [page ? "title" : "copy", "amount"];
  const original = await replay(browser, start, { width, height }, targets, maxLines);
  const states = await replay(browser, solution, { width, height }, targets, maxLines);
  for (const [i, state] of states.entries()) {
    const issues = state.issues = [];
    const baseline = original[i];
    if (state.amount !== baseline.amount) issues.push("amount-value");
    for (const [id, fonts] of Object.entries(state.fonts)) {
      if (!fonts.length || fonts.some(font => !font.isCustomFont || font.familyName !== "GT Walsheim")) {
        issues.push(id + "-font");
      }
    }
    for (const [id, size] of Object.entries(state.sizes)) {
      if (size !== baseline.sizes[id]) issues.push(id + "-size");
    }
    // The corrected layout may move. Only movement within the corrected page is a defect.
    if (page && ["top", "left"].some(axis => Math.abs(state.button[axis] - states[0].button[axis]) > 1)) {
      issues.push("button-shift");
    }
    if (!page) {
      const copy = state.copy;
      if (copy.lines > maxLines) issues.push("copy-lines");
      else if (copy.requiredHeight > copy.availableHeight + 0.5) issues.push("copy-height");
      if (copy.clipped) issues.push("copy-clipped");
      else if (!copy.lastLineVisible) issues.push("copy-obscured");
    }
  }
  return { skill, viewport, original, states, passed: states.every(state => !state.issues.length) };
}

async function main() {
  const [skill, start, solution, width, height, lines, ...extra] = process.argv.slice(2);
  assert.ok(height && !extra.length, "Expected skill start.html solution.html width height [max-lines]");
  const browser = await chromium.launch({ channel: process.env.YAMI_BROWSER_CHANNEL });
  try {
    const result = await checkRender(browser, {
      skill, start: readFileSync(start, "utf8"), solution: readFileSync(solution, "utf8"),
      viewport: [Number(width), Number(height)], maxLines: lines === undefined ? undefined : Number(lines),
    });
    console.log(JSON.stringify(result, null, 2));
    if (!result.passed) process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

if (import.meta.main) {
  // An incomplete measurement is neither a clean page nor a confirmed design defect.
  try {
    await main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
