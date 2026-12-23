import { promises as fs } from "node:fs";
import path from "node:path";
import process from "node:process";
import ts from "typescript";
import { moduleExports } from "../design-system/typescript-exports.mjs";

const root = process.cwd();
const sourceDir = path.join(root, "packages/design-system");
const componentsDir = path.join(sourceDir, "components");
const outputDir = path.join(sourceDir, "generated");
const check = process.argv.includes("--check");
const directories = (await fs.readdir(componentsDir, { withFileTypes: true })).filter((entry) => entry.isDirectory()).sort((a, b) => a.name.localeCompare(b.name));
const components = [];
for (const directory of directories) {
  const metaPath = path.join(componentsDir, directory.name, "meta.json");
  try {
    const meta = JSON.parse(await fs.readFile(metaPath, "utf8"));
    components.push({ id: directory.name, source: `components/${directory.name}`, meta });
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
const catalog = `${JSON.stringify({ schemaVersion: 1, generatedFrom: "components/*/meta.json", components }, null, 2)}\n`;
const intents = JSON.parse(await fs.readFile(path.join(sourceDir, "component-intents.json")));
for (const name of Object.keys(intents)) {
  if (!components.some(entry => entry.id === name)) throw new Error("Unknown component intent: " + name);
}
const program = ts.createProgram(components.map(({ source }) => path.join(sourceDir, source, "index.ts")), {
  module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, jsx: ts.JsxEmit.ReactJSX, types: [],
});
const entries = components.map(({ id: name, source, meta }) => {
  const entry = moduleExports(program, path.join(sourceDir, source, "index.ts"));
  const runtime = [...entry].filter(([, symbol]) => symbol.runtime).map(([key]) => key).sort();
  const fixture = [...new Set(meta.examples.map(reference => reference.split("#")[0]))].some(relative => {
    const file = path.join(sourceDir, source, relative);
    return ts.preProcessFile(ts.sys.readFile(file) ?? "", true, true).importedFiles.some(({ fileName }) => /\/fixtures$/.test(fileName));
  });
  return {
    name, status: meta.status, version: meta.version, category: meta.category, runtime,
    import: `@yami/design-system/components/${name}`, contract: source + "/meta.json",
    usage: path.posix.join(source, meta.usageRef), story: `${source}/${name}.stories.tsx`,
    exampleKind: meta.exampleKind ?? (fixture ? "fixture" : "demo"),
    examples: meta.examples.map(reference => {
      const [file, symbol] = reference.split("#");
      return { path: path.posix.join(source, file), export: symbol };
    }),
    aliases: intents[name]?.aliases, guidance: intents[name]?.guidance,
  };
});
const directory = [
  "# YAMI 源码组件", "",
  "按用途查阅用法、运行时导出与示例。安装项目以同版 knowledge/index.json 为准。", "",
  "| 组件 | 状态 | 运行时导出 | 示例 |", "| --- | --- | --- | --- |",
  ...entries.map(row => `| [${row.name}](../${row.usage}) | ${row.status} | ${row.runtime.join(", ")} | [${row.exampleKind}](../${row.examples[0].path}) |`),
  "",
].join("\n");

await fs.mkdir(outputDir, { recursive: true });
for (const [file, content] of Object.entries({
  "catalog.json": catalog,
  "components.json": JSON.stringify({ scope: "workspace", components: entries }) + "\n",
  "components.md": directory,
})) {
  const target = path.join(outputDir, file);
  if (check) {
    const current = await fs.readFile(target, "utf8").catch(() => "");
    if (current !== content) { console.error("Generated catalog drift: " + file); process.exitCode = 1; }
  } else await fs.writeFile(target, content);
}
if (!process.exitCode) console.log(`${check ? "Verified" : "Generated"} ${entries.length} catalog entries and component index.`);
