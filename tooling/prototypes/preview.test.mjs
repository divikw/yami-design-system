import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { unzipSync } from "fflate";
import { bundlePreview } from "./preview.mjs";

test("bundle only the requested Canvas story and its local source dependencies", async t => {
  const root = await mkdtemp(path.join(tmpdir(), "yami-preview-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const design = path.join(root, "packages/prototypes/design");
  await mkdir(design, { recursive: true });
  for (const name of ["projects.ts", "title.ts"]) {
    await symlink(path.resolve("packages/prototypes/design", name), path.join(design, name));
  }
  await symlink(path.resolve("packages/prototypes/node_modules"), path.join(design, "../node_modules"));
  await symlink(path.resolve("packages/design-system"), path.join(design, "../../design-system"));
  await writeFile(path.join(design, "local.ts"), 'export const label = "one selected story";');
  await writeFile(path.join(design, "other.stories.tsx"), 'throw new Error("exclude other tasks");');
  await writeFile(path.join(design, "sample.qa.mjs"), 'import "./helper.mjs";');
  await writeFile(path.join(design, "helper.mjs"), "export const label = 1;");
  await writeFile(path.join(design, "../item.webp"), "fixture");
  await writeFile(path.join(design, "sample.stories.tsx"), `
    import { label } from "./local";
    export default { title: "YAMI/design/Sample" };
    const image = new URL("../item.webp", import.meta.url).href;
    export const First = { render: () => <p>{label}<img src={image}/></p> };
    export const Next = { render: () => <p>{"</script><script>unsafe"}</p> };
  `);
  const { html, zip, dependencies } = await bundlePreview(root, "sample.stories.tsx");
  assert.ok(dependencies.includes("packages/prototypes/item.webp"));
  assert.ok(!dependencies.some(file => file.includes("other.stories")));
  assert.match(html, /one selected story/);
  assert.equal(html.match(/<\/script>/gi).length, 1);
  assert.doesNotMatch(html, /exclude other tasks|<script src=/);
  assert.deepEqual(Object.keys(unzipSync(zip)).sort(), [
    "README.md", "packages/prototypes/design/helper.mjs", "packages/prototypes/design/local.ts",
    "packages/prototypes/design/sample.qa.mjs", "packages/prototypes/design/sample.stories.tsx",
  ]);
  await assert.rejects(bundlePreview(root, "../sample.stories.tsx"), /story path/);
  await symlink(path.join(design, "sample.stories.tsx"), path.join(design, "linked.stories.tsx"));
  await assert.rejects(bundlePreview(root, "linked.stories.tsx"), /story path/);
});

test("online delivery requires a protected company project and verifies the exact preview", async () => {
  const { deployPreview } = await import("./deploy-preview.mjs");
  const config = { teamId: "team_test", projectId: "prj_test" };
  const project = { id: config.projectId, accountId: config.teamId, name: "yds-prototype", rootDirectory: "apps/canvas",
    ssoProtection: { deploymentType: "all_except_custom_domains" } };
  let plan = "hobby";
  let slug = "divikw";
  let uploads = 0;
  const url = "https://preview-test.vercel.app";
  const run = async (cwd, args) => {
    assert.equal(args[args.indexOf("--scope") + 1], "divikw");
    if (args[0] === "deploy") {
      uploads++;
      assert.equal(args[args.indexOf("--project") + 1], config.projectId);
      assert.ok(args.includes("--prebuilt"));
      assert.equal(args[args.indexOf("--target") + 1], "preview");
      const { readFile, readdir } = await import("node:fs/promises");
      const folder = path.join(cwd, ".vercel/output/static");
      assert.deepEqual(await readdir(folder), ["index.html"]);
      assert.equal(await readFile(path.join(folder, "index.html"), "utf8"), "<p>Example</p>");
      return url;
    }
    if (args[1].startsWith("/v2/teams/")) return JSON.stringify({ id: config.teamId, slug, billing: { plan } });
    if (args[1].startsWith("/v9/projects/")) return JSON.stringify(project);
    return JSON.stringify({ url: new URL(url).hostname, projectId: config.projectId, readyState: "READY", target: null });
  };
  const publish = (status = 401) => deployPreview("<p>Example</p>", run, async () => ({status}));
  await assert.rejects(publish(), /company team/);
  plan = "pro";
  slug = "other-team";
  await assert.rejects(publish(), /divikw/);
  slug = "divikw";
  project.name = "yds-storybook";
  await assert.rejects(publish(), /yds-prototype/);
  project.name = "yds-prototype";
  project.rootDirectory = "apps/docsite";
  await assert.rejects(publish(), /yds-prototype/);
  project.rootDirectory = "apps/canvas";
  const protection = project.ssoProtection;
  project.ssoProtection = null;
  await assert.rejects(publish(), /protected/);
  assert.equal(uploads, 0);
  project.ssoProtection = protection;
  await assert.rejects(publish(200), /anonymous/);
  assert.equal(await publish(), url);
});

test("Multica replies carry both attachments and only include a link when it exists", async () => {
  const { commentArgs } = await import("./preview.mjs");
  const workspace = "11111111-1111-1111-1111-111111111111";
  const args = commentArgs("UX-24", undefined, workspace, "thread-id");
  assert.ok(commentArgs("UX-24", undefined, workspace, undefined, "run-id").join(" ").includes("QA run run-id"));
  assert.ok(!args.join(" ").includes("在线预览"));
  assert.deepEqual(args.slice(-6), ["--attachment", "dist/preview/UX-24/UX-24.html",
    "--attachment", "dist/preview/UX-24/UX-24-source.zip", "--parent", "thread-id"]);
  assert.ok(commentArgs("UX-24", "https://example.vercel.app", workspace).join(" ").includes("[在线预览](https://example.vercel.app)"));
  assert.throws(() => commentArgs("UX-24", undefined, undefined), /workspace/);
});
