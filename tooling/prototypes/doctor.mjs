import { execFileSync } from "node:child_process";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { chromium } from "@playwright/test";
import ts from "typescript";

export const revision = () => execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();

export async function componentIndex(commit) {
  const file = "packages/design-system/generated/catalog.json";
  const { components } = JSON.parse(await readFile(file, "utf8"));
  const client = new Client({ name: "yami-preview", version: "1.0.0" });
  let source;
  try {
    const server = fileURLToPath(new URL("../mcp/source.mjs", import.meta.url));
    await client.connect(new StdioClientTransport({ command: process.execPath, args: [server, process.cwd(), commit] }));
    const result = await client.callTool({ name: "list_source_components", arguments: {} });
    const data = result.structuredContent;
    if (result.isError || data?.sourceCommit !== commit ||
        data.components.length !== components.length ||
        components.some(c => !data.components.some(item => item.name === c.id && item.status === c.meta.status)))
      throw new Error("Source MCP and checkout catalog differ");
    source = { provider: "yami-design-source", method: "list_source_components", commit };
  } catch (error) {
    source = { provider: file, fallback: error.message.slice(0, 180), commit };
    console.warn("Using checkout catalog:", source.fallback);
  } finally {
    await client.close();
  }
  return { source, components: components.map(({ id, meta }) => ({
    id, status: meta.status, exports: meta.exports ?? [], usage: `packages/design-system/components/${id}/usage.md`,
  })) };
}

export function importsFor(files, index) {
  const names = new Set();
  for (const [file, bytes] of Object.entries(files)) {
    if (!/\.[jt]sx?$/.test(file)) continue;
    const source = ts.createSourceFile(file, bytes.toString("utf8"), ts.ScriptTarget.Latest);
    for (const node of source.statements) {
      if (!ts.isImportDeclaration(node) || !node.importClause || node.importClause.isTypeOnly) continue;
      const mod = node.moduleSpecifier.text;
      const subpath = mod.match(/^@yami\/design-system\/components\/([^/]+)/);
      if (subpath) names.add(subpath[1]);
      if (mod !== "@yami/design-system") continue;
      const bindings = node.importClause.namedBindings;
      if (!bindings || !ts.isNamedImports(bindings)) names.add("*");
      else for (const el of bindings.elements) if (!el.isTypeOnly) names.add((el.propertyName ?? el.name).text);
    }
  }
  const used = new Map();
  for (const name of names) {
    const record = index.components.find(c => c.id === name) ?? index.components.find(c => c.exports.includes(name));
    const id = record?.id ?? name;
    if (!used.has(id)) used.set(id, { id, status: record?.status ?? "unmapped", imports: [] });
    used.get(id).imports.push(name);
  }
  return { source: index.source, used: [...used.values()] };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (Number(process.versions.node.split(".")[0]) < 24) throw new Error("Use Node 24 or newer");
  const pnpm = execFileSync("pnpm", ["--version"], { encoding: "utf8" }).trim();
  await Promise.all(["apps/canvas/node_modules/next/dist/bin/next", "node_modules/.bin/tsc",
    "node_modules/.bin/eslint", "packages/prototypes/design/projects.ts"].map(file => access(file)));
  await import("./preview.mjs");
  await import("./verify-preview.mjs");
  const browser = await chromium.launch();
  await browser.close();
  const commit = revision();
  const index = await componentIndex(commit);
  const assets = execFileSync("git", ["ls-files", "packages/prototypes/pages"], { encoding: "utf8" })
    .split("\n").filter(file => /\.(png|webp|avif|jpe?g|svg|stories\.tsx|fixture\.ts)$/.test(file));
  await mkdir("dist/preview", { recursive: true });
  await writeFile("dist/preview/index.json", JSON.stringify({ ...index, assets }, null, 2));
  console.log(`Node ${process.version}, pnpm ${pnpm}, Chromium OK. ${index.source.provider} @ ${commit}`);
  console.log(`${index.components.length} components and ${assets.length} page references in dist/preview/index.json`);
  console.log("Shopping prototypes: check serving counts, prep and alternatives across flavors before layout. " +
    "Keep IDs and prices consistent across different decision paths. Mark external buttons with data-pick-add or data-bundle-add. " +
    "Test the longest affordable list after scrolling, including budget and undo at 768px height. See tooling/mcp/README.md.");
}
