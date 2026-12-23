import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";
import { contentDigest } from "./contracts.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

test("contentDigest is stable across input order", () => {
  const first = contentDigest([
    { path: "components/Button/index.ts", content: "export { Button }" },
    { path: "components/Button/meta.json", content: "{}" },
  ]);
  const second = contentDigest([
    { path: "components/Button/meta.json", content: "{}" },
    { path: "components/Button/index.ts", content: "export { Button }" },
  ]);
  assert.equal(first, second);
});

test("contentDigest changes when source content changes", () => {
  const before = contentDigest([{ path: "components/Button/index.ts", content: "before" }]);
  const after = contentDigest([{ path: "components/Button/index.ts", content: "after" }]);
  assert.notEqual(before, after);
});

test("isolated FilterChip CSS and Story edits change Registry and migration hashes, only metadata changes Catalog", async t => {
  const cwd = await fs.mkdtemp(path.join(os.tmpdir(), "yami-filter-chip-"));
  t.after(() => fs.rm(cwd, { recursive: true, force: true }));
  const source = path.join(root, "packages/design-system");
  const copy = path.join(cwd, "packages/design-system");
  const base = JSON.parse(await fs.readFile(path.join(source, "generated/registry-items/yami-design-system.json"), "utf8"));
  for (const file of [...base.files.map(item => item.source), "schema", "components/FilterChip"]) {
    await fs.cp(path.join(source, file), path.join(copy, file), { recursive: true });
  }
  await fs.writeFile(path.join(copy, "component-intents.json"), "{}");
  const mapping = "docs/migration/source-files.sha256";
  const lines = (await fs.readFile(path.join(root, mapping), "utf8")).split("\n");
  await fs.mkdir(path.join(cwd, "docs/migration"), { recursive: true });
  await fs.writeFile(path.join(cwd, mapping), lines.filter(line => line.endsWith("  ./registry.json")).join("\n") + "\n");
  const run = script => execFileSync(process.execPath, [path.join(root, "tooling", script)], { cwd });
  async function build() {
    run("catalog/build.mjs");
    run("registry/build.mjs");
    run("migration/build-migration-map.mjs");
    const read = async file => JSON.parse(await fs.readFile(file, "utf8"));
    return {
      catalog: await read(path.join(copy, "generated/catalog.json")),
      digest: (await read(path.join(copy, "generated/registry-items/filter-chip.json"))).contentDigest,
      mapping: (await read(path.join(cwd, "docs/migration/migration-map.json"))).entries[0].destinationSha256,
    };
  }
  let before = await build();
  await fs.appendFile(path.join(copy, "generated/components.json"), " ");
  assert.throws(() => execFileSync(process.execPath, [path.join(root, "tooling/catalog/build.mjs"), "--check"], { cwd, stdio: "pipe" }), /components.json/);
  for (const file of ["FilterChip.module.css", "FilterChip.stories.tsx", "meta.json"]) {
    const target = path.join(copy, "components/FilterChip", file);
    if (file === "meta.json") {
      const meta = JSON.parse(await fs.readFile(target, "utf8"));
      await fs.writeFile(target, JSON.stringify({ ...meta, description: meta.description + " Updated." }));
    } else await fs.appendFile(target, "\n/* local test */\n");
    const after = await build();
    assert.notEqual(after.digest, before.digest, file);
    assert.notEqual(after.mapping, before.mapping, file);
    if (file === "meta.json") assert.notDeepEqual(after.catalog, before.catalog);
    else assert.deepEqual(after.catalog, before.catalog);
    before = after;
  }
});

test("all Registry v2 items expose the unified item contract", async () => {
  const generated = path.join(root, "packages/design-system/generated");
  const registry = JSON.parse(await fs.readFile(path.join(generated, "registry.json"), "utf8"));
  const requiredKeys = ["exports", "composes", "dependencies", "documentation", "design", "quality"];

  for (const summary of registry.items) {
    const item = JSON.parse(await fs.readFile(path.join(generated, summary.path), "utf8"));
    if (item.type === "component") {
      const meta = JSON.parse(await fs.readFile(path.join(generated, "..", item.source, "meta.json")));
      assert.deepEqual(item.exports, [...meta.exports].sort((a, b) => a.localeCompare(b)));
    }
    for (const key of requiredKeys) assert.ok(Object.hasOwn(item, key), `${summary.name} must expose ${key}`);
  }
});

test("Registry v2 schemas reject invalid semantic versions", async () => {
  const designSystem = path.join(root, "packages/design-system");
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  const registrySchema = JSON.parse(await fs.readFile(path.join(designSystem, "schema/registry.json"), "utf8"));
  const itemSchema = JSON.parse(await fs.readFile(path.join(designSystem, "schema/registry-item.json"), "utf8"));
  const registry = JSON.parse(await fs.readFile(path.join(designSystem, "generated/registry.json"), "utf8"));
  const item = JSON.parse(await fs.readFile(path.join(designSystem, "generated/registry-items/yami-design-system.json"), "utf8"));

  registry.version = "1.0.0-..";
  item.version = "1.0.0-..";
  assert.equal(ajv.compile(registrySchema)(registry), false);
  assert.equal(ajv.compile(itemSchema)(item), false);
});
