import { execFileSync } from "node:child_process";
import { parseArgs } from "node:util";
import { existsSync } from "node:fs";
import { readFile, realpath } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { deployPreview } from "./deploy-preview.mjs";
import { build } from "esbuild";
import { strToU8, zipSync } from "fflate";

const browserEntry = new URL("./preview-entry.jsx", import.meta.url);
const styles = `
*{box-sizing:border-box}
body{margin:0;background:var(--surface-secondary);color:var(--text-primary);font:400 14px/1.45 var(--font-family-ios)}
#preview{height:100vh;height:100dvh}
#preview > #preview-frame{contain:layout;height:100%;margin:auto}
#screen{position:relative;overflow:auto;height:100%;background:var(--surface-primary)}
/* Keep the switch above bottom navigation and checkout actions. */
#preview > #preview-switch,#preview > #yami-preview-variants{--switch-bottom:calc(88px + env(safe-area-inset-bottom));position:fixed;inset:auto auto var(--switch-bottom) 16px;margin:0;background:var(--surface-primary);color:var(--text-primary);border:1px solid var(--divider-default);box-shadow:0 2px 12px #0002}
#preview > #preview-switch{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;cursor:pointer}
#preview > #yami-preview-variants{bottom:calc(var(--switch-bottom) + 48px);padding:8px;border-radius:14px;width:min(288px,100vw - 32px);max-height:calc(100dvh - var(--switch-bottom) - 64px);overflow:auto;overflow-wrap:anywhere}
#preview > #yami-preview-variants strong,#preview > #yami-preview-variants a{display:block;padding:10px 12px;border-radius:8px}
#preview > #yami-preview-variants a{color:inherit;text-decoration:none}
#preview > #yami-preview-variants a:hover{background:var(--surface-secondary)}
#preview > #yami-preview-variants a[aria-current]{background:var(--text-primary);color:var(--surface-primary)}
#preview > #yami-preview-variants select{width:100%;margin-top:8px;padding:8px;font:inherit}
`;

export async function bundlePreview(root, story, commit = "local", { matchCanvasStyles = false } = {}) {
  root = await realpath(root);
  const base = path.join(root, "packages/prototypes");
  const design = path.join(base, "design");
  const file = path.resolve(design, story);
  if (!/^[\w./-]+\.stories\.tsx?$/.test(story) || path.relative(design, file) !== story ||
      !file.startsWith(design + path.sep) || await realpath(file) !== file) throw new Error("Invalid story path");
  const result = await build({
    absWorkingDir: root, bundle: true, write: false, metafile: true, outdir: "dist", minify: true,
    format: "iife", platform: "browser", target: "es2022", jsx: "automatic", charset: "utf8",
    stdin: {
      contents: 'import "@yami/design-system/tokens.css"; import "@yami/design-system/styles/fonts.css"; import "@yami/design-system/styles/base.css";\n' +
        (matchCanvasStyles ? 'import "story-classes.css";' : "") + await readFile(browserEntry, "utf8"),
      resolveDir: base, loader: "jsx",
    },
    define: { "process.env.NODE_ENV": '"production"', "import.meta.env.DEV": "false" },
    loader: Object.fromEntries(["png","jpg","jpeg","avif","webp","gif","svg","woff","woff2"].map(ext => ["." + ext, "dataurl"])),
    inject: ["selected-story"],
    plugins: [{
      name: "selected-canvas-story",
      setup(ctx) {
        if (matchCanvasStyles) {
          // esbuild avoids global selectors when shortening CSS module names. Empty rules
          // reserve literal identifiers in a self-contained story and disappear from the output.
          ctx.onResolve({ filter: /^story-classes\.css$/ }, () => ({ path: file, namespace: "story-classes" }));
          ctx.onLoad({ filter: /.*/, namespace: "story-classes" }, async () => {
            const names = new Set((await readFile(file, "utf8")).match(/[a-zA-Z_][\w-]*/g));
            return { contents: Array.from(names, name => `.${name}{}`).join(""), loader: "css" };
          });
        }
        // Replace the host's eager glob with one explicit module. Keep Canvas's registry and render rules.
        ctx.onResolve({ filter: /^selected-story$/ }, () => ({ path: "selected-story", namespace: "preview" }));
        ctx.onLoad({ filter: /.*/, namespace: "preview" }, () => ({
          resolveDir: design,
          contents: `import * as story from "./${story}";
            const select = () => ({ "./${story}": story });
            export { select as "import.meta.glob" };`,
        }));
        // JS can interpolate a URL into a quoted mask. Keep those imports separate
        // from CSS url() references, where esbuild handles the quoting itself.
        ctx.onResolve({ filter: /\.svg$/ }, async args => {
          if (args.kind === "url-token" || args.pluginData?.resolvingSvg) return;
          const result = await ctx.resolve(args.path, {
            kind: args.kind, importer: args.importer, resolveDir: args.resolveDir, pluginData: { resolvingSvg: true },
          });
          if (result.errors.length) return { errors: result.errors };
          if (result.external) return;
          return { path: result.path, suffix: "?preview-svg" };
        });
        ctx.onLoad({ filter: /\.svg$/, namespace: "file" }, async args => {
          if (args.suffix !== "?preview-svg") return;
          return { contents: "data:image/svg+xml;base64," + await readFile(args.path, "base64"), loader: "text" };
        });
        ctx.onLoad({ filter: /\/packages\/.*\.tsx?$/ }, async args => {
          const source = await readFile(args.path, "utf8");
          if (!source.includes("import.meta.url")) return;
          const imports = [];
          const contents = source.replace(
            /new URL\(\s*(["'])(\.[^"']+\.(?:svg|png|jpe?g|webp|avif|gif))\1,\s*import\.meta\.url\s*,?\s*\)\.href/g,
            (_, quote, asset) => {
              const name = "__previewAsset" + imports.length;
              imports.push(`import ${name} from ${JSON.stringify(asset)};`);
              return name;
            },
          );
          return { contents: imports.join("\n") + "\n" + contents, loader: path.extname(args.path).slice(1) };
        });
        // Keep the Latin editorial face. Avoid bundling full CJK subsets for standard UI.
        ctx.onResolve({ filter: /^@fontsource\/noto-serif-sc/ }, args => args.kind === "import-rule"
          ? { path: "empty", namespace: "ui-fonts" } : undefined);
        ctx.onLoad({ filter: /.*/, namespace: "ui-fonts" }, () => ({ contents: "", loader: "css" }));
      },
    }],
  });
  const js = result.outputFiles.find(f => f.path.endsWith(".js")).text;
  const css = result.outputFiles.find(f => f.path.endsWith(".css")).text;
  const contentStyle = matchCanvasStyles ? "#screen{line-height:normal}" : "";
  const html = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; form-action 'none'; base-uri 'none'">
<title>YAMI Preview</title><style>${css.replace(/<\/style/gi, "<\\/style")}${styles}${contentStyle}</style>
<div id="preview"></div><script>${js.replace(/<\/script/gi, "<\\/script")}</script></html>`;
  const files = {};
  // A shared SVG imported both ways has two esbuild keys but only one file to hash.
  const dependencies = [...new Set(Object.keys(result.metafile.inputs)
    .filter(name => name.startsWith("packages/") || name.startsWith("apps/"))
    .map(name => name.replace(/\.svg\?preview-svg$/, ".svg")))];
  for (const input of dependencies) {
    if (!input.startsWith("packages/prototypes/design/") || /\/design\/(projects|title)\.ts$/.test(input)) continue;
    if (!/\.(tsx?|jsx?|css|json|png|jpe?g|avif|webp|gif|svg)$/.test(input)) throw new Error("Review source file " + input);
    files[input] = await readFile(path.join(root, input));
  }
  const qa = file.replace(/\.stories\.tsx?$/, ".qa.mjs");
  if (existsSync(qa)) {
    if (await realpath(qa) !== qa) throw new Error("Expected a local QA module");
    const test = await build({ absWorkingDir: root, entryPoints: [qa], platform: "node",
      bundle: true, write: false, metafile: true, format: "esm", packages: "external" });
    for (const name of Object.keys(test.metafile.inputs)) {
      if (!name.startsWith("packages/prototypes/design/") || !/\.(m?js|json)$/.test(name))
        throw new Error("Keep QA helpers in the design folder: " + name);
      files[name] = await readFile(path.join(root, name));
    }
  }
  files["README.md"] = strToU8(`# YAMI Canvas\n\nThis ZIP contains the selected prototype sources. Use yami-design-system at ${commit} with Node 24 and pnpm. Extract at its root, run pnpm install --frozen-lockfile and pnpm dev:canvas, then open http://localhost:3200/design and select ${story}. Shared libraries and licensed fonts stay in the checkout.\n`);
  return { html, zip: zipSync(files), files, dependencies };
}

export function commentArgs(id, url, workspace, parent, run) {
  if (!/^[A-Z]+-\d+$/.test(id) || !/^[a-f0-9-]{36}$/.test(workspace)) throw new Error("Check the Multica workspace and issue");
  const dir = "dist/preview/" + id;
  const content = [
    "已生成交互原型。多方案原型可从左下角切换方案。",
    url && `[在线预览](${url}) · 需要 Vercel 项目访问权限。`,
    "下载 HTML 后可用浏览器离线打开。源码 ZIP 含本次原型代码和运行说明，需配合 YAMI 组件库使用。",
    "仅供团队内部评审。",
    run && "QA run " + run,
  ].filter(Boolean).join("\n\n");
  return ["--workspace-id", workspace, "issue", "comment", "add", id, "--content", content,
    "--attachment", dir + "/" + id + ".html", "--attachment", dir + "/" + id + "-source.zip",
    ...(parent ? ["--parent", parent] : [])];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { positionals, values } = parseArgs({ allowPositionals: true, options: {
    team: { type: "string" }, verify: { type: "boolean" }, local: { type: "boolean" },
    deploy: { type: "boolean" }, post: { type: "boolean" }, parent: { type: "string" },
  } });
  const [story, id] = positionals;
  if (positionals.length !== 2 || !/^[A-Z]+-\d+$/.test(id) || (values.parent && !values.post) ||
      (values.team !== undefined && (!values.team || values.deploy || values.post || values.local))) {
    throw new Error("Usage: preview.mjs <design-relative.stories.tsx> UX-24 [--verify] [--team COMMENT_ID] [--local] [--deploy] [--post [--parent ID]]");
  }
  const dir = path.resolve("dist/preview", id);
  const { digest, prepare, verified } = await import("./delivery.mjs");
  if (!values.team && !values.verify && !values.post && !values.deploy) await prepare(dir, story, id, bundlePreview);
  const report = await verified(dir, story, id, bundlePreview);
  console.log("QA passed:", report.run, path.join(dir, "report.json"));
  const workspace = process.env.MULTICA_WORKSPACE_ID;
  if (values.team) {
    const { teamLinks } = await import("./team-preview.mjs");
    console.log(await teamLinks(dir, report, workspace, values.team));
  }
  if (values.local) {
    const { publishLocal } = await import("./local-preview.mjs");
    console.log(await publishLocal(dir, report));
  }
  let url;
  if (values.deploy) {
    const html = await readFile(path.join(dir, id + ".html"), "utf8");
    if (digest(html) !== report.outputs[id + ".html"]) throw new Error("HTML changed before deployment");
    url = await deployPreview(html);
    console.log(url);
  }
  if (values.post) {
    const current = await verified(dir, story, id, bundlePreview);
    if (current.run !== report.run) throw new Error("QA changed before delivery");
    const args = commentArgs(id, url, workspace, values.parent, report.run);
    const response = execFileSync("multica", [...args, "--output", "json", "--idempotency-key", report.run],
      { encoding: "utf8" });
    console.log("Posted to", id, "Verify the existing comment if readback fails. Do not repost.");
    const comment = JSON.parse(response);
    console.log("Comment:", comment.id);
    const { teamLinks } = await import("./team-preview.mjs");
    console.log(await teamLinks(dir, report, workspace, comment.id));
  }
}
