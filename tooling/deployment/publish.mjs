import { execFileSync } from "node:child_process";
import { parse } from "yaml";
import { affected, sites } from "./changes.mjs";

const { GITHUB_EVENT_NAME, GITHUB_REPOSITORY, GITHUB_SHA, PR_NUMBER, SITE } = process.env;
const preview = GITHUB_EVENT_NAME === "workflow_dispatch";
const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 }).trim();
const api = (route) => JSON.parse(execFileSync("gh", ["api", `repos/${GITHUB_REPOSITORY}/${route}`], { encoding: "utf8" }));

function previewCommit() {
  if (!/^[1-9]\d*$/.test(PR_NUMBER) || !(SITE === "changed" || Object.hasOwn(sites, SITE))) {
    throw new Error("Select a valid PR number and site.");
  }
  const pr = api(`pulls/${PR_NUMBER}`);
  if (pr.state !== "open" || pr.base.ref !== "main" || pr.head.repo?.full_name !== GITHUB_REPOSITORY) {
    throw new Error("Only open, same-repository PRs targeting main can be previewed.");
  }
  const runs = api(`actions/workflows/ci.yml/runs?event=pull_request&head_sha=${pr.head.sha}&per_page=1`);
  const run = runs.workflow_runs[0];
  if (run?.head_sha !== pr.head.sha || run.conclusion !== "success") {
    throw new Error("The latest PR commit must pass CI before preview.");
  }
  return pr.head.sha;
}

// Compare with the last successful release, even after a failed or skipped build.
function deployedCommit(site) {
  const environment = encodeURIComponent(`Production – ${site}`);
  const records = api(`deployments?environment=${environment}&per_page=30`);
  for (const record of records) {
    if (record.creator?.login !== "vercel[bot]") continue;
    const [latest] = api(`deployments/${record.id}/statuses?per_page=1`);
    if (latest?.state === "success") return record.sha;
  }
  return null;
}

const target = preview ? previewCommit() : GITHUB_SHA;
const locks = new Map();
function lock(ref) {
  if (!locks.has(ref)) locks.set(ref, parse(git("show", `${ref}:pnpm-lock.yaml`)));
  return locks.get(ref);
}

const updates = [];
for (const site of Object.keys(sites)) {
  if (preview && SITE !== "changed" && SITE !== site) continue;
  const branch = `${preview ? "preview" : "production"}/${site}`;
  const base = preview ? git("merge-base", GITHUB_SHA, target) : deployedCommit(site);
  if (base) {
    const files = git("diff", "--no-renames", "--name-only", "-z", base, target).split("\0");
    if (!affected(site, files, lock(base), lock(target))) {
      console.log(`Skip ${site}: no affected inputs since ${base}.`);
      continue;
    }
  }
  console.log(`Request ${branch} at ${target}.`);
  updates.push(`${target}:refs/heads/${branch}`);
}

if (!preview && git("ls-remote", "origin", "refs/heads/main").split("\t")[0] !== target) {
  console.log("A newer main commit superseded this CI run.");
} else if (updates.length) {
  // Only the fixed preview slots can move between unrelated PR histories.
  git("push", "--atomic", ...(preview ? ["--force-with-lease"] : []), "origin", ...updates);
}
