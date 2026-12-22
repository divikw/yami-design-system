// One-time bridge for the existing UXD v4 installation. Legacy v1/v3 flows keep their own pins.
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { read, sha } from "./skills.mjs";
import { workflowRules } from "./component-hooks.mjs";
import { stamp } from "./runtime.mjs";

const config = 'node "$HOME/.local/share/multica/yami-pipeline/v4/release.mjs"';
const folder = 'YD="$(' + config + ' desktop)"';
const ref = 'REF="$(' + config + ' ref)"';
const dynamicGuide = '使用 node "$PIPE/release.mjs" ref 返回的提交号，核对 git rev-parse HEAD。';

export function guideFor(text, commit, legacy = false) {
  const fixed = "使用固定提交 " + commit + "。";
  assert(text.includes(dynamicGuide) || text.includes(fixed), "交付说明中的提交号不一致");
  return legacy ? text.replace(dynamicGuide, fixed) : text.replace(fixed, dynamicGuide);
}

export function renderWorkflow(steps, designer, repo) {
  const next = structuredClone(steps);
  const step = next.find(s => s.status_key === "in_progress");
  const command = "multica repo checkout " + repo.url + " --ref ";
  const lookup = ref + ' && ' + command + '"$REF"';
  if (!step.instructions.includes(lookup)) {
    assert(step.instructions.includes(command + repo.ref), "工作流中的 Git ref 已变动");
    step.instructions = step.instructions.replace(command + repo.ref, lookup);
  }
  if (!designer.includes(folder)) {
    assert(/YD="\$HOME\/\.local\/share\/multica\/yami-desktop\/v\d+-[a-f0-9]+"/.test(designer));
    designer = designer.replace(/YD="\$HOME\/\.local\/share\/multica\/yami-desktop\/v\d+-[a-f0-9]+"/, folder);
  }
  return { steps: next, designer: workflowRules(next,designer) };
}

export function bridge(dir, source) {
  const files = {};
  const edit = (name, changes) => {
    const file = path.resolve(dir, name);
    let text = fs.readFileSync(file, "utf8");
    for (const [needle, replacement] of changes) {
      if (text.includes(replacement)) continue;
      const at = text.indexOf(needle);
      assert(at >= 0 && text.indexOf(needle, at + needle.length) === -1, "本机版本无法自动适配 " + name);
      text = text.replace(needle, () => replacement);
    }
    if (file.endsWith(".mjs")) execFileSync(process.execPath, ["--input-type=module", "--check"], { input: text });
    files[name] = text;
  };
  const tool = "yami-desktop/" + source.desktop;
  edit("core.mjs", [
    ["export function lock(i,ctx,create=false){", "import {versions,pin,checkReport} from './release.mjs'\nexport function lock(i,ctx,create=false){"],
    [" return digest(file)\n}", " pin(file+'.release.json',versions())\n return digest(file)\n}"],
    ["assert(report.commit==='" + source.ref + "'&&report.status", "checkReport(report)\n assert(report.status"],
    ["record:{...data.record,serial:ctx.serial", "record:{...data.record,designId:versions().designId,serial:ctx.serial"]
  ]);
  edit("submit.mjs", [
    ["const [id,story,ratings]=", "import {desktop,versions} from './release.mjs'\nconst [id,story,ratings]="],
    ["path.resolve(root,'../../" + tool + "/run')", "path.join(desktop(),'run')"],
    ["const event={id,run:r.run,", "const event={id,release:versions().designId,run:r.run,"]
  ]);
  edit("controller.mjs", [
    ["process.chdir(root)", "import {versions,checkLive} from './release.mjs'\nprocess.chdir(root)"],
    ["function verify(event,plan,dir,hist,transfer){", "function verify(event,plan,dir,hist,transfer){\n assert.equal(event.release,versions().designId,'提交后设计版本发生变化')"],
    ["   checkOwner()\n   sync(i,", "   checkOwner();checkLive()\n   sync(i,"],
    ["if(process.argv.includes('--check')){checkOwner();process.exit(0)}", "if(process.argv.includes('--check')){checkOwner();checkLive();process.exit(0)}"]
  ]);
  edit("qa/replay.mjs", [["const home=path.resolve(import.meta.dirname,'../../../" + tool + "')",
    "import {desktop} from '../release.mjs'\nconst home=desktop()"]]);
  edit("verify-view.mjs", [["const tools=path.join(process.env.HOME,'.local/share/multica/" + tool + "')",
    "import {desktop} from './release.mjs'\nconst tools=desktop()"]]);
  edit("../reviewer/review.mjs", [
    ["import {fileURLToPath} from 'node:url'", "import {desktop as desktopRoot} from '../v4/release.mjs'"],
    ["const yd=fileURLToPath(new URL('../../" + tool + "/',import.meta.url))", "const yd=desktopRoot()"]
  ]);
  edit("REVIEW.md", [['YD="$HOME/.local/share/multica/' + tool + '"', folder]]);
  files["REVIEW.md"] = guideFor(files["REVIEW.md"], source.ref);
  // The synthetic acceptance fixture starts from a historic report. Keep that report intact.
  if (fs.existsSync(path.join(dir, "tests/pipeline.test.mjs"))) {
    edit("tests/pipeline.test.mjs", [
      [" r.id=i.identifier;", " r.commit=read(root+'/config/release.json').design.ref\n r.id=i.identifier;"],
      [" const plan=assess(i,ctx,r,form,[])", " assert.throws(()=>assess(i,ctx,{...r,commit:'stale'},form,[]),/原型提交/)\n const plan=assess(i,ctx,r,form,[])"]
    ]);
  }
  return files;
}

export function install(dir, source, backup) {
  const files = bridge(dir, source);
  files["release.mjs"] = fs.readFileSync(new URL("./runtime.mjs", import.meta.url), "utf8");
  const changed = [];
  for (const [name, target] of Object.entries(files)) {
    const file = path.resolve(dir, name);
    if (fs.existsSync(file) && fs.readFileSync(file, "utf8") === target) continue;
    const copy = path.resolve(backup, "v4", name);
    fs.mkdirSync(path.dirname(copy), { recursive: true });
    if (fs.existsSync(file)) fs.copyFileSync(file, copy, fs.constants.COPYFILE_EXCL);
    changed.push(name);
  }
  for (const name of changed) {
    const file = path.resolve(dir, name);
    fs.writeFileSync(file + ".new", files[name], { mode: 0o600, flag: "wx" });
    fs.renameSync(file + ".new", file);
  }
  return changed;
}

export function installation(dir, design, guide, hooks = {}) {
  const base = path.resolve(dir, "../../yami-desktop", design.desktop);
  fs.accessSync(path.join(base, "run"), fs.constants.X_OK);
  const hashFiles = (home, files) => stamp(files.map(file => [file,
    sha(file === "REVIEW.md" && guide ? guide : hooks[file] ?? fs.readFileSync(path.resolve(home, file)))]));
  const module = path.join(dir, "release.mjs");
  assert.equal(sha(fs.readFileSync(module)), sha(fs.readFileSync(new URL("./runtime.mjs", import.meta.url))), "需要升级本机版本桥接");
  const extra = "component-policy.mjs";
  const enabled = Object.hasOwn(hooks,extra) ? hooks[extra] !== null : fs.existsSync(path.join(dir,extra));
  const policy = read(path.join(dir, "config/project.json"));
  assert(policy.workspace_id && policy.workflow_id);
  return {
    ...(enabled ? {policy: sha(hooks[extra] ?? fs.readFileSync(path.join(dir,extra)))} : {}),
    desktop: hashFiles(base, ["run", "package.json", "pnpm-lock.yaml", "tooling/prototypes/preview.mjs"]),
    controller: hashFiles(dir, ["release.mjs", "core.mjs", "submit.mjs", "inspect.mjs", "controller.mjs", "freeze.mjs",
      "dispatch.mjs", "recheck.mjs", "automation.mjs", "qa/replay.mjs", "output.mjs", "visual.mjs", "REVIEW.md",
      "../reviewer/review.mjs", "../reviewer/compare.mjs", "../reviewer/desktop.mjs", "../reviewer/dispatch.mjs", ...(enabled ? [extra] : [])]),
    rubric: hashFiles(dir, ["rubric.md", "config/verification.txt", "../reviewer/desktop.txt", "../reviewer/desktop.md",
      "../v1/gates.mjs", "../v1/score.mjs", "../v3/decision.mjs"])
  };
}
