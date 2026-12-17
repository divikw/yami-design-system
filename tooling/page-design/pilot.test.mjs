import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";

const root = path.resolve(import.meta.dirname, "../..");
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();

test("page trial binds an isolated task to its guide, tools, sketches and report", t => {
  const cwd = mkdtempSync(path.join(tmpdir(), "yami-guide-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  function put(file, bytes) {
    const target = path.join(cwd, file);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, bytes);
  }
  const preview = "tooling/prototypes/preview.mjs";
  const tools = Object.fromEntries([preview, "tooling/prototypes/shopping-review.mjs"].map(file => {
    const bytes = readFileSync(path.join(root, file));
    put(file, bytes);
    return [file, sha(bytes)];
  }));
  const env = { ...process.env, HOME: cwd, GIT_DIR: git("rev-parse", "--absolute-git-dir") };
  const cmd = (file, ...args) => spawnSync(process.execPath, [file, ...args], { cwd, env, encoding: "utf8" });
  const entry = "tooling/page-design/pilot.mjs";
  const guide = "packages/design-guidance/README.md";
  const principles = ["visual-standards", "page-decisions"].map(name => `packages/design-guidance/principles/${name}.md`);
  const seed = JSON.stringify({ schema: 4, status: "passed", commit: git("rev-parse", "HEAD"), tools });
  put("report.json", seed);
  put("report.sha256", sha(seed));
  const library = "tooling/page-design/library";
  cpSync(path.join(root, library), path.join(cwd, library), { recursive: true });
  for (const file of [entry, "tooling/page-design/visible.mjs", "tooling/page-design/delivery.md", "tooling/page-design/review.md",
    "tooling/page-design/check-flow.mjs", "tooling/page-design/lookup.py", "tooling/page-design/preference.py",
    "packages/design-guidance/agent-tools.md", "packages/design-guidance/preferences.json", "packages/design-guidance/templates.json",
    ".agents/skills/page-design/SKILL.md", guide, "packages/design-guidance/review.md", "packages/design-guidance/cases.md", ...principles])
    put(file, readFileSync(path.join(root, file)));
  const rules = library + "/ui-ux-pro-max/data/ux-guidelines.csv";
  put(rules, "modified");
  assert.match(cmd(entry, "pack", "report.json", "releases").stderr, /differs from sources/);
  put(rules, readFileSync(path.join(root, rules)));
  const pack = cmd(entry, "pack", "report.json", "releases");
  assert.equal(pack.status, 0, pack.stderr);
  rmSync(path.join(cwd, "tooling/page-design"), { recursive: true });
  for (const file of [...principles, "packages/design-guidance/templates.json"]) rmSync(path.join(cwd, file));
  const release = pack.stdout.trim();
  const run = (step, id = "UX-1") => cmd(path.join(release, entry), step, id);
  const link = path.join(cwd, ".local/share/multica/mcp/yami-design-system/preview.mjs");
  mkdirSync(path.dirname(link), { recursive: true });
  symlinkSync(path.join(cwd, preview), link);
  assert.notEqual(run("load", "../UX-1").status, 0);
  put(guide, "existing work");
  assert.match(run("load").stderr, /Refusing to overwrite/);
  assert.equal(readFileSync(path.join(cwd, guide), "utf8"), "existing work");
  rmSync(path.join(cwd, guide));
  assert.equal(run("load").status, 0);
  const receipt = JSON.parse(readFileSync(path.join(cwd, "dist/page-design/UX-1/load.json"), "utf8"));
  const templates = "packages/design-guidance/templates.json";
  assert.equal(receipt.files[templates], sha(readFileSync(path.join(root, templates))));
  const matches = execFileSync("python3", ["tooling/page-design/lookup.py", "--templates", "订单记录"], { cwd, env, encoding: "utf8" });
  assert.deepEqual(JSON.parse(matches).reference.map(row => row.product), ["Linear", "Notion"]);
  const search = execFileSync("python3", ["tooling/page-design/lookup.py", "保存失败"], { cwd, env, encoding: "utf8" });
  assert.equal(JSON.parse(search).results[0].Issue, "Preserve Input After Failed Submit");
  assert.equal(receipt.files[rules], sha(readFileSync(path.join(cwd, rules))));
  for (const file of principles) {
    const expected = readFileSync(path.join(root, file));
    assert.equal(receipt.files[file], sha(expected));
    assert.deepEqual(readFileSync(path.join(cwd, file)), expected);
  }
  const helper = "packages/prototypes/design/page-design-visible.mjs";
  const original = readFileSync(path.join(cwd, helper));
  put(helper, "edited");
  assert.match(run("sketch").stderr, /Task visibility helper changed/);
  put(helper, original);
  const dir = "dist/page-design/UX-1/";
  const image = Buffer.from("89504e470d0a1a0a0000000d494844520000055600000300", "hex");
  put(dir + "a.png", image);
  put(dir + "b.png", image);
  put(dir + "decision.md", "Example decision");
  assert.match(run("sketch").stderr, /two different/);
  put(dir + "b.png", Buffer.concat([image, Buffer.of(1)]));
  assert.equal(run("sketch").status, 0);
  put(dir + "decision.md", "Edited after selection");
  assert.match(run("review").stderr, /Sketch record changed/);
  put(dir + "decision.md", "Example decision");
  put("dist/preview/UX-1/report.json", seed);
  assert.match(run("review").stderr, /Wrong task/);
  put(guide, "new draft");
  assert.match(run("review").stderr, /Task guide changed/);
  put(preview, "updated");
  assert.match(run("load").stderr, /v4 tools changed/);
  writeFileSync(path.join(release, guide), "changed");
  assert.match(run("load").stderr, /Release changed/);
});

test("a clipped or covered action fails before click can reveal it", async t => {
  const { chromium, expect } = await import("@playwright/test");
  const { expectInView } = await import("./visible.mjs");
  const browser = await chromium.launch({ channel: process.env.YAMI_BROWSER_CHANNEL });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, offline: true });
  await page.setContent('<body style="margin:0"><div style="height:743px"></div><button style="height:48px">Confirm</button></body>');
  const action = page.getByRole("button", { name: "Confirm" });
  const quick = expect.configure({ timeout: 250 });
  await assert.rejects(expectInView(quick, action), /toBeInViewport/);
  assert.equal(await page.evaluate(() => window.scrollY), 0);
  await page.locator("div").evaluate(element => { element.style.height = "620px"; });
  await expectInView(quick, action);
  await page.evaluate(() => document.body.insertAdjacentHTML("beforeend",
    '<div style="position:fixed;inset:630px 0 100px"></div>'));
  await assert.rejects(expectInView(quick, action), /toBe/);
});
