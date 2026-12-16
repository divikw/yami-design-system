import { isDeepStrictEqual } from "node:util";

// Evidence for human review. A repeated item may be intentional across collections.
export function summarizeShelf({ cards, headings, sections, tabs, bundles = null }) {
  if (!cards.length && !bundles) return null;
  const first = Math.min(...cards.map(card => card.top));
  const row = cards.filter(card => card.top <= first + 2);
  const categories = list => [...new Set(list.map(card => card.category).filter(Boolean))];
  const firstRowCategories = categories(row);
  const positions = row.map(card => card.priceTop).filter(Number.isFinite);
  const priceSpread = positions.length < 2 ? null : Math.round(Math.max(...positions) - Math.min(...positions));
  const products = cards.map(card => card.key);
  const prices = cards.map(card => card.price);
  const seen = new Set();
  const duplicates = new Set();
  for (const key of products) {
    if (key && seen.has(key)) duplicates.add(key);
    seen.add(key);
  }
  const ready = cards.some(card => card.add) ? cards.filter(card => card.ready).length : null;
  const warnings = [];
  if (priceSpread > 8) warnings.push("uneven-first-row-prices");
  if (headings > 1) warnings.push("multiple-headings");
  if (duplicates.size) warnings.push("duplicate-product");
  if (products.includes(null)) warnings.push("unidentified-product");
  if (ready === 0 && !bundles?.ready) warnings.push("no-visible-price-and-add");
  if (bundles && bundles.ready < bundles.total) warnings.push("bundle-add-out-of-view");
  if (row.length > 1 && row.every(card => card.category) && firstRowCategories.length === 1 && categories(cards).length > 1)
    warnings.push("single-category-first-row");
  return { products, prices, duplicates: [...duplicates], headings, sections, tabs, firstRowCount: row.length,
    firstRowCategories, priceSpread, ready, bundles, warnings };
}

export async function readShelf(root) {
  return summarizeShelf(await root.evaluate(element => {
    const visible = el => el && el.getClientRects().length &&
      el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    const all = selector => [...element.querySelectorAll(selector)].filter(visible);
    const inView = el => {
      if (!visible(el)) return false;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1 || r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight)
        return false;
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return el.contains(hit) || hit?.contains(el);
    };
    const enabled = button => button && !button.matches(":disabled,[aria-disabled=true]");
    const label = button => (button.getAttribute("aria-label") || button.textContent).trim();
    const bundleButtons = all('button[data-bundle-add], [data-set-id] button, [data-testid^="bundle-"] button')
      .filter(button => enabled(button) && (button.hasAttribute("data-bundle-add") || /^Add (?:set|all|\d+)\b/i.test(label(button))));
    const bundles = bundleButtons.length ? { total: bundleButtons.length, ready: bundleButtons.filter(inView).length } : null;
    const isAdd = button => button.hasAttribute("data-pick-add") ||
      /^(?:Add(?: to (?:cart|tray|bag|basket))?(?:$|:)|Add another\b|加入购物车|加购)/i.test(label(button));
    const cards = all('[data-slot="product-card"]').map(card => {
      const item = card.closest("[data-pick-id]");
      const title = card.querySelector('[data-slot="product-card-title-link"]');
      const add = card.querySelector('[data-slot="product-card-add-button"]') ??
        [...(item?.querySelectorAll("button") ?? [])].find(button =>
          button.closest("[data-pick-id]") === item && visible(button) && isAdd(button));
      const price = card.querySelector('[data-slot="product-card-price"],[data-slot="product-card-price-badge"]');
      return {
        key: item?.dataset.pickId || title?.textContent.trim() || card.querySelector("img")?.alt.trim() || null,
        category: card.closest("[data-pick-category]")?.dataset.pickCategory || null,
        price: price?.textContent.trim() || null, priceTop: visible(price) ? price.getBoundingClientRect().top : null,
        top: card.getBoundingClientRect().top, add: Boolean(visible(add)), ready: Boolean(enabled(add) && inView(price) && inView(add)),
      };
    });
    return { cards, bundles, headings: all("h1").length, sections: all("main h2").length, tabs: all("main [role=tab]").length };
  }));
}

export function compareDirections(checks) {
  const comparisons = [];
  const previous = [];
  for (const { query, width, offline } of checks) {
    const shelf = offline.shopping;
    if (!shelf?.products.length) continue;
    const params = new URLSearchParams(query);
    const variant = params.get("variant");
    params.delete("variant");
    params.sort();
    const key = params.toString();
    const layout = [shelf.firstRowCount, shelf.sections, shelf.tabs];
    const products = [...shelf.products].sort();
    const offers = shelf.products.map((id, i) => JSON.stringify([id, shelf.prices[i]])).sort();
    const unknown = products.includes(null) || shelf.prices.includes(null);
    for (const other of previous) {
      if (other.key !== key || other.width !== width || other.variant === variant) continue;
      comparisons.push({ page: key, width, variants: [other.variant, variant],
        sameProducts: products.includes(null) || other.products.includes(null) ? null : isDeepStrictEqual(products, other.products),
        samePrices: unknown || other.unknown ? null : isDeepStrictEqual(offers, other.offers),
        similar: isDeepStrictEqual(layout, other.layout) });
    }
    previous.push({ key, width, variant, products, offers, unknown, layout });
  }
  return comparisons;
}
