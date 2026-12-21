// Installed as v4/release.mjs. This module must also work outside a repository checkout.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

const read = file => JSON.parse(fs.readFileSync(file, "utf8"));
const digest = value => createHash("sha256").update(value).digest("hex");
export const stamp = data => digest(JSON.stringify(data, (_, obj) =>
  obj && typeof obj === "object" && !Array.isArray(obj)
    ? Object.fromEntries(Object.keys(obj).sort().map(k => [k, obj[k]])) : obj));
export const versions = (dir = import.meta.dirname) => read(path.join(dir, "config/release.json"));

export function desktop(dir = import.meta.dirname) {
  const { design } = versions(dir);
  assert(/^v\d+-[a-f0-9]+$/.test(design.desktop));
  const home = path.resolve(dir, "../../yami-desktop", design.desktop);
  fs.accessSync(path.join(home, "run"), fs.constants.X_OK);
  return home;
}

export function checkReport(report, release = versions()) {
  const { ref, schema } = release.design;
  assert.equal(report.commit, ref, "原型提交与发行记录不一致");
  assert.equal(report.schema, schema, "原型报告版本不一致");
}

export function pin(file, release) {
  if (!fs.existsSync(file)) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(release, null, 2), { flag: "wx", mode: 0o600 });
  }
  assert.equal(read(file).designId, release.designId, "本周期已固定其他设计版本，停止混用");
}

// The controller and author use these guards. The blind session has no CLI tool.
export function checkLive() {
  const dir = import.meta.dirname;
  const record = versions();
  const { workspace, project, resource, design, skills } = record;
  const cli = (...args) => JSON.parse(execFileSync("multica", ["--workspace-id", workspace, ...args, "--output", "json"],
    { cwd: dir, encoding: "utf8", timeout: 30000, maxBuffer: 16000000 }));
  assert(!fs.existsSync(record.pending), "正在切换发行版本，稍后重试");
  const repo = cli("project", "resource", "list", project).find(r => r.id === resource);
  assert(repo?.resource_ref.url === design.repository && repo.resource_ref.ref === design.ref, "项目仓库版本漂移");
  const wf = cli("project", "workflow", "get", project).workflow;
  assert(wf.id === record.workflow && stamp(wf.steps) === record.steps, "工作流步骤已变化");
  const agents = cli("agent", "list");
  const designer = agents.find(a => a.id === record.designer);
  assert(designer && stamp(designer.instructions) === record.instructions, "设计师指令已变化");
  for (const s of skills) {
    assert(agents.some(a => a.id === s.agent && a.skills?.some(x => x.enabled && x.id === s.id)), "绑定已变化 " + s.name);
    const actual = cli("skill", "get", s.id);
    assert(actual.name === s.name && actual.revision === s.revision, "Skill 修订号已变化 " + s.name);
  }
  desktop();
  assert.equal(stamp(versions()), stamp(record), "检查过程中版本已变动");
  return record;
}

if (import.meta.main) {
  const cmd = process.argv[2];
  if (cmd === "desktop") console.log(desktop());
  else if (cmd === "ref") console.log(versions().design.ref);
  else if (cmd === "check") console.log(JSON.stringify(checkLive()));
  else throw Error("release.mjs check | ref | desktop");
}
