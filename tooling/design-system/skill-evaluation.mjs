import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import Ajv2020 from "ajv/dist/2020.js";
import { parse as parseYaml } from "yaml";

const root = path.resolve(path.dirname(realpathSync(import.meta.filename)), "../..");
const evals = path.join(root, "packages/design-system/evals");
const json = (file) => JSON.parse(readFileSync(file, "utf8"));
const ajv = new Ajv2020({ strict: true, allErrors: true });
const casesSchema = json(path.join(evals, "task-cases.schema.json"));
const checkCases = ajv.compile(casesSchema);
const checkResult = ajv.compile(json(path.join(evals, "task-result.schema.json")));

function validate(check, document) {
  if (!check(document)) throw new Error(ajv.errorsText(check.errors));
}

function referenceRoot(directory) {
  // The evaluator file is readable in isolated runs, but its repository root is not.
  return directory === root ? root : realpathSync(directory);
}

function inside(directory, relative) {
  const base = referenceRoot(directory);
  const file = path.resolve(base, relative);
  if (path.isAbsolute(relative) || !file.startsWith(base + path.sep) || !realpathSync(file).startsWith(base + path.sep)) {
    throw new Error("Reference outside root: " + relative);
  }
  return file;
}

function referenceFiles(directory, skill) {
  const folder = ".agents/skills/" + skill + "/references";
  if (!existsSync(path.join(directory, folder))) return [];
  return readdirSync(inside(directory, folder)).filter(name => name.endsWith(".md")).sort().map(name => folder + "/" + name);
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

  const links = checkLinks(directory, file, lines.slice(end + 1).join("\n"));
  if (skill === "yami-design-system" && !links.has(path.join("packages", "design-system", "SKILL.md"))) {
    throw new Error("Missing link to the canonical design-system manifest");
  }
  for (const relative of referenceFiles(directory, skill)) {
    const reference = inside(directory, relative);
    checkLinks(directory, reference, readFileSync(reference, "utf8"));
  }
}

export function checkLinks(directory, file, body) {
  const links = new Set();
  for (const [, url] of body.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^https?:\/\//.test(url)) continue;
    const [target, anchor] = url.split("#").map(decodeURIComponent);
    const relative = path.relative(referenceRoot(directory), path.resolve(path.dirname(file), target || file));
    const linked = inside(directory, relative);
    links.add(relative);
    if (anchor) {
      const headings = readFileSync(linked, "utf8").matchAll(/^#{1,6}\s+(.+)$/gm);
      const ids = [...headings].map(([, title]) => title.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N} _-]/gu, "").replaceAll(" ", "-"));
      if (!ids.includes(anchor)) throw new Error("Broken heading in " + file + ": " + url);
    }
  }
  return links;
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
      paths.push(folder + "/SKILL.md", ...referenceFiles(root, skill));
      const metadata = folder + "/agents/openai.yaml";
      if (existsSync(path.join(root, metadata))) paths.push(metadata);
    }
    if (skills.includes("yami-design-system")) paths.push("packages/design-system/SKILL.md", "packages/design-system/DESIGN.compact.md");
    // A case may explicitly cite a guide that is already part of its Skill.
    const inputs = [...new Set(paths)].map((name) => [name, sha256(readFileSync(inside(root, name)))]);
    const inputSha256 = sha256(JSON.stringify([task, inputs]));
    tasks.set(task.id, { ...task, inputSha256 });
  }
  return tasks;
}

export function loadPrototypeTasks() {
  const tasks = loadTasks(json(path.join(evals, "prototype-cases.json")));
  for (const task of tasks.values()) {
    task.requirePrimary = true;
    task.prototype = true;
  }
  return tasks;
}

export function loadComponentTasks() {
  const tasks = loadTasks(json(path.join(evals, "component-cases.json")));
  for (const task of tasks.values()) task.requirePrimary = true;
  return tasks;
}

// Score observed Skill loads separately from the quality of the delivered work.
export function matchesSkillRoute({ skill, helpers }, loaded) {
  return loaded.includes(skill) && loaded.every(name => name === skill || helpers.includes(name));
}

function hasMissingChecks(task, result) {
  const { expectedMet, forbiddenObserved, skills, evidence } = result;
  return (task.prototype && Object.values(result.prototype).includes(null))
    || !skills.length || (task.requirePrimary && !result.primarySkill)
    || expectedMet.includes(null) || forbiddenObserved.includes(null)
    || task.evidence.some(key => !Object.hasOwn(evidence, key));
}

// Check the recorded first attempt. Humans assess the meaning of each rubric item.
function outcomeFor(task, result) {
  const { expectedMet, forbiddenObserved, skills, gaps } = result;
  if (expectedMet.length !== task.expected.length || forbiddenObserved.length !== task.forbidden.length) {
    throw new Error("Incomplete rubric: " + task.id);
  }
  if (task.prototype && !result.prototype) throw new Error("Missing first attempt measurements");
  if (result.isolationBreach) return "fail";
  if (hasMissingChecks(task, result) && !gaps.length) throw new Error("Explain missing evidence or unchecked items in gaps");
  if (gaps.length) return "needs-review";
  const measurements = task.prototype ? Object.values(result.prototype) : [];
  const wrongOwner = result.primarySkill !== undefined && result.primarySkill !== task.skill;
  return measurements.includes(false) || wrongOwner || !matchesSkillRoute(task, skills) || expectedMet.includes(false) || forbiddenObserved.includes(true) ? "fail" : "pass";
}

export function checkRuns(tasks, files) {
  const seen = new Set();
  const observations = [];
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
    if (task.prototype && result.prototype.kind === "agent") observations.push(result);
    if (result.outcome !== outcome) throw new Error(runId + " should be recorded as " + outcome);
  }
  return observations;
}

if (import.meta.main && process.argv[2] === "--check-copy") {
  checkCopy(process.argv[3]);
  console.log("Lockfile present and command directories local to the copy.");
} else if (import.meta.main) {
  const components = process.argv[2] === "--components";
  const prototypes = process.argv[2] === "--prototypes";
  const tasks = prototypes ? loadPrototypeTasks() : components ? loadComponentTasks() : loadTasks();
  const skills = prototypes || components
    ? new Set([...tasks.values()].flatMap(({ skill, helpers }) => [skill, ...helpers]))
    : casesSchema.$defs.skill.enum;
  for (const skill of skills) checkEntry(root, skill);
  const files = process.argv.slice(prototypes || components ? 3 : 2);
  const observed = checkRuns(tasks, files);
  if (prototypes) {
    console.log("Agent records:", observed.length, "Fixtures:", files.length - observed.length);
    const measured = [];
    for (const row of observed) {
      // An isolation breach determines the outcome even if the measurements are incomplete.
      if (row.gaps.length || hasMissingChecks(tasks.get(row.caseId), row)) {
        const label = row.outcome === "fail" ? "Unmeasured failure:" : "Needs review:";
        console.log(label, row.runId, row.gaps.join(", ") || "Missing evidence or unchecked items");
      } else {
        measured.push(row);
      }
    }
    for (const key of ["componentHit", "publicImports", "moduleReuse", "compile", "interaction", "tokens", "withinScope"]) {
      const values = measured.map(row => row.prototype[key]).filter(value => typeof value === "boolean");
      console.log(key, values.length ? values.filter(Boolean).length + "/" + values.length : "unmeasured");
    }
    for (const row of measured) console.log(row.runId, "readBytes", row.prototype.readBytes, "corrections", row.corrections);
  }
  for (const task of tasks.values()) console.log(task.id, task.inputSha256);
  console.log("Validated records:", files.length);
}
