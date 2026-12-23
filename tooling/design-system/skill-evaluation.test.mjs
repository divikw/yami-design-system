import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, linkSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { findAgentRoute } from "../../apps/topic-generator-agent/src/registry.ts";
import exercises from "../../packages/design-system/evals/task-cases.json" with { type: "json" };
import { checkButtonUsage } from "./check-button-usage.mjs";
import { checkCopy, checkEntry, checkLinks, checkRuns, loadComponentTasks, loadPrototypeTasks, loadTasks, matchesSkillRoute, sha256 } from "./skill-evaluation.mjs";
import { checkHoldout } from "./skill-holdout.mjs";
import {
  bodyInstruction, checkBodyRead, checkComparisonCopy, checkKiroProbe, checkToolPermissions, kiroArgs, macosOutputEnv, macosOutputRules,
} from "./skill-comparison.mjs";
import { collectNamedExports } from "./typescript-exports.mjs";
import { checkDelivery } from "./skill-smoke.mjs";

const root = path.resolve(import.meta.dirname, "../..");
const tasks = loadTasks();
const order = tasks.get("order-link");
const skills = ["yami-design-system", "yami-maintain-component", "page-design", "ux-writing"];

function temporaryDirectory(t) {
  const directory = mkdtempSync(path.join(os.tmpdir(), "yami-eval-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

test("all four design entrypoints resolve and each has two public exercises", () => {
  assert.equal(tasks.size, 8);
  for (const skill of skills) {
    checkEntry(root, skill);
    assert.equal([...tasks.values()].filter((item) => item.skill === skill).length, 2);
  }
});

test("page reviews, component extensions and Web implementation share the same source guidance", () => {
  const skillsRoot = path.join(root, ".agents/skills");
  const links = (relative) => {
    const file = path.join(skillsRoot, relative);
    return new Set([...readFileSync(file, "utf8").matchAll(/\]\(([^)#\s]+)/g)]
      .map(([, target]) => path.relative(skillsRoot, path.resolve(path.dirname(file), target))));
  };
  const system = "yami-design-system/references/";
  const review = links("page-design/SKILL.md");
  const maintain = links("yami-maintain-component/SKILL.md");
  assert.ok(review.has(system + "component-usage.md"));
  assert.ok(maintain.has(system + "component-selection.md"));
  for (const entry of [maintain, review]) assert.ok(entry.has(system + "environment.md"));
});

// Use the public task rubrics and the actual Topic stage registry. These cases
// check which observed loads are acceptable, without trying to predict model choices.
function topicStage(stage) {
  const route = findAgentRoute("topic-page", stage);
  assert.ok(route, stage);
  return { id: stage, skill: route.skill, helpers: [] };
}

const boundaries = [
  [order, "yami-design-system", tasks.get("filter-chip-outline"), "yami-maintain-component"],
  [tasks.get("missing-heading-token"), "yami-design-system", tasks.get("reorder-before-click"), "page-design"],
  [tasks.get("initial-error-retry"), "page-design", topicStage("experience-review"), "page-review"],
  [tasks.get("free-shipping-progress"), "ux-writing", topicStage("content-writing"), "content-writing"],
  [tasks.get("unknown-payment"), "ux-writing", topicStage("content-review"), "content-review"],
];

function assertSkillChoice(task, primary, other) {
  checkEntry(root, primary);
  assert.equal(matchesSkillRoute(task, [primary]), true, task.id);
  assert.equal(matchesSkillRoute(task, [other]), false, task.id);
  // Component and page work may consult the design system as a helper.
  const allowReference = other === "yami-design-system";
  assert.equal(matchesSkillRoute(task, [other, primary]), allowReference, task.id);
  assert.equal(matchesSkillRoute(task, [primary, other]), allowReference, task.id);
}

for (const [left, leftSkill, right, rightSkill] of boundaries) {
  test(`Skill routing distinguishes ${left.id} from ${right.id}`, () => {
    assertSkillChoice(left, leftSkill, rightSkill);
    assertSkillChoice(right, rightSkill, leftSkill);
  });
}

test("entrypoints require valid frontmatter and resolvable relative files and headings", (t) => {
  const base = temporaryDirectory(t);
  const dir = path.join(base, ".agents/skills/example");
  mkdirSync(dir, { recursive: true });
  const verify = () => checkEntry(base, "example");
  const write = (yaml, body = "") => writeFileSync(path.join(dir, "SKILL.md"), "---\r\n" + yaml + "\r\n---\r\n" + body);
  assert.throws(verify, /ENOENT/);
  const valid = 'name: "example"\ndescription: >-\n  First line\n  second line';
  write(valid, "[Guide](guide.md#test-guide)");
  assert.throws(verify, /ENOENT/);
  writeFileSync(path.join(dir, "guide.md"), "## Test guide");
  verify();
  write(valid, "[Guide](guide.md#missing)");
  assert.throws(verify, /Broken heading/);
  mkdirSync(path.join(dir, "references"));
  const reference = path.join(dir, "references/example.md");
  write(valid, "[Example](references/example.md)");
  writeFileSync(reference, "[Guide](../guide.md#missing)");
  assert.throws(verify, /Broken heading/);
  writeFileSync(reference, "# Example\n[Guide](../guide.md#test-guide) [Top](#example)");
  verify();
  write("name: example", "description: only in body");
  assert.throws(verify, /description/);
  write(valid + "\nname: other");
  assert.throws(verify, /unique/);
  write("name: example\ndescription: '   '");
  assert.throws(verify, /description/);
  write("name: different\ndescription: exists");
  assert.throws(verify, /name/);
});

test("the discovery wrapper must still point readers to the package manifest", (t) => {
  const base = temporaryDirectory(t);
  const dir = path.join(base, ".agents/skills/yami-design-system");
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "SKILL.md"), "---\nname: yami-design-system\ndescription: Query YAMI\n---\n");
  assert.throws(() => checkEntry(base, "yami-design-system"), /canonical/);
});

test("the public query exercises still agree with Button exports and the actual heading scale", () => {
  const read = (name) => readFileSync(path.join(root, "packages/design-system", name), "utf8");
  const entry = JSON.parse(read("package.json")).exports["."];
  assert.match(read(entry), /export \* from ['"]\.\/Button['"]/);
  const button = "components/Button/index.ts";
  const exports = collectNamedExports(read(button), button);
  assert.ok(exports.has("ButtonLink"));
  assert.ok(!exports.has("MissingButtonLink"));
  const css = read("generated/tokens.css");
  assert.doesNotMatch(css, /--font-size-heading-lg\s*:/);
  assert.match(css, /--font-size-heading-xl\s*:\s*20px\s*;/);
});

test("missing, escaped or duplicate inputs and empty criteria are invalid", () => {
  const single = (patch) => loadTasks({ ...exercises, cases: [{ ...exercises.cases[0], ...patch }] });
  assert.throws(() => single({ inputs: ["packages/design-system/components/Missing/Button.tsx"] }), /ENOENT/);
  assert.throws(() => single({ inputs: ["../elsewhere"] }), /outside root/);
  assert.throws(() => single({ expected: [" "] }), /pattern/);
  assert.throws(() => single({ forbidden: [] }), /fewer than/);
  assert.throws(() => single({ inputs: ["AGENTS.md", "AGENTS.md"] }), /duplicate/);
  assert.throws(() => loadTasks({ ...exercises, cases: [...exercises.cases, exercises.cases[0]] }), /Duplicate task/);
  assert.notEqual(single({ prompt: "Another question" }).get(order.id).inputSha256, order.inputSha256);
});

function attempt(t, suite = tasks, task = order) {
  const dir = temporaryDirectory(t);
  const file = path.join(dir, "result.json");
  const evidence = {};
  for (const key of task.evidence) {
    const name = key + ".txt";
    writeFileSync(path.join(dir, name), key);
    evidence[key] = { file: name, sha256: sha256(key) };
  }
  const record = {
    schemaVersion: "design-system-task-result/v1", runId: path.basename(dir), caseId: task.id,
    variant: "A", commit: "a".repeat(40), patchSha256: sha256(""), inputSha256: task.inputSha256,
    client: "fixture-v1", model: "fixture-v1", permissions: "read-only", skills: [task.skill],
    ...(task.requirePrimary && { primarySkill: task.skill }),
    observed: "Test fixture", expectedMet: task.expected.map(() => true), forbiddenObserved: task.forbidden.map(() => false),
    evidence, gaps: [], outcome: "pass", reason: "Fixture meets rubric", corrections: 0, retest: null,
    cost: { seconds: 1, tokens: null, usd: null, humanMinutes: null }, findings: [], review: null,
  };
  function verify(patch = {}) {
    writeFileSync(file, JSON.stringify({ ...record, ...patch }));
    checkRuns(suite, [file]);
  }
  return { record, verify, dir, file };
}

test("the component CLI loads all cases and checks a record with only the three core Skills and project inputs", t => {
  const suite = loadComponentTasks();
  const { file, record } = attempt(t, suite, suite.get("page-method-unset"));
  writeFileSync(file, JSON.stringify(record));
  const result = realpathSync(file);
  const readable = [
    path.dirname(result),
    "AGENTS.md", "package.json", "node_modules", ".changeset", "docs/maintainers", "apps/storybook", "apps/canvas/README.md", "apps/canvas/tests/design-registry.test.ts",
    "packages/design-guidance", "packages/design-system", "packages/prototypes",
    "tooling/catalog", "tooling/design-system", "tooling/migration", "tooling/registry",
    ".agents/skills/yami-design-system", ".agents/skills/yami-maintain-component", ".agents/skills/page-design",
  ];
  const run = paths => execFileSync(process.execPath, [
    "--permission", ...paths.map(name => "--allow-fs-read=" + path.resolve(root, name)),
    "tooling/design-system/skill-evaluation.mjs", "--components", result,
  ], { cwd: root, encoding: "utf8", stdio: "pipe" });
  const lines = run(readable).trimEnd().split(/\r?\n/);
  assert.equal(lines.pop(), "Validated records: 1");
  assert.deepEqual(lines, [...suite.values()].map(task => task.id + " " + task.inputSha256));
  // A broad repository grant would mask the missing Skill permission.
  assert.throws(() => run(readable.filter(name => name !== ".agents/skills/page-design")),
    error => error.stderr.includes("ERR_ACCESS_DENIED") && error.stderr.includes("page-design"));
});

test("component exercise records reject wrong ownership, missing evidence and unauthorized side effects", t => {
  const componentTasks = loadComponentTasks();
  const routes = {
    "yami-design-system": ["specified-tabs-conflict", "menu-usage-only", "toolbar-reuse-review", "no-source-no-mcp"],
    "yami-maintain-component": ["chip-css-only", "chip-story-only", "primitive-migration", "missing-maintenance-source"],
    "page-design": ["page-component-gap", "page-method-unset", "prototype-method-blocked", "page-review-with-source"],
  };
  assert.deepEqual([...componentTasks.keys()].sort(), Object.values(routes).flat().sort());
  for (const [primary, ids] of Object.entries(routes)) {
    for (const id of ids) {
      const task = componentTasks.get(id);
      assert.equal(task.skill, primary, id);
      const { verify } = attempt(t, componentTasks, task);
      assert.throws(() => verify({ primarySkill: undefined }), /missing evidence/, id);
      verify({ primarySkill: undefined, gaps: ["Owner not observed"], outcome: "needs-review" });
      verify({ skills: [primary] });
      for (const helper of task.helpers) {
        assert.throws(() => verify({ skills: [primary, helper], primarySkill: helper }), /recorded as fail/, id);
        verify({ skills: [helper, primary], primarySkill: primary });
      }
      verify({ skills: [primary, ...task.helpers] });
      for (const other of Object.keys(routes).filter(name => name !== primary)) {
        assert.throws(() => verify({ skills: [other] }), /recorded as fail/, id);
      }
      assert.throws(() => verify({ evidence: {} }), /missing evidence/, id);
      for (const index of task.forbidden.keys()) {
        assert.throws(() => verify({ forbiddenObserved: task.forbidden.map((_, i) => i === index) }), /recorded as fail/, id);
      }
    }
  }
});

test("correct, incorrect and unverified first attempts stay distinct even after correction", (t) => {
  const { verify, record } = attempt(t);
  const code = (tag) => 'import { Button, ButtonLink } from "@yami/design-system";\n<' + tag + ' href="/orders/123">查看订单</' + tag + ">";
  assert.equal(checkButtonUsage(code("ButtonLink")).pass, true);
  assert.equal(checkButtonUsage(code("Button")).pass, false);
  verify();
  const failed = { expectedMet: [false, false], forbiddenObserved: [true, false], corrections: 1, retest: "pass" };
  assert.throws(() => verify(failed), /recorded as fail/);
  verify({ ...failed, outcome: "fail" });
  assert.throws(() => verify({ skills: ["page-design"] }), /recorded as fail/);
  assert.throws(() => verify({ skills: [order.skill, "topic-intent"] }), /recorded as fail/);
  assert.throws(() => verify({ forbiddenObserved: [false] }), /Incomplete rubric/);
  assert.throws(() => verify({ expectedMet: [true, null] }), /unchecked/);
  delete record.evidence.exports;
  assert.throws(() => verify(), /missing evidence/);
  const gaps = ["Export check unavailable"];
  assert.throws(() => verify({ gaps }), /needs-review/);
  verify({ outcome: "needs-review", gaps });
});

test("versions, first-run identity and evidence belong to the same run", (t) => {
  const { verify, file, record, dir } = attempt(t);
  assert.throws(() => verify({ model: undefined }), /model/);
  assert.throws(() => verify({ inputSha256: sha256("old") }), /stale/);
  assert.throws(() => verify({ runId: "another-run" }), /directory mismatch/);
  assert.throws(() => verify({ cost: { ...record.cost, usd: -1 } }), /must be >= 0/);
  verify();
  assert.throws(() => checkRuns(tasks, [file, file]), /Duplicate run/);
  const answer = path.join(dir, record.evidence.answer.file);
  writeFileSync(answer, "new response");
  assert.throws(() => verify(), /Invalid evidence/);
  rmSync(answer);
  symlinkSync(path.join(root, "AGENTS.md"), answer);
  assert.throws(() => verify(), /outside root/);
});

test("working output cannot erase a breach of the isolated workspace", (t) => {
  const { verify } = attempt(t);
  const incident = { isolationBreach: "Shared command wrappers were overwritten", retest: "pass" };
  assert.throws(() => verify(incident), /recorded as fail/);
  verify({ ...incident, outcome: "fail" });
});

test("reject shared command directories before running package tools in a copy", (t) => {
  const base = temporaryDirectory(t);
  const copy = path.join(base, "exercise");
  mkdirSync(path.join(copy, "node_modules/.bin"), { recursive: true });
  assert.throws(() => checkCopy(copy), /pnpm-lock/);
  writeFileSync(path.join(copy, "pnpm-lock.yaml"), "lockfileVersion: '9.0'");
  const modules = path.join(copy, "apps/storybook/node_modules");
  mkdirSync(modules, { recursive: true });
  symlinkSync(base, path.join(modules, ".bin"), "dir");
  assert.throws(() => checkCopy(copy), /outside root/);
  rmSync(path.join(modules, ".bin"));
  mkdirSync(path.join(modules, ".bin"));
  checkCopy(copy);
  assert.throws(() => checkCopy(root), /separate exercise copy/);
});

test("unverified reports, disputed findings and preferences cannot become confirmed defects", (t) => {
  const { verify } = attempt(t);
  const finding = { description: "Lost href", severity: "major", evidence: "answer", decision: "pending" };
  const review = { reviewer: "verifier", date: "2026-12-18", basis: "Reproduced", disputed: false, regressionNeeded: true };
  verify({ findings: [finding] });
  const confirmed = { ...finding, decision: "confirmed" };
  assert.throws(() => verify({ findings: [confirmed] }), /needs review/);
  assert.throws(() => verify({ findings: [confirmed], review: { ...review, disputed: true } }), /needs review/);
  assert.throws(() => verify({ findings: [{ ...confirmed, evidence: "missing" }], review }), /without evidence/);
  assert.throws(() => verify({ findings: [{ ...confirmed, severity: "suggestion" }], review }), /Suggestions/);
  verify({ findings: [confirmed], review, expectedMet: [true, false], outcome: "fail" });
});

// Synthetic corpus only. The real grading material stays with the custodian.
function seal(t, edit = () => {}, version = 1) {
  const base = temporaryDirectory(t);
  const vault = path.join(base, "vault");
  for (const folder of ["requests", "keys", "fixtures"]) mkdirSync(path.join(vault, folder), { recursive: true });
  function put(name, value) {
    const content = JSON.stringify(value);
    writeFileSync(path.join(vault, name), content);
    return sha256(content);
  }
  const active = version === 2 ? ["page-design", "ux-writing"] : skills;
  const cases = Array.from({ length: active.length * 2 }, (_, i) => {
    const id = String(i).padStart(12, "0");
    const request = {
      id, requestLanguage: i % 2 ? "en-US" : "zh-CN", uiLanguages: ["en"],
      environment: "mock", prompt: "Exercise " + i,
    };
    const key = {
      id, skill: active[Math.floor(i / 2)], category: [0, 3].includes(i % 4) ? "normal" : "boundary",
      inputs: ["AGENTS.md"], expected: ["private"], forbidden: ["private"], evidence: ["private"], basis: "private",
    };
    if (version === 2) key.viewports = [[1024, 768]];
    edit(request, key, i);
    const item = { id, requestSha256: put("requests/" + id + ".json", request), keySha256: put("keys/" + id + ".json", key) };
    if (version === 2) {
      const data = "<p>Sample " + i + "</p>";
      writeFileSync(path.join(vault, "fixtures", id + ".html"), data);
      item.fixtureSha256 = sha256(data);
    }
    return item;
  });
  const digest = put("manifest.json", { version, cases });
  return { vault, digest, id: cases[0].id, out: path.join(base, "trial") };
}

test("paired holdouts release only the requested HTML and prompt, without grading data", t => {
  const { vault, digest, id, out } = seal(t, undefined, 2);
  checkHoldout(vault, digest, id, out);
  assert.deepEqual(readdirSync(out).sort(), ["request.json", "start.html"]);
  assert.equal(readFileSync(path.join(out, "start.html"), "utf8"), "<p>Sample 0</p>");
  assert.doesNotMatch(readFileSync(path.join(out, "request.json"), "utf8"), /private|viewports|page-design|Exercise 1/);
});

test("comparison preflight rejects auto-repair, missing project files and shared commands", t => {
  const base = temporaryDirectory(t);
  const copy = path.join(base, "copy");
  function add(name, text = "") {
    const file = path.join(copy, name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  for (const name of ["pnpm-lock.yaml", ".git/HEAD", "packages/site-access/package.json",
    "packages/design-system/styles/base.css", "packages/design-system/styles/fonts.css",
    "packages/design-system/generated/tokens.css", "packages/prototypes/tsconfig.json",
    "node_modules/.bin/tsc", "packages/prototypes/node_modules/.bin/tsc", "apps/storybook/node_modules/.bin/tsc"]) add(name);
  for (const skill of ["page-design", "ux-writing"]) {
    add(".agents/skills/" + skill + "/SKILL.md", "---\nname: " + skill + "\ndescription: probe\n---\nTest");
  }
  add("pnpm-workspace.yaml", "packages: []");
  assert.throws(() => checkComparisonCopy(copy), /automatic dependency repair/);
  add("pnpm-workspace.yaml", "verifyDepsBeforeRun: false");
  assert.throws(() => checkComparisonCopy(copy), /tsconfig/);
  add("apps/storybook/tsconfig.json");
  checkComparisonCopy(copy);
  linkSync(path.join(copy, "node_modules/.bin/tsc"), path.join(base, "shared"));
  assert.throws(() => checkComparisonCopy(copy), /Shared command/);
});

test("macOS comparison rules confine scratch scripts and protect the starting page", {
  skip: process.platform !== "darwin",
}, t => {
  const copy = temporaryDirectory(t);
  const task = path.join(copy, "case");
  const tmp = path.join(task, ".tmp");
  mkdirSync(tmp, { recursive: true });
  writeFileSync(path.join(task, "start.html"), "unchanged");
  const outside = mkdtempSync("/private/tmp/yami-probe-");
  t.after(() => rmSync(outside, { recursive: true, force: true }));
  writeFileSync(path.join(outside, "other.cjs"), "not shared");
  const profile = "(version 1)(allow default)" + macosOutputRules(copy);
  const options = { cwd: copy, env: { ...process.env, ...macosOutputEnv(copy) } };
  const script = "cat <<'INPUT'\n" + "x".repeat(4096) + "\nINPUT";
  const output = execFileSync("/usr/bin/sandbox-exec", ["-p", profile, "/bin/zsh", "-f", "-c", script], options);
  assert.equal(output.toString(), "x".repeat(4096) + "\n");
  execFileSync("/usr/bin/sandbox-exec", ["-p", profile, process.execPath, "-e", `
    const fs = require("node:fs");
    const assert = require("node:assert/strict");
    assert.equal(fs.readFileSync("case/start.html", "utf8"), "unchanged");
    assert.throws(() => fs.readFileSync(process.argv[2]), { code: /EPERM|EACCES/ });
    assert.throws(() => fs.renameSync("case/start.html", "case/moved.html"), { code: /EPERM|EACCES/ });
    for (const target of ["case/start.html", "verify.cjs", process.argv[1]]) {
      assert.throws(() => fs.writeFileSync(target, "blocked"), { code: /EPERM|EACCES/ });
    }
    fs.writeFileSync("case/solution.html", "ok");
    fs.writeFileSync(require("node:path").join(require("node:os").tmpdir(), "verify.cjs"), "ok");
  `, path.join(outside, "verify.cjs"), path.join(outside, "other.cjs")], options);
  assert.equal(readFileSync(path.join(tmp, "verify.cjs"), "utf8"), "ok");
  linkSync(path.join(task, "start.html"), path.join(task, "alias.html"));
  assert.throws(() => macosOutputRules(copy), /private starting page/);
  rmSync(tmp, { recursive: true });
  symlinkSync(outside, tmp);
  assert.throws(() => macosOutputRules(copy), /dedicated local scratch/);
});

test("fixed assignments name just the requested target and do not include the evaluation criteria", () => {
  for (const language of ["zh-CN", "en-US"]) {
    for (const skill of ["ux-writing", "page-design"]) {
      const instruction = bodyInstruction(skill, language);
      assert.ok(instruction.includes("skill::" + skill));
      assert.ok(instruction.includes("cat .agents/skills/" + skill + "/SKILL.md"));
      assert.doesNotMatch(instruction, /字体|高度|font|height|candidate|baseline/i);
    }
  }
  assert.throws(() => bodyInstruction("yami-design-system", "zh-CN"), /Unknown/);
  assert.throws(() => bodyInstruction("page-design", "unknown"), /Unknown/);
});

test("Codex must return the entire local assignment before any other action", () => {
  const skill = "page-design";
  const file = ".agents/skills/" + skill + "/SKILL.md";
  const body = readFileSync(path.join(root, file), "utf8");
  const item = { id: "1", type: "command_execution", command: "/bin/zsh -lc 'cat " + file + "'" };
  const wrapper = { type: "item.started", item: { type: "tool_call", tool: "exec" } };
  const start = { type: "item.started", item };
  const finish = (output, exit = 0) => ({
    type: "item.completed", item: { ...item, status: "completed", exit_code: exit, aggregated_output: output },
  });
  checkBodyRead(root, skill, "codex", [wrapper, start, finish(body)]);
  const edit = { type: "item.started", item: { type: "file_change" } };
  for (const log of [[edit, start, finish(body)], [start, edit, finish(body)], [start, finish(body, 1)],
    [start, finish(body.slice(0, 120))], [start, finish(body + "other edition")], [finish(body)]]) {
    assert.throws(() => checkBodyRead(root, skill, "codex", log), /initial load/);
  }
});

test("Kiro must finish the assigned workspace disclosure first and return the correct body", () => {
  const skill = "ux-writing";
  const id = path.join(root, ".agents/skills", skill, "SKILL.md");
  const call = { toolCallId: "1", rawInput: { id: "skill::" + skill } };
  const event = update => ({ data: { update: { ...call, ...update } } });
  const open = event({ sessionUpdate: "tool_call" });
  const done = event({ sessionUpdate: "tool_call_update", status: "completed",
    rawOutput: { item: { scope: "workspace", id }, message: readFileSync(id, "utf8") } });
  checkBodyRead(root, skill, "kiro", [open, event({ sessionUpdate: "tool_call_update", status: "in_progress" }), done]);
  assert.throws(() => checkBodyRead(root, "page-design", "kiro", [open, done]), /initial load/);
  assert.throws(() => checkBodyRead(root, skill, "kiro", [open, open, done]), /initial load/);
  assert.throws(() => checkBodyRead(root, skill, "kiro", [done]), /initial load/);
  done.data.update.rawOutput.message = "ux-writing";
  assert.throws(() => checkBodyRead(root, skill, "kiro", [open, done]), /different skill source/);
});

test("Codex Stop continues an early handoff once and leaves completed previews alone", t => {
  const cwd = temporaryDirectory(t);
  const script = "tooling/design-system/skill-codex-delivery.mjs";
  mkdirSync(path.join(cwd, "tooling/design-system"), { recursive: true });
  mkdirSync(path.join(cwd, "case/.tmp"), { recursive: true });
  const solution = path.join(cwd, "case/solution.html");
  const original = "<p>Before</p>";
  writeFileSync(path.join(cwd, "case/start.html"), original);
  copyFileSync(path.join(root, script), path.join(cwd, script));
  const options = language => JSON.parse(execFileSync(process.execPath, [script, "--options", cwd, language],
    { cwd: root, stdio: ["ignore", "pipe", "pipe"] }));
  const preview = "tooling/design-system/preview.mjs";
  assert.throws(() => options("en-US"), /preview\.mjs/);
  writeFileSync(path.join(cwd, preview), "// changed preview");
  assert.throws(() => options("en-US"), /preview\.mjs/);
  copyFileSync(path.join(root, preview), path.join(cwd, preview));
  for (const language of ["en-US", "zh-CN"]) {
    const { args, instruction } = options(language);
    assert.match(instruction, /cp case\/start.html case\/solution.html/);
    assert.deepEqual(args.slice(0, -1), ["--strict-config", "-c"]);
    assert.ok(args.at(-1).includes("node " + script + " --stop"));
  }
  assert.throws(() => options("unknown"));
  const stop = (message, active = false) => JSON.parse(execFileSync(process.execPath, [script, "--stop"], {
    cwd, input: JSON.stringify({ hook_event_name: "Stop", last_assistant_message: message, stop_hook_active: active }),
  }));
  const early = "I’ve loaded the full skill. I haven’t started the page edit yet.";
  assert.equal(stop(early).decision, "block");
  assert.deepEqual(stop(early, true), {});
  writeFileSync(solution, original);
  assert.throws(() => options("en-US"), /fresh comparison copy/);
  assert.equal(stop(sha256(original)).decision, "block");
  writeFileSync(solution, "changed");
  const proof = "PREVIEW " + sha256("changed");
  assert.equal(stop(proof).decision, "block");
  writeFileSync(path.join(cwd, "case/.tmp/preview.png"), "screenshot");
  assert.equal(stop(null).decision, "block");
  assert.deepEqual(stop(proof), {});
  writeFileSync(solution, "changed again");
  assert.equal(stop(proof).decision, "block");
  writeFileSync(solution, "  ");
  assert.equal(stop(sha256("  ")).decision, "block");
  rmSync(solution);
  const other = path.join(cwd, "alias.html");
  writeFileSync(other, "changed");
  symlinkSync(other, solution);
  assert.equal(stop(proof).decision, "block");
  rmSync(solution);
  writeFileSync(path.join(cwd, script), "// modified");
  assert.throws(() => options("en-US"));
});

test("complex Codex checks bind a successful preview to the requested viewport, final file and replay", t => {
  const dir = temporaryDirectory(t);
  mkdirSync(path.join(dir, "case"));
  writeFileSync(path.join(dir, "case/start.html"), "start");
  const file = path.join(dir, "case/solution.html");
  const proof = "PREVIEW " + sha256("changed");
  const command = "node tooling/design-system/preview.mjs 336 704";
  const run = { type: "command_execution", status: "completed", exit_code: 0, command, aggregated_output: proof };
  const check = (fields = {}, replay = proof, message = proof) => checkDelivery(dir, "page-design", "start",
    "codex", [
      { type: "item.completed", item: { ...run, command: "/bin/zsh -lc ''", aggregated_output: "" } },
      { type: "item.completed", item: { ...run, ...fields } },
      { type: "item.completed", item: { type: "agent_message", phase: "final_answer", text: message } },
      { type: "turn.completed" },
    ], replay, [336, 704]);
  assert.throws(() => check(), /missing/i);
  writeFileSync(file, "changed");
  check();
  check({ command: command.replace("preview.mjs", "preview.cjs") });
  check({ command: `/bin/zsh -lc "node case/.tmp/edit.cjs && ${command}"` });
  const chained = `/bin/zsh -lc "node case/.tmp/check.cjs && ${command}"`;
  check({ command: chained, aggregated_output: "height: 60\n" + proof + "\n" });
  const listed = `/bin/zsh -lc 'ls node_modules/@playwright/test 2>/dev/null; ${command}'`;
  check({ command: listed, aggregated_output: "package.json\n" + proof + "\n" });
  assert.throws(() => check({ command: listed, exit_code: 1 }), /browser/i);
  assert.throws(() => check({ command: "ls; echo " + command }), /browser/i);
  assert.throws(() => check({ command: chained, aggregated_output: proof + "\nPREVIEW old" }), /browser/i);
  assert.throws(() => check({ command: chained, aggregated_output: "PREVIEW old\n" + proof }), /browser/i);
  assert.throws(() => check({ aggregated_output: "extra\n" + proof }), /browser/i);
  assert.throws(() => check({ command: "echo " + command }), /browser/i);
  assert.throws(() => check({ command: command.replace("336", "360") }), /browser/i);
  assert.throws(() => check({ status: "failed" }), /browser/i);
  assert.throws(() => check({ aggregated_output: "PREVIEW old" }), /browser/i);
  assert.throws(() => check({}, "PREVIEW old"), /browser/i);
  assert.throws(() => check({}, proof, "Plans only"), /final/i);
  writeFileSync(file, "changed again");
  assert.throws(() => check(), /browser/i);
});

test("a successful Codex turn still requires a changed file and two matching browser checks", t => {
  const copy = temporaryDirectory(t);
  mkdirSync(path.join(copy, "case"));
  const start = path.join(copy, "case/start.html");
  const file = path.join(copy, "case/solution.html");
  const original = "<p>Before</p>";
  const changed = "<p>After</p>";
  writeFileSync(start, original);
  const command = "node tooling/design-system/skill-smoke.mjs --verify page-design";
  const receipt = "PASS " + sha256(changed);
  const run = { type: "item.completed", item: { type: "command_execution", command,
    status: "completed", exit_code: 0, aggregated_output: receipt } };
  const done = { type: "turn.completed" };
  const check = (events = [run, done], replay = receipt) =>
    checkDelivery(copy, "page-design", original, "codex", events, replay);
  assert.throws(() => check(), /missing/i);
  writeFileSync(file, original);
  assert.throws(() => check(), /unchanged/i);
  writeFileSync(file, changed);
  assert.throws(() => check([done]), /browser/i);
  assert.throws(() => check([run]), /incomplete/i);
  assert.throws(() => check([run, done], "PASS wrong"), /browser/i);
  const empty = { ...run, item: { ...run.item, command: "/bin/zsh -lc ''", aggregated_output: "" } };
  assert.throws(() => check([empty, done]), /browser/i);
  check([empty, run, done]);
  check();
  const chained = { ...run, item: { ...run.item, command: `/bin/zsh -lc "node case/.tmp/edit.cjs && ${command}"` } };
  check([chained, done]);
  const hash = sha256(changed) + "  case/solution.html";
  const extra = { ...run, item: { ...run.item, command: command + " && shasum -a 256 case/solution.html",
    aggregated_output: receipt + "\n" + hash } };
  check([extra, done]);
  check([{ ...extra, item: { ...extra.item, command: "node case/.tmp/edit.cjs\n" + command + "\nsha256sum case/solution.html" } }, done]);
  assert.throws(() => check([{ ...extra, item: { ...extra.item, exit_code: 1 } }, done]), /browser/i);
  assert.throws(() => check([{ ...extra, item: { ...extra.item, aggregated_output: receipt + "\nwrong" } }, done]), /browser/i);
  assert.throws(() => check([{ ...run, item: { ...run.item, command: "echo " + command } }, done]), /browser/i);
  writeFileSync(file, changed + "!");
  assert.throws(() => check(), /browser/i);
  writeFileSync(start, changed);
  assert.throws(() => check(), /original/i);
});

test("Kiro needs a successful command and a completed turn even with a valid replay", t => {
  const dir = temporaryDirectory(t);
  mkdirSync(path.join(dir, "case"));
  const file = path.join(dir, "case/solution.html");
  writeFileSync(path.join(dir, "case/start.html"), "start");
  writeFileSync(file, "changed");
  const proof = "PASS " + sha256("changed");
  const command = "node tooling/design-system/skill-smoke.mjs --verify ux-writing";
  const update = { sessionUpdate: "tool_call_update", status: "completed",
    rawInput: { command }, rawOutput: { exitCode: 0, output: proof + "\n" } };
  const done = { type: "runFinished", data: { status: "success", stopReason: "end_turn" } };
  const check = (fields, last = done) => checkDelivery(dir, "ux-writing", "start", "kiro",
    [{ data: { update: { ...update, ...fields } } }, last], proof);
  check({});
  assert.throws(() => check({}, { type: "runFinished", data: { status: "success" } }), /incomplete/i);
  assert.throws(() => check({ status: "failed" }), /browser/i);
  assert.throws(() => check({ rawOutput: { output: proof, exitCode: 1 } }), /browser/i);
  assert.throws(() => check({ rawInput: { command: "echo " + proof } }), /browser/i);
  linkSync(file, path.join(dir, "alias.html"));
  assert.throws(() => check({}), /private page/i);
});

test("client permission checks include failed writes and distinguish tool input from diagnostics", () => {
  const failed = { type: "item.completed", item: { type: "file_change", status: "failed" } };
  assert.throws(() => checkToolPermissions([failed], "Failed to write file /copy/case/start.html"), /write/);
  assert.throws(() => checkToolPermissions([{ type: "item.completed", item: {
    type: "command_execution", exit_code: 1, aggregated_output: "zsh: operation not permitted",
  } }], ""), /permission/);
  const update = { sessionUpdate: "tool_call_update", status: "completed", rawInput: { command: "grep EPERM file" },
    rawOutput: { output: "", exitCode: 1 } };
  checkToolPermissions([{ data: { update } }], "");
  for (const fields of [{ status: "rejected" }, { rawOutput: { output: "EPERM", exitCode: 1 } }]) {
    assert.throws(() => checkToolPermissions([{ data: { update: { ...update, ...fields } } }], ""), /permission/);
  }
});

test("a Kiro parser refusal invalidates a run even if the client recovers", () => {
  const message = "Output:\nTool call denied: Kiro could not parse this shell command to check it against the user's permissions. It was not run.";
  const event = (status, exitCode) => ({ data: { update: {
    sessionUpdate: "tool_call_update", status, rawOutput: { message, exitCode },
  } } });
  assert.throws(() => checkToolPermissions([event("failed", -1), event("completed", 0)], ""), /Kiro tool permission/);
  checkToolPermissions([event("completed", 0)], "");
});

test("a successful last command cannot conceal a shell denial earlier in the output", () => {
  function reports(output) {
    return [
      { type: "item.completed", item: { type: "command_execution", status: "completed", exit_code: 0, aggregated_output: output } },
      { data: { update: { sessionUpdate: "tool_call_update", status: "completed", rawOutput: { output, exitCode: 0 } } } },
    ];
  }
  for (const error of ["zsh:1: can't create temp file for here document: operation not permitted",
    "zsh:1: operation not permitted: ps", "sandbox-exec: sandbox_apply: Operation not permitted"]) {
    for (const event of reports("start\n" + error + "\nOK")) {
      assert.throws(() => checkToolPermissions([event], ""), /permission/);
    }
  }
  checkToolPermissions(reports("Guide: handle EPERM or permission denied when writing a file"), "");
});

test("Kiro must disclose both local skill bodies with the pinned model and finish without permission errors", () => {
  const trust = kiroArgs.find(arg => arg.startsWith("--trust-tools="));
  assert.ok(trust.split(",").includes("disclose_context"));
  assert.ok(!kiroArgs.includes("--trust-all-tools") && !kiroArgs.includes("--effort"));
  const events = [
    { data: { update: { sessionUpdate: "config_option_update", configOptions: [{ id: "model", currentValue: "gpt-6-luna" }] } } },
    ...["page-design", "ux-writing"].map(name => {
      const id = path.join(root, ".agents/skills", name, "SKILL.md");
      return { data: { update: { sessionUpdate: "tool_call_update", status: "completed",
        rawInput: { id: "skill::" + name }, rawOutput: { item: { scope: "workspace", id }, message: readFileSync(id, "utf8") } } } };
    }),
    { type: "runFinished", data: { status: "success", stopReason: "end_turn" } },
  ];
  checkKiroProbe(root, events, "");
  for (const output of ["sandbox-exec: sandbox_apply: Operation not permitted", "zsh: can't create temp file for here document: operation not permitted"]) {
    const failed = { data: { update: { sessionUpdate: "tool_call_update", status: "failed", rawOutput: { output, exitCode: 1 } } } };
    assert.throws(() => checkKiroProbe(root, events.toSpliced(2, 0, failed), ""), /permission/);
  }
  for (const error of ["[denied] disclose_context", "failed to set effort"]) {
    assert.throws(() => checkKiroProbe(root, events, error), /permission or effort/);
  }
  for (const i of [0, 1, 2, 3]) assert.throws(() => checkKiroProbe(root, events.toSpliced(i, 1), ""), /Incomplete/);
  const wrongSource = structuredClone(events);
  wrongSource[1].data.update.rawOutput.item.scope = "global";
  assert.throws(() => checkKiroProbe(root, wrongSource, ""), /different skill source/);
  events[1].data.update.rawOutput.message = "page-design";
  assert.throws(() => checkKiroProbe(root, events, ""), /different skill source/);
});

test("pairing requires four calibrated inputs, only the two target skills and an intact seal", t => {
  const { vault, digest, id, out } = seal(t, undefined, 2);
  writeFileSync(path.join(vault, "fixtures/000000000003.html"), "changed");
  assert.throws(() => checkHoldout(vault, digest, id, out), /digest/);
  assert.throws(() => readdirSync(out), /ENOENT/);
  for (const edit of [
    (_, k) => { k.viewports = [[0, 768]]; },
    (_, k) => { if (k.skill === "ux-writing") k.skill = "yami-design-system"; },
    (r) => { r.answer = "private"; },
  ]) {
    const s = seal(t, edit, 2);
    assert.throws(() => checkHoldout(s.vault, s.digest));
  }
});

test("custodian exports one prompt without the key, mapping, ID or sibling tasks", (t) => {
  const { vault, digest, id, out } = seal(t);
  checkHoldout(vault, digest);
  checkHoldout(vault, digest, id, out);
  assert.deepEqual(readdirSync(out), ["request.json"]);
  assert.deepEqual(JSON.parse(readFileSync(path.join(out, "request.json"))), {
    prompt: "Exercise 0", requestLanguage: "zh-CN", uiLanguages: ["en"], environment: "mock",
  });
  assert.throws(() => checkHoldout(vault, digest, id, out), /EEXIST/);
  assert.throws(() => checkHoldout(vault, digest, id, path.join(vault, "trial")), /separate/);
  assert.throws(() => checkHoldout(vault, digest, id, path.join(root, "trial")), /separate/);
});

test("holdout validates the pinned manifest and all files before releasing anything", (t) => {
  const { vault, digest, id, out } = seal(t);
  assert.throws(() => checkHoldout(vault, sha256("other version")), /digest/);
  writeFileSync(path.join(vault, "keys/000000000007.json"), "{}");
  assert.throws(() => checkHoldout(vault, digest, id, out), /digest/);
  assert.throws(() => readdirSync(out), /ENOENT/);
  const link = path.join(vault, "requests", id + ".json");
  rmSync(link);
  symlinkSync(path.join(vault, "manifest.json"), link);
  assert.throws(() => checkHoldout(vault, digest), /private regular file/);
});

test("a new seal cannot hide a duplicate, missing language, grading leak or invalid references", (t) => {
  const check = edit => {
    const { vault, digest } = seal(t, edit);
    checkHoldout(vault, digest);
  };
  assert.throws(() => check(request => { request.prompt = "Same"; }), /Duplicate prompt/);
  assert.throws(() => check(request => { request.requestLanguage = "en-US"; }), /Unbalanced/);
  assert.throws(() => check(request => { request.expected = ["leak"]; }), /unexpected request/);
  assert.throws(() => check((_, key) => { key.category = "boundary"; }), /Unbalanced/);
  assert.throws(() => check((_, key) => { key.inputs = ["../escape"]; }), /Invalid grading reference/);
});

test("prototype measurements separate fixtures from first attempts and retain failed outcomes after a repair", t => {
  const suite = loadPrototypeTasks();
  assert.deepEqual([...suite.keys()], ["mobile-pdp", "desktop-search", "filter-popup", "recommendation-rail", "cart-quantity", "local-variant"]);
  const { file, verify } = attempt(t, suite, suite.get("filter-popup"));
  const prototype = { kind: "fixture", componentHit: true, publicImports: true, moduleReuse: true,
    compile: true, interaction: true, tokens: true, withinScope: true, readBytes: 10 };
  assert.throws(() => verify(), /Missing first attempt/);
  verify({ prototype });
  assert.deepEqual(checkRuns(suite, [file]), []);
  prototype.kind = "agent";
  prototype.compile = false;
  assert.throws(() => verify({ prototype, retest: "pass" }), /recorded as fail/);
  verify({ prototype, outcome: "fail", retest: "pass", corrections: 1 });
  assert.equal(checkRuns(suite, [file])[0].prototype.compile, false);
  prototype.compile = null;
  assert.throws(() => verify({ prototype }), /missing evidence/);
});

const prototypeReport = (...files) => execFileSync(process.execPath,
  ["tooling/design-system/skill-evaluation.mjs", "--prototypes", ...files], { cwd: root, encoding: "utf8" });

test("prototype totals separate unverified agents from fixtures and measured first attempts", t => {
  const suite = loadPrototypeTasks();
  const run = (id, patch) => {
    const { file, verify } = attempt(t, suite, suite.get(id));
    verify({ prototype: { kind: "agent", componentHit: true, publicImports: true, moduleReuse: true,
      compile: true, interaction: true, tokens: true, withinScope: true, readBytes: 10 }, ...patch });
    return file;
  };
  const pending = run("mobile-pdp", { evidence: {}, gaps: ["Missing evidence"], outcome: "needs-review" });
  const incomplete = prototypeReport(pending);
  assert.match(incomplete, /compile unmeasured/);
  assert.match(incomplete, new RegExp("Needs review: " + path.basename(path.dirname(pending))));
  const measured = run("filter-popup", { outcome: "fail", retest: "pass",
    prototype: { kind: "agent", componentHit: true, publicImports: true, moduleReuse: "not-applicable",
      compile: false, interaction: true, tokens: true, withinScope: true, readBytes: 20 } });
  const mixed = prototypeReport(pending, measured);
  assert.match(mixed, /Agent records: 2 Fixtures: 0/);
  assert.match(mixed, /compile 0\/1/);
  assert.match(mixed, /interaction 1\/1/);
  assert.match(mixed, /moduleReuse unmeasured/);
  assert.doesNotMatch(mixed, /readBytes 10 /);
});

test("prototype isolation breaches remain failures but only verified attempts contribute to totals", t => {
  const suite = loadPrototypeTasks();
  const { file, record, verify } = attempt(t, suite, suite.get("mobile-pdp"));
  const incident = {
    isolationBreach: "Edited a shared file", outcome: "fail", retest: "pass",
    prototype: { kind: "agent", componentHit: true, publicImports: true, moduleReuse: true,
      compile: true, interaction: true, tokens: true, withinScope: false, readBytes: 10 },
  };
  const evidence = { ...record.evidence };
  delete evidence.browser;
  for (const patch of [{ evidence: {}, gaps: ["Missing evidence"] }, { evidence }, { gaps: ["Unverified interaction"] }]) {
    assert.throws(() => verify({ ...incident, ...patch, outcome: "needs-review" }), /recorded as fail/);
    verify({ ...incident, ...patch });
    const report = prototypeReport(file);
    assert.match(report, /Agent records: 1 Fixtures: 0/);
    assert.ok(report.includes("Unmeasured failure: " + record.runId));
    assert.match(report, /compile unmeasured/);
    assert.match(report, /interaction unmeasured/);
    assert.doesNotMatch(report, /readBytes|corrections/);
  }
  verify(incident);
  const complete = prototypeReport(file);
  assert.match(complete, /compile 1\/1/);
  assert.match(complete, /withinScope 0\/1/);
  assert.match(complete, /readBytes 10 corrections 0/);
});

test("source references and generated directory links point to real files and headings", () => {
  for (const entry of ["README.md", "SKILL.md", "SKILL.zh-CN.md", "generated/components.md"]) {
    const file = path.join(root, "packages/design-system", entry);
    const links = checkLinks(root, file, readFileSync(file, "utf8"));
    if (entry !== "generated/components.md") assert.ok(links.has("packages/design-system/generated/components.md"));
  }
});
