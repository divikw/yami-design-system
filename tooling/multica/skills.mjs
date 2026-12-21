import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";

export const root = path.resolve(import.meta.dirname, "../..");
export const read = file => JSON.parse(fs.readFileSync(file, "utf8"));
export const spec = read(path.join(import.meta.dirname, "uxd.json"));
export const names = Object.keys(spec.skills);
export const sha = data => createHash("sha256").update(data).digest("hex");
export const sorted = obj => Object.fromEntries(Object.entries(obj).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
export const equal = isDeepStrictEqual;

function safeName(name) {
  assert(/^[a-zA-Z0-9_-][a-zA-Z0-9._-]*(\/[a-zA-Z0-9_-][a-zA-Z0-9._-]*)*$/.test(name), "非法文件路径 " + name);
  return name;
}

function collect(folder) {
  const files = {};
  for (const filename of fs.readdirSync(folder, { recursive: true })) {
    const file = path.join(folder, filename);
    const stat = fs.lstatSync(file);
    if (stat.isDirectory()) continue;
    assert(stat.isFile() && fs.realpathSync(file) === path.join(fs.realpathSync(folder), filename), "只允许包内普通文件");
    const text = new TextDecoder("utf8", { fatal: true }).decode(fs.readFileSync(file));
    assert(!text.includes("\0") && filename !== "__proto__", "只支持 UTF-8 文本");
    files[safeName(filename)] = text;
  }
  return sorted(files);
}

export function bundle(files, name) {
  const header = files["SKILL.md"]?.match(/^---\r?\n([\s\S]+?)\r?\n---\r?\n/);
  assert(header && header[1].match(/^name: (.*)$/m)?.[1] === name, name + " 缺少匹配的名称");
  const description = header[1].match(/^description: (.+)$/m)?.[1];
  assert(description, "需要单行 description");
  return { name, description, files: sorted(files) };
}

export function liveSkill(info) {
  const files = { "SKILL.md": info.content };
  for (const f of info.files ?? []) {
    assert(!Object.hasOwn(files, f.path) && f.path !== "__proto__" && typeof f.content === "string");
    files[safeName(f.path)] = f.content;
  }
  assert(Number.isSafeInteger(info.revision) && typeof info.content === "string");
  return { id: info.id, revision: info.revision, name: info.name, description: info.description, files: sorted(files) };
}

export function changes(before, after) {
  assert.equal(before.name, after.name);
  const keys = new Set([...Object.keys(before.files), ...Object.keys(after.files)]);
  const changed = [...keys].filter(k => before.files[k] !== after.files[k]);
  if (before.description !== after.description) changed.push("@description");
  return changed;
}

export const fingerprint = skill => sha(JSON.stringify([skill.name, skill.description, sorted(skill.files)]));

// The packer refreshes references in place. Only run it against an isolated checkout.
export function writingPackage({ test = false, mirror } = {}) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "uxd-release-"));
  const skill = ".agents/skills/ux-writing";
  const packer = "tooling/distribution/pack-ux-writing.py";
  const suite = "tooling/distribution/ux-writing.test.mjs";
  const run = (cmd, args) => execFileSync(cmd, args, { cwd: temp, encoding: "utf8", timeout: 90000 });
  try {
    for (const file of [packer, suite, "packages/design-system/content", "packages/design-system/copy", skill]) {
      fs.cpSync(path.join(root, file), path.join(temp, file), { recursive: true });
    }
    const original = collect(path.join(temp, skill));
    run("python3", [packer]);
    run("python3", ["-m", "zipfile", "-e", "dist/ux-writing.zip", "installed"]);
    const packed = collect(path.join(temp, "installed/ux-writing"));
    assert(equal(original, packed), "文案包和仓库不一致，请运行 pnpm pack:ux-writing 并核对差异");
    const source = bundle(packed, "ux-writing");
    if (mirror) {
      // Never execute an unverified remote script.
      assert.deepEqual(changes(source, mirror), [], "远端文案与构建结果不一致");
      for (const [key, value] of Object.entries(mirror.files)) fs.writeFileSync(path.join(temp, skill, safeName(key)), value);
    }
    if (test) {
      const output = run(process.execPath, ["--test", suite]);
      const count = output.match(/pass (\d+)/)?.[1];
      assert(Number(count) > 0);
      console.error((mirror ? "UXD 回读副本" : "仓库文案包") + " 通过 " + count + " 项回归");
    }
    return source;
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

export function sources(test = false) {
  return Object.fromEntries(names.map(name => [name, name === "ux-writing" ? writingPackage({ test })
    : bundle(collect(path.join(import.meta.dirname, "skills", safeName(name))), name)]));
}

// Each file has its own optimistic write. Check the whole bundle before accepting the next revision.
export function reconcile(api, from, target, checkpoint) {
  let current = from;
  const edits = changes(from, target);
  const order = edits.filter(k => !["SKILL.md", "@description"].includes(k));
  const steps = order.filter(k => k in target.files);
  if (edits.includes("SKILL.md") || edits.includes("@description")) steps.push("SKILL.md");
  steps.push(...order.filter(k => !(k in target.files)));
  for (const key of steps) {
    const detail = api.get(current.id);
    assert(equal(liveSkill(detail), current), "远端已变化，停止写入 " + current.name);
    const next = structuredClone(current);
    const guard = ["--base-revision", String(current.revision)];
    const value = target.files[key];
    if (key === "SKILL.md") {
      next.description = target.description;
      api.write(["skill", "update", current.id, ...guard, "--description", target.description, "--content-stdin"], value);
    } else if (value !== undefined) {
      api.write(["skill", "files", "upsert", current.id, ...guard, "--path", safeName(key), "--content-stdin"], value);
    } else {
      const id = detail.files.find(f => f.path === key)?.id;
      assert(id);
      api.write(["skill", "files", "delete", current.id, id, ...guard]);
    }
    if (value === undefined) delete next.files[key];
    else next.files[key] = value;
    const got = liveSkill(api.get(current.id));
    assert(got.revision === current.revision + 1 && equal(got, { ...next, revision: got.revision }), "回读异常 " + current.name + " " + key);
    current = got;
    checkpoint(current);
  }
  return current;
}
