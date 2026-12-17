import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

function vercel(cwd, args) {
  return execFileSync("vercel", args, {
    cwd, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], timeout: 180000,
  }).trim();
}

// Resolve the live Canvas project in the selected team. The checkout may
// still have an older .vercel/repo.json from before a project transfer.
export async function deployPreview(html, run = vercel, request = fetch) {
  const cwd = await mkdtemp(path.join(tmpdir(), "yami-deploy-"));
  const api = async route => JSON.parse(await run(cwd, ["api", route, "--scope", "divikw"]));
  try {
    const project = await api("/v9/projects/yds-prototype?slug=divikw");
    const { accountId: teamId, id: projectId } = project;
    if (!/^team_[a-zA-Z0-9]+$/.test(teamId) || !/^prj_[a-zA-Z0-9]+$/.test(projectId) ||
        project.name !== "yds-prototype" || project.rootDirectory !== "apps/canvas" ||
        !["all", "all_except_custom_domains", "preview"].includes(project.ssoProtection?.deploymentType)) {
      throw new Error("Expected the protected divikw/yds-prototype Canvas project");
    }
    const team = await api("/v2/teams/" + teamId);
    if (team.id !== teamId || team.slug !== "divikw") throw new Error("Expected the divikw team");
    if (!["pro", "enterprise"].includes(team.billing?.plan)) {
      throw new Error("YAMI previews require a company team plan with commercial use");
    }
    await mkdir(path.join(cwd, ".vercel/output/static"), { recursive: true });
    await writeFile(path.join(cwd, ".vercel/project.json"), JSON.stringify({ orgId: teamId, projectId }));
    await writeFile(path.join(cwd, ".vercel/output/config.json"), JSON.stringify({ version: 3 }));
    await writeFile(path.join(cwd, ".vercel/output/static/index.html"), html);
    const url = await run(cwd, ["deploy", "--prebuilt", "--target", "preview", "--project", projectId, "--scope", "divikw"]);
    if (!/^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(url)) throw new Error("Unexpected deployment URL");
    const host = new URL(url).hostname;
    const deployment = await api("/v13/deployments/" + host + "?teamId=" + teamId);
    if (deployment.url !== host || deployment.projectId !== projectId || deployment.readyState !== "READY" ||
        ![null, "preview"].includes(deployment.target)) throw new Error("Preview verification failed");
    const response = await request(url, { method: "HEAD", redirect: "manual", signal: AbortSignal.timeout(15000) });
    if (![401, 403].includes(response.status)) throw new Error("Could not confirm anonymous access is denied");
    return url;
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
}
