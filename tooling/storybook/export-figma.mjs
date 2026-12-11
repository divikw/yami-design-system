import { parseArgs } from "node:util";
import { fitProductPrices } from "./fit-figma-prices.mjs";
import { chromium } from "@playwright/test";

const { values } = parseArgs({ options: {
  story: { type: "string", default: "yami-pages-ecommerce-home--h-5" },
  url: { type: "string", default: "http://localhost:6006/" },
  width: { type: "string", default: "390" },
  locale: { type: "string", default: "en" },
  theme: { type: "string", default: "light" },
} });
const width = Number(values.width);
if (values.story !== "yami-pages-ecommerce-home--h-5") throw new Error("Supported story: yami-pages-ecommerce-home--h-5");
if (!Number.isInteger(width) || width < 1 || width > 767) throw new Error("Use a mobile width from 1 to 767.");
if (!["en", "zh"].includes(values.locale) || !["light", "dark"].includes(values.theme)) {
  throw new Error("Use --locale en|zh and --theme light|dark.");
}
const url = new URL("iframe.html", values.url.endsWith("/") ? values.url : values.url + "/");
url.search = new URLSearchParams({
  id: values.story, viewMode: "story", globals: `locale:${values.locale};theme:${values.theme}`, figmaExport: "1",
}).toString();

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width, height: 844 } });
  await page.goto(url.href, { waitUntil: "domcontentloaded" });
  const root = page.locator('[data-figma-export="ready"], [data-figma-export="error"]');
  await root.waitFor({ timeout: 90000 });
  const error = await root.getAttribute("data-export-error");
  if (error) throw new Error(error);
  const result = await root.evaluate((container) => {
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
    if (!image?.naturalWidth || !sections.length || !loadMore?.textContent.trim()) {
      throw new Error("Missing hero image, homepage sections, or load-more control.");
    }
    const rows = Array.from(container.querySelectorAll('[data-slot="product-card-price"]'))
      .filter((row) => row.getBoundingClientRect().width > 0)
      .map((row) => Array.from(row.children, (price) => price.textContent.trim()));
    if (!rows.length) throw new Error("Missing product price rows.");
    const priceRows = [...new Set(rows.map((row) => JSON.stringify(row)))].map((row) => JSON.parse(row));
    return { priceRows, height: container.offsetHeight, hero: image.alt, sections, loadMore: loadMore.textContent.trim() };
  });
  const { priceRows, ...preview } = result;
  const fitPrices = `return await (${fitProductPrices.toString()})(figma, "CAPTURED_FRAME_ID", ${JSON.stringify(priceRows)})`;
  console.log(JSON.stringify({ url: url.href, viewport: page.viewportSize(), ...preview, fitPrices }, null, 2));
} finally {
  await browser.close();
}
