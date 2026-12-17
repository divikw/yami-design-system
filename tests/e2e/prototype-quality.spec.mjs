import assert from "node:assert/strict";
import { test } from "@playwright/test";
import { checkRender } from "../../tooling/prototypes/verify-preview.mjs";
import { captureView, compareViews } from "../../tooling/prototypes/audit.mjs";

test("rejects a lost CSS mask even when the icon occupies less than 2% of the preview", async ({ page }) => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M3 6l5 5 5-5"/></svg>';
  await page.setContent('<main style="height:200px"><div style="background:gray;width:16px;height:16px"></div></main>');
  const root = page.locator("main");
  async function capture(url) {
    await root.locator("div").evaluate((icon, url) => {
      icon.style.maskImage = "";
      icon.style.maskImage = 'url("' + url + '")';
    }, url);
    return captureView(page, root);
  }
  const canvas = await capture("data:image/svg+xml," + encodeURIComponent(svg));
  const offline = await capture("data:image/svg+xml;base64," + Buffer.from(svg).toString("base64"));
  assert.equal(canvas.inlineMasks, 1);
  assert.equal((await compareViews(canvas, offline)).different, 0);
  await assert.rejects(compareViews(canvas, await capture("data:image/svg+xml," + svg)), /Lost inline image masks/);
});

test("rejects HTTP 200 shells, runtime exceptions and broken images", async ({ page }) => {
  await page.route("http://localhost/**", route => route.fulfill({
    contentType: "text/html",
    body: '<main class="prototype-content">' + ({
      "/ok": "<h1>Product list</h1>",
      "/empty": '<div class="prototype-unavailable">Missing</div>',
      "/error": "<h1>Products</h1><script>throw Error('source.candidates is not iterable')</script>",
      "/bad": '<img alt="broken" src="data:image/png,invalid" width="80" height="80">',
    })[new URL(route.request().url()).pathname] + "</main>",
  }));
  const check = path => checkRender(page, "http://localhost/" + path, ".prototype-content");
  await check("ok");
  await assert.rejects(check("empty"), /unavailable/i);
  await assert.rejects(check("error"), /source.candidates/);
  await assert.rejects(check("bad"), /image/i);
});

test("checks below-fold assets, console errors and the full interaction", async ({ page }) => {
  await page.route("http://localhost/**", route => route.fulfill({
    contentType: "text/html",
    body: '<main id="screen">' + ({
      "/late": '<h1>Top</h1><div style="height:2000px"></div><img loading="lazy" src="data:image/png,invalid" width="80" height="80">',
      "/console": "<h1>Top</h1><script>console.error('bad render')</script>",
      "/click": '<button onclick="throw Error(12345)">Add</button>',
      "/ok": '<button onclick="this.textContent=123">Add</button>',
    })[new URL(route.request().url()).pathname] + "</main>",
  }));
  const check = (path, exercise) => checkRender(page, "http://localhost/" + path, "#screen", exercise && { default: exercise, outcomes: ["add"] });
  await assert.rejects(check("late"), /image/i);
  await assert.rejects(check("console"), /bad render/);
  await assert.rejects(check("click", ({ root }) => root.getByRole("button").click()), /12345/);
  await assert.rejects(check("ok"), /interaction/i);
  await check("ok", async ({ root, outcome }) => {
    await outcome("add", () => root.getByRole("button").click(), root, "toHaveText", "123");
  });
});

test("requires a changed business result from a trusted prototype action", async ({ page }) => {
  await page.route("http://localhost/**", route => route.fulfill({
    contentType: "text/html",
    body: '<nav><button onclick="document.querySelector(\'output\').textContent=1">Toolbar</button></nav>' +
      '<main id="screen"><button onclick="this.nextElementSibling.textContent=1">Add</button><output>0</output></main>',
  }));
  const check = (exercise, outcomes = ["cart"]) =>
    checkRender(page, "http://localhost/", "#screen", { default: exercise, outcomes });
  await assert.rejects(check(({ root }) => root.getByRole("button").click()), /missing outcome/i);
  await assert.rejects(check(({ outcome, root }) => outcome("cart", () => page.locator("nav button").click(),
    root.locator("output"), "toHaveText", "1")), /prototype action/i);
  await assert.rejects(check(({ outcome, root }) => outcome("cart", () => root.locator("button").click(),
    root.locator("output"), "toHaveText", "0")), /already satisfied/i);
  const exercise = ({ outcome, root }) => outcome("cart", () => root.locator("button").click(),
    root.locator("output"), "toHaveText", "1");
  await assert.rejects(check(exercise, ["cart", "undo"]), /missing outcome.*undo/i);
  const result = await check(exercise);
  assert.deepEqual(result.outcomes, [{ name: "cart", matcher: "toHaveText", expected: "1" }]);
});

test("scopes axe to the prototype and blocks inaccessible controls before and after actions", async ({ page }) => {
  await page.route("http://localhost/**", route => route.fulfill({
    contentType: "text/html",
    body: '<nav><button></button></nav><main id="screen">' + ({
      "/ok": "<h1>Items</h1>",
      "/bad": "<h1>Items</h1><button></button>",
      "/late": '<button onclick="this.textContent=1;this.insertAdjacentHTML(\'afterend\',\'<button></button>\')">Add</button>',
    })[new URL(route.request().url()).pathname] + "</main>",
  }));
  const check = (name, qa) => checkRender(page, "http://localhost/" + name, "#screen", qa);
  await assert.rejects(check("bad"), /button-name/);
  const result = await check("ok");
  assert.ok(result.accessibility.initial.passes > 0);
  await assert.rejects(check("late", {
    outcomes: ["add"],
    default: ({ root, outcome }) => outcome("add", () => root.getByRole("button").click(),
      root.locator("button").first(), "toHaveText", "1"),
  }), /button-name/);
});

test("rejects invisible content and incorrect rendered YAMI UI fonts", async ({ page }) => {
  await page.route("http://localhost/**", route => route.fulfill({
    contentType: "text/html",
    body: '<main id="screen" style="--font-family-ios: GT Walsheim, sans-serif;font-family:Arial">' +
      (route.request().url().endsWith("hidden") ? '<p style="opacity:0">Empty</p>' : "<h1>Saved items</h1>") + "</main>",
  }));
  await assert.rejects(checkRender(page, "http://localhost/hidden", "#screen"), /invisible/i);
  await assert.rejects(checkRender(page, "http://localhost/font", "#screen"), /GT Walsheim/);
});

test("counts usable product cards, including the impact of an overlay on the first row", async ({ page }) => {
  const { readShelf } = await import("../../tooling/prototypes/shopping-review.mjs");
  await page.setContent(`<main><h1>Our picks</h1>
    <article data-pick-id="tea" data-pick-category="Drinks">
      <div data-slot="product-card">
        <span data-slot="product-card-price">$2</span>
        <button data-slot="product-card-add-button">Add</button>
      </div>
    </article>
    <article hidden><div data-slot="product-card"></div></article>
    <div id="cover" style="position:fixed;inset:0;background:white"></div></main>`);
  const root = page.locator("main");
  const covered = await readShelf(root);
  assert.equal(covered.ready, 0);
  assert.deepEqual(covered.warnings, ["no-visible-price-and-add"]);
  await page.locator("#cover").evaluate(el => el.remove());
  const visible = await readShelf(root);
  assert.equal(visible.ready, 1);
  assert.deepEqual(visible.products, ["tea"]);
  assert.deepEqual(visible.prices, ["$2"]);
  assert.deepEqual(visible.firstRowCategories, ["Drinks"]);
});

test("counts a scoped external add without borrowing a nearby product or unrelated action", async ({ page }) => {
  const { readShelf } = await import("../../tooling/prototypes/shopping-review.mjs");
  const tile = action => `<article data-pick-id="${action}">
    <div data-slot="product-card"><span data-slot="product-card-price">$2</span></div>
    <button>${action}</button></article>`;
  await page.setContent(`<main>${tile("Save")}${tile("Add to favorites")}<button>Add to cart</button></main>`);
  const root = page.locator("main");
  assert.equal((await readShelf(root)).ready, null);
  await page.setContent(`<main>${tile("Add to tray: Pocky, $2.49")}${tile("Remove")}</main>`);
  assert.equal((await readShelf(root)).ready, 1);
  await root.locator("button").first().evaluate(button => { button.disabled = true; });
  assert.equal((await readShelf(root)).ready, 0);
  await root.locator("button").last().evaluate(button => button.setAttribute("data-pick-add", ""));
  assert.equal((await readShelf(root)).ready, 1);
});

test("distinguishes partially clipped bundle actions from ready singles on short desktops", async ({ page }) => {
  const { readShelf } = await import("../../tooling/prototypes/shopping-review.mjs");
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.setContent(`<main>
    <article data-testid="bundle-tea"><button style="position:absolute;top:736px;height:40px">Add all 5 · $12.65</button></article>
    <article data-pick-id="tea"><div data-slot="product-card"><span data-slot="product-card-price">$2</span></div>
      <button>Add to cart</button></article></main>`);
  const root = page.locator("main");
  const short = await readShelf(root);
  assert.deepEqual(short.bundles, { total: 1, ready: 0 });
  assert.ok(short.warnings.includes("bundle-add-out-of-view"));
  assert.equal(short.ready, 1);
  await page.setViewportSize({ width: 1440, height: 900 });
  assert.deepEqual((await readShelf(root)).bundles, { total: 1, ready: 1 });
  await page.setContent(`<main><article data-set-id="breakfast">
    <button aria-label="Add set Breakfast">Add set · $9.48</button><button>Details</button>
    <button disabled>Add set</button></article></main>`);
  assert.deepEqual((await readShelf(root)).bundles, { total: 1, ready: 1 });
});
