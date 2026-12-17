import { execFileSync, spawn, spawnSync } from "node:child_process";
import { existsSync, realpathSync } from "node:fs";
import { createInterface } from "node:readline";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, expect } from "@playwright/test";
import { compareDirections, readShelf } from "./shopping-review.mjs";
import { captureView, compareViews, scanAccessibility } from "./audit.mjs";
import { checkDesignFile } from "./check-design.mjs";

export function assertCoverage(files, output) {
  const covered = new Set(output.split(/\r?\n/).map(line => path.resolve(line)));
  for (const file of files) {
    if (covered.has(path.resolve(file))) continue;
    // tsc may report a logical checkout path (for example /var vs /private/var on macOS).
    const sameFile = existsSync(file) && [...covered].some(candidate =>
      path.basename(candidate) === path.basename(file) && existsSync(candidate) &&
      realpathSync(candidate) === realpathSync(file));
    if (!sameFile) throw new Error(`Canvas typecheck omitted ${file}`);
  }
}

export function checkSources(files) {
  const sources = Object.keys(files).filter(file => /\.tsx?$/.test(file));
  if (!sources.some(file => /\.stories\.tsx?$/.test(file))) throw new Error("Missing story in source ZIP");
  if (!existsSync("apps/canvas/next-env.d.ts")) {
    execFileSync("pnpm", ["--dir", "apps/canvas", "exec", "next", "typegen"], { stdio: "inherit" });
  }
  const result = spawnSync("pnpm", ["exec", "tsc", "--noEmit", "-p", "apps/canvas", "--incremental", "false", "--listFiles"],
    { encoding: "utf8", maxBuffer: 16 * 1024 * 1024, stdio: ["ignore", "pipe", "inherit"] });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    console.error(result.stdout.split(/^\//m)[0]);
    throw new Error("Canvas typecheck failed");
  }
  assertCoverage(sources, result.stdout);
  execFileSync("pnpm", ["exec", "eslint", "--no-ignore", ...sources], { stdio: "inherit" });
  let errors = 0;
  const warnings = [];
  for (const [filename, source] of Object.entries(files)) {
    if (!/\.(tsx?|css)$/.test(filename)) continue;
    for (const issue of checkDesignFile(filename, source.toString("utf8"))) {
      console.warn(`${filename}:${issue.locations[0]?.line ?? 1} [${issue.severity}] ${issue.ruleId}: ${issue.message}`);
      if (issue.severity === "error") errors++;
      else warnings.push({ filename, rule: issue.ruleId, message: issue.message });
    }
  }
  if (errors) throw new Error(`${errors} design violations`);
  console.log(`Canvas types and ESLint covered ${sources.length} source files. Design rules passed.`);
  return { sources, warnings };
}

// Sample the rendered glyphs. A CSS family name alone can hide local fallbacks.
async function renderedFonts(page, selector) {
  const session = await page.context().newCDPSession(page);
  try {
    await session.send("DOM.enable");
    await session.send("CSS.enable");
    const { root } = await session.send("DOM.getDocument");
    const fonts = {};
    for (const target of ["h1", "h2", "p", '[data-slot="product-card-price"]']) {
      const { nodeId } = await session.send("DOM.querySelector", { nodeId: root.nodeId, selector: selector + " " + target });
      if (!nodeId) continue;
      const result = await session.send("CSS.getPlatformFontsForNode", { nodeId });
      const families = result.fonts.map(font => font.familyName).sort();
      if (!families.length) continue;
      fonts[target] = families;
      const sample = await page.locator(selector + " " + target).first().evaluate(el => ({
        text: el.innerText, yami: getComputedStyle(el).getPropertyValue("--font-family-ios"),
      }));
      const editorial = target.startsWith("h") && families.some(name => name.startsWith("Source Serif 4"));
      if (sample.yami && /[a-z0-9]/i.test(sample.text) && !editorial &&
          !families.some(name => name.replace(/\s/g, "").toLowerCase() === "gtwalsheim"))
        throw new Error("Expected GT Walsheim on " + target + ", rendered " + families.join(", "));
    }
    return fonts;
  } finally {
    await session.detach();
  }
}

async function checkContent(root) {
  const issues = await root.evaluate(async element => {
    await document.fonts.ready;
    const problems = [];
    if (!element.innerText.trim() && !element.querySelector("img,svg,canvas,video,input")) problems.push("Empty preview");
    const visible = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    if (![element, ...element.querySelectorAll("*")].some(el =>
      (el.matches("img,svg,canvas,video,input") || [...el.childNodes].some(n => n.nodeType === 3 && n.data.trim())) &&
      visible(el) && el.getClientRects().length)) problems.push("Invisible prototype content");
    if (Math.max(element.scrollWidth - element.clientWidth, document.documentElement.scrollWidth - innerWidth) > 1)
      problems.push("Horizontal overflow");
    const images = [...element.querySelectorAll("img")].filter(img => img.getClientRects().length);
    await Promise.all(images.map(async img => {
      const previous = img.getAttribute("loading");
      try {
        if (img.loading === "lazy") img.loading = "eager";
        await img.decode();
      } catch {
        problems.push("Broken image: " + img.alt);
      } finally {
        if (previous === null) img.removeAttribute("loading");
        else img.setAttribute("loading", previous);
      }
    }));
    return problems;
  }, undefined, { timeout: 15000 });
  if (issues.length) throw new Error(issues.join("\n"));
}

export const matchers = ["toHaveText", "toContainText", "toHaveCount", "toHaveValue"];

async function exercisePrototype(page, root, selector, qa) {
  const names = Object.freeze(qa.outcomes);
  if (!Array.isArray(names) || !names.length || names.some(name => typeof name !== "string" || !name.trim()) ||
      new Set(names).size !== names.length || typeof qa.default !== "function")
    throw new Error("Export unique outcomes and a default exercise function in .qa.mjs");

  const scope = selector + ', [role="dialog"], [role="alertdialog"], [role="status"], [role="alert"], [role="menu"]';
  await page.evaluate(scope => {
    window.__yamiActions = 0;
    for (const type of ["click", "keydown", "input"]) document.addEventListener(type, event => {
      if (event.isTrusted && event.target.closest(scope)) window.__yamiActions++;
    }, { capture: true });
  }, scope);
  const results = [];
  async function outcome(name, action, locator, matcher, expected) {
    if (!names.includes(name) || results.some(result => result.name === name))
      throw new Error("Undeclared or repeated outcome: " + name);
    if (!matchers.includes(matcher) || (matcher === "toHaveCount"
      ? !Number.isInteger(expected) || expected < 0 : typeof expected !== "string" || !expected.trim()))
      throw new Error("Use a text, value or count outcome with a concrete expected value: " + name);
    const assertion = expect(locator, name);
    try {
      await assertion.not[matcher](expected, { timeout: 150 });
    } catch (error) {
      throw new Error("Outcome already satisfied before action: " + name, { cause: error });
    }
    const before = await page.evaluate(() => window.__yamiActions);
    await action();
    if (!await page.evaluate(n => window.__yamiActions > n, before))
      throw new Error("No trusted prototype action for " + name);
    await assertion[matcher](expected);
    if (!await locator.evaluateAll((elements, scope) => elements.every(el => el.closest(scope)), scope))
      throw new Error("Outcome outside prototype: " + name);
    results.push({ name, matcher, expected });
  }
  await qa.default({ page, root, expect, outcome, checkContent: () => checkContent(root) });
  for (const name of names) {
    if (!results.some(result => result.name === name)) throw new Error("Missing outcome: " + name);
  }
  return results;
}

export async function checkRender(page, url, selector, qa, screenshot) {
  const errors = [];
  const record = error => errors.push(error.message);
  const log = message => { if (message.type() === "error") errors.push(message.text().slice(0, 400)); };
  page.on("pageerror", record);
  page.on("console", log);
  let fonts, view, shopping;
  const accessibility = {};
  let outcomes = [];
  try {
    const response = await page.goto(url, { timeout: 90000 });
    if (response && !response.ok()) throw new Error(`HTTP ${response.status()}`);
    await page.locator(selector + ", .prototype-unavailable").first().waitFor({ timeout: 10000 });
    if (await page.locator(".prototype-unavailable").count()) throw new Error("Canvas variant or page unavailable");
    const root = page.locator(selector);
    await checkContent(root);
    fonts = await renderedFonts(page, selector);
    shopping = await readShelf(root);
    if (shopping?.warnings.length) console.warn("Review product selection and layout:", shopping.warnings);
    if (screenshot) {
      if (selector === "#screen") await checkOfflineLayout(page);
      view = await captureView(page, root, screenshot);
    }
    accessibility.initial = await scanAccessibility(page, selector, "initial");
    const interactive = await root.locator("button, a[href], input, select, textarea, [role=button], [role=tab]").count();
    if (interactive && !qa) throw new Error("Missing interaction test. Add a sibling <story>.qa.mjs");
    if (qa) {
      outcomes = await exercisePrototype(page, root, selector, qa);
      await checkContent(root);
      accessibility.final = await scanAccessibility(page, selector, "final");
    }
  } catch (error) {
    errors.push(error.message);
  } finally {
    page.off("pageerror", record);
    page.off("console", log);
  }
  if (errors.length) throw new Error(`${url}: ${errors.join("\n")}`);
  return { fonts, outcomes, accessibility, shopping, view };
}

async function canvasOrigin(server) {
  const lines = createInterface({ input: server.stdout, signal: AbortSignal.timeout(30000) });
  for await (const line of lines) {
    const url = line.match(/http:\/\/127\.0\.0\.1:\d+/);
    if (url) {
      server.stdout.resume();
      return url[0];
    }
  }
  throw new Error("Canvas failed to start. Check the Next.js dev lock in apps/canvas.");
}

export function previewViewports(mobile) {
  return mobile ? [[390, 900], [360, 900]] : [[1440, 900], [1280, 900], [1366, 768], [1024, 768]];
}

export async function previewTargets(page) {
  const data = await page.locator("#preview[data-targets]").getAttribute("data-targets", { timeout: 5000 });
  const targets = JSON.parse(data);
  if (!Array.isArray(targets) || !targets.length) throw new Error("No preview targets");
  return targets;
}

export async function checkOfflineLayout(page) {
  const fillsViewport = await page.locator("#screen").evaluate(el => {
    const rect = el.getBoundingClientRect();
    return rect.top === 0 && Math.abs(rect.height - innerHeight) < 1;
  });
  if (!fillsViewport || await page.locator("#preview > nav[popover]").isVisible())
    throw new Error("Offline preview must fill the viewport with the design switcher closed");
}

export async function verifyPreview(htmlPath, evidenceDir, qa) {
  const browser = await chromium.launch();
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-H", "127.0.0.1", "-p", "0"],
    { cwd: "apps/canvas", stdio: ["ignore", "pipe", "inherit"] });
  try {
    const origin = await canvasOrigin(server);
    const offline = await browser.newPage({ offline: true });
    const results = [];
    const file = pathToFileURL(htmlPath).href;
    await offline.goto(file);
    const targets = await previewTargets(offline);
    await offline.close();
    for (const [index, { query, mobile }] of targets.entries()) {
      for (const [width, height] of previewViewports(mobile)) {
        const evidence = {};
        const views = {};
        for (const [url, selector, host] of [
          [origin + "/prototype?" + query, ".prototype-content", "canvas"],
          [file + "#" + query, "#screen", "offline"],
        ]) {
          const context = await browser.newContext({ viewport: { width, height }, offline: host === "offline",
            reducedMotion: "reduce" });
          const page = await context.newPage();
          page.setDefaultTimeout(8000);
          const screenshot = `${index}-${host}-${width}.png`;
          const { view, ...evidenceForHost } = await checkRender(page, url, selector, qa, path.join(evidenceDir, screenshot));
          evidence[host] = { screenshot, ...evidenceForHost };
          views[host] = view;
          await context.close();
        }
        if (JSON.stringify(evidence.canvas.fonts) !== JSON.stringify(evidence.offline.fonts))
          throw new Error("Rendered font mismatch: " + JSON.stringify(evidence));
        const visual = await compareViews(views.canvas, views.offline);
        results.push({ query, width, height, visual, ...evidence });
        console.log(`Canvas + offline passed at ${width}×${height}: ${query}`);
      }
    }
    const directions = compareDirections(results);
    for (const pair of directions) {
      if (pair.similar || pair.sameProducts !== true || pair.samePrices !== true) console.warn("Review variant comparison:", pair);
    }
    return { targets, checks: results, directions };
  } finally {
    server.kill();
    await browser.close();
  }
}
