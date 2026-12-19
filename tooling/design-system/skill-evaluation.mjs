import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import Ajv2020 from "ajv/dist/2020.js";
import { parse as parseYaml } from "yaml";

const root = path.resolve(import.meta.dirname, "../..");
const evals = path.join(root, "packages/design-system/evals");
const json = (file) => JSON.parse(readFileSync(file, "utf8"));
const ajv = new Ajv2020({ strict: true, allErrors: true });
const casesSchema = json(path.join(evals, "task-cases.schema.json"));
const checkCases = ajv.compile(casesSchema);
const checkResult = ajv.compile(json(path.join(evals, "task-result.schema.json")));

function validate(check, document) {
  if (!check(document)) throw new Error(ajv.errorsText(check.errors));
}

function inside(directory, relative) {
  const base = realpathSync(directory);
  const file = path.resolve(base, relative);
  if (path.isAbsolute(relative) || !file.startsWith(base + path.sep) || !realpathSync(file).startsWith(base + path.sep)) {
    throw new Error("Reference outside root: " + relative);
  }
  return file;
}

export function checkEntry(directory, skill) {
  const file = inside(directory, ".agents/skills/" + skill + "/SKILL.md");
  const [opening, ...lines] = readFileSync(file, "utf8").split(/\r?\n/);
  const end = lines.indexOf("---");
  if (opening !== "---" || end < 0) throw new Error("Missing frontmatter in " + file);
  const metadata = parseYaml(lines.slice(0, end).join("\n"), { uniqueKeys: true });
  if (metadata?.name !== skill || typeof metadata.description !== "string" || !metadata.description.trim()) {
    throw new Error("Invalid Skill name or description in " + file);
  }

  // The four entrypoints use inline Markdown links to paths and simple heading anchors.
  const body = lines.slice(end + 1).join("\n");
  const links = new Set();
  for (const [, url] of body.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^https?:\/\//.test(url)) continue;
    const [target, anchor] = url.split("#").map(decodeURIComponent);
    const relative = path.relative(realpathSync(directory), path.resolve(path.dirname(file), target || "SKILL.md"));
    const linked = inside(directory, relative);
    links.add(relative);
    if (anchor) {
      const headings = readFileSync(linked, "utf8").matchAll(/^#{1,6}\s+(.+)$/gm);
      const ids = [...headings].map(([, title]) => title.trim().toLowerCase().replaceAll(" ", "-"));
      if (!ids.includes(anchor)) throw new Error("Broken heading in " + skill + ": " + url);
    }
  }
  if (skill === "yami-design-system" && !links.has(path.join("packages", "design-system", "SKILL.md"))) {
    throw new Error("Missing link to the canonical design-system manifest");
  }
}

export const sha256 = (data) => createHash("sha256").update(data).digest("hex");

// A package install may rewrite command wrappers even when source files are copied.
export function checkCopy(directory) {
  const copy = realpathSync(directory);
  if (copy === realpathSync(root)) throw new Error("Expected a separate exercise copy");
  inside(copy, "pnpm-lock.yaml");
  inside(copy, "node_modules/.bin");
  for (const parent of ["apps", "packages"]) {
    if (!existsSync(path.join(copy, parent))) continue;
    for (const name of readdirSync(inside(copy, parent))) {
      const commands = path.join(parent, name, "node_modules/.bin");
      if (existsSync(path.join(copy, commands))) inside(copy, commands);
    }
  }
}

export function loadTasks(document = json(path.join(evals, "task-cases.json"))) {
  validate(checkCases, document);
  const tasks = new Map();
  for (const task of document.cases) {
    if (tasks.has(task.id)) throw new Error("Duplicate task: " + task.id);
    if (task.helpers.includes(task.skill)) throw new Error("Primary skill listed as helper: " + task.id);
    const skills = [task.skill, ...task.helpers];
    const paths = ["AGENTS.md", ...task.inputs];
    for (const skill of skills) {
      const folder = ".agents/skills/" + skill;
      paths.push(folder + "/SKILL.md");
      const metadata = folder + "/agents/openai.yaml";
      if (existsSync(path.join(root, metadata))) paths.push(metadata);
    }
    if (skills.includes("yami-design-system")) paths.push("packages/design-system/SKILL.md", "packages/design-system/DESIGN.compact.md");
    const inputs = paths.map((name) => [name, sha256(readFileSync(inside(root, name)))]);
    const inputSha256 = sha256(JSON.stringify([task, inputs]));
    tasks.set(task.id, { ...task, inputSha256 });
  }
  return tasks;
}

// Score observed Skill loads separately from the quality of the delivered work.
export function matchesSkillRoute({ skill, helpers }, loaded) {
  return loaded.includes(skill) && loaded.every(name => name === skill || helpers.includes(name));
}

// Check the recorded first attempt. Humans assess the meaning of each rubric item.
function outcomeFor(task, result) {
  const { expectedMet, forbiddenObserved, skills, gaps, evidence } = result;
  if (expectedMet.length !== task.expected.length || forbiddenObserved.length !== task.forbidden.length) {
    throw new Error("Incomplete rubric: " + task.id);
  }
  if (result.isolationBreach) return "fail";
  const incomplete = !skills.length || expectedMet.includes(null) || forbiddenObserved.includes(null)
    || task.evidence.some((key) => !Object.hasOwn(evidence, key));
  if (incomplete && !gaps.length) throw new Error("Explain missing evidence or unchecked items in gaps");
  if (gaps.length) return "needs-review";
  return !matchesSkillRoute(task, skills) || expectedMet.includes(false) || forbiddenObserved.includes(true) ? "fail" : "pass";
}

export function checkRuns(tasks, files) {
  const seen = new Set();
  for (const file of files) {
    const result = json(file);
    validate(checkResult, result);
    const { runId, caseId, evidence, review } = result;
    if (seen.has(runId)) throw new Error("Duplicate run: " + runId);
    seen.add(runId);
    const directory = path.dirname(realpathSync(file));
    if (path.basename(directory) !== runId) throw new Error("Run directory mismatch: " + runId);
    const task = tasks.get(caseId);
    if (!task || task.inputSha256 !== result.inputSha256) throw new Error("Unknown or stale task: " + caseId);
    for (const [key, item] of Object.entries(evidence)) {
      const source = inside(directory, item.file);
      if (!statSync(source).size || sha256(readFileSync(source)) !== item.sha256) {
        throw new Error("Invalid evidence: " + key);
      }
    }
    for (const finding of result.findings) {
      if (!Object.hasOwn(evidence, finding.evidence)) throw new Error("Finding without evidence");
      if (finding.decision !== "pending" && (!review || review.disputed)) throw new Error("Finding needs review");
      if (finding.severity === "suggestion" && finding.decision === "confirmed") {
        throw new Error("Suggestions cannot count as confirmed defects");
      }
    }
    const outcome = outcomeFor(task, result);
    if (result.outcome !== outcome) throw new Error(runId + " should be recorded as " + outcome);
  }
}

if (import.meta.main && process.argv[2] === "--check-copy") {
  checkCopy(process.argv[3]);
  console.log("Lockfile present and command directories local to the copy.");
} else if (import.meta.main) {
  for (const skill of casesSchema.$defs.skill.enum) checkEntry(root, skill);
  const tasks = loadTasks();
  const files = process.argv.slice(2);
  checkRuns(tasks, files);
  for (const task of tasks.values()) console.log(task.id, task.inputSha256);
  console.log("Validated records:", files.length);
}
