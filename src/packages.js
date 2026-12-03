import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";
import { mkdtemp, mkdir, readFile, writeFile, rm, cp } from "node:fs/promises";

const PROJECT = "hten.json", LOCK = "hten.lock.json", MODULES = "hten_modules";
function safeName(name) {
  if (!name || name.startsWith("/") || name.includes("\\\\") ||
      name.split("/").some(x => !x || x === "." || x === ".."))
    throw new Error("Invalid package name in hpm.json: " + name);
}
async function json(file, fallback) {
  try { return JSON.parse(await readFile(file, "utf8")); }
  catch (e) { if (e.code === "ENOENT") return fallback; throw e; }
}
function git(args) {
  return new Promise((resolve, reject) => {
    const p = spawn("git", args, { stdio: "inherit", shell: false });
    p.on("error", reject);
    p.on("close", code => code === 0 ? resolve() : reject(new Error("git exited with code " + code)));
  });
}
function sourceInfo(spec) {
  if (spec.startsWith("github:")) {
    const repo = spec.slice(7).replace(/\.git$/, "");
    if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo))
      throw new Error("Use github:OWNER/REPOSITORY");
    return { url: `https://github.com/${repo}.git`, label: `github:${repo}` };
  }
  if (spec.startsWith("https://")) return { url: spec, label: spec };
  if (spec.startsWith("file:")) return { local: path.resolve(spec.slice(5)), label: spec };
  throw new Error("Use github:OWNER/REPOSITORY, an HTTPS Git URL, or file:../folder.");
}
export async function installPackage(spec) {
  const project = await json(PROJECT, null);
  if (!project) throw new Error('No hten.json. Run "hpm init" first.');
  const src = sourceInfo(spec);
  const temp = await mkdtemp(path.join(os.tmpdir(), "hpm-"));
  const folder = src.local || temp;
  try {
    if (src.local) await readFile(path.join(folder, "hpm.json"), "utf8");
    else await git(["clone", "--depth", "1", src.url, temp]);
    const meta = await json(path.join(folder, "hpm.json"), null);
    if (!meta || typeof meta.name !== "string" || typeof meta.version !== "string")
      throw new Error("Package repository needs root hpm.json with name and version.");
    safeName(meta.name);
    const dest = path.join(process.cwd(), MODULES, ...meta.name.split("/"));
    await mkdir(path.dirname(dest), { recursive: true });
    await rm(dest, { recursive: true, force: true });
    await cp(folder, dest, { recursive: true, filter: p =>
      !p.split(path.sep).includes(".git") && !p.split(path.sep).includes("node_modules") });
    project.dependencies ||= {};
    project.dependencies[meta.name] = meta.version;
    const lock = await json(LOCK, { lockfileVersion: 1, packages: {} });
    lock.packages ||= {};
    lock.packages[meta.name] = { version: meta.version, source: src.label, entry: meta.entry || null };
    await writeFile(PROJECT, JSON.stringify(project, null, 2) + "\n");
    await writeFile(LOCK, JSON.stringify(lock, null, 2) + "\n");
    console.log(`Installed ${meta.name}@${meta.version}`);
    console.log("Location:", path.relative(process.cwd(), dest));
  } finally { if (!src.local) await rm(temp, { recursive: true, force: true }); }
}
export async function removePackage(name) {
  safeName(name);
  const project = await json(PROJECT, null);
  if (!project) throw new Error('No hten.json. Run "hpm init" first.');
  const lock = await json(LOCK, { lockfileVersion: 1, packages: {} });
  await rm(path.join(process.cwd(), MODULES, ...name.split("/")), { recursive: true, force: true });
  delete project.dependencies?.[name];
  delete lock.packages?.[name];
  await writeFile(PROJECT, JSON.stringify(project, null, 2) + "\n");
  await writeFile(LOCK, JSON.stringify(lock, null, 2) + "\n");
  console.log("Removed", name);
}
export async function showPackages() {
  const lock = await json(LOCK, { packages: {} });
  const items = Object.entries(lock.packages || {});
  if (!items.length) return console.log("No HPM packages installed.");
  for (const [name, p] of items) console.log(`${name}@${p.version} <- ${p.source}`);
}
