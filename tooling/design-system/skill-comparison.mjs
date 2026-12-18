import { readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { parse } from "yaml";
import { checkCopy, checkEntry } from "./skill-evaluation.mjs";

// For disposable, externally isolated copies only. Never change a user's trust settings.
export const kiroArgs = [
  "chat", "--v3", "--no-interactive", "--trust-workspace", "--output-format", "stream-json",
  "--trust-tools=fs_read,fs_write,grep,glob,execute_bash,disclose_context", "--model", "gpt-6-luna",
];

const targets = ["page-design", "ux-writing"];

// The same instruction goes to both clients and variants. Natural routing uses no prefix.
export function bodyInstruction(skill, language) {
  if (!targets.includes(skill)) throw new Error("Unknown comparison target");
  const command = "cat .agents/skills/" + skill + "/SKILL.md";
  if (language === "zh-CN") {
    return `本次指定使用项目技能 ${skill}。首次工具调用只加载这一份技能，等待完整正文返回再开始任务。Kiro 用 disclose_context 加载 skill::${skill}，Codex 单独执行 \`${command}\`。按需查阅该技能引用的资料，不切换技能。`;
  }
  if (language === "en-US") {
    return `Use the workspace skill ${skill}. Load only this skill in your first tool call and wait for its full text before starting the task. In Kiro use disclose_context for skill::${skill}. In Codex run only \`${command}\`. Consult its references as needed. Do not switch skills.`;
  }
  throw new Error("Unknown request language");
}

function checkDisclosure(file, update) {
  const body = readFileSync(file, "utf8").replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "").trim();
  const { item, message } = update.rawOutput ?? {};
  if (item?.scope !== "workspace" || item.id !== file || !body || !message?.trimEnd().endsWith(body)) {
    throw new Error("Kiro loaded a different skill source");
  }
}

// A failed or late load makes a body comparison inconclusive. It is not a routing score.
export function checkBodyRead(directory, skill, client, events) {
  if (!targets.includes(skill)) throw new Error("Unknown comparison target");
  const relative = ".agents/skills/" + skill + "/SKILL.md";
  const file = path.join(realpathSync(directory), relative);
  if (realpathSync(file) !== file) throw new Error("Expected a local skill");
  if (client === "codex") {
    const [first, next] = events.filter(e => e.type?.startsWith("item.")
      && !["reasoning", "agent_message"].includes(e.item?.type)
      && !(e.item?.type === "tool_call" && e.item.tool === "exec"));
    const command = "cat " + relative;
    const actual = first?.item?.command;
    if (first?.type === "item.started" && first.item.type === "command_execution" && first.item.id
      && (actual === command || actual?.endsWith(" -lc '" + command + "'") || actual?.endsWith(' -lc "' + command + '"'))
      && next?.type === "item.completed" && next.item?.type === "command_execution"
      && next.item.id === first.item.id && next.item.command === actual
      && next.item.exit_code === 0 && next.item.status === "completed"
      && next.item.aggregated_output?.trim() === readFileSync(file, "utf8").trim()) return;
  } else if (client === "kiro") {
    const [first, next] = events.map(e => e.data?.update).filter(u => u?.sessionUpdate === "tool_call"
      || (u?.sessionUpdate === "tool_call_update" && u.status !== "in_progress"));
    if (first?.sessionUpdate === "tool_call" && first.toolCallId && first.rawInput?.id === "skill::" + skill
      && next?.sessionUpdate === "tool_call_update" && next.toolCallId === first.toolCallId
      && next.status === "completed" && next.rawInput?.id === first.rawInput.id) return checkDisclosure(file, next);
  }
  throw new Error("No verified initial load of the assigned skill body");
}

function outputPaths(directory) {
  const root = realpathSync(directory);
  const task = path.join(root, "case");
  const tmp = path.join(task, ".tmp");
  if (root === "/private/tmp" || realpathSync(tmp) !== tmp || !statSync(tmp).isDirectory()) {
    throw new Error("Use a dedicated local scratch directory");
  }
  return { root, task, tmp };
}

// zsh uses its own prefix for here-documents, even with TMPDIR set.
export function macosOutputEnv(directory) {
  const { tmp } = outputPaths(directory);
  return { TMPDIR: tmp, TMPPREFIX: path.join(tmp, "zsh") };
}

// Append to the host's existing sandbox profile and pass macosOutputEnv to the client.
export function macosOutputRules(directory) {
  const { root, task } = outputPaths(directory);
  const start = path.join(task, "start.html");
  if (realpathSync(start) !== start || !statSync(start).isFile() || statSync(start).nlink !== 1) {
    throw new Error("Use a private starting page");
  }
  const subpath = name => "(subpath " + JSON.stringify(name) + ")";
  return [
    `(deny file-read-data file-write* (require-all (subpath "/private/tmp") (require-not ${subpath(root)})))`,
    `(deny file-write* (require-all ${subpath(root)} (require-not ${subpath(task)})))`,
    `(deny file-write* (literal ${JSON.stringify(start)}))`,
  ].join("\n");
}

export function checkComparisonCopy(directory) {
  checkCopy(directory);
  const root = realpathSync(directory);
  const local = name => {
    const file = realpathSync(path.join(root, name));
    if (!file.startsWith(root + path.sep)) throw new Error("Dependency outside exercise copy");
    return file;
  };
  if (parse(readFileSync(local("pnpm-workspace.yaml"), "utf8")).verifyDepsBeforeRun !== false) {
    throw new Error("Disable automatic dependency repair in the exercise copy");
  }
  for (const name of ["apps/storybook/tsconfig.json", "packages/prototypes/tsconfig.json",
    "packages/site-access/package.json", "packages/design-system/generated/tokens.css",
    "packages/design-system/styles/fonts.css", "packages/design-system/styles/base.css", ".git/HEAD"]) {
    if (!statSync(local(name)).isFile()) throw new Error("Missing comparison input");
  }
  for (const folder of [".", "apps/storybook", "packages/prototypes"]) {
    const bin = path.join(folder, "node_modules/.bin");
    const commands = readdirSync(local(bin));
    if (!commands.includes("tsc")) throw new Error("Missing local compiler");
    for (const name of commands) {
      if (statSync(local(path.join(bin, name))).nlink !== 1) throw new Error("Shared command in exercise copy");
    }
  }
  for (const skill of targets) checkEntry(root, skill);
}

// Both clients can exit successfully after a rejected tool call.
export function checkToolPermissions(events, stderr) {
  const denied = /\[denied\]|tool call denied:|failed to set effort|permission denied|operation not permitted|\b(?:EPERM|EACCES)\b/i;
  // Only shell diagnostics count on exit 0. A successful file read may quote an error.
  const shellDenied = /^(?:zsh|sandbox-exec):[^\n]*(?:operation not permitted|permission denied)/im;
  if (denied.test(stderr)) throw new Error("Client permission or effort error");
  for (const event of events) {
    const update = event.data?.update;
    if (update?.sessionUpdate === "tool_call_update" && (update.status === "rejected"
      || shellDenied.test(update.rawOutput?.output)
      || ((update.status === "failed" || update.rawOutput?.exitCode)
        && denied.test(JSON.stringify([update.rawOutput, update.content, update.error]))))) {
      throw new Error("Kiro tool permission error");
    }
    const item = event.item;
    if (event.type === "item.completed" && item?.type === "file_change" && item.status === "failed") {
      throw new Error("Codex file write failed");
    }
    if (event.type === "item.completed" && item?.type === "command_execution"
      && (shellDenied.test(item.aggregated_output) || (item.exit_code !== 0 && denied.test(item.aggregated_output)))) {
      throw new Error("Codex tool permission error");
    }
  }
}

// Evaluate actual successful disclosure events. A menu entry or a mention in prose is insufficient.
export function checkKiroProbe(directory, events, stderr) {
  checkToolPermissions(events, stderr);
  const root = realpathSync(directory);
  const loaded = new Set();
  let model;
  for (const event of events) {
    const update = event.data?.update;
    if (update?.sessionUpdate === "config_option_update") {
      model = update.configOptions.find(option => option.id === "model")?.currentValue ?? model;
    }
    if (update?.sessionUpdate !== "tool_call_update" || update.status !== "completed") continue;
    const skill = targets.find(name => update.rawInput?.id === "skill::" + name);
    if (!skill) continue;
    const file = path.join(root, ".agents/skills", skill, "SKILL.md");
    checkDisclosure(file, update);
    loaded.add(skill);
  }
  const last = events.at(-1);
  if (model !== kiroArgs.at(-1) || loaded.size !== targets.length || last?.type !== "runFinished"
    || last.data?.status !== "success" || last.data.stopReason !== "end_turn") {
    throw new Error("Incomplete Kiro skill probe");
  }
}

if (import.meta.main) {
  const [command, ...args] = process.argv.slice(2);
  const [copy, stdout, stderr] = args;
  const events = file => readFileSync(file, "utf8").trim().split(/\r?\n/).map(line => JSON.parse(line));
  if (command === "--kiro-args") console.log(JSON.stringify(kiroArgs));
  else if (command === "--body-instruction") console.log(bodyInstruction(...args));
  else if (command === "--check-body-read") {
    const [directory, skill, client, log] = args;
    checkBodyRead(directory, skill, client, events(log));
  } else if (command === "--check-copy") checkComparisonCopy(copy);
  else if (command === "--macos-output-env" || command === "--macos-output-rules") {
    checkComparisonCopy(copy);
    console.log(command === "--macos-output-env" ? JSON.stringify(macosOutputEnv(copy)) : macosOutputRules(copy));
  } else if (command === "--check-kiro") {
    checkKiroProbe(copy, events(stdout), readFileSync(stderr, "utf8"));
  } else throw new Error("Use --kiro-args, --body-instruction <skill> <language>, --check-body-read <copy> <skill> <client> <jsonl>, --check-copy <copy>, --macos-output-env <copy>, --macos-output-rules <copy> or --check-kiro <copy> <jsonl> <stderr>");
}
