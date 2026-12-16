import test from "node:test";
import assert from "node:assert/strict";
import { compareDirections, summarizeShelf } from "./shopping-review.mjs";

const card = { key: "tea", category: "drinks", price: "$2", top: 0, ready: true, add: true };
const shelf = (cards, changes = {}) => summarizeShelf({ cards, headings: 1, sections: 0, tabs: 3, ...changes });

test("does not grade non-product pages or infer categories from names", () => {
  assert.equal(shelf([]), null);
  assert.deepEqual(shelf([{ ...card, category: null }]).firstRowCategories, []);
  assert.deepEqual(shelf([{ ...card, add: false, ready: false }]).warnings, []);
});

test("distinguishes a narrow first row from an intentional single-category page", () => {
  const drinks = [card, { ...card, key: "water" }];
  assert.deepEqual(shelf(drinks).warnings, []);
  const mixed = shelf([...drinks, { ...card, top: 300, key: "chips", category: "snacks" }]);
  assert.deepEqual(mixed.warnings, ["single-category-first-row"]);
  assert.equal(mixed.firstRowCount, 2);
});

test("flags repeated products, competing titles and buried shopping actions", () => {
  const result = shelf([card, card].map(c => ({ ...c, ready: false })), { headings: 2 });
  assert.deepEqual(result.duplicates, ["tea"]);
  assert.deepEqual(result.warnings, ["multiple-headings", "duplicate-product", "no-visible-price-and-add"]);
});

test("compares the same page and viewport across variants independently of their names and item order", () => {
  const list = [card, { ...card, key: "chips", category: "snacks" }];
  const check = (query, shopping, width = 1440) => ({ query, width, offline: { shopping, outcomes: [] } });
  const one = check("variant=a&path=%2F", shelf(list));
  const two = check("variant=b&path=%2F", shelf([...list].reverse()));
  const other = check("variant=c&path=%2F", shelf(list, { sections: 2, tabs: 0 }));
  const pairs = compareDirections([one, two, other, check("variant=d&path=%2Fpdp", shelf(list)), { ...one, width: 1280 }]);
  assert.equal(pairs.length, 3);
  assert.deepEqual(pairs.map(p => p.similar), [true, false, false]);
  assert.ok(pairs.every(p => p.sameProducts && p.samePrices));
  const repriced = check("variant=b&path=%2F", shelf([{ ...card, price: "$9" }, list[1]]));
  assert.equal(compareDirections([one, repriced])[0].samePrices, false);
  assert.equal(compareDirections([one, check("variant=b&path=%2F", shelf([card]))])[0].sameProducts, false);
});

test("price alignment only compares peers on the first row", () => {
  const sample = offset => shelf([{ ...card, priceTop: 250 }, { ...card, key: "nuts", priceTop: 250 + offset },
    { ...card, key: "jelly", top: 400, priceTop: 670 }]);
  assert.equal(sample(1).priceSpread, 1);
  assert.deepEqual(sample(1).warnings, []);
  assert.deepEqual(sample(20).warnings, ["uneven-first-row-prices"]);
});

test("distinguishes unrecognized singles and set-only pages from a measured zero", () => {
  assert.equal(shelf([{ ...card, add: false, ready: false }]).ready, null);
  const sets = shelf([], { bundles: { total: 2, ready: 1 } });
  assert.equal(sets.ready, null);
  assert.deepEqual(sets.warnings, ["bundle-add-out-of-view"]);
  const check = variant => ({ query: "variant=" + variant, width: 1366, offline: { shopping: sets } });
  assert.deepEqual(compareDirections([check("a"), check("b")]), []);
  const belowFold = shelf([{ ...card, ready: false }], { bundles: { total: 2, ready: 2 } });
  assert.equal(belowFold.ready, 0);
  assert.deepEqual(belowFold.warnings, []);
});
