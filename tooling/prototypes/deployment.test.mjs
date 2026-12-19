import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parse } from "yaml";
import { affected, sites } from "../deployment/changes.mjs";

const read = (file) => readFileSync(new URL("../../" + file, import.meta.url), "utf8");
const lock = parse(read("pnpm-lock.yaml"));
const targets = (file, after = lock) => Object.keys(sites).filter((site) => affected(site, [file], lock, after));

test("deployment paths follow the site workspace graph", () => {
  assert.deepEqual(targets("apps/docsite/content/docs/en/index.md"), ["yds-docsite"]);
  assert.deepEqual(targets("packages/site-access/src/index.ts"), ["yds-storybook", "yds-docsite"]);
  assert.deepEqual(targets("packages/prototypes/design/h5-pdp.stories.tsx"), ["yds-prototype", "yds-storybook"]);
  assert.deepEqual(targets("packages/commerce-catalog/index.ts"), ["yds-prototype"]);
  assert.deepEqual(targets("packages/design-system/components/Button/Button.stories.tsx"), ["yds-storybook"]);
  assert.deepEqual(targets("packages/design-system/components/Button/Button.tsx"), Object.keys(sites));
  assert.deepEqual(targets("tsconfig.base.json"), Object.keys(sites));
  for (const file of ["README.md", ".github/dependabot.yml", "apps/storybook/tests/H5ProductDetail.browser.test.tsx"]) {
    assert.deepEqual(targets(file), []);
  }
});

test("lockfile changes only affect sites using the changed resolution", () => {
  const next = structuredClone(lock);
  next.snapshots["unrelated@1.0.0"] = {};
  assert.deepEqual(targets("pnpm-lock.yaml", next), []);
  const motion = next.importers["apps/canvas"].dependencies.motion.version;
  next.snapshots["motion@" + motion].dependencies.example = "1.0.0";
  assert.deepEqual(targets("pnpm-lock.yaml", next), ["yds-prototype"]);
});

test("each project only accepts its CI release and manual preview branches", () => {
  for (const [site, dir] of Object.entries(sites)) {
    const config = JSON.parse(read(dir + "/vercel.json"));
    assert.deepEqual(config.git.deploymentEnabled, {
      "**": false,
      ["production/" + site]: true,
      ["preview/" + site]: true,
    });
  }
  const workflow = parse(read(".github/workflows/deploy.yml"));
  assert.deepEqual(workflow.on.workflow_run, { workflows: ["CI"], types: ["completed"], branches: ["main"] });
  assert.deepEqual(workflow.on.workflow_dispatch.inputs.site.options, ["changed", ...Object.keys(sites)]);
  assert.match(workflow.jobs.publish.if, /workflow_run\.conclusion == 'success'/);
  assert.match(workflow.jobs.publish.if, /workflow_run\.head_sha == github\.sha/);
});
