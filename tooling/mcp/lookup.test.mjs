import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { readFileSync } from "node:fs";
import { searchComponents } from "./lookup.mjs";

function lookup(query, status = 0) {
  const result = spawnSync("python3", ["tooling/page-design/lookup.py", "--templates", query], { encoding: "utf8" });
  assert.equal(result.status, status, result.stderr || query);
  return JSON.parse(result.stdout);
}

test("business intent finds the appropriate public surface and follow-up documents", () => {
  for (const [name, queries] of Object.entries({
    ProductCard: ["商品卡", "product card", "加购"],
    ProductList: ["横滑商品列表", "product rail", "PRODUCT   LIST"],
    FilterChip: ["同时选择多个品类", "search filters", "筛选弹层", "all filters"],
    Tabs: ["切换同级面板", "TabsTrigger"],
    HorizontalScrollList: ["非商品横向容器"],
  })) for (const query of queries) {
    const { component: [first], module: modules } = lookup(query);
    assert.equal(first.name, name, query);
    assert.ok(first.matched && first.usage && first.examples.length && first.guidance);
    if (name === "ProductCard") assert.match(first.guidance, /onAddToCart/);
    if (["筛选弹层", "search filters", "all filters"].includes(query)) assert.match(modules[0].source, /AllFiltersDialog/);
  }
  for (const query of ["cardinal", "cartography", "随机冷门词"]) {
    const result = lookup(query, 1);
    assert.equal(result.count, 0);
    assert.ok(result.suggestion);
  }
});

test("the workspace index covers the catalog, marks demos and preserves example names", () => {
  const load = name => JSON.parse(readFileSync("packages/design-system/generated/" + name + ".json", "utf8")).components;
  const entries = load("components");
  const catalog = load("catalog");
  assert.deepEqual(entries.map(item => item.name), catalog.map(item => item.id));
  for (const [i, entry] of entries.entries()) {
    assert.ok(entry.runtime.length && entry.runtime.every(key => catalog[i].meta.exports.includes(key)));
    assert.deepEqual(entry.examples.map(item => item.export), catalog[i].meta.examples.map(ref => ref.split("#")[1]));
    assert.equal(searchComponents(entries, entry.name, 1).component[0].name, entry.name);
  }
  const byName = name => entries.find(entry => entry.name === name);
  assert.equal(byName("FilterChip").exampleKind, "copyable");
  assert.equal(byName("ProductList").exampleKind, "copyable");
  assert.equal(byName("Billboard").exampleKind, "fixture");
  assert.equal(byName("Button").exampleKind, "demo");
  assert.ok(!byName("ProductList").runtime.includes("ProductListItem"));
});

test("templates retain module boundaries and return paths to implementations", () => {
  for (const [query, name] of Object.entries({
    "商品网格": "product-grid", "product rail": "product-rail", "商品购买": "purchase",
    "运营区": "campaign-hero", "表单反馈": "form", "确认操作": "confirm",
    "购物车数量修改": "cart-quantity", "search filters": "filter-dialog",
  })) {
    const [hit] = lookup(query).module;
    assert.equal(hit.id, name);
    assert.ok(hit.host && hit.limit && hit.flow && hit.reuse);
    assert.ok(readFileSync(hit.source, "utf8").length > 0);
  }
});
