import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { appendFile, copyFile, link, mkdir, open, readFile, rename, rm, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const store = path.join(homedir(), ".local/share/yami/previews");
// A running pre-migration service still serves its original archive until its next restart.
const legacyStore = path.join(homedir(), ".local/share/multica/yami-previews");
const port = 4818;
const origin = "http://127.0.0.1:" + port;
const label = "net.yami.prototype-preview";
const sha = bytes => createHash("sha256").update(bytes).digest("hex");

// A shared pointer can refer to a run in the generic store. Older publishers
// write only a UUID, and their artifacts remain in the original archive.
async function latest(dir) {
  let pointer;
  try {
    pointer = await open(path.join(dir, "latest"), "r");
    const body = await pointer.readFile("utf8");
    const shared = /^([a-f0-9-]{36})\nv3(?:\n([a-f0-9-]{36}|-))?$/.exec(body);
    if (shared) return { dir, run: shared[2] ?? shared[1], shared: true };
    const { dev, ino, mtimeNs } = await pointer.stat({ bigint: true });
    const ordered = /^([a-f0-9-]{36})\n(v2:)?([a-f0-9]{64}|-)$/.exec(body);
    const run = ordered?.[1] ?? body;
    const supersedes = ordered?.[2] ? ordered[3] : undefined;
    return { dir, run, mtimeNs, supersedes, key: sha(`${dev}:${ino}:${run}`) };
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  } finally {
    await pointer?.close();
  }
}

async function currentPointer(dir) {
  const current = await latest(dir);
  if (!current || current.shared || current.supersedes) return current;
  try {
    current.supersedes = await readFile(path.join(dir, ".shared-latest"), "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  return current;
}

// Freeze the old two-store decision once for pre-v2 IDs. A later legacy
// rename must not lose to a historical UUID with the same or a newer mtime.
async function preservePrevious(dir, archive) {
  const current = await currentPointer(dir);
  if (!current || current.shared || current.supersedes) return;
  const legacy = await latest(archive);
  const previous = legacy && !legacy.shared && current.mtimeNs >= legacy.mtimeNs ? legacy.key : "-";
  const staged = path.join(dir, "." + randomUUID());
  await writeFile(staged, previous, { flag: "wx", mode: 0o600 });
  try {
    // Concurrent upgrades can install only one complete, immutable record.
    await link(staged, path.join(dir, ".shared-latest"));
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  } finally {
    await rm(staged, { force: true });
  }
}

// The legacy directory can first appear during fallback. Keep serving the
// previous generic run until the final attempt to use the shared pointer.
async function commitFallback(pointer, archiveLatest) {
  const dir = path.dirname(pointer);
  const previous = await currentPointer(dir);
  const body = await readFile(pointer, "utf8");
  const candidate = pointer + ".candidate";
  const file = await open(candidate, "wx", 0o600);
  try {
    await file.writeFile(body + "\n" + (previous?.run ?? "-"));
    await rename(candidate, path.join(dir, "latest"));
    try {
      await rename(pointer, archiveLatest);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      // Remove the previous-run suffix only on our own inode. A newer
      // publisher may already have replaced the path or created the archive.
      await file.truncate(Buffer.byteLength(body));
      await rm(pointer);
    }
  } finally {
    await file.close();
    await rm(candidate, { force: true });
  }
}

// Both publishers replace the same file for mixed IDs. Never replay a
// successful rename: another publisher may already have replaced it.
export async function commitPointer(pointer, archive) {
  if (archive) {
    await preservePrevious(path.dirname(pointer), archive);
    await appendFile(pointer, "\nv3");
    const archiveLatest = path.join(archive, "latest");
    try {
      await rename(pointer, archiveLatest);
      return;
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      return commitFallback(pointer, archiveLatest);
    }
  }
  await rename(pointer, path.join(path.dirname(pointer), "latest"));
}

function published(current, legacy, dir) {
  if (legacy?.shared) return { dir, run: legacy.run };
  if (!current || current.shared) return legacy ?? current;
  if (!legacy) return current;
  // Compatibility for IDs last published with the two-pointer protocol.
  if (current.supersedes) return current.supersedes === legacy.key ? current : legacy;
  return legacy.mtimeNs > current.mtimeNs ? legacy : current;
}

// Read-only loopback service. Do not expose checkout paths, QA modules or directory listings.
export function previewServer(root, archive) {
  async function artifact(id, version, file) {
    let dir = path.join(root, id);
    let run = version;
    if (!run) {
      const [current, legacy] = await Promise.all([currentPointer(dir), archive && latest(path.join(archive, id))]);
      const selected = published(current, legacy, dir);
      if (!selected) throw new Error("Missing preview");
      dir = selected.dir;
      run = selected.run;
    }
    if (!/^[a-f0-9-]{36}$/.test(run)) throw new Error("Invalid preview version");
    try {
      return await readFile(path.join(dir, run, file));
    } catch (error) {
      if (error.code !== "ENOENT" || !version || !archive) throw error;
      return readFile(path.join(archive, id, run, file));
    }
  }

  return createServer(async (req, res) => {
    const reject = () => { res.writeHead(404); res.end(); };
    if (req.headers.host !== "127.0.0.1:" + req.socket.localPort || !["HEAD", "GET"].includes(req.method)) return reject();
    if (req.url === "/health") {
      res.setHeader("X-Yami-Preview-Store", "2");
      res.setHeader("X-Yami-Preview-Order", "3");
      return res.end(label);
    }
    const route = /^\/([A-Z]+-\d+)\/(?:([a-f0-9-]{36})\/)?(source\.zip)?$/.exec(req.url.split("?")[0]);
    if (!route) return reject();
    const [, id, version, zip] = route;
    try {
      const bytes = await artifact(id, version, zip || "index.html");
      res.writeHead(200, {
        "Content-Type": zip ? "application/zip" : "text/html; charset=utf-8",
        "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
        "Content-Length": bytes.length,
      });
      res.end(bytes);
    } catch { reject(); }
  });
}

async function activeStore() {
  const response = await fetch(origin + "/health", { signal: AbortSignal.timeout(900), redirect: "manual" }).catch(() => null);
  if (!response) return false;
  if (await response.text() !== label) throw new Error("Port 4818 is in use by another service");
  const root = response.headers.get("X-Yami-Preview-Store") === "2" ? store : legacyStore;
  return { root, shared: root === store && response.headers.get("X-Yami-Preview-Order") === "3" };
}

async function ensureServer() {
  const active = await activeStore();
  if (active) return active;
  if (process.platform !== "darwin") throw new Error("Run pnpm serve:prototypes in a separate terminal first");
  await mkdir(store, { recursive: true, mode: 0o700 });
  const file = path.join(store, "local-preview.mjs");
  await copyFile(new URL(import.meta.url), file);
  execFileSync("launchctl", ["submit", "-l", label, "--", process.execPath, file]);
  for (let i = 0; i < 40; i++) {
    await delay(125);
    const ready = await activeStore();
    if (ready) return ready;
  }
  throw new Error("Local preview service did not start");
}

export async function publishLocal(dir, report) {
  const { id, run, outputs } = report;
  if (report.status !== "passed" || !/^[A-Z]+-\d+$/.test(id) || !/^[a-f0-9-]{36}$/.test(run))
    throw new Error("Missing local QA");
  const { root, shared } = await ensureServer();
  const target = path.join(root, id, run);
  await mkdir(target, { recursive: true, mode: 0o700 });
  const url = origin + "/" + id + "/" + run + "/";
  for (const [name, route] of [[id + ".html", ""], [id + "-source.zip", "source.zip"]]) {
    const bytes = await readFile(path.join(dir, name));
    if (sha(bytes) !== outputs[name]) throw new Error("Changed before preview: " + name);
    await writeFile(path.join(target, route || "index.html"), bytes, { mode: 0o600 });
    const result = await fetch(url + route, { redirect: "error", signal: AbortSignal.timeout(5000) });
    if (!result.ok || sha(Buffer.from(await result.arrayBuffer())) !== outputs[name]) throw new Error("Local preview mismatch");
  }
  const pointer = path.join(root, id, "." + randomUUID());
  await writeFile(pointer, run, { mode: 0o600, flag: "wx" });
  try {
    await commitPointer(pointer, shared ? path.join(legacyStore, id) : undefined);
  } catch (error) {
    await rm(pointer, { force: true });
    throw error;
  }
  return url;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  previewServer(store, legacyStore).listen(port, "127.0.0.1", () => console.log(origin));
}
