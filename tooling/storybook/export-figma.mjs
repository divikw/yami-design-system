import { parseArgs } from "node:util";
import { fitProductPrices } from "./fit-figma-prices.mjs";
import { prepareFigmaPage } from "./prepare-figma-page.mjs";
import { chromium } from "@playwright/test";

const { values } = parseArgs({ options: {
  "capture-fragment": { type: "string" },
  story: { type: "string", default: "yami-pages-ecommerce-home--h-5" },
  url: { type: "string", default: "http://localhost:6006/" },
  list: { type: "boolean" },
  width: { type: "string" },
  locale: { type: "string", default: "en" },
  theme: { type: "string", default: "light" },
} });
const base = values.url.endsWith("/") ? values.url : values.url + "/";
const indexResponse = await fetch(new URL("index.json", base));
if (!indexResponse.ok) throw new Error(`Cannot read Storybook index: ${indexResponse.status}`);
const { entries } = await indexResponse.json();
const stories = Object.values(entries).filter((entry) => entry.type === "story").flatMap((entry) => {
  const modes = ["mobile", "desktop"].filter((device) => entry.tags?.includes(`figma-${device}`));
  if (modes.length > 1) throw new Error(`Ambiguous export device: ${entry.id}`);
  return modes.map((device) => ({ id: entry.id, title: entry.title, name: entry.name, device }));
});
if (values.list) {
  console.log(JSON.stringify(stories, null, 2));
  process.exit(0);
}
const story = stories.find((entry) => entry.id === values.story);
if (!story) throw new Error(`No exportable Story "${values.story}". Use --list to see this build's pages.`);
const mobile = story.device === "mobile";
const width = Number(values.width ?? (mobile ? 390 : 1440));
if (!Number.isInteger(width) || (mobile ? width < 1 || width > 767 : width < 1024)) {
  throw new Error(mobile ? "Use a mobile width from 1 to 767." : "Use a desktop width of at least 1024.");
}
if (!["en", "zh"].includes(values.locale) || !["light", "dark"].includes(values.theme)) {
  throw new Error("Use --locale en|zh and --theme light|dark.");
}
const url = new URL("iframe.html", base);
url.search = new URLSearchParams({
  id: values.story, viewMode: "story", globals: `locale:${values.locale};theme:${values.theme}`, figmaExport: "1",
}).toString();

const browser = await chromium.launch();
try {
  const deviceScaleFactor = 3;
  const page = await browser.newPage({ viewport: { width, height: mobile ? 844 : 900 }, deviceScaleFactor });
  if (values["capture-fragment"]) {
    const params = new URLSearchParams(values["capture-fragment"].replace(/^#/, ""));
    const id = params.get("figmacapture");
    const endpoint = URL.parse(params.get("figmaendpoint") ?? "");
    if (!/^[a-f0-9-]{36}$/i.test(id ?? "") || endpoint?.origin !== "https://mcp.figma.com" || endpoint.pathname !== `/mcp/capture/${id}/submit`) {
      throw new Error("Expected an official Figma capture fragment.");
    }
    endpoint.searchParams.set("bindVariables", "true");
    params.set("figmaendpoint", endpoint.href);
    params.set("figmaselector", '[data-figma-export="ready"]');
    url.hash = params.toString();
    const [request] = await Promise.all([
      page.waitForRequest((r) => r.url() === endpoint.href && r.method() === "POST", { timeout: 120000 }),
      page.goto(url.href),
    ]);
    // Variable binding can continue on Figma after the upload. Use the same
    // capture ID to resolve a slow acknowledgement instead of submitting twice.
    let timer;
    try {
      const response = await Promise.race([
        request.response(),
        new Promise((resolve) => { timer = setTimeout(() => resolve(undefined), 120000); }),
      ]);
      if (response === undefined) {
        console.log("Upload started; acknowledgement is pending. Poll this capture ID in Figma before retrying.");
      } else {
        if (!response?.ok()) throw new Error(`Figma capture upload failed (${response?.status() ?? "network error"}). Poll this capture ID before retrying.`);
        console.log("Capture submitted at 3× density. Poll the capture ID in Figma.");
      }
    } finally {
      clearTimeout(timer);
    }
  } else {
    await page.goto(url.href, { waitUntil: "domcontentloaded" });
    const root = page.locator('[data-figma-export="ready"], [data-figma-export="error"]');
    await root.waitFor({ timeout: 90000 });
    const error = await root.getAttribute("data-export-error");
    if (error) throw new Error(error);
    const result = await root.evaluate((container) => {
      if (!container.innerText.trim() || !container.offsetHeight) throw new Error("Empty page preview.");
      const sections = Array.from(container.querySelectorAll('[data-slot="ecommerce-home-section"]')).map((section) => {
        if (getComputedStyle(section).opacity === "0" || !section.getBoundingClientRect().height) {
          throw new Error(`Hidden section: ${section.dataset.kind}`);
        }
        const heading = Array.from(section.querySelectorAll("h2, h3")).find((node) => node.innerText.trim());
        return { kind: section.dataset.kind, title: heading?.innerText.trim() || section.querySelector("a")?.getAttribute("aria-label") };
      });
      const hero = container.querySelector('[data-slot="hero-banner-item"]');
      const image = hero?.querySelector("img");
      const loadMore = container.querySelector('[data-slot="product-list-load-more"]');
      const homepage = !!container.querySelector('[data-slot="ecommerce-home"]');
      if (homepage && (!image?.naturalWidth || !sections.length || !loadMore?.textContent.trim())) {
        throw new Error("Missing hero image, homepage sections, or load-more control.");
      }
      const rows = Array.from(container.querySelectorAll('[data-slot="product-card-price"]'))
        .filter((row) => row.getBoundingClientRect().width > 0)
        .map((row) => Array.from(row.children, (price) => price.textContent.trim()));
      if (homepage && !rows.length) throw new Error("Missing product price rows.");
      const priceRows = [...new Set(rows.map((row) => JSON.stringify(row)))].map((row) => JSON.parse(row));
      const shortcuts = Array.from(container.querySelectorAll('[data-slot="shortcut-rail-label"]'), (e) => e.textContent.trim());
      const titles = Array.from(container.querySelectorAll('[data-slot="product-card-title-link"], [data-slot="cart-product-details"] h3'), (e) => {
        const label = e.querySelector("span") ?? e;
        return [e.textContent.trim(), Number.parseInt(getComputedStyle(label).webkitLineClamp) || 0];
      });
      const cartGroups = Array.from(container.querySelectorAll('[data-slot="cart-product-group"]')).flatMap((group) => {
        const details = group.querySelector('[data-slot="cart-product-details"]');
        const title = details?.querySelector("h3")?.textContent.trim();
        if (!title || !group.getBoundingClientRect().width) return [];
        return [[title, Number.parseFloat(getComputedStyle(group).columnGap)]];
      });
      const grid = Array.from(container.querySelectorAll('[data-slot="product-list-items"]')).find((e) => getComputedStyle(e).display === "grid");
      if (homepage && !grid) throw new Error("Missing product grid.");
      // Measure which single-line wrappers follow their content. The preflight
      // runs in a separate page from capture; restore each probe immediately.
      const intrinsic = new Map();
      for (const e of container.querySelectorAll("span, p, a, button, h2, h3")) {
        if (e.childNodes.length !== 1 || e.firstChild.nodeType !== Node.TEXT_NODE) continue;
        const node = e.firstChild;
        const value = node.textContent;
        const w = e.getBoundingClientRect().width;
        if (!w || !value.trim()) continue;
        try {
          node.textContent = "·";
          if (e.getBoundingClientRect().width + 1 < w) {
            const widths = intrinsic.get(value.trim()) ?? new Set();
            widths.add(w);
            intrinsic.set(value.trim(), widths);
          }
        } finally { node.textContent = value; }
      }
      const layout = { cartGroups, shortcuts, headings: Array.from(container.querySelectorAll("h1,h2,h3"), (e) => e.innerText.trim()).filter(Boolean), titles: [...new Map(titles)], intrinsic: Array.from(intrinsic, ([k,v]) => [k,[...v]]),
        productColumns: grid ? getComputedStyle(grid).gridTemplateColumns.split(" ").length : 0, loadMoreMaxWidth: 480, loadMore: loadMore?.textContent.trim() };
      return { layout, priceRows, headings: layout.headings, productColumns: layout.productColumns, height: container.offsetHeight, hero: image?.alt, sections, loadMore: loadMore?.textContent.trim() };
    });
    const { layout, priceRows, ...preview } = result;
    layout.variableMode = mobile ? "mobile" : "desktop-lg";
    const fitPrices = priceRows.length ? `return await (${fitProductPrices.toString()})(figma, "CAPTURED_FRAME_ID", ${JSON.stringify(priceRows)})` : null;
    const prepareLayout = `return await (${prepareFigmaPage.toString()})(figma, "CAPTURED_FRAME_ID", ${JSON.stringify(layout)})`;
    console.log(JSON.stringify({ story, deviceScaleFactor, prepareLayout, url: url.href, viewport: page.viewportSize(), ...preview, fitPrices }, null, 2));
  }
} finally {
  await browser.close();
}
