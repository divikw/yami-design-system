import { lstatSync, mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { sha256 } from "./skill-evaluation.mjs";
import schema from "../../packages/design-system/evals/task-cases.schema.json" with { type: "json" };

const root = realpathSync(path.resolve(import.meta.dirname, "../.."));
const skills = schema.$defs.skill.enum;
const inTree = (base, file) => file === base || file.startsWith(base + path.sep);
const text = value => typeof value === "string" && value.trim().length > 0;
const list = values => Array.isArray(values) && values.length > 0 && values.every(text);
const fields = (value, names) => value && Object.keys(value).sort().join(" ") === names;

function requireCondition(ok, message) {
  if (!ok) throw new Error(message);
}

// Custodian only. Do not include question text or answer keys in errors or logs.
function readSealedBytes(directory, name, digest) {
  const file = path.join(directory, name);
  const info = lstatSync(file);
  requireCondition(info.isFile() && info.nlink === 1 && realpathSync(file) === file, "Expected a private regular file");
  const data = readFileSync(file);
  requireCondition(sha256(data) === digest, "Sealed file digest mismatch");
  return data;
}

function readSealed(directory, name, digest) {
  const data = readSealedBytes(directory, name, digest);
  try {
    return JSON.parse(data);
  } catch {
    throw new Error("Invalid sealed JSON");
  }
}

export function checkHoldout(directory, digest, id, destination) {
  const vault = realpathSync(directory);
  requireCondition(!inTree(root, vault), "Keep the holdout outside the repository");
  const manifest = readSealed(vault, "manifest.json", digest);
  const paired = manifest.version === 2;
  const active = paired ? ["page-design", "ux-writing"] : skills;
  requireCondition((paired || manifest.version === 1) && Array.isArray(manifest.cases)
    && manifest.cases.length === active.length * 2, "Unexpected holdout version or case count");
  const prompts = new Set();
  const ids = new Set();
  const coverage = new Set();
  let chineseNormal = 0;
  let selected;
  for (const item of manifest.cases) {
    const itemFields = paired ? "fixtureSha256 id keySha256 requestSha256" : "id keySha256 requestSha256";
    requireCondition(fields(item, itemFields) && typeof item.id === "string"
      && /^[a-f0-9]{12}$/.test(item.id) && !ids.has(item.id), "Duplicate or invalid case ID");
    ids.add(item.id);
    const request = readSealed(vault, "requests/" + item.id + ".json", item.requestSha256);
    const key = readSealed(vault, "keys/" + item.id + ".json", item.keySha256);
    requireCondition(fields(request, "environment id prompt requestLanguage uiLanguages") && request.id === item.id
      && ["zh-CN", "en-US"].includes(request.requestLanguage) && list(request.uiLanguages)
      && text(request.environment) && text(request.prompt), "Invalid request or unexpected request fields");
    const normalized = request.prompt.normalize("NFKC").trim().replace(/\s+/g, " ");
    requireCondition(!prompts.has(normalized), "Duplicate prompt");
    prompts.add(normalized);
    const keyFields = "basis category evidence expected forbidden id inputs skill" + (paired ? " viewports" : "");
    requireCondition(fields(key, keyFields) && key.id === item.id
      && active.includes(key.skill) && ["normal", "boundary"].includes(key.category)
      && [key.evidence, key.expected, key.forbidden, key.inputs].every(list) && text(key.basis), "Incomplete grading key");
    let fixture;
    if (paired) {
      requireCondition(Array.isArray(key.viewports) && key.viewports.length > 0 && key.viewports.every(size =>
        Array.isArray(size) && size.length === 2 && size.every(n => Number.isSafeInteger(n) && n > 0)), "Invalid viewports");
      fixture = readSealedBytes(vault, "fixtures/" + item.id + ".html", item.fixtureSha256);
      requireCondition(fixture.toString("utf8").trim().length > 0, "Empty HTML input");
    }
    for (const input of key.inputs) {
      const source = path.resolve(root, input);
      requireCondition(!path.isAbsolute(input) && inTree(root, source) && inTree(root, realpathSync(source))
        && statSync(source).isFile(), "Invalid grading reference");
    }
    coverage.add(key.skill + "/" + request.requestLanguage);
    coverage.add(key.skill + "/" + key.category);
    if (request.requestLanguage === "zh-CN" && key.category === "normal") chineseNormal++;
    if (item.id === id) selected = { request, fixture };
  }
  requireCondition(coverage.size === active.length * 4 && chineseNormal === active.length / 2, "Unbalanced holdout");
  if (id === undefined && destination === undefined) return manifest.cases.length;
  requireCondition(selected && destination, "Select one case and a new output directory");
  const target = path.join(realpathSync(path.dirname(destination)), path.basename(destination));
  requireCondition(!inTree(root, target) && !inTree(vault, target), "Use a separate output directory");
  mkdirSync(target, { mode: 0o700 });
  // No manifest, stable ID, skill label, sibling tasks or answers go to the runner.
  const { prompt, requestLanguage, uiLanguages, environment } = selected.request;
  if (selected.fixture) writeFileSync(path.join(target, "start.html"), selected.fixture, { flag: "wx", mode: 0o600 });
  writeFileSync(path.join(target, "request.json"),
    JSON.stringify({ prompt, requestLanguage, uiLanguages, environment }, null, 2) + "\n",
    { flag: "wx", mode: 0o600 });
}

if (import.meta.main) {
  try {
    const args = process.argv.slice(2);
    requireCondition([2, 4].includes(args.length), "Usage: <vault> <pinned-sha256> [<case-id> <new-directory>]");
    const count = checkHoldout(...args);
    console.log(args.length === 2 ? "Verified " + count + " sealed cases." : "Prepared one anonymous request.");
  } catch (error) {
    console.error(error.code ? "Holdout file operation failed: " + error.code : error.message);
    process.exitCode = 1;
  }
}
