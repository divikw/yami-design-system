import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { stamp } from "./runtime.mjs";
import { names } from "./skills.mjs";
import { apply, difference } from "./uxd.mjs";
import { resolveWriter, syncWriter, writerBaseline, writerDefinition } from "./ux-writer.mjs";

const uuid = n => [8, 4, 4, 4, 12].map(size => String(n).repeat(size)).join("-");
const workspace = uuid(3);
const original = { description: "original", instructions: "v1" };
function docs(cmd, op, title) {
  assert.deepEqual([cmd, op], ["doc", "search"]);
  const id = title.includes("规范") ? uuid(1) : uuid(2);
  return { docs: [{ workspace_id: uuid(4), id: uuid(5), title }, { workspace_id: workspace, id, title }] };
}
const updated = resolveWriter(docs, workspace);
const contextArgs = updated.instructions.match(/multica_context\.py (\S+) (\S+) (\S+)/)?.slice(1);

test("render two workspace-specific lookups without ambiguous or cross-workspace matches", () => {
  assert.deepEqual(contextArgs, [workspace, uuid(1), uuid(2)]);
  assert(!updated.instructions.includes("{{"));
  for (const bad of [[], [1, 2]]) {
    assert.throws(() => resolveWriter((...args) => ({ docs: bad.map(() => docs(...args).docs[1]) }), workspace), /重名/);
  }
  assert.throws(() => resolveWriter(docs, "bad workspace"));
});

test("Multica reads the entry, requested workflows and scoped, filtered docs once per task", (t) => {
  const folder = mkdtempSync(path.join(tmpdir(), "writer-docs-"));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const log = path.join(folder, "calls");
  const cli = path.join(folder, "mock cli");
  writeFileSync(cli, `#!/usr/bin/env python3
import json, sys
_, cmd, action, doc, scope, space, flag, fmt = sys.argv
assert [cmd, action, scope, space, flag, fmt] == ["doc", "get", "--workspace-id", "${workspace}", "--output", "json"]
with open("calls", "a") as f: print(doc, file=f)
print(json.dumps({"id":doc, "workspace_id":space, "revision":7, "content":"unrelated passage\\nTarget copy " + doc}))
`, { mode: 0o700 });
  const skill = path.resolve(import.meta.dirname, "../../.agents/skills/ux-writing");
  const file = name => readFileSync(path.join(skill, name), "utf8").trim();
  function run(mode, keys = [], flows = [], term = "target") {
    writeFileSync(log, "");
    const out = execFileSync("python3", [path.join(skill, "scripts/multica_context.py"), ...contextArgs, mode, term],
      { cwd: folder, env: { ...process.env, MULTICA_CLI_PATH: cli }, encoding: "utf8" });
    assert.ok(out.includes(file("SKILL.md")));
    for (const flow of ["writing", "review", "localization"]) {
      assert.equal(out.includes(file("workflows/" + flow + ".md")), flows.includes(flow));
    }
    assert.deepEqual(readFileSync(log, "utf8").trim().split("\n").filter(Boolean).sort(), keys.map(uuid).sort());
    assert.ok(!out.includes("unrelated passage"));
    return out;
  }
  run("count");
  const layout = run("layout");
  assert.match(layout.split(file("SKILL.md")).pop(), /缺少.*字体.*一句/);
  assert.match(run("given"), /JSON.*查库状态/);
  const review = run("review", [1, 2], ["review"]);
  for (const key of [1, 2]) assert.ok(review.includes("Target copy " + uuid(key)));
  run("write", [1, 2], ["writing"]);
  run("translate", [1, 2], ["localization"]);
  run("write-i18n", [1, 2], ["writing", "localization"]);
  run("review-i18n", [1, 2], ["review", "localization"]);
  const catalog = run("catalog", [2]);
  assert.match(catalog.split("Target copy").pop(), /JSON.*查库状态/);
  run("standard", [1]);
  run("verify", [1, 2]);
  const lookup = out => out.split("\n").filter(l => l.startsWith('{"source":'))
    .map(l => JSON.parse(l)).find(row => row.source === "catalog");
  assert.equal(lookup(run("catalog", [2], [], "absent")).status, "no_match");
  writeFileSync(cli, "#!/bin/sh\nexit 1\n");
  const failed = execFileSync("python3", [path.join(skill, "scripts/multica_context.py"), ...contextArgs, "catalog", "save"],
    { cwd: folder, env: { ...process.env, MULTICA_CLI_PATH: cli }, encoding: "utf8" });
  assert.deepEqual(lookup(failed), { source: "catalog", status: "unavailable" });
});

test("legacy writer adoption pins the reviewed definition in a separate, tamper-checked recovery point", () => {
  const legacy = { id: "previous", live: {}, record: { designId: "pinned" } };
  assert.throws(() => writerBaseline(legacy, updated), /未登记/);
  const before = writerBaseline(legacy, original, stamp(original));
  assert.equal(before.record.writer, stamp(original));
  assert.equal(before.record.designId, legacy.record.designId);
  assert.equal(legacy.live.writer, undefined);
  assert.equal(legacy.record.writer, undefined);
  assert.equal(writerBaseline(before, updated), before);
  assert.throws(() => writerBaseline({ ...before, live: { writer: updated } }, updated), /不符/);
});

function fake() {
  const agent = { id: "bound", name: "UX Writer", ...original, model: "unchanged" };
  const writes = [];
  const cli = (cmd, action, id, ...args) => {
    assert.equal(cmd, "agent");
    assert.equal(id, agent.id);
    if (action === "get") return structuredClone(agent);
    assert.deepEqual([action, args[0], args[2], args.length], ["update", "--description", "--instructions", 4]);
    writes.push(id);
    agent.description = args[1];
    agent.instructions = args[3];
  };
  const api = { configure(before, after, checkpoint) {
    syncWriter(cli, before.bindings["ux-writing"], before.writer, after.writer, checkpoint);
  } };
  return { api, writes, agent, cli };
}

test("writer-only publish, repeat and rollback checkpoint a single bound agent without changing skills", () => {
  const { api, writes, agent } = fake();
  const skills = Object.fromEntries(names.map(name => [name, { name, description: name, files: { "SKILL.md": name } }]));
  const live = { writer: original, skills, bindings: { "ux-writing": agent.id }, instructions: "Designer" };
  const target = { ...live, writer: updated };
  assert.deepEqual(difference(live, target), { writer: ["description", "instructions"] });
  for (const field of ["description", "instructions"]) {
    const changed = { ...live, writer: { ...original, [field]: "external edit" } };
    assert.deepEqual(difference(changed, live), { writer: [field] });
  }
  const snapshots = [];
  const capture = state => snapshots.push(structuredClone(state));
  const next = apply(api, live, target, capture);
  assert.deepEqual(writerDefinition(agent, agent.id), updated);
  assert.deepEqual(snapshots, [target]);
  apply(api, next, target, assert.fail);
  assert.deepEqual(apply(api, next, live, capture), live);
  assert.deepEqual(snapshots, [target, live]);
  assert.deepEqual(writerDefinition(agent, agent.id), original);
  assert.equal(agent.model, "unchanged");
  assert.deepEqual(writes, ["bound", "bound"]);
});

test("stale bindings and concurrent edits cannot be accepted as successful writer updates", () => {
  const { cli, agent, writes } = fake();
  assert.throws(() => writerDefinition(agent, "wrong"), /绑定/);
  assert.throws(() => syncWriter(cli, agent.id, updated, original, assert.fail), /写入前/);
  assert.equal(writes.length, 0);
  const race = (...args) => {
    const value = cli(...args);
    if (args[1] === "update") agent.instructions = "external";
    return value;
  };
  assert.throws(() => syncWriter(race, agent.id, original, updated, assert.fail), /回读/);
  assert.equal(writes.length, 1);
});

test("a verified checkpoint can restore the old writer after an interrupted publish", () => {
  const { cli, agent } = fake();
  let checkpoint;
  assert.throws(() => syncWriter(cli, agent.id, original, updated, (field, value) => {
    checkpoint = { [field]: value };
    throw Error("interrupted");
  }), /interrupted/);
  syncWriter(cli, agent.id, checkpoint.writer, original, () => {});
  assert.deepEqual(writerDefinition(agent, agent.id), original);
});

test("count quoted text from the current direct message only, preserving invisible whitespace", t => {
  const home = mkdtempSync(path.join(tmpdir(), "writer-count-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const cwd = path.join(home, "workdir");
  const sessions = path.join(home, ".kiro/sessions/cli");
  mkdirSync(sessions, { recursive: true });
  mkdirSync(path.join(cwd, ".multica"), { recursive: true });
  const cli = path.join(home, "kiro-cli");
  const context = path.resolve(import.meta.dirname, "../../.agents/skills/ux-writing/scripts/multica_context.py");
  const events = path.join(sessions, uuid(5) + ".jsonl");
  const run = () => execFileSync("python3", [context, ...contextArgs, "count"], {
    cwd, encoding: "utf8", env: { ...process.env, HOME: home, PATH: home + path.delimiter + process.env.PATH },
  });
  const prompt = text => JSON.stringify({ kind: "Prompt", data: { content: [{ kind: "text",
    data: "You are running as a chat assistant for a Multica workspace.\nAudience: direct room.\n\nUser message:\n" +
      text + "\n\nTo include a file or image you produced in your reply, run ..." }] } });
  writeFileSync(cli, `#!/usr/bin/env python3
import sys, json, os
assert sys.argv[1:] == ["chat","--list-sessions","--format","json"]
print(json.dumps([{"cwd":os.getcwd(), "sessions":[{"sessionId":"${uuid(5)}"}]}]))
`, { mode: 0o700 });
  writeFileSync(events, prompt("「prior-only」") + "\n" + prompt("比较「X  Y」和「X\u00a0Y」") + "\n");
  assert.doesNotMatch(run(), /^\{"quoted_counts":/m);
  writeFileSync(path.join(cwd, ".multica/daemon_task_context.json"),
    JSON.stringify({ managed_by: "multica-daemon-task", chat_session_id: uuid(6), agent_id: uuid(7) }));
  const result = run();
  assert.ok(!result.includes("prior-only"));
  const counts = JSON.parse(result.split("\n").find(l => l.startsWith('{"quoted_counts":'))).quoted_counts;
  assert.match(result.split('{"quoted_counts":').pop(), /标签.*不复述原串/);
  assert.equal(counts.ok, true);
  assert.deepEqual(Object.values(counts.results).map(([r]) => [r.characters, r.spaces, r.other_whitespace]), [[4, 2, 0], [3, 0, 1]]);
  writeFileSync(events, prompt("「prior-only」") + "\n" + prompt("No quote here") + "\n");
  assert.ok(!run().includes("prior-only"));
  writeFileSync(events, prompt("「other-directory」") + "\n");
  writeFileSync(cli, `#!/bin/sh\necho '[{"cwd":"/other","sessions":[{"sessionId":"${uuid(5)}"}]}]'\n`);
  assert.doesNotMatch(run(), /^\{"quoted_counts":/m);
  writeFileSync(cli, "#!/bin/sh\necho '[]'\n");
  assert.doesNotMatch(run(), /^\{"quoted_counts":/m);
});
