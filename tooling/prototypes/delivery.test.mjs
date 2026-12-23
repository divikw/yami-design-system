import assert from "node:assert/strict";
import fs, { chmod, mkdtemp, mkdir, open, readFile, rm, utimes, writeFile } from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { digest, prepare, verified } from "./delivery.mjs";
import { importsFor, revision } from "./doctor.mjs";
import { validateReport } from "./report.mjs";
import { commitPointer, previewServer } from "./local-preview.mjs";

async function temp(t) {
  const dir = await mkdtemp(path.join(tmpdir(), "yami-delivery-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

function exampleReport() {
  const commit = revision();
  const story = "global-navigation.stories.tsx";
  const src = "packages/prototypes/design/" + story;
  const qa = src.replace(".stories.tsx", ".qa.mjs");
  const outputs = { "QA-1.html": digest("html"), "QA-1-source.zip": digest("zip") };
  const targets = [{ query: "variant=one", mobile: true }, { query: "variant=two", mobile: false }];
  const checks = targets.flatMap(({ query, mobile }, i) => (mobile ? [390, 360] : [1440, 1280, 1366, 1024]).map(width => {
    function host(name) {
      const screenshot = i + "-" + name + "-" + width + ".png";
      outputs["review/" + screenshot] = digest("image");
      const scan = { passes: 8, warnings: [], manual: [] };
      return { screenshot, shopping: null, fonts: {}, accessibility: { initial: scan, final: scan }, outcomes: [{ name: "add", matcher: "toHaveCount", expected: 1 }] };
    }
    return { query, width, height: [1366, 1024].includes(width) ? 768 : 900, visual: { width, height: 800, different: 0, review: false }, canvas: host("canvas"), offline: host("offline") };
  }));
  return {
    schema: 4, directions: [], run: "53e1061d-86f3-470f-8bb1-0be84f87d1d7", id: "QA-1", status: "passed", commit, story,
    started: new Date().toISOString(), finished: new Date().toISOString(),
    staticChecks: { sources: [src], warnings: [] },
    components: { source: { provider: "yami-design-source", method: "list_source_components", commit }, used: [] },
    interaction: { file: qa, outcomes: ["add"] }, tools: {
      "tooling/prototypes/preview.mjs": digest("tool"), "tooling/prototypes/audit.mjs": digest("audit"),
      "tooling/prototypes/shopping-review.mjs": digest("shopping"),
    },
    inputs: { [src]: digest("story"), [qa]: digest("qa"), "pnpm-lock.yaml": digest("lock") }, targets, checks, outputs,
  };
}

test("requires complete evidence for each target, width and host", () => {
  const report = exampleReport();
  const validate = r => validateReport(r, report.story, report.id, report.commit);
  validate(report);
  for (const change of [
    r => { r.schema = 3; }, r => delete r.directions, r => delete r.checks[1].offline.shopping, r => delete r.checks[0].visual,
    r => delete r.checks[0].offline.accessibility.initial, r => delete r.checks[1].canvas.accessibility.final,
    r => { r.checks[0].visual.different = 1e9; },
    r => delete r.staticChecks, r => delete r.components, r => delete r.interaction,
    r => delete r.components.used, r => delete r.inputs[r.interaction.file], r => delete r.tools,
    r => r.checks.pop(), r => r.checks.splice(0, 2), r => { r.checks[1] = r.checks[0]; },
    r => { r.checks[4].height = 900; }, r => { r.checks[0].width = 1440; }, r => { r.targets[1] = r.targets[0]; },
    r => delete r.checks[0].offline, r => r.checks[0].canvas.outcomes.pop(),
    r => { r.checks[1].offline.outcomes[0].expected = 2; },
    r => delete r.outputs["review/0-offline-390.png"], r => { r.outputs["QA-1.html"] = "bad"; },
  ]) {
    const copy = structuredClone(report);
    change(copy);
    assert.throws(() => validate(copy), /No successful/, change.toString());
  }
});

test("reject stale, mismatched and superseded artifacts even when the previous HTML still exists", async t => {
  const dir = await temp(t);
  const report = exampleReport();
  const { story } = report;
  const json = JSON.stringify(report);
  await writeFile(path.join(dir, "report.sha256"), digest(json));
  await writeFile(path.join(dir, "report.json"), JSON.stringify({ ...report, inputs: { ...report.inputs, other: digest("x") } }));
  await assert.rejects(verified(dir, story, "QA-1"), /Report changed/);
  await writeFile(path.join(dir, "report.json"), json);
  await assert.rejects(verified(dir, "other.stories.tsx", "QA-1"), /No successful/);
  await writeFile(path.join(dir, "QA-1.html"), "changed");
  await assert.rejects(verified(dir, story, "QA-1"), /Changed since QA/);
  await writeFile(path.join(dir, "QA-1.html"), "html");
  await assert.rejects(prepare(dir, story, "QA-1", () => { throw new Error("build failed"); }), /build failed/);
  const failed = JSON.parse(await readFile(path.join(dir, "report.json"), "utf8"));
  for (const file of ["local-preview.mjs", "deploy-preview.mjs", "delivery.mjs", "preview.mjs"]) {
    const name = "tooling/prototypes/" + file;
    assert.equal(failed.tools[name], digest(await readFile(name)));
  }
  await assert.rejects(verified(dir, story, "QA-1"), /No successful/);
});

test("catalog maps public aliases and flags imports without a matching contract", () => {
  const files = { "sample.tsx": 'import { StickyStorefrontHeader as Nav, Unknown, type HeaderProps } from "@yami/design-system";' };
  const index = { components: [{ id: "Header", exports: ["StickyStorefrontHeader"], status: "beta" }] };
  assert.deepEqual(importsFor(files, index).used.map(c => [c.id, c.status]), [["Header", "beta"], ["Unknown", "unmapped"]]);
});

test("local server only returns allowlisted artifacts and preserves version URLs", async t => {
  const root = await temp(t);
  const service = previewServer(root);
  await new Promise(resolve => service.listen(0, "127.0.0.1", resolve));
  t.after(() => service.close());
  const url = "http://127.0.0.1:" + service.address().port + "/QA-2/";
  for (const id of ["a", "b"]) {
    const version = id.repeat(36);
    const dir = path.join(root, "QA-2", version);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, "index.html"), id);
    await writeFile(path.join(dir, "source.zip"), id + "-zip");
    await writeFile(path.join(root, "QA-2/latest"), version);
  }
  assert.equal(await (await fetch(url)).text(), "b");
  assert.equal(await (await fetch(url + "a".repeat(36) + "/source.zip")).text(), "a-zip");
  assert.equal((await fetch(url + "latest")).status, 404);
  assert.equal((await fetch(url, { method: "POST" })).status, 404);
});

test("archived preview URLs survive a store change without masking a new or incomplete run", async t => {
  const root = await temp(t);
  const archive = await temp(t);
  const service = previewServer(root, archive);
  await new Promise(resolve => service.listen(0, "127.0.0.1", resolve));
  t.after(() => service.close());
  const url = "http://127.0.0.1:" + service.address().port + "/QA-3/";
  const old = "a".repeat(36);
  const current = "b".repeat(36);
  const previous = path.join(archive, "QA-3", old);
  await mkdir(previous, { recursive: true });
  await writeFile(path.join(previous, "index.html"), "old");
  await writeFile(path.join(previous, "source.zip"), "zip");
  await writeFile(path.join(archive, "QA-3/latest"), old);
  assert.equal(await (await fetch(url)).text(), "old");
  await mkdir(path.join(root, "QA-3", current), { recursive: true });
  await writeFile(path.join(root, "QA-3/latest"), current);
  assert.equal((await fetch(url)).status, 404);
  await writeFile(path.join(root, "QA-3", current, "index.html"), "new");
  assert.equal(await (await fetch(url)).text(), "new");
  assert.equal(await (await fetch(url + old + "/source.zip")).text(), "zip");
  assert.equal((await fetch(url + old + "/report.json")).status, 404);
});

async function previewStores(t) {
  const root = await temp(t);
  const archive = await temp(t);
  let service, url;
  const start = async () => {
    service?.close();
    service = previewServer(root, archive);
    await new Promise(resolve => service.listen(0, "127.0.0.1", resolve));
    url = "http://127.0.0.1:" + service.address().port + "/QA-4/";
  };
  await start();
  t.after(() => service.close());
  const read = async route => (await fetch(url + route)).text();
  const check = async (id, prefix = "") => {
    assert.deepEqual(await Promise.all([read(prefix), read(prefix + "source.zip")]), [id, id + "-zip"]);
  };
  const stage = async (store, id, time) => {
    const dir = path.join(store, "QA-4");
    const run = id.repeat(36);
    await mkdir(path.join(dir, run), { recursive: true });
    await writeFile(path.join(dir, run, "index.html"), id);
    await writeFile(path.join(dir, run, "source.zip"), id + "-zip");
    const pointer = path.join(dir, "." + run);
    await writeFile(pointer, run);
    await utimes(pointer, time, time);
    return () => commitPointer(pointer, store === root ? path.join(archive, "QA-4") : undefined);
  };
  return { root, archive, stage, check, start };
}

test("the stable HTML and ZIP follow alternating publishers while version URLs stay fixed", async t => {
  const { root, archive, stage, check } = await previewStores(t);
  const publish = async (store, id, time) => {
    const commit = await stage(store, id, time);
    await commit();
    await check(id);
  };
  await publish(archive, "a", 100);
  await publish(root, "b", 200);
  await publish(archive, "c", 300);
  await publish(root, "d", 400);
  for (const id of ["a", "b", "c", "d"]) await check(id, id.repeat(36) + "/");
});

// Model a coarse filesystem clock without sleeping or changing the inode identity.
async function fixedTimes(t, times) {
  const handle = await open(import.meta.filename);
  const proto = Object.getPrototypeOf(handle);
  await handle.close();
  const stat = proto.stat;
  t.mock.method(proto, "stat", async function (...args) {
    return { ...await stat.apply(this, args), ...times };
  });
}

for (const [scenario, time] of [["reversed staging order", 100], ["identical write times", 200]]) {
  test(`the last pointer replacement wins with ${scenario}`, async t => {
    if (time === 200) await fixedTimes(t, { mtimeNs: 1n });
    const { root, archive, stage, check } = await previewStores(t);
    const publishB = await stage(archive, "b", time);
    const publishA = await stage(root, "a", 200);
    await publishA();
    await check("a");
    await publishB();
    await check("b");
    const publishC = await stage(root, "c", time);
    await publishC();
    await check("c");
    for (const id of ["a", "b", "c"]) await check(id, id.repeat(36) + "/");
  });
}

test("a fresh server resolves tied replacement times even when an archived run is republished", async t => {
  const { root, archive, stage, check, start } = await previewStores(t);
  await fixedTimes(t, { mtimeNs: 1n, ctimeNs: 1n });
  const publishA = await stage(root, "a", 100);
  const publishB = await stage(archive, "b", 100);
  await publishB();
  await publishA();
  await start();
  await check("a");
  const republishB = await stage(archive, "b", 100);
  await republishB();
  await start();
  await check("b");
  const republishA = await stage(root, "a", 100);
  await check("b");
  await republishA();
  await check("a");
  await check("a", "a".repeat(36) + "/");
  await check("b", "b".repeat(36) + "/");
});

// Only intercept the current publisher, leaving legacy renames untouched.
async function interleave(t, root, publish, duringRename, destination) {
  const rename = fs.rename;
  let interleaved = false;
  const hook = t.mock.method(fs, "rename", async (from, to) => {
    if (!interleaved && path.dirname(from) === path.join(root, "QA-4") &&
        path.basename(to) === "latest" && (!destination || path.dirname(to) === path.join(destination, "QA-4"))) {
      interleaved = true;
      return duringRename(() => rename(from, to));
    }
    return rename(from, to);
  });
  syncBuiltinESMExports();
  try {
    await publish();
  } finally {
    hook.mock.restore();
    syncBuiltinESMExports();
  }
  assert.ok(interleaved);
}

test("a legacy publication inside the current commit cannot win a tied clock", async t => {
  const { root, archive, stage, check, start } = await previewStores(t);
  await fixedTimes(t, { mtimeNs: 1n, ctimeNs: 1n });
  const publishC = await stage(archive, "c", 100);
  await publishC();
  const publishA = await stage(root, "a", 100);
  const publishB = await stage(archive, "b", 100);
  await interleave(t, root, publishA, async replace => {
    await publishB();
    await check("b");
    await replace();
  });
  await check("a");
  await start();
  await check("a");
  for (const id of ["a", "b", "c"]) await check(id, id.repeat(36) + "/");
});

test("a superseded commit does not retry over a newer publisher", async t => {
  const { root, archive, stage, check, start } = await previewStores(t);
  await fixedTimes(t, { mtimeNs: 1n, ctimeNs: 1n });
  const publishA = await stage(root, "a", 100);
  const publishB = await stage(archive, "b", 100);
  const publishC = await stage(root, "c", 100);
  await interleave(t, root, publishA, async replace => {
    await publishB();
    await replace();
    await publishC();
  });
  await start();
  await check("c");
  await check("a", "a".repeat(36) + "/");
  await check("b", "b".repeat(36) + "/");
});

test("a current publisher completing after the retry check stays visible", async t => {
  const { root, archive, stage, check, start } = await previewStores(t);
  await fixedTimes(t, { mtimeNs: 1n, ctimeNs: 1n });
  const publishA = await stage(root, "a", 100);
  const publishB = await stage(archive, "b", 100);
  const publishC = await stage(root, "c", 100);
  const rename = fs.rename;
  let replacements = 0;
  const hook = t.mock.method(fs, "rename", async (from, to) => {
    if (from !== path.join(root, "QA-4", "." + "a".repeat(36))) return rename(from, to);
    replacements++;
    if (replacements === 1) await publishB();
    if (to === path.join(archive, "QA-4/latest")) {
      // A has taken effect, but its caller hasn't resumed yet.
      await rename(from, to);
      await check("a");
      await publishC();
      await check("c");
      return;
    }
    if (replacements === 2) {
      // A stale retry would overwrite C after it passed the ownership check.
      await publishC();
      await check("c");
    }
    return rename(from, to);
  });
  syncBuiltinESMExports();
  try {
    await publishA();
  } finally {
    hook.mock.restore();
    syncBuiltinESMExports();
  }
  await check("c");
  assert.equal(replacements, 1);
  await start();
  await check("c");
  for (const id of ["a", "b", "c"]) await check(id, id.repeat(36) + "/");
});

test("a legacy publish after the current pointer becomes visible cannot be undone", async t => {
  const { root, archive, stage, check, start } = await previewStores(t);
  await fixedTimes(t, { mtimeNs: 1n, ctimeNs: 1n });
  // A previous service left a plain UUID in the generic store.
  const historical = "d".repeat(36);
  const dir = path.join(root, "QA-4");
  await mkdir(path.join(dir, historical), { recursive: true });
  await writeFile(path.join(dir, historical, "index.html"), "d");
  await writeFile(path.join(dir, historical, "source.zip"), "d-zip");
  await writeFile(path.join(dir, "latest"), historical);
  await check("d");
  const publishA = await stage(root, "a", 100);
  const publishB = await stage(archive, "b", 100);
  await interleave(t, root, publishA, async replace => {
    await check("d");
    await replace();
    await check("a");
    assert.deepEqual((await fs.readdir(path.join(archive, "QA-4"))).sort(),
      ["." + "b".repeat(36), "b".repeat(36), "latest"]);
    await publishB();
    await check("b");
  });
  await check("b");
  await start();
  await check("b");
  for (const id of ["a", "b", "d"]) await check(id, id.repeat(36) + "/");
});

test("a legacy directory created during fallback cannot hide the next publication", async t => {
  const { root, archive, stage, check, start } = await previewStores(t);
  await fixedTimes(t, { mtimeNs: 1n, ctimeNs: 1n });
  const initial = await stage(root, "d", 100);
  await initial();
  await check("d");
  const publishA = await stage(root, "a", 100);
  await interleave(t, root, publishA, async replace => {
    // The first attempt found no archive. B creates it just before the local rename.
    await assert.rejects(fs.stat(path.join(archive, "QA-4")), { code: "ENOENT" });
    const publishB = await stage(archive, "b", 100);
    await publishB();
    await check("b");
    await replace();
  }, root);
  await check("a");
  await start();
  await check("a");
  for (const id of ["a", "b", "d"]) await check(id, id.repeat(36) + "/");
});

test("fallback keeps the previous preview readable until the first archive publication", async t => {
  const { root, archive, stage, check, start } = await previewStores(t);
  const initial = await stage(root, "d", 100);
  await initial();
  const publishA = await stage(root, "a", 100);
  await interleave(t, root, publishA, async replace => {
    await replace();
    await check("d");
    const publishB = await stage(archive, "b", 100);
    await publishB();
    await check("b");
  }, root);
  await check("a");
  const publishC = await stage(archive, "c", 100);
  await publishC();
  await check("c");
  await start();
  await check("c");
  for (const id of ["a", "b", "c", "d"]) await check(id, id.repeat(36) + "/");
});

test("changing permissions on either pointer cannot republish an older preview", async t => {
  const { root, archive, stage, check, start } = await previewStores(t);
  // Publish once before the first legacy checkout creates its issue folder.
  const initial = await stage(root, "d", 50);
  await initial();
  await check("d");
  await assert.rejects(fs.stat(path.join(archive, "QA-4")), { code: "ENOENT" });
  const publishB = await stage(archive, "b", 100);
  const publishA = await stage(root, "a", 200);
  await publishB();
  await publishA();
  await check("a");
  await chmod(path.join(archive, "QA-4/latest"), 0o400);
  await start();
  await check("a");
  const publishC = await stage(archive, "c", 300);
  await publishC();
  await check("c");
  await chmod(path.join(root, "QA-4/latest"), 0o400);
  await start();
  await check("c");
  await check("d", "d".repeat(36) + "/");
});
