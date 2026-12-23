import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";
import test from "node:test";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

test("source MCP selects the pinned inventory even when launched in a package", async t => {
  const client = new Client({ name: "nested-source-check", version: "1.0.0" });
  t.after(() => client.close());
  const root = path.resolve(import.meta.dirname, "../..");
  const revision = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  const indexed = execFileSync("git", ["ls-tree", "--name-only", revision,
    "packages/design-system/generated/components.json"], { cwd: root, encoding: "utf8" }).trim();
  await client.connect(new StdioClientTransport({
    command: process.execPath, args: [path.join(import.meta.dirname, "source.mjs")],
    cwd: path.join(root, "packages/design-system"),
  }));
  const result = await client.callTool({ name: "list_source_components", arguments: { query: "商品卡", limit: 1 } });
  assert.equal(result.structuredContent.sourceCommit, revision);
  assert.deepEqual(result.structuredContent.components.map(item => item.name), indexed ? ["ProductCard"] : []);
});

test("source MCP exposes the catalog and current guides separately from installed imports", async t => {
  const client = new Client({ name: "source-check", version: "1.0.0" });
  t.after(() => client.close());
  await client.connect(new StdioClientTransport({ command: process.execPath, args: ["tooling/mcp/source.mjs"] }));
  const { tools } = await client.listTools();
  assert.ok(tools.every(tool => tool.annotations.readOnlyHint && !tool.annotations.openWorldHint));
  async function call(name, args = {}) {
    const result = await client.callTool({ name, arguments: args });
    assert.ok(!result.isError, JSON.stringify(result.content));
    return result.structuredContent;
  }
  const { components, sourceCommit } = await call("list_source_components");
  assert.match(sourceCommit, /^[0-9a-f]{40}$/);
  const expected = JSON.parse(execFileSync("git", ["show", "HEAD:packages/design-system/generated/catalog.json"], { encoding: "utf8" }));
  assert.deepEqual(components.map(c => c.name), expected.components.map(c => c.id));
  assert.equal(components.find(c => c.name === "Drawer").packageEntry, false);
  assert.equal(components.find(c => c.name === "Button").packageEntry, true);
  const hit = await call("list_source_components", { query: "product card", limit: 1 });
  assert.equal(hit.sourceCommit, sourceCommit);
  assert.deepEqual(hit.components.map(item => item.name), ["ProductCard"]);
  assert.deepEqual((await call("list_source_components", { query: "cardinal" })).components, []);
  const drawer = await call("read_source_component", { component: "Drawer" });
  assert.equal(drawer.status, components.find(c => c.name === "Drawer").status);
  assert.match(drawer.text, /Drawer/);
  const guide = await call("read_source_guide", { guide: "design", lines: 2 });
  assert.equal(guide.sourceCommit, sourceCommit);
  assert.match(guide.serverTypography, /GT Walsheim/);
  assert.match(guide.serverTypography, /Figma.*Noto Sans SC/);
  assert.match(guide.serverTypography, /Apple.*PingFang SC/);
  assert.match(guide.serverTypography, /Android.*system/);
  assert.match(guide.serverTypography, /Web.*PingFang SC.*Microsoft YaHei.*system-ui/);
  assert.equal(guide.nextLine, 3);
  const copy = await call("read_source_guide", { guide: "product-copy", lines: 10 });
  assert.match(copy.text, /ZIP Code/);
  assert.match(copy.text, /Best Sellers/);
  assert.equal(copy.nextLine, 11);
  await assert.rejects(call("read_source_component", { component: "../tokens" }));
  await assert.rejects(call("read_source_guide", { guide: "../../.env" }));
});
