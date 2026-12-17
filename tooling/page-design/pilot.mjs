// Run pack in the trusted tools checkout. All other commands run in the isolated task checkout.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";

const [step, arg, destination] = process.argv.slice(2);
const sha = data => createHash("sha256").update(data).digest("hex");
const read = file => readFileSync(file, "utf8");
const json = file => JSON.parse(read(file));
const commit = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const library = "tooling/page-design/library";
const sources = json(path.join(import.meta.dirname, "library/sources.json"));
const pinnedReferences = Object.fromEntries(Object.entries(sources).flatMap(([name, source]) =>
  Object.entries(source.sha256).map(([file, hash]) => [`${library}/${name}/${file}`, hash])));
const helper = "tooling/page-design/visible.mjs";
const guides = [".agents/skills/page-design/SKILL.md", "packages/design-guidance/README.md",
  "packages/design-guidance/review.md", "packages/design-guidance/cases.md",
  "packages/design-guidance/principles/visual-standards.md", "packages/design-guidance/principles/page-decisions.md",
  "packages/design-guidance/preferences.json", "packages/design-guidance/templates.json", "packages/design-guidance/agent-tools.md",
  "tooling/page-design/lookup.py", "tooling/page-design/preference.py", "tooling/page-design/check-flow.mjs",
  helper, library + "/sources.json", ...Object.keys(pinnedReferences)];
const qaHelper = "packages/prototypes/design/page-design-visible.mjs";
const hashes = (dir, files) => Object.fromEntries(files.map(file => [file, sha(readFileSync(path.join(dir, file)))]));
const check = (condition, message) => { if (!condition) throw new Error(message); };
function save(file, data) {
  mkdirSync(path.dirname(file), { recursive: true });
  if (existsSync(file)) check(readFileSync(file).equals(Buffer.from(data)), "Refusing to overwrite " + file);
  else writeFileSync(file, data, { flag: "wx" });
}

if (step === "pack") {
  const seed = json(arg);
  check(sha(readFileSync(arg)) === read(path.join(path.dirname(arg), "report.sha256")), "Changed v4 seed");
  check(seed.status === "passed" && seed.schema === 4 && seed.commit === commit &&
    seed.tools["tooling/prototypes/preview.mjs"] && seed.tools["tooling/prototypes/shopping-review.mjs"] &&
    isDeepStrictEqual(seed.tools, hashes(".", Object.keys(seed.tools))), "Use a current verified v4 report");
  check(isDeepStrictEqual(pinnedReferences, hashes(".", Object.keys(pinnedReferences))), "Design library differs from sources.json");
  const files = [...guides, "tooling/page-design/delivery.md", "tooling/page-design/review.md", "tooling/page-design/pilot.mjs"];
  const manifest = JSON.stringify({ commit, files: hashes(".", files), tools: seed.tools }, null, 2);
  const release = path.resolve(destination, sha(manifest));
  for (const file of files) save(path.join(release, file), readFileSync(file));
  save(path.join(release, "manifest.json"), manifest);
  console.log(release);
} else {
  check(["load", "sketch", "review", "finish"].includes(step) && /^[A-Z]+-\d+$/.test(arg), "Expected load|sketch|review|finish ISSUE-ID");
  const release = path.resolve(import.meta.dirname, "../..");
  const manifest = read(path.join(release, "manifest.json"));
  const { files, tools, commit: pinned } = JSON.parse(manifest);
  check(sha(manifest) === path.basename(release) && isDeepStrictEqual(files, hashes(release, Object.keys(files))), "Release changed");
  check(commit === pinned, "Task commit differs from release");
  const preview = realpathSync(path.join(homedir(), ".local/share/multica/mcp/yami-design-system/preview.mjs"));
  check(isDeepStrictEqual(tools, hashes(path.resolve(preview, "../../.."), Object.keys(tools))), "v4 tools changed");
  const dir = path.resolve("dist/page-design", arg);
  const record = (name, obj) => save(path.join(dir, name + ".json"), JSON.stringify(obj, null, 2));
  if (step === "load") {
    for (const file of guides) save(file, readFileSync(path.join(release, file)));
    save(qaHelper, readFileSync(path.join(release, helper)));
  }
  check(sha(readFileSync(qaHelper)) === files[helper], "Task visibility helper changed");
  const local = hashes(".", guides);
  check(guides.every(file => local[file] === files[file]), "Task guide changed");
  const receipt = { id: arg, root: process.cwd(), release, commit, files, preview, tools: sha(JSON.stringify(tools)) };
  if (step === "load") {
    record("load", receipt);
    console.log(JSON.stringify(receipt), read(path.join(release, "tooling/page-design/delivery.md")));
  } else {
    check(isDeepStrictEqual(json(path.join(dir, "load.json")), receipt), "Different task or release");
    const png = name => {
      const bytes = readFileSync(path.join(dir, name));
      check(bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a", "Expected PNG " + name);
      return bytes.readUInt32BE(16) + "x" + bytes.readUInt32BE(20);
    };
    const sketches = hashes(dir, ["a.png", "b.png", "decision.md"]);
    check(png("a.png") === png("b.png") && sketches["a.png"] !== sketches["b.png"] &&
      read(path.join(dir, "decision.md")).trim(), "Need two different same-size sketches and a decision");
    if (step === "sketch") record("sketch", sketches);
    else {
      check(isDeepStrictEqual(sketches, json(path.join(dir, "sketch.json"))), "Sketch record changed");
      const qa = path.resolve("dist/preview", arg);
      const report = json(path.join(qa, "report.json"));
      check(report.id === arg && report.commit === commit && report.schema === 4 && report.status === "passed" &&
        isDeepStrictEqual(report.tools, tools), "Wrong task, version or v4 report");
      execFileSync(process.execPath, [preview, report.story, arg, "--verify"], { stdio: "inherit" });
      const first = path.join(dir, "first-pass");
      if (step === "review" && !existsSync(path.join(first, "report.json"))) {
        for (const file of [...Object.keys(report.outputs), "report.sha256", "report.json"])
          save(path.join(first, file), readFileSync(path.join(qa, file)));
      }
      const initial = json(path.join(first, "report.json"));
      check(sha(readFileSync(path.join(first, "report.json"))) === read(path.join(first, "report.sha256")) &&
        initial.id === arg && isDeepStrictEqual(initial.outputs, hashes(first, Object.keys(initial.outputs))), "First pass changed");
      if (step === "review") console.log(read(path.join(release, "tooling/page-design/review.md")), read(guides[2]));
      else {
        if (report.interaction) check(report.inputs[qaHelper] === files[helper], "Add the visibility checks to the prototype QA and rebuild");
        const variants = new Set(report.targets.map(t => new URLSearchParams(t.query).get("variant")));
        const states = [];
        for (const variant of variants) {
          check(variant && !/[\\/]/.test(variant), "Missing or invalid variant");
          const a = variant + "-action.png", b = variant + "-recovery.png";
          const size = png(a);
          check(["1366x768", "1024x768"].includes(size) && size === png(b), "Capture the same short desktop viewport in both states");
          check(!readFileSync(path.join(dir, a)).equals(readFileSync(path.join(dir, b))), "Repeated action and recovery screenshot");
          states.push(a, b);
        }
        check(read(path.join(dir, "self-review.md")).trim(), "Missing self-review");
        record("finish-" + report.run, { ...receipt, first: initial.run, run: report.run, sketches,
          evidence: hashes(dir, [...states, "self-review.md"]), report: sha(readFileSync(path.join(qa, "report.json"))) });
        console.log("Recorded", report.run, dir);
      }
    }
  }
}
