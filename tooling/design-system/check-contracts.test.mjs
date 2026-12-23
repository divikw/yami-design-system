import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const toolingDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(toolingDir, "../..");
const source = path.join(root, "packages/design-system");

test("contracts reject incorrect value, type and example exports across maturity levels and preserve stable requirements", async (context) => {
  const temporaryRoot = await fs.mkdtemp(path.join(os.tmpdir(), "yami-contracts-"));
  context.after(() => fs.rm(temporaryRoot, { recursive: true, force: true }));

  for (const relativePath of ["components", "schema", "package.json", "global.d.ts", "principles/principles.ts", "generated/tokens.css", "generated/registry-items"]) {
    const from = path.join(source, relativePath);
    const to = path.join(temporaryRoot, relativePath);
    await fs.mkdir(path.dirname(to), { recursive: true });
    await fs.cp(from, to, { recursive: true });
  }

  await fs.symlink(path.join(source, "node_modules"), path.join(temporaryRoot, "node_modules"), "dir");
  const packagePath = path.join(temporaryRoot, "package.json");
  const pkg = JSON.parse(await fs.readFile(packagePath, "utf8"));
  pkg.exports["./components/Tabs"] = null;
  await fs.writeFile(packagePath, JSON.stringify(pkg));
  const metaPath = path.join(temporaryRoot, "components/Button/meta.json");
  const meta = JSON.parse(await fs.readFile(metaPath, "utf8"));
  meta.usageRef = "../../DESIGN.md";
  meta.version = "1.0.0-..";
  meta.tokenBindings["--fabricated-contract-token"] = {
    property: "color",
    selector: ".fabricated",
  };
  await fs.writeFile(metaPath, `${JSON.stringify(meta, null, 2)}\n`);

  const indexPath = path.join(temporaryRoot, "components/Button/index.ts");
  const indexSource = await fs.readFile(indexPath, "utf8");
  await fs.writeFile(indexPath, indexSource.replace("export { Button } from './Button'", "import { Button } from './Button'"));

  const storyPath = path.join(temporaryRoot, "components/Button/Button.stories.tsx");
  const storySource = await fs.readFile(storyPath, "utf8");
  await fs.writeFile(storyPath, storySource.replace("export const Showcase", "export const RenamedShowcase"));

  const tabsPath = path.join(temporaryRoot, "components/Tabs/meta.json");
  const tabs = JSON.parse(await fs.readFile(tabsPath, "utf8"));
  tabs.exports = [...tabs.exports.filter(name => name !== "Tabs"), "TabsProps", "Fabricated"];
  await fs.writeFile(tabsPath, JSON.stringify(tabs));
  await fs.appendFile(path.join(temporaryRoot, "components/Tabs/index.ts"), `
    export { Tabs as AnotherTabs } from "./Tabs";
    export type { Tabs as TypeOnly } from "./Tabs";
  `);
  const barrel = path.join(temporaryRoot, "components/index.ts");
  await fs.writeFile(barrel, (await fs.readFile(barrel, "utf8")).replace("export * from './Checkbox'", "export type * from './Checkbox'"));
  await fs.appendFile(path.join(temporaryRoot, "components/FilterChip/examples.tsx"), '\nimport { FilterChipDropdownIcon as Private } from "./FilterChip";');
  await fs.appendFile(path.join(temporaryRoot, "components/ProductList/examples.tsx"),
    '\nexport const Wrong = <ProductList products={42} title="Error" />;');
  const result = spawnSync(process.execPath, [path.join(toolingDir, "check-contracts.mjs")], {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, YAMI_CONTRACTS_DESIGN_SYSTEM_DIR: temporaryRoot },
  });
  const output = `${result.stdout}\n${result.stderr}`;

  assert.notEqual(result.status, 0);
  assert.match(output, /usageRef escapes the component directory/);
  assert.match(output, /meta\.json\/version must match pattern/);
  assert.match(output, /unknown token binding --fabricated-contract-token/);
  assert.match(output, /declared export Button is missing from index\.ts/);
  assert.match(output, /Tabs: missing public component subpath/);
  assert.doesNotMatch(output, /Button: missing public component subpath/);
  assert.match(output, /Tabs: missing runtime export Tabs\b/);
  assert.match(output, /Tabs: missing runtime export AnotherTabs/);
  assert.doesNotMatch(output, /missing runtime export (TabsProps|TypeOnly)/);
  assert.match(output, /declared export Fabricated is missing/);
  assert.match(output, /Checkbox: package root lacks runtime export Checkbox/);
  assert.match(output, /FilterChip: non-public example import/);
  assert.match(output, /ProductList: .*number.*ProductListItem/);
  assert.match(output, /canonical story must export Showcase/);
});
