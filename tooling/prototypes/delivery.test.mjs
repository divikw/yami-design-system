import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { digest, prepare, verified } from "./delivery.mjs";
import { importsFor, revision } from "./doctor.mjs";
import { validateReport } from "./report.mjs";
import { previewServer } from "./local-preview.mjs";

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
  for (const file of ["local-preview.mjs", "deploy-preview.mjs", "team-preview.mjs"]) {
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
