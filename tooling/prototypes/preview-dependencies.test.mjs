import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parse } from "yaml";

function read(path) {
  return readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
}

test("Playwright browser jobs and visual baselines use the installed test runner's image", () => {
  const version = JSON.parse(read("package.json")).devDependencies["@playwright/test"];
  const image = `mcr.microsoft.com/playwright:v${version}-noble`;
  const ci = parse(read(".github/workflows/ci.yml"));
  const baselines = parse(read(".github/workflows/visual-baselines.yml"));
  assert.equal(ci.jobs.browser.container, image);
  assert.equal(ci.jobs.docsite.container, image);
  assert.equal(baselines.jobs.baselines.container, image);
});

test("Storybook core, renderer and official addons share a version across workspaces", () => {
  const app = JSON.parse(read("apps/storybook/package.json")).devDependencies;
  for (const [name, version] of Object.entries(app)) {
    if (name.startsWith("@storybook/")) assert.equal(version, app.storybook, name);
  }
  assert.equal(JSON.parse(read("packages/design-system/package.json")).devDependencies.storybook, app.storybook);
  assert.equal(JSON.parse(read("packages/prototypes/package.json")).dependencies.storybook, app.storybook);
});

test("routine Dependabot updates exclude the dedicated preview dependency groups", () => {
  const { updates } = parse(read(".github/dependabot.yml"));
  const { groups } = updates.find((update) => update["package-ecosystem"] === "npm");
  const dedicated = ["playwright", "storybook", "fonts-and-icons"].flatMap((name) => groups[name].patterns);
  for (const name of ["production-dependencies", "development-dependencies"]) {
    const excluded = groups[name]["exclude-patterns"] ?? [];
    assert.deepEqual(dedicated.filter((pattern) => !excluded.includes(pattern)), [], name);
  }
});
