// Supplement the v4 outcome checks with browser evidence across a named transition.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, expect } from "@playwright/test";
import sharp from "sharp";
import { expectInView } from "./visible.mjs";

function observe() {
  const log = [];
  const observer = new PerformanceObserver(list => collect(list.getEntries()));
  function collect(entries) {
    for (const entry of entries) log.push({
      ms: Math.round(entry.startTime), value: entry.value, recentInput: entry.hadRecentInput,
      moved: entry.sources.map(({ node, previousRect, currentRect }) => ({
        tag: node?.tagName, dx: currentRect.x - previousRect.x, dy: currentRect.y - previousRect.y
      }))
    });
  }
  observer.observe({ type: "layout-shift", buffered: true });
  window.__pageShifts = () => {
    collect(observer.takeRecords());
    return log.splice(0);
  };
}

// Ignore input-related entries only for the load score, never for the action log.
function loadScore(entries) {
  let start = -Infinity, last = -Infinity, sum = 0, peak = 0;
  for (const { ms, value, recentInput } of entries) {
    if (recentInput) continue;
    if (ms - last >= 1000 || ms - start >= 5000) {
      start = ms;
      sum = 0;
    }
    last = ms;
    sum += value;
    peak = Math.max(peak, sum);
  }
  return peak;
}

async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    await frame();
    const animations = document.getAnimations().filter(a =>
      a.playState === "running" && a.effect.getComputedTiming().endTime < Infinity);
    if (animations.length) await Promise.race([
      Promise.allSettled(animations.map(a => a.finished)),
      new Promise(resolve => setTimeout(resolve, 1000))
    ]);
    await frame();
  });
}

// Track painted positions too. LayoutShift alone can miss transforms and short-lived jumps.
function watch(selector) {
  let frame, missing = false;
  const samples = [];
  function read() {
    const el = document.querySelector(selector);
    if (!el?.getClientRects().length) { missing = true; return; }
    const { x, y, width, height } = el.getBoundingClientRect();
    samples.push({ x, y, width, height, scrollX, scrollY });
  }
  function sample() {
    read();
    frame = requestAnimationFrame(sample);
  }
  sample();
  window.__stopAnchor = () => {
    cancelAnimationFrame(frame);
    read();
    const first = samples[0];
    const last = samples.at(-1);
    if (!first) return { missing: true };
    const peak = key => samples.reduce((max, rect) => Math.max(max, Math.abs(rect[key] - first[key])), 0);
    return { first, last, missing, dx: last.x - first.x, dy: last.y - first.y, peakX: peak("x"), peakY: peak("y") };
  };
}

async function compare(image, previous, output) {
  const decode = bytes => sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const [a, b] = await Promise.all([decode(image), decode(readFileSync(previous))]);
  const { width, height, channels } = a.info;
  if (width !== b.info.width || height !== b.info.height) throw new Error("Different baseline viewport");
  let changed = 0;
  for (let i = 0; i < a.data.length; i += channels) {
    if (a.data.readUInt32LE(i) === b.data.readUInt32LE(i)) continue;
    changed++;
    a.data.writeUInt32LE(0xff0000ff, i);
  }
  if (changed) await sharp(a.data, { raw: { width, height, channels } }).png().toFile(output);
  return changed;
}

export async function runFlow(page, { url, dir, baseline, flow }) {
  mkdirSync(path.dirname(dir), { recursive: true });
  mkdirSync(dir); // A new run never overwrites a baseline or another run.
  const report = { viewport: page.viewportSize(), steps: [], failures: [], review: [] };
  const fail = message => report.failures.push(message);
  page.on("pageerror", error => fail(error.message));
  const check = expect.configure({ timeout: 2000 });
  page.setDefaultTimeout(5000);
  async function capture(record, label) {
    const file = label + ".png";
    const image = await page.screenshot({ path: path.join(dir, file), scale: "css" });
    record.image = file;
    if (baseline) {
      record.changedPixels = await compare(image, path.join(baseline, file), path.join(dir, label + ".diff.png"));
      if (record.changedPixels) report.review.push(label + ": changed pixels");
    }
  }
  async function step(name, { target, anchor, focus }, act) {
    if (!/^[a-z0-9-]+$/.test(name) || report.steps.some(s => s.name === name)) throw new Error("Invalid or repeated step");
    const record = { name, anchor, before: {}, after: {} };
    report.steps.push(record);
    if (target) await expectInView(check, target);
    if (anchor) await expectInView(check, page.locator(anchor));
    await capture(record.before, name + "-before");
    record.priorShifts = await page.evaluate(() => window.__pageShifts());
    if (anchor) await page.evaluate(watch, anchor);
    try {
      await act();
      await settle(page);
      if (focus) {
        await check(focus).toBeFocused();
        await expectInView(check, focus);
      }
      if (anchor) await expectInView(check, page.locator(anchor));
    } finally {
      if (anchor) {
        const movement = record.movement = await page.evaluate(() => window.__stopAnchor());
        if (movement.missing || movement.peakX > 1 || movement.peakY > 1) fail(name + ": unstable anchor");
      }
      record.shifts = await page.evaluate(() => window.__pageShifts());
      record.focus = await page.evaluate(() => ({
        tag: document.activeElement?.tagName, role: document.activeElement?.getAttribute("role"),
        focusVisible: document.activeElement?.matches(":focus-visible")
      }));
      await capture(record.after, name + "-after");
    }
  }
  try {
    await page.addInitScript(observe);
    const response = await page.goto(url, { timeout: 30000 });
    if (response && !response.ok()) throw new Error("Page failed to load: " + response.status());
    await settle(page);
    report.reducedMotion = await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
    report.loadShifts = await page.evaluate(() => window.__pageShifts());
    report.loadScore = loadScore(report.loadShifts);
    await flow({ page, expect: check, step });
    if (!report.steps.length) fail("No interaction measured");
    if (baseline) {
      const old = JSON.parse(readFileSync(path.join(baseline, "report.json"), "utf8"));
      const signature = r => JSON.stringify([r.viewport, r.reducedMotion, r.steps.map(s => [s.name, s.anchor])]);
      if (signature(report) !== signature(old)) fail("Baseline scenario mismatch");
    }
  } catch (error) {
    fail(error.message);
    await page.screenshot({ path: path.join(dir, "failure.png") }).catch(() => {});
  }
  report.status = report.failures.length ? "failed" : report.review.length ? "review" : "passed";
  writeFileSync(path.join(dir, "report.json"), JSON.stringify(report, null, 2));
  return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [input, script, output, prior] = process.argv.slice(2);
  if (!output) throw new Error("Expected offline.html flow.mjs new-output-dir [baseline-dir]");
  const { default: flow } = await import(pathToFileURL(path.resolve(script)).href);
  const url = pathToFileURL(path.resolve(input)).href;
  const browser = await chromium.launch({ channel: process.env.YAMI_BROWSER_CHANNEL });
  try {
    for (const width of [1366, 1024]) for (const reducedMotion of ["no-preference", "reduce"]) {
      const id = width + "x768-" + reducedMotion;
      const page = await browser.newPage({ viewport: { width, height: 768 }, offline: true, reducedMotion });
      const result = await runFlow(page, { url, flow, dir: path.join(output, id), baseline: prior && path.join(prior, id) });
      console.log(id, result.status, result.failures, result.review);
      if (result.status !== "passed") process.exitCode = 1;
      await page.context().close();
    }
  } finally {
    await browser.close();
  }
}
