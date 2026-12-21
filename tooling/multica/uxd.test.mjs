import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { liveSkill, changes, fingerprint, sources, spec, names, reconcile } from "./skills.mjs";
import { checkReport, pin } from "./runtime.mjs";
import { checkSource, difference, plan, resolveDesign } from "./uxd.mjs";
import { guideFor, renderWorkflow } from "./integrate.mjs";

const design = resolveDesign(spec.design, "a".repeat(40));

test("the checked-out merge becomes a fixed release without rewriting the manifest", () => {
  const merge = "b".repeat(40);
  const head = { ...spec.design, ref: "HEAD" };
  const released = resolveDesign(head, merge);
  assert.equal(released.ref, merge);
  assert.equal(head.ref, "HEAD");
  assert.equal(resolveDesign(released, "c".repeat(40)).ref, merge);
  assert.throws(() => resolveDesign(head, "main"));
  assert.throws(() => resolveDesign({ ...head, ref: "abcd" }, merge));
});

test("reject uncommitted release inputs and changes while publishing", () => {
  const clean = { commit: design.ref, workingTree: false };
  const dirty = { ...clean, workingTree: true };
  checkSource(clean, structuredClone(clean));
  assert.throws(() => checkSource(dirty), /未提交/);
  assert.throws(() => checkSource(clean, dirty), /发生变化/);
  assert.throws(() => checkSource(clean, { ...clean, commit: "f".repeat(40) }), /发生变化/);
});

function fake() {
  const remote = { id: "stable", name: "ux-writing", revision: 21, description: "old", content: "v1",
    files: [{ id: "script", path: "scripts/check_copy.py", content: "old" }] };
  const calls = [];
  const api = {
    remote, calls,
    get(id) { assert.equal(id, remote.id); return structuredClone(remote); },
    write(args, data) {
      calls.push(args);
      const opt = key => args[args.indexOf(key) + 1];
      assert.equal(Number(opt("--base-revision")), remote.revision);
      assert(args.includes(remote.id));
      if (args[1] === "update") {
        remote.content = data;
        remote.description = opt("--description");
      } else if (args[2] === "upsert") {
        const key = opt("--path");
        const file = remote.files.find(f => f.path === key);
        if (file) file.content = data;
        else remote.files.push({ id: "new", path: key, content: data });
      } else {
        assert.equal(args[2], "delete");
        remote.files = remote.files.filter(f => f.id !== args[4]);
      }
      remote.revision++;
    },
  };
  return api;
}
const wanted = { name: "ux-writing", description: "new", files: {
  "SKILL.md": "v2", "scripts/check_copy.py": "new", "workflows/review.md": "review",
} };
const initial = api => liveSkill(api.remote);

test("all enabled sources are portable, including the full writing bundle", () => {
  const all = sources();
  assert.deepEqual(Object.keys(all), names);
  assert(Object.keys(all["ux-writing"].files).includes("workflows/localization.md"));
  assert(Object.keys(all["ux-writing"].files).includes("scripts/check_copy.py"));
  for (const name of names) assert(!name.startsWith("copy-") && all[name].description);
});
test("write dependencies first, reread revisions, no-op repeat and restore original bytes under the same ID", () => {
  const api = fake(), old = initial(api), seen = [];
  const next = reconcile(api, old, wanted, s => seen.push(s.revision));
  assert.deepEqual(seen, [22, 23, 24]);
  assert.equal(api.calls.at(-1)[1], "update");
  assert.deepEqual(changes(next, wanted), []);
  reconcile(api, next, wanted, assert.fail);
  assert.equal(api.calls.length, 3);
  const back = reconcile(api, next, old, () => {});
  assert.equal(fingerprint(back), fingerprint(old));
  assert.equal(back.id, old.id);
  assert.equal(back.revision, 27);
});
test("stale read blocks writes and a partial checkpoint can roll back", () => {
  const api = fake(), old = initial(api);
  let checkpoint;
  assert.throws(() => reconcile(api, old, wanted, state => { checkpoint = state; throw Error("interrupted"); }), /interrupted/);
  assert.equal(api.calls.length, 1);
  assert.throws(() => reconcile(api, old, wanted, assert.fail), /远端/);
  assert.equal(api.calls.length, 1);
  assert.deepEqual(changes(reconcile(api, checkpoint, old, () => {}), old), []);
});
test("concurrent edits in another file after a write are never accepted as a successful checkpoint", () => {
  const api = fake(), old = initial(api);
  const write = api.write;
  api.write = (...args) => { write(...args); api.remote.content = "concurrent"; };
  assert.throws(() => reconcile(api, old, wanted, assert.fail), /回读异常/);
  assert.equal(api.remote.content, "concurrent");
  assert.equal(api.calls.length, 1);
});
test("unsafe and duplicate remote paths cannot enter a rollback snapshot", () => {
  for (const key of ["../outside", "/tmp/unmanaged", "SKILL.md", "__proto__"]) {
    const api = fake();
    api.remote.files.push({ path: key, content: "invalid" });
    assert.throws(() => initial(api));
  }
});
test("source, revision, project ref and binding drift are distinguished", () => {
  const skill = initial(fake());
  const before = { skills: Object.fromEntries(names.map(n => [n, { ...skill, name: n }])), ref: "old", bindings: ["a"] };
  const next = structuredClone(before);
  next.skills["ux-writing"].revision++;
  next.ref = "new";
  next.bindings.push("b");
  assert.deepEqual(difference(before, next), { "ux-writing": ["@revision"], ref: "changed", bindings: "changed" });
});
test("workflow and tool lookup are idempotent, preserve handlers and ignore historical instructions", () => {
  const { ref, repository, desktop } = design;
  const live = { ref, steps: [
    { status_key: "in_progress", handler: { id: "designer" }, instructions: "multica repo checkout " + repository + " --ref " + ref },
    { status_key: "blocked", instructions: "retain previous instructions" }
  ], instructions: 'YD="$HOME/.local/share/multica/yami-desktop/' + desktop + '"' };
  const ready = plan(live, {}, design);
  assert.deepEqual(ready, plan(ready, {}, design));
  const next = plan(ready, {}, { ...design, ref: "b".repeat(40) });
  assert.deepEqual(next, { ...ready, ref: "b".repeat(40) });
  assert(ready.steps[0].instructions.includes("release.mjs") && !ready.steps[0].instructions.includes(ref));
  assert.deepEqual(ready.steps[1], live.steps[1]);
  assert.deepEqual(ready.steps[0].handler, live.steps[0].handler);
  assert(!ready.instructions.includes(desktop));
  assert.throws(() => renderWorkflow(live.steps, live.instructions, { ref: "other", url: repository }));
  assert.throws(() => plan(live, {}, { ...design, desktop: "../../other" }));
});
test("cycle pin blocks mixed versions, including a stale report commit and schema", t => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "uxd-cycle-"));
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  const file = path.join(folder, "release.json");
  const release = { design, designId: "test" };
  pin(file, release);
  pin(file, { ...release, writingRevision: 23 });
  assert.throws(() => pin(file, { ...release, designId: "other" }));
  const valid = { commit: design.ref, schema: design.schema };
  checkReport(valid, release);
  assert.throws(() => checkReport({ ...valid, commit: "stale" }, release));
  assert.throws(() => checkReport({ ...valid, schema: 1 }, release));
});

test("the local delivery guide follows the runtime ref, including rollback of a legacy snapshot", () => {
  const fixed = "当前任务。使用固定提交 " + design.ref + "。";
  const migrated = guideFor(fixed, design.ref);
  assert(migrated.includes("release.mjs") && !migrated.includes(design.ref));
  assert.equal(guideFor(migrated, "next"), migrated);
  assert.equal(guideFor(migrated, design.ref, true), fixed);
  assert.throws(() => guideFor(fixed, "wrong"));
});
