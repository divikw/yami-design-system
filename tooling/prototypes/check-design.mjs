import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";
import { tsImport } from "tsx/esm/api";
import { checkButtonUsage } from "../design-system/check-button-usage.mjs";

const { validateDesign } = await tsImport("../../packages/design-system/principles/index.ts", import.meta.url);

// Canvas renders one named story at a time. Mask siblings without moving source locations.
function storySources(filename, code) {
  if (!/\.stories\.tsx?$/.test(filename)) return [code];
  const source = ts.createSourceFile(filename, code, ts.ScriptTarget.Latest, true);
  const stories = source.statements.filter(node =>
    ts.isVariableStatement(node) && node.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)
    && node.declarationList.declarations.some(d => d.initializer && ts.isObjectLiteralExpression(ts.skipOuterExpressions(d.initializer))));
  if (stories.length < 2) return [code];
  return stories.map(current => {
    let text = code;
    for (const node of stories) {
      if (node === current) continue;
      const start = node.getStart(source);
      text = text.slice(0, start) + code.slice(start, node.end).replace(/[^\n]/g, " ") + text.slice(node.end);
    }
    return text;
  });
}

export function checkDesignFile(filename, code) {
  const issues = filename.endsWith(".tsx") ? checkButtonUsage(code, filename).violations : [];
  for (const source of storySources(filename, code)) {
    issues.push(...validateDesign(source, { filename, platform: "web" }).violations);
  }
  return [...new Map(issues.map(i => [JSON.stringify(i), i])).values()];
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const directory = "packages/prototypes/design";
  let count = 0;
  for (const entry of await readdir(directory, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !/\.(tsx?|css)$/.test(entry.name) || /\.(test|d)\.tsx?$/.test(entry.name)) continue;
    const filename = path.join(entry.parentPath, entry.name);
    count++;
    for (const issue of checkDesignFile(filename, await readFile(filename, "utf8"))) {
      console.error(`${filename}:${issue.locations[0]?.line ?? 1} [${issue.severity}] ${issue.ruleId}: ${issue.message}`);
      if (issue.severity === "error") process.exitCode = 1;
    }
  }
  console.log(`Checked ${count} prototype design files.`);
}
