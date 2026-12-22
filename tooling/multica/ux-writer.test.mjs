import assert from "node:assert/strict";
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

test("render two workspace-specific lookups without ambiguous or cross-workspace matches", () => {
  const commands = [...updated.instructions.matchAll(/multica doc get (\S+) --workspace-id (\S+) --output json/g)];
  assert.deepEqual(commands.map(m => m.slice(1)), [[uuid(1), workspace], [uuid(2), workspace]]);
  assert(!updated.instructions.includes("{{"));
  for (const bad of [[], [1, 2]]) {
    assert.throws(() => resolveWriter((...args) => ({ docs: bad.map(() => docs(...args).docs[1]) }), workspace), /重名/);
  }
  assert.throws(() => resolveWriter(docs, "bad workspace"));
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
