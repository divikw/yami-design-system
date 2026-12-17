import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";
import { chromium } from "@playwright/test";
import { runFlow } from "./check-flow.mjs";

function temporary(t) {
  const dir = mkdtempSync(path.join(tmpdir(), "yami-capabilities-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}
const python = (file, ...args) => execFileSync("python3", ["-B", file, ...args], { encoding: "utf8", stdio: "pipe" });
const lookup = (...args) => JSON.parse(python(path.join(import.meta.dirname, "lookup.py"), ...args));

test("offline reference queries return traceable passages and scoped catalog results", () => {
  const prompts = {
    "interface-design": "层级", prototype: "variant", "improve-ui": "proof", "learn-taste": "corrections",
    choreograph: "中断", "fix-layout-shift": "布局位移", "emil-design-eng": "动效", unslop: "间距",
    "web-design-guidelines": "焦点", "ui-ux-pro-max": "validation"
  };
  const library = path.join(import.meta.dirname, "library");
  for (const [name, query] of Object.entries(prompts)) {
    const data = lookup(query, "--source", name, "-n", "1");
    const [{ file, line, excerpt }] = data.results;
    assert.match(data.source, /\/[a-f0-9]{40}\//);
    assert.ok(file.startsWith(name + "/"));
    assert.ok(readFileSync(path.join(library, file), "utf8").split("\n")[line - 1].includes(excerpt));
  }
  assert.match(python(path.join(library, "ui-ux-pro-max/scripts/validate_data.py")), /OK: validated/);
  const result = lookup("表单验证", "--domain", "ux");
  assert.equal(result.results[0].Issue, "Inline Validation");
  assert.ok(result.yami.length);
  assert.equal(lookup("电商网站", "--domain", "product").results[0]["Product Type"], "E-commerce");
  assert.match(lookup("焦点", "--stack", "react").results[0].Guideline, /focus/);
  assert.throws(() => lookup("表单验证", "--stack", "react"), e =>
    e.status === 1 && JSON.parse(e.stdout).suggestion.includes("--domain ux"));
  assert.throws(() => lookup("zzznohitszzz"), e => e.status === 1 && JSON.parse(e.stdout).count === 0);
});

test("proposals stay outside retrieval until the reviewed text is confirmed for that scope", t => {
  const root = temporary(t);
  const tools = path.join(root, "tooling/page-design");
  const guide = path.join(root, "packages/design-guidance");
  mkdirSync(guide, { recursive: true });
  writeFileSync(path.join(guide, "preferences.json"), "[]");
  for (const file of ["lookup.py", "preference.py", "library"]) {
    cpSync(path.join(import.meta.dirname, file), path.join(tools, file), { recursive: true });
  }
  const values = scope => JSON.parse(python(path.join(tools, "lookup.py"), "focus", "--scope", scope)).preferences;
  const draft = path.join(root, "test.json");
  const cli = path.join(tools, "preference.py");
  const digest = python(cli, "propose", draft, "--scope", "demo", "--source", "fixture", "--observation", "example",
    "--rule", "Test rule", "--reason", "readability", "--exception", "small window").trim().split(/\s/).at(-1);
  assert.deepEqual(values("demo"), []);
  const confirm = (...args) => python(cli, "confirm", draft, "--digest", digest, ...args);
  assert.throws(() => confirm());
  const original = readFileSync(draft);
  writeFileSync(draft, original + " ");
  assert.throws(() => confirm("--confirmation", "fixture"), /Draft changed/);
  writeFileSync(draft, original);
  confirm("--confirmation", "fixture");
  assert.equal(values("demo")[0].digest, digest);
  assert.deepEqual(values("other"), []);
  assert.throws(() => confirm("--confirmation", "fixture"), /Already recorded/);
});

test("capture detects end and transient shifts, lost focus, and differences against a baseline", async t => {
  const root = temporary(t);
  const browser = await chromium.launch({ channel: process.env.YAMI_BROWSER_CHANNEL });
  t.after(() => browser.close());
  async function check(name, style, expectedFocus = "#toggle", baseline) {
    const file = path.join(root, name + ".html");
    writeFileSync(file, `<!doctype html><style>body{margin:0} #toggle[aria-pressed=true]+div{${style}}</style>
      <button id="toggle" aria-pressed="false" onclick="this.setAttribute('aria-pressed','true')">Edit</button>
      <div><button id="save">Save</button></div>`);
    const page = await browser.newPage({ viewport: { width: 480, height: 320 }, offline: true });
    const result = await runFlow(page, { url: pathToFileURL(file).href, dir: path.join(root, name),
      baseline: baseline && path.join(root, baseline), flow: async ({ step, expect }) => {
        const toggle = page.locator("#toggle");
        await step("edit", { target: toggle, anchor: "#save", focus: page.locator(expectedFocus) }, async () => {
          await toggle.press("Space");
          await expect(toggle).toHaveAttribute("aria-pressed", "true");
        });
      } });
    await page.context().close();
    return result;
  }
  assert.equal((await check("initial", "")).status, "passed");
  assert.equal((await check("repeat", "", "#toggle", "initial")).status, "passed");
  const changed = await check("color", "background:black", "#toggle", "initial");
  assert.equal(changed.status, "review");
  assert.ok(changed.steps[0].after.changedPixels > 0);
  assert.equal((await check("focus", "", "#save")).status, "failed");
  const moved = await check("jump", "margin-top:20px");
  assert.equal(moved.status, "failed");
  assert.equal(moved.steps[0].movement.dy, 20);
  const transient = await check("bounce", "animation:bounce 250ms linear} @keyframes bounce{50%{transform:translateX(24px)}");
  assert.equal(transient.status, "failed");
  assert.equal(transient.steps[0].movement.dx, 0);
  assert.ok(transient.steps[0].movement.peakX > 1);
});

test("template search separates source pages, local patterns and retained screenshots", () => {
  const root = path.resolve(import.meta.dirname, "../..");
  const catalog = JSON.parse(readFileSync(path.join(root, "packages/design-guidance/templates.json")));
  assert.equal(new Set(catalog.map(row => row.id)).size, catalog.length);
  for (const row of catalog.filter(row => row.kind !== "reference")) {
    assert.ok(row.source.startsWith("packages/prototypes/pages/") && row.limit);
    assert.ok(readFileSync(path.join(root, row.source), "utf8").length);
  }
  assert.deepEqual(catalog.filter(row => row.kind === "reference").map(row => row.id),
    "01 02 03 05 06 09 10 11 12 14 15 16 17 18 19 20 21 23".split(" ").map(n => "ref-" + n));
  const find = query => lookup("--templates", query);
  assert.equal(find("购物车").page[0].id, "cart");
  assert.equal(find("Search Results").page[0].id, "results");
  assert.deepEqual(find("订单记录").page, []);
  assert.equal(find("订单记录").module[0].id, "filters");
  assert.deepEqual(find("账户中心").reference.slice(0, 2).map(row => row.id), ["ref-03", "ref-11"]);
  assert.equal(find("编辑资料").reference[0].product, "SHOP.COM");
  assert.equal(find("Notification preferences").module[0].id, "disclosure");
  assert.deepEqual(find("通知偏好").reference.map(row => row.id), ["ref-09", "ref-18"]);
  assert.deepEqual(find("email validation").page, []);
  assert.equal(find("email validation").reference[0].id, "ref-20");
  assert.throws(() => find("cartography"), e => e.status === 1 && !JSON.parse(e.stdout).count);
});
