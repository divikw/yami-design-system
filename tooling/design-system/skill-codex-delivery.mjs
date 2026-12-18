import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, realpathSync, statSync } from "node:fs";
import path from "node:path";
import process from "node:process";

const script = "tooling/design-system/skill-codex-delivery.mjs";
const copy = "`cp case/start.html case/solution.html && cat case/solution.html`";
const instructions = new Map([
  ["en-US", `After the required skill read, run this separate nonempty command before reading any other reference: ${copy}. Make the requested change in the copy, then verify it. Do not finish with just a plan or a copy. If a command was empty, continue with the intended action.`],
  ["zh-CN", `指定技能加载后，先单独执行非空命令 ${copy}，再查阅其他资料。在副本中完成实际修改并验证，不要停在计划或未改动的副本。遇到空命令请继续执行原定操作。`],
]);

function localFile(root, name) {
  const file = path.join(root, name);
  assert.equal(realpathSync(file), file);
  const stat = statSync(file);
  assert.ok(stat.isFile() && stat.nlink === 1 && stat.size > 0);
  return file;
}

// Only for a fresh, externally isolated copy with read-only tooling. Pin the
// session flag returned by Codex hooks/list, never grant trust to other hooks.
function options(directory, language) {
  const root = realpathSync(directory);
  const instruction = instructions.get(language);
  assert.ok(instruction);
  for (const name of [script, "tooling/design-system/preview.mjs"]) {
    const original = readFileSync(path.join(import.meta.dirname, path.basename(name)));
    assert.ok(readFileSync(localFile(root, name)).equals(original), "Unexpected verification script: " + name);
  }
  localFile(root, "case/start.html");
  assert.equal(lstatSync(path.join(root, "case/solution.html"), { throwIfNoEntry: false }), undefined,
    "Expected a fresh comparison copy");
  const command = `node ${script} --stop`;
  const hash = "sha256:a37f711731fc3d75f11991b1baf242c19a4928908a9cb19a45efb85be59f5b37";
  const config = `hooks={Stop=[{hooks=[{type="command",command="${command}",timeout=10}]}],state={"/<session-flags>/config.toml:stop:0:0"={trusted_hash="${hash}"}}}`;
  return { instruction, args: ["--strict-config", "-c", config] };
}

// This is a chance to finish within the same turn. The controller separately
// checks the command log and replays the browser against the final bytes.
function stop(event) {
  if (event.hook_event_name !== "Stop" || event.stop_hook_active) return {};
  const root = realpathSync(".");
  try {
    const page = readFileSync(localFile(root, "case/solution.html"));
    const original = readFileSync(localFile(root, "case/start.html"));
    localFile(root, "case/.tmp/preview.png");
    const hash = createHash("sha256").update(page).digest("hex");
    if (page.toString().trim() && !page.equals(original) && event.last_assistant_message?.includes(hash)) return {};
  } catch (error) {
    if (error.code !== "ENOENT" && error.code !== "ERR_ASSERTION") throw error;
  }
  return {
    decision: "block",
    reason: "The handoff is incomplete. Continue the original task from the current files. Finish case/solution.html, run the requested checks and the separate preview command, then report its final PREVIEW hash. If blocked, report the exact blocker.",
  };
}

const [mode, directory, language] = process.argv.slice(2);
if (mode === "--options") console.log(JSON.stringify(options(directory, language)));
else if (mode === "--stop") console.log(JSON.stringify(stop(JSON.parse(readFileSync(0, "utf8")))));
else throw new Error("Expected --options <copy> <language> or --stop");
