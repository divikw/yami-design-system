import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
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
  await t.test("fixture helpers receive URL objects for local product images", async () => {
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64");
    await writeFile(path.join(design, "product.png"), png);
    await writeFile(path.join(design, "product.stories.tsx"), `
      const product = (url: URL) => ({ image: url.href });
      const pick = product(new URL("./product.png", import.meta.url));
      export const First = { render: () => <img src={pick.image} /> };
    `);
    const { html, zip } = await bundlePreview(root, "product.stories.tsx");
    assert.deepEqual(Buffer.from(unzipSync(zip)["packages/prototypes/design/product.png"]), png);
    assert.ok(html.includes("data:image/png;base64," + png.toString("base64")));
    assert.ok(!html.includes("./product.png"));
  });
  await t.test("SVG URLs used in quoted CSS masks keep the original icon without nested quotes", async () => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M3 6l5 5 5-5"/></svg>';
    await writeFile(path.join(design, "arrow.svg"), svg);
    await writeFile(path.join(design, "mask.css"), '.icon { mask-image: url("./arrow.svg") }');
    await writeFile(path.join(design, "mask.stories.tsx"), `
      import "./mask.css";
      import image from "./arrow.svg";
      const arrow = new URL("./arrow.svg", import.meta.url).href;
      export const First = { render: () => <span style={{ maskImage: 'url("' + arrow + '")' }}><span style={{ maskImage: 'url("' + image + '")' }}/></span> };
    `);
    const result = await bundlePreview(root, "mask.stories.tsx");
    const script = result.html.split("<script>")[1];
    assert.ok(script.includes("data:image/svg+xml;base64," + Buffer.from(svg).toString("base64")));
    assert.doesNotMatch(script, /data:image\/svg\+xml,<svg/);
    assert.match(result.html, /\.icon\{mask-image:url\(["']?data:image\/svg\+xml/);
    assert.deepEqual(result.dependencies.filter(name => name.includes("arrow.svg")), ["packages/prototypes/design/arrow.svg"]);
  });
  await t.test("reserve literal story classes during CSS module minification", async () => {
    await writeFile(path.join(design, "scope.module.css"), ".badge { --test-scope: 71px }");
    await writeFile(path.join(design, "scope.stories.tsx"), `
      import styles from "./scope.module.css";
      export default { title: "YAMI/design/Scope" };
      export const First = { render: () => <main className="a b c d e f g h i j k l m n o p q r s t u v w x y z A B C D E F G H I J K L M N O P Q R S T U V W X Y Z"><span className={styles.badge}>Scoped</span></main> };
    `);
    const normal = await bundlePreview(root, "scope.stories.tsx", "local", { matchCanvasStyles: false });
    const build = () => bundlePreview(root, "scope.stories.tsx", "local", { matchCanvasStyles: true });
    const scoped = await build();
    assert.match(scoped.html, /#screen\{line-height:normal\}/);
    assert.doesNotMatch(normal.html, /#screen\{line-height:normal\}/);
    const name = scoped.html.match(/\.([\w-]+)\{--test-scope:\s*71px/)[1];
    assert.doesNotMatch(name, /^[a-zA-Z]$/);
    assert.ok(scoped.html.split("<script>")[1].includes(name));
    assert.ok(scoped.html.length < normal.html.length * 1.05);
    assert.equal((await build()).html, scoped.html);
  });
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

test("the standalone preview CLI rejects external posting options before handling any artifacts", () => {
  for (const args of [["--post"], ["--parent", "thread"], ["--team", "comment"]]) {
    const result = spawnSync(process.execPath, ["tooling/prototypes/preview.mjs", "sample.stories.tsx", "QA-1", ...args],
      { encoding: "utf8", env: { PATH: "" } });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /ERR_PARSE_ARGS_UNKNOWN_OPTION/);
  }
});
