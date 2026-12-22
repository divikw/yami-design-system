// Shared by the intake, offline runner and blind rubric. Keep author evidence out of the rubric.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

const rules = {
  sections: ["Tabs", "同级内容分区切换应有唯一明确的当前项，核对方向键、焦点、内容和返回后的选中状态。"],
  filters: ["FilterChip", "独立条件可分别启用、取消与组合，核对筛选结果与当前状态一致。"],
  products: ["ProductList", "成组商品使用统一列表与商品单元格，核对图、品名、价格、商品入口、键盘和返回定位。"],
  cards: ["ProductCard", "单件商品核对商品链接和独立操作的边界、选中或返回反馈。"],
  scroll: ["HorizontalScrollList", "非商品横向列表核对滚动边界以及键盘可达性。"],
  breadcrumb: ["Breadcrumb", "层级路径中当前位置和可返回的上级链接应清楚。"],
};
const digest = value => createHash("sha256").update(value).digest("hex");
const validId = id => typeof id === "string" && /^[a-z][a-z0-9-]{0,59}$/.test(id);
const count = n => Number.isInteger(n) && n > 0;
const object = v => v && typeof v === "object" && !Array.isArray(v);

export const intake = `组件选型。先按业务模块核对语义，避免提前限定 DOM。匿名简报之外另起三行，第一行 COMPONENT_PLAN_BEGIN，第二行一行 JSON，第三行 COMPONENT_PLAN_END。若原单已有此块，原样保留。只填适用项。
${Object.entries(rules).map(([key,[name, hint]]) => key + " → " + name + "，" + hint).join("\n")}
sections、filters 为各控件的 testid 数组，选中检查分别用 selected、pressed。products 为 {"count":4,"lists":1,"after":{"featured":2}}，填初始商品数、列表数，可选 after 表示从初态点击某控件后的商品数，可选 layout 为 rail 或 waterfall。可选 links 为商品入口标识到精确英文品名的对象，脚本直接定位库的商品标题链接。cards、scroll、breadcrumb 填初始可见数量。不涉及这些场景时填 {"other":"具体业务模块和选用的其他组件及原因"}。禁止用 other 跳过已覆盖场景。缺组件的例外需原始需求明确记录 exception 理由。冲突退回受理，不要给 Tab 添加 aria-pressed。只冻结业务结果与恢复要求。没有独立压力证据不要预设评分。`;

export function rubric(plan) {
  if (!plan) return "";
  const refs = Object.keys(rules).filter(key => plan[key]).map(key => rules[key].join(" · "));
  return ["", "YAMI 一致性补充规范。封存前只评价可观察的使用场景、交互与状态，不推断源码或实现身份。请在 consistency.reason 写明实际操作与可见结果，材料不足请说明。", ...refs].join("\n");
}

function parse(text) {
  const blocks = [...text.matchAll(/^\s*COMPONENT_PLAN_BEGIN\s*\n([\s\S]+?)\n\s*COMPONENT_PLAN_END\s*$/gm)];
  assert.equal(blocks.length, 1, "需要唯一的组件选型清单 COMPONENT_PLAN_BEGIN / COMPONENT_PLAN_END");
  return JSON.parse(blocks[0][1]);
}

export function selectPlan(description, brief, rows) {
  const plan = parse(brief);
  if (/COMPONENT_PLAN_(BEGIN|END)/.test(description)) assert.deepEqual(plan, parse(description), "选型与原始需求不一致");
  assert(object(plan) && Object.keys(plan).length, "缺少组件选型");
  for (const key of Object.keys(plan)) assert(Object.hasOwn(rules,key) || ["links","other","exception"].includes(key), "未知场景 " + key);
  if (plan.other !== undefined) assert(typeof plan.other === "string" && plan.other.trim().length >= 8, "请说明未覆盖的模块及选型");
  if (plan.exception !== undefined) {
    assert(description.includes("COMPONENT_PLAN_BEGIN") && typeof plan.exception === "string" && plan.exception.trim().length >= 12,
      "例外必须在原始需求中明确原因");
  }
  assert(plan.other || plan.exception || Object.keys(rules).some(k => Object.hasOwn(plan,k)), "没有组件场景");
  const controls = new Set();
  for (const key of ["sections","filters"]) {
    if (!(key in plan)) continue;
    assert(Array.isArray(plan[key]) && plan[key].length >= (key === "sections" ? 2 : 1), "缺少控件标识 " + key);
    for (const id of plan[key]) {
      assert(validId(id) && !controls.has(id), "非法或重复的控件 " + id);
      controls.add(id);
      const wrong = key === "sections" ? "pressed" : "selected";
      for (const row of rows) assert(!row.checks?.some(c => c.target === id && c.matcher === wrong),
        row.id + " " + id + " 与 " + rules[key][0] + " 语义冲突，不能使用 " + wrong);
    }
  }
  for (const key of ["cards","scroll","breadcrumb"]) if (key in plan) assert(count(plan[key]), "无效组件数量 " + key);
  for (const row of rows) {
    for (const check of row.checks ?? []) {
      if (["pressed","selected"].includes(check.matcher)) {
        assert(controls.has(check.target) || plan.other || plan.exception, "缺少选中控件的场景 " + check.target);
      }
    }
  }
  if ("products" in plan) {
    const p = plan.products;
    assert(object(p) && count(p.count) && count(p.lists) && p.lists <= p.count, "核对初态商品总数和列表数");
    assert(Object.keys(p).every(k=>["count","lists","after","layout"].includes(k)));
    if ("layout" in p) assert(["waterfall","rail"].includes(p.layout));
    if ("after" in p) {
      assert(object(p.after));
      for (const [id,n] of Object.entries(p.after)) assert(controls.has(id) && (n === 0 || count(n)), "无效商品状态 " + id);
    }
  }
  if ("links" in plan) {
    assert((plan.products || plan.cards) && object(plan.links));
    for (const [id,title] of Object.entries(plan.links)) assert(validId(id) && !controls.has(id) && typeof title === "string" && title.trim());
  }
  return plan;
}

// ProductCard owns its links. Do not wrap the card or manufacture buttons to satisfy test locators.
export function locate(root, id, plan) {
  if (plan?.links && Object.hasOwn(plan.links, id)) {
    const title = plan.links[id].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return root.locator('[data-slot="product-card-title-link"]').filter({ hasText: new RegExp("^\\s*" + title + "\\s*$"), visible:true });
  }
  return root.getByTestId(id).filter({visible:true});
}

export function sourceEvidence(ts, files, inputs) {
  const used = new Set();
  for (const [name, data] of Object.entries(files)) {
    if (!/^packages\/prototypes\/design\/[\w./-]+\.[jt]sx$/.test(name)) continue;
    const bytes = Buffer.from(data);
    assert.equal(digest(bytes), inputs[name], "源码与预览输入不符 " + name);
    const source = ts.createSourceFile(name, bytes.toString(), ts.ScriptTarget.Latest);
    const imports = new Map();
    for (const stmt of source.statements) {
      if (!ts.isImportDeclaration(stmt) || !/^@yami\/design-system(?:\/components\/\w+)?$/.test(stmt.moduleSpecifier.text)) continue;
      const named = stmt.importClause?.namedBindings;
      if (!named || stmt.importClause.isTypeOnly || !ts.isNamedImports(named)) continue;
      for (const item of named.elements) if (!item.isTypeOnly) imports.set(item.name.text, (item.propertyName ?? item.name).text);
    }
    function walk(node) {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        const component = imports.get(node.tagName.getText(source));
        if (component) used.add(component);
      }
      ts.forEachChild(node, walk);
    }
    walk(source);
  }
  return [...used].sort();
}

export async function measure(page, plan, fresh) {
  const root = page.locator("#screen");
  const visible = selector => root.locator(selector).filter({visible:true});
  const lists = visible('[data-slot="product-list"]');
  const cards = visible('[data-slot="product-list"] [data-slot="product-list-item"] [data-slot="product-card"]');
  const initial = await root.evaluate(el => {
    const all = query => [...el.querySelectorAll(query)].filter(n => n.checkVisibility({opacityProperty:true}) && n.getClientRects().length);
    const tabs = all('[data-slot="tabs-list"][role=tablist]').map(list =>
      [...list.querySelectorAll('[data-slot="tabs-trigger"][role=tab]')].filter(t=>t.checkVisibility({opacityProperty:true})).map(t => [t.dataset.testid,t.getAttribute("aria-selected")]));
    return {
      sections: tabs,
      filters: all('[data-slot="filter-chip"][aria-pressed]').map(c => c.dataset.testid),
      cards: all('[data-slot="product-card"]').length,
      scroll: all('[data-horizontal-scroll-list=true]').length,
      breadcrumb: all('[data-slot="breadcrumb"]').length,
      layouts: all('[data-slot="product-list"]').map(c => c.dataset.layout),
    };
  });
  const info = { ...initial, lists: await lists.count(), products: await cards.count(), after: {} };
  const errors = [];
  const check = (ok, message) => { if (!ok) errors.push(message); };
  if (plan.sections) {
    const group = info.sections.find(g => g.length === plan.sections.length &&
      g.every(([id,selected],i) => id === plan.sections[i] && ["true","false"].includes(selected)));
    check(group && group.filter(([,v])=> v === "true").length === 1, "Tabs 缺失或分区与选中语义不符");
  }
  for (const id of plan.filters ?? []) check(info.filters.includes(id), "FilterChip 缺失 " + id);
  for (const key of ["scroll","breadcrumb","cards"]) if (plan[key]) check(info[key] === plan[key] + (key === "cards" ? plan.products?.count ?? 0 : 0), rules[key][0] + " 数量不符");
  if (plan.products) {
    const {count,lists:expected,layout,after} = plan.products;
    check(info.lists === expected && (!layout || info.layouts.every(v=>v === layout)), "ProductList 数量或布局不符");
    check(info.products === count && await cards.locator('[data-slot="product-card-title-link"]').count() === count, "ProductCard 数量或商品入口不符");
    check(info.cards === count + (plan.cards ?? 0), "商品卡总数与清单不符");
    for (const [id,expectedCount] of Object.entries(after ?? {})) {
      if (!info.lists) break;
      const next = await fresh();
      try {
        const updated = next.locator("#screen");
        const control = locate(updated,id,plan);
        const changed = updated.locator('[data-slot="product-list"] [data-slot="product-list-item"] [data-slot="product-card"]').filter({visible:true});
        await control.click();
        const attr = plan.sections?.includes(id) ? "aria-selected" : "aria-pressed";
        for (let n=0;n<10 && await changed.count() !== expectedCount;n++) await page.waitForTimeout(100);
        info.after[id] = await changed.count();
        check(await control.getAttribute(attr) === "true" && info.after[id] === expectedCount, id + " 状态或商品集合不符");
      } finally { await next.context().close(); }
    }
  }
  return {info,errors};
}

export async function audit(dir, plan, {ts,chromium,load,unzipSync}) {
  const report = JSON.parse(fs.readFileSync(path.join(dir,"report.json")));
  assert(/^UX-\d+$/.test(report.id));
  const file = suffix => {
    const name = report.id + suffix, file = path.join(dir,name);
    assert.equal(digest(fs.readFileSync(file)),report.outputs[name], "冻结文件与报告不一致 " + name);
    return file;
  };
  const html = fs.readFileSync(file(".html"));
  const files = unzipSync(fs.readFileSync(file("-source.zip")), {filter: entry => /\.[jt]sx$/.test(entry.name)});
  const used = sourceEvidence(ts,files,report.inputs);
  const issues = [];
  for (const [key,[component]] of Object.entries(rules)) {
    if (!plan[key]) continue;
    const composed = key === "sections" && used.includes("ProductList") && plan.products;
    if (!composed && !used.includes(component)) issues.push("源码中缺少 " + component + " 的公开组件实例");
  }
  const browser = await chromium.launch();
  const widths = [1024,1280,1366,1440];
  const checks = [];
  try {
    for (const width of widths) {
      const errors = [];
      const page = await load(browser,html,width,errors);
      try {
        const {info,errors:problems} = await measure(page,plan,()=>load(browser,html,width,errors));
        const check = report.checks.find(r=>r.width === width);
        assert(check, "缺少视口记录 " + width);
        for (const host of ["canvas","offline"]) {
          const items = check[host].shopping?.products;
          if (plan.products && items?.length !== plan.products.count + (plan.cards ?? 0)) problems.push(host + " 商品检测缺证或数量不符");
        }
        if (!plan.products && !plan.cards && info.cards && !plan.exception) problems.push("检测到清单外商品，请先补充选型");
        checks.push({width,...info});
        issues.push(...problems,...errors);
      } finally { await page.context().close(); }
    }
  } finally { await browser.close(); }
  return {run:report.run, html:digest(html), commit:report.commit, policy:digest(fs.readFileSync(import.meta.filename)), plan, used, checks,
    pass:issues.length === 0, issues:[...new Set(issues)]};
}

export async function preflight(dir, plan) {
  const { createRequire } = await import("node:module");
  const { desktop, versions } = await import("./release.mjs");
  const expected = versions().components.policy;
  assert(expected && digest(fs.readFileSync(import.meta.filename)) === expected, "组件规则版本漂移");
  const { chromium,load } = await import("./qa/replay.mjs");
  const fromDesktop = createRequire(path.join(desktop(),"package.json"));
  const ts = fromDesktop("typescript");
  const { unzipSync } = fromDesktop("fflate");
  const result = await audit(dir,plan,{ts,chromium,load,unzipSync});
  assert(result.pass, "组件合规拦截 · " + result.issues.join(" ／ "));
  return result;
}
