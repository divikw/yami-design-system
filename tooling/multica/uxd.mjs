import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { spec, root, read, names, liveSkill, changes, equal, sources, fingerprint, reconcile, writingPackage } from "./skills.mjs";
import { guideFor, install, installation, renderWorkflow } from "./integrate.mjs";
import { readHooks, buildHooks, writeHooks } from "./component-hooks.mjs";
import { stamp } from "./runtime.mjs";
import { resolveWriter, syncWriter, writerBaseline, writerDefinition, writerSource } from "./ux-writer.mjs";

const home = path.join(os.homedir(), ".local/share/multica");
const dir = path.join(home, "yami-pipeline/v4");
const local = path.join(home, "yami-releases", spec.workspace);
const pending = path.join(local, "pending.json");
const current = path.join(local, "current.json");
const config = path.join(dir, "config/release.json");
const instructionsFile = path.join(dir, "REVIEW.md");
const guideText = () => fs.readFileSync(instructionsFile, "utf8");
const save = (file, data) => {
  const tmp = file + "." + randomUUID();
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + "\n", { mode: 0o600, flag: "wx" });
  fs.renameSync(tmp, file);
};
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();

function connect() {
  const { workspace_id: workspace, id: project, workflow_id: workflow, title } = read(path.join(dir, "config/project.json"));
  assert(title === spec.project && workspace && project && workflow);
  const call = (args, input) => execFileSync("multica", ["--workspace-id", workspace, ...args, "--output", "json"],
    { cwd: local, input, encoding: "utf8", timeout: 45000, maxBuffer: 16000000, stdio: ["pipe", "pipe", "pipe"] });
  const cli = (...args) => JSON.parse(call(args));
  const get = id => cli("skill", "get", id, "--with-content");
  assert(cli("workspace", "list").some(w => w.id === workspace && w.slug === spec.workspace), "工作区不符");
  const agents = () => cli("agent", "list");
  const stages = () => {
    const w = cli("project", "workflow", "get", project).workflow;
    assert(w.id === workflow && w.name === spec.project && equal(w.project_ids, [project]));
    return w;
  };
  const repo = () => {
    const hits = cli("project", "resource", "list", project).filter(r => r.resource_type === "github_repo" && r.resource_ref.url === spec.design.repository);
    assert.equal(hits.length, 1);
    return hits[0];
  };
  function snapshot() {
    const people = agents();
    const skills = {}, bindings = {};
    assert.equal(people.find(a => a.name === "Design Reviewer")?.skills?.length, 0);
    for (const name of names) {
      const matches = people.filter(a => a.skills?.some(s => s.enabled && s.name === name));
      assert(matches.length === 1 && matches[0].name === spec.skills[name], "绑定不符 " + name);
      const id = matches[0].skills.find(s => s.enabled && s.name === name).id;
      const detail = get(id);
      assert(detail.id === id && detail.workspace_id === workspace && detail.name === name);
      skills[name] = liveSkill(detail);
      bindings[name] = matches[0].id;
    }
    const designer = people.find(a => a.name === "Product Designer");
    const writerId = bindings["ux-writing"];
    const writer = writerDefinition(people.find(a => a.id === writerId), writerId);
    const r = repo(), w = stages();
    assert.equal(w.steps.find(s => s.status_key === "in_progress").handler.id, designer.id);
    return { workspace, project, workflow, designer: designer.id, bindings, resource: r.id, skills,
      writer, instructions: designer.instructions, steps: w.steps, ref: r.resource_ref.ref };
  }
  function idle() {
    assert(!fs.readdirSync(path.join(dir, "queue")).length, "仍有设计包在处理");
    assert(agents().filter(a => ["Product Designer", "UX Writer", "Design Reviewer", "Mika"].includes(a.name))
      .every(a => a.status === "idle"), "有 Agent 正在运行");
    const tasks = cli("issue", "list", "--project", project, "--status", "todo,in_progress", "--limit", "1");
    assert(!tasks.issues.length, "项目仍有待办或在制工单");
  }
  function configure(before, after, checkpoint) {
    syncWriter(cli, before.bindings["ux-writing"], before.writer, after.writer, checkpoint);
    if (before.ref !== after.ref) {
      const r = repo();
      assert(r.id === before.resource && r.resource_ref.ref === before.ref);
      cli("project", "resource", "update", project, r.id, "--ref", after.ref);
      assert.equal(repo().resource_ref.ref, after.ref);
      checkpoint("ref", after.ref);
    }
    if (before.instructions !== after.instructions) {
      const getAgent = () => cli("agent", "get", before.designer).instructions;
      assert.equal(getAgent(), before.instructions);
      cli("agent", "update", before.designer, "--instructions", after.instructions);
      assert.equal(getAgent(), after.instructions);
      checkpoint("instructions", after.instructions);
    }
    if (!equal(before.steps, after.steps)) {
      const file = path.join(local, "steps-" + randomUUID() + ".json");
      save(file, after.steps);
      try {
        const args = ["workflow", "update", workflow, "--steps-file", file];
        const preview = cli(...args, "--dry-run");
        assert(preview.dry_run && preview.plan.affected_issues === 0, "检测到工单迁移，停止");
        assert(equal(stages().steps, before.steps));
        cli(...args);
        assert(equal(stages().steps, after.steps));
        checkpoint("steps", after.steps);
      } finally { fs.unlinkSync(file); }
    }
  }
  return { snapshot, stages, idle, configure, get, write: call, writer: () => resolveWriter(cli, workspace) };
}

function makeRecord(live, design, source, guide, hooks) {
  const skills = names.map(name => {
    const s = live.skills[name];
    return { name, id: s.id, revision: s.revision, agent: live.bindings[name], sha256: fingerprint(s), count: Object.keys(s.files).length };
  });
  const { workspace, project, resource, workflow, designer } = live;
  const components = installation(dir, design, guide, hooks);
  const rules = { design, components, steps: stamp(live.steps), instructions: stamp(live.instructions) };
  const designId = stamp([rules, skills.filter(s => s.agent === designer).map(s => s.sha256)]);
  // Writer changes do not invalidate a pinned Product Designer cycle.
  const writer = live.writer ? { writer: stamp(live.writer) } : {};
  return { ...rules, ...writer, designId, skills, source, workspace, project, resource, workflow, designer, pending };
}

export function plan(live, packages, design, writer = live.writer) {
  assert(/^[a-f0-9]{40}$/.test(design.ref) && /^v4-[a-f0-9]{8}$/.test(design.desktop));
  assert(design.controller === "v4" && design.schema === 4 && design.rubric === "pilot-1", "版本与现有验收协议不兼容");
  const mapped = renderWorkflow(live.steps, live.instructions, { url: design.repository, ref: live.ref });
  const next = { ...live, writer, skills: packages, steps: mapped.steps, instructions: mapped.designer, ref: design.ref };
  return next;
}

export function difference(left, right) {
  const diff = {};
  for (const name of names) {
    const a = left.skills[name], b = right.skills[name];
    const delta = changes(a, b);
    if (b.id && a.id !== b.id) delta.push("@id");
    if (b.revision && a.revision !== b.revision) delta.push("@revision");
    if (delta.length) diff[name] = delta;
  }
  for (const key of ["ref", "instructions", "steps", "bindings", "designer", "resource", "workflow", "workspace", "project"]) {
    if (!equal(left[key], right[key])) diff[key] = "changed";
  }
  const fields = ["description", "instructions"].filter(key => left.writer?.[key] !== right.writer?.[key]);
  if (fields.length) diff.writer = fields;
  return diff;
}

export function snapshotSource() {
  const inputs = ["package.json", "tooling/multica", ".agents/skills/page-design", ".agents/skills/ux-writing",
    "tooling/distribution/pack-ux-writing.py", "tooling/distribution/ux-writing.test.mjs",
    "packages/design-system/content", "packages/design-system/copy"];
  return { commit: git("rev-parse", "HEAD"), workingTree: Boolean(git("status", "--porcelain", "-uall", "--", ...inputs)) };
}

// Only the manifest may contain HEAD. Snapshots and Multica always receive an immutable commit.
export function resolveDesign(design, commit) {
  const ref = design.ref === "HEAD" ? commit : design.ref;
  assert(/^[a-f0-9]{40}$/.test(ref), "需要完整的设计提交号");
  return { ...design, ref };
}

export function checkSource(source, actual = source) {
  assert(source.workingTree === false, "发布源有未提交改动，请先核对并合并到 main");
  assert(equal(source, actual), "发布过程中源文件或提交发生变化，停止写入");
}

const snapshotId = action => new Date().toISOString().replace(/[:.]/g, "-") + "-" + action;

function finish(api, live, design, source, action) {
  const record = makeRecord(live, design, source);
  const id = snapshotId(action);
  const state = { id, live, record, guide: guideText() };
  const workflow = api.stages();
  assert(equal(workflow.steps, live.steps));
  save(path.join(local, id + ".json"), state);
  save(path.join(dir, "config/steps.json"), workflow.steps);
  save(path.join(dir, "config/workflow.json"), workflow);
  save(config, record);
  save(current, state);
  return state;
}

function report(state) {
  const { designId, design, skills, source, writer } = state.record;
  return { snapshot: state.id, designId, design, skills, source, writer };
}

export function apply(api, live, wanted, checkpoint) {
  const work = structuredClone(live);
  for (const name of names) {
    reconcile(api, work.skills[name], wanted.skills[name], updated => {
      work.skills[name] = updated;
      checkpoint(work);
    });
  }
  api.configure(work, wanted, (k, v) => { work[k] = v; checkpoint(work); });
  return work;
}

function execute(command, arg) {
  if (command === "build") {
    const all = sources(true);
    const bundles = names.map(name => ({ name, sha256: fingerprint(all[name]), files: Object.keys(all[name].files).length }));
    return [...bundles, { name: spec.skills["ux-writing"], templateSha256: stamp(writerSource) }];
  }
  const api = connect();
  const live = api.snapshot();
  if (command === "init") {
    assert(!fs.existsSync(current) && !fs.existsSync(pending) && !fs.existsSync(config), "已经初始化");
    const baseline = resolveDesign(spec.design, live.ref);
    assert.equal(live.ref, baseline.ref);
    api.idle();
    const backup = path.join(local, "before-integration");
    fs.mkdirSync(backup, { recursive: true });
    save(path.join(backup, "online.json"), live);
    install(dir, baseline, backup);
    return report(finish(api, live, baseline, { adopted: true }, "baseline"));
  }
  const base = read(current);
  const interrupted = fs.existsSync(pending) ? read(pending) : null;
  const registered = interrupted ? base : writerBaseline(base, live.writer);
  const expected = interrupted?.live ?? registered.live;
  const drift = difference(live, expected);
  if (!equal(read(config), base.record)) drift.release = "changed";
  const installed = readHooks(dir);
  const original = interrupted?.before ?? installed;
  const allowed = Object.keys(installed).every(k => installed[k] === original[k] || installed[k] === interrupted?.after?.[k]);
  if (!allowed || !equal(installation(dir, base.record.design, undefined, original), base.record.components)) drift.runtime = "changed";
  const backup = record => path.join(local,"hooks-" + record.components.controller + ".json");
  let hooks;
  const rollback = command === "rollback";
  const guide = guideText();
  let nextGuide = guideFor(guide, base.record.design.ref);
  let target;
  if (rollback) {
    assert(/^[0-9T.Z-]+-(baseline|publish|rollback)$/.test(arg ?? ""), "使用 rollback <快照名>");
    target = read(path.join(local, arg + ".json"));
    assert.equal(target.id, arg);
    assert.equal(target.live.ref, target.record.design.ref, "快照提交与资源版本不一致");
    for (const key of ["workspace", "project", "resource", "designer", "workflow", "bindings"]) assert(equal(live[key], target.live[key]));
    nextGuide = target.guide ?? guideFor(guide, target.record.design.ref, true);
    hooks = fs.existsSync(backup(target.record)) ? read(backup(target.record)) : original;
    assert(equal(makeRecord(target.live, target.record.design, target.record.source, nextGuide, hooks), target.record), "目标运行时或快照校验失败");
    // Older snapshots never owned the writer. Preserve the current definition in that case.
    target.live.writer ??= live.writer;
  }
  const source = target?.record.source ?? snapshotSource();
  const design = target?.record.design ?? resolveDesign(spec.design, source.commit);
  if (command === "publish") {
    checkSource(source);
    git("merge-base", "--is-ancestor", source.commit, "origin/main");
    if (design.ref !== source.commit) git("merge-base", "--is-ancestor", design.ref, "origin/main");
    git("cat-file", "-e", design.ref + ":.agents/skills/page-design/SKILL.md");
  }
  const wanted = target?.live ?? plan(live, sources(command === "publish"), design, api.writer());
  const delta = difference(live, { ...wanted, skills: Object.fromEntries(names.map(n => [n, { ...wanted.skills[n], revision: null }])) });
  if (registered !== base) delta.writerBaseline = "new";
  if (!hooks && !drift.runtime) hooks = buildHooks(original);
  if (hooks && !equal(installed,hooks)) delta.controller = "changed";
  if (!equal(base.record.design, design)) delta.design = "changed";
  if (nextGuide !== guide) delta.guide = "changed";
  const result = { ...report(base), targetRef: design.ref, targetWriter: stamp(wanted.writer), drift, delta, interrupted: interrupted?.base };
  if (command === "diff") {
    if (Object.keys(drift).length || Object.keys(delta).length || interrupted) process.exitCode = 2;
    return result;
  }
  assert(!Object.keys(drift).length, "发现未登记变动，禁止覆盖 " + JSON.stringify(drift));
  assert(!interrupted || (rollback && interrupted.base === arg), "有未完成的发布，请回滚到 " + interrupted?.base);
  if (command === "verify") {
    assert(!Object.keys(delta).length, "目标与实际不一致 " + JSON.stringify(delta));
    writingPackage({ test: true, mirror: live.skills["ux-writing"] });
    execFileSync(process.execPath, ["controller.mjs", "--check"], { cwd: dir, timeout: 120000 });
    return result;
  }
  if (!Object.keys(delta).length && !interrupted) return { ...result, unchanged: true };
  if (!rollback) {
    for (const name of names) {
      const removed = Object.keys(live.skills[name].files).filter(key => !(key in wanted.skills[name].files));
      assert(!removed.length || arg === "--prune", "需确认移除文件，用 --prune " + name + " " + removed.join(", "));
    }
  }
  installation(dir, design);
  api.idle();
  if (!rollback) checkSource(source, snapshotSource());
  if (fs.existsSync(backup(base.record))) assert(equal(read(backup(base.record)), original), "控制器备份冲突");
  else save(backup(base.record),original);
  if (registered !== base) {
    registered.id = snapshotId("baseline");
    save(path.join(local, registered.id + ".json"), registered);
  }
  const checkpoint = data => save(pending, { base: registered.id, live: data, before:original, after:hooks });
  checkpoint(live);
  console.error("恢复点 " + registered.id);
  const final = apply(api, live, wanted, checkpoint);
  const after = api.snapshot();
  assert(equal(final, after), "发布后回读异常，已保留恢复点");
  if (!rollback) {
    writingPackage({ test: true, mirror: after.skills["ux-writing"] });
    checkSource(source, snapshotSource());
  }
  if (nextGuide !== guide) {
    assert.equal(guideText(), guide);
    fs.writeFileSync(instructionsFile + ".new", nextGuide, { flag: "wx", mode: 0o600 });
    fs.renameSync(instructionsFile + ".new", instructionsFile);
  }
  writeHooks(dir,installed,hooks);
  assert(equal(readHooks(dir),hooks), "控制器安装回读不一致");
  const next = finish(api, after, design, source, command);
  fs.unlinkSync(pending);
  return { ...report(next), changed: delta, previous: registered.id };
}

if (import.meta.main) {
  const [cmd = "diff", arg, ...extra] = process.argv.slice(2);
  assert(["init", "build", "diff", "publish", "verify", "rollback"].includes(cmd) && !extra.length &&
    (!arg || cmd === "rollback" || (cmd === "publish" && arg === "--prune")), "init | build | diff | publish [--prune] | verify | rollback <快照名>");
  process.umask(0o077);
  const mutate = ["init", "publish", "rollback"].includes(cmd);
  const lock = path.join(local, "write.lock");
  if (cmd !== "build") fs.mkdirSync(local, { recursive: true, mode: 0o700 });
  if (mutate) fs.writeFileSync(lock, String(process.pid), { flag: "wx" });
  try {
    console.log(JSON.stringify(execute(cmd, arg), null, 2));
  } catch (error) {
    console.error(error.message, error.stderr?.toString().slice(0, 500) ?? "");
    process.exitCode = 1;
  } finally {
    if (mutate) fs.unlinkSync(lock);
  }
}
