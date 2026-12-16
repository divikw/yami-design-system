import assert from "node:assert/strict";
import test from "node:test";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { assertCoverage } from "./verify-preview.mjs";

test("rejects a green typecheck that omitted any selected prototype source", () => {
  const files = ["packages/prototypes/design/a.stories.tsx", "packages/prototypes/design/data.ts"];
  assert.throws(() => assertCoverage(files, files[0]), /data.ts/);
  assert.doesNotThrow(() => assertCoverage(files, files.join("\n")));
});

test("type coverage recognizes a checkout alias but rejects a namesake in another directory", async t => {
  const dir = await mkdtemp(path.join(tmpdir(), "yami-alias-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const source = path.join(dir, "real", "sample.ts");
  await mkdir(path.dirname(source));
  await writeFile(source, "export {}");
  await symlink(path.dirname(source), path.join(dir, "alias"), "dir");
  await writeFile(path.join(dir, "sample.ts"), "export {}");
  assert.doesNotThrow(() => assertCoverage([source], path.join(dir, "alias", "sample.ts")));
  assert.throws(() => assertCoverage([source], path.join(dir, "sample.ts")), /omitted/);
});
