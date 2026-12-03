#!/usr/bin/env node
import path from "node:path";
import { readFile, writeFile } from "node:fs/promises";
import { installPackage, removePackage, showPackages } from "./packages.js";

const [command, ...args] = process.argv.slice(2);
const help = () => console.log(`
HPM — HTEN Package Manager v0.2.0
Usage:
  hpm init [project-name]
  hpm install github:OWNER/REPOSITORY
  hpm install https://github.com/OWNER/REPOSITORY.git
  hpm install file:../local-library
  hpm uninstall PACKAGE_NAME
  hpm list
  hpm help
Requires Node.js 20+ and Git. TypeScript is not required.
`);

async function init(name = path.basename(process.cwd())) {
  try { await readFile("hten.json", "utf8"); throw new Error("hten.json already exists."); }
  catch (e) { if (e.code !== "ENOENT") throw e; }
  await writeFile("hten.json", JSON.stringify({
    name, version: "1.0.0", description: "An HTEN application",
    main: "main.h10", dependencies: {}
  }, null, 2) + "\n");
  await writeFile("hten.lock.json", JSON.stringify({ lockfileVersion: 1, packages: {} }, null, 2) + "\n");
  try { await writeFile("main.h10", "# HTEN application entry point\n", { flag: "wx" }); }
  catch (e) { if (e.code !== "EEXIST") throw e; }
  console.log("Initialized HTEN project:", name);
}
async function main() {
  if (command === "init") return init(args[0]);
  if (command === "install") {
    if (!args[0]) throw new Error("Specify a package source.");
    return installPackage(args[0]);
  }
  if (command === "uninstall" || command === "remove") {
    if (!args[0]) throw new Error("Specify a package name.");
    return removePackage(args[0]);
  }
  if (command === "list" || command === "ls") return showPackages();
  if (!command || ["help", "--help", "-h"].includes(command)) return help();
  throw new Error(`Unknown command: ${command}. Run hpm help.`);
}
main().catch(e => { console.error("HPM error:", e.message); process.exitCode = 1; });
