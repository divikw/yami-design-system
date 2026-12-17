import { createHash, randomUUID } from "node:crypto";
import { glob, mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { componentIndex, importsFor, revision } from "./doctor.mjs";
import { validateReport } from "./report.mjs";
import { checkSources, verifyPreview } from "./verify-preview.mjs";

export const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const qaFile = story => "packages/prototypes/design/" + story.replace(/\.stories\.tsx?$/, ".qa.mjs");

const toolkit = fileURLToPath(new URL("../../", import.meta.url));

async function fingerprint(root, names, patterns) {
  const files = new Set(names);
  for await (const file of glob(patterns, { cwd: root })) files.add(file);
  const hashes = {};
  for (const name of [...files].sort()) hashes[name] = digest(await readFile(path.join(root, name)));
  return hashes;
}

function toolHashes() {
  return fingerprint(toolkit, [
    "package.json", "pnpm-lock.yaml", "tooling/mcp/source.mjs", "tooling/design-system/check-button-usage.mjs",
    ...["preview.mjs", "preview-entry.jsx", "doctor.mjs", "check-design.mjs", "verify-preview.mjs", "delivery.mjs",
      "report.mjs", "audit.mjs", "local-preview.mjs", "deploy-preview.mjs", "team-preview.mjs",
      "shopping-review.mjs"].map(name => "tooling/prototypes/" + name),
  ], ["packages/design-system/principles/{*.ts,validators/*.ts,runtime/*.ts}"]);
}

function sourceHashes(dependencies, files) {
  return fingerprint(".", [
    ...dependencies, ...Object.keys(files).filter(name => name !== "README.md"),
    "package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", "tsconfig.base.json", "eslint.config.mjs",
    "apps/canvas/next.config.ts", "packages/design-system/generated/catalog.json",
  ], ["{apps/canvas,packages/design-system,packages/prototypes}/{package,tsconfig}.json",
    "apps/canvas/app/**/*.{ts,tsx,css}"]);
}

async function save(dir, report) {
  const tmp = path.join(dir, report.run + ".tmp");
  const body = JSON.stringify(report, null, 2);
  await writeFile(tmp, body);
  if (report.status === "passed") await writeFile(path.join(dir, "report.sha256"), digest(body));
  await rename(tmp, path.join(dir, "report.json"));
}

async function checkHashes(root, hashes) {
  for (const [name, hash] of Object.entries(hashes)) {
    if (digest(await readFile(path.join(root, name))) !== hash) throw new Error("Changed since QA: " + name);
  }
}

function compareHashes(previous, current) {
  for (const name of new Set([...Object.keys(previous), ...Object.keys(current)])) {
    if (previous[name] !== current[name]) throw new Error("Changed since QA: " + name);
  }
}

export async function verified(dir, story, id, bundle) {
  const body = await readFile(path.join(dir, "report.json"));
  const report = JSON.parse(body);
  validateReport(report, story, id, revision());
  if (digest(body) !== await readFile(path.join(dir, "report.sha256"), "utf8"))
    throw new Error("Report changed since QA");
  await checkHashes(dir, report.outputs);
  // Resolve the graph again to detect new files shadowing a previous import.
  // Bundling parses the companion test without executing it.
  const { html, dependencies, files } = await bundle(process.cwd(), story, report.commit);
  compareHashes(report.inputs, await sourceHashes(dependencies, files));
  compareHashes(report.tools, await toolHashes());
  if (digest(html) !== report.outputs[id + ".html"]) throw new Error("Rebuilt HTML differs from QA");
  return report;
}

export async function prepare(dir, story, id, bundle) {
  await mkdir(dir, { recursive: true });
  const report = { schema: 4, run: randomUUID(), id, story, status: "running", started: new Date().toISOString() };
  await save(dir, report);
  const stage = await mkdtemp(path.join(dir, ".qa-"));
  try {
    report.commit = revision();
    report.tools = await toolHashes();
    const { html, zip, files, dependencies } = await bundle(process.cwd(), story, report.commit);
    report.inputs = await sourceHashes(dependencies, files);
    for (const [name, bytes] of Object.entries(files)) {
      if (name !== "README.md" && report.inputs[name] !== digest(bytes)) throw new Error("Changed during build: " + name);
    }
    report.staticChecks = checkSources(files);
    report.components = importsFor(files, await componentIndex(report.commit));
    for (const item of report.components.used) if (item.status !== "stable") console.warn(item.id, item.status);
    const qa = qaFile(story);
    const exercise = files[qa] ? await import(pathToFileURL(path.resolve(qa)).href) : undefined;
    report.interaction = exercise ? { file: qa, outcomes: exercise.outcomes } : null;
    const candidate = path.join(stage, id + ".html");
    await writeFile(candidate, html);
    Object.assign(report, await verifyPreview(candidate, path.join(stage, "review"), exercise));
    await writeFile(path.join(stage, id + "-source.zip"), zip);
    report.outputs = { [id + ".html"]: digest(html), [id + "-source.zip"]: digest(zip) };
    const screenshots = report.checks.flatMap(check => [check.canvas, check.offline]);
    for (const { screenshot } of screenshots) {
      const name = "review/" + screenshot;
      report.outputs[name] = digest(await readFile(path.join(stage, name)));
    }
    await checkHashes(".", report.inputs);
    await checkHashes(toolkit, report.tools);
    report.status = "passed";
    report.finished = new Date().toISOString();
    validateReport(report, story, id, revision());
    await mkdir(path.join(dir, "review"), { recursive: true });
    const latest = JSON.parse(await readFile(path.join(dir, "report.json")));
    if (latest.run !== report.run) throw new Error("Superseded by another QA run");
    for (const name of Object.keys(report.outputs)) await rename(path.join(stage, name), path.join(dir, name));
    await save(dir, report);
  } catch (error) {
    const latest = JSON.parse(await readFile(path.join(dir, "report.json")));
    if (latest.run === report.run) await save(dir, { ...report, status: "failed", error: error.message, finished: new Date() });
    throw error;
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}
