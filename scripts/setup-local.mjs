import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pnpmCommand = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
const isWindows = process.platform === "win32";

function readEnvValue(name) {
  const envPath = path.join(rootDir, ".env");
  if (!fs.existsSync(envPath)) return "";

  const line = fs.readFileSync(envPath, "utf8")
    .split(/\r?\n/)
    .find((entry) => entry.trimStart().startsWith(`${name}=`));
  return line?.slice(line.indexOf("=") + 1).trim().replace(/^["']|["']$/g, "") ?? "";
}

function ensureLocalEnvironment() {
  const databaseUrl = process.env.DATABASE_URL || readEnvValue("DATABASE_URL");
  const sessionSecret = process.env.SESSION_SECRET || readEnvValue("SESSION_SECRET");
  const missing = [];

  if (!databaseUrl || databaseUrl.includes("USER:PASSWORD")) missing.push("DATABASE_URL");
  if (!sessionSecret || sessionSecret.includes("change-me")) missing.push("SESSION_SECRET");

  if (missing.length > 0) {
    console.error("\nLocal environment is incomplete.");
    console.error(`Missing or placeholder values: ${missing.join(", ")}`);
    console.error("Create a .env file in the project root before running setup:");
    console.error("  Copy-Item .env.example .env");
    console.error("  notepad .env");
    console.error("Set DATABASE_URL to the PostgreSQL database running on this computer.\n");
    process.exit(1);
  }
}

function run(command, args) {
  const executable = isWindows ? (process.env.ComSpec || "cmd.exe") : command;
  const commandArgs = isWindows
    ? ["/d", "/c", command, ...args]
    : args;
  const result = spawnSync(executable, commandArgs, {
    cwd: rootDir,
    stdio: "inherit",
    shell: false,
  });

  if (result.error) {
    console.error(`Failed to run ${command}: ${result.error.message}`);
    process.exit(1);
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

ensureLocalEnvironment();

console.log("Installing dependencies...");
run(pnpmCommand, ["install", "--frozen-lockfile"]);

console.log("Synchronizing the database schema...");
run(pnpmCommand, ["--filter", "@workspace/db", "run", "push"]);

console.log("Seeding the local database...");
run(pnpmCommand, ["--filter", "@workspace/scripts", "run", "seed"]);

console.log("Local setup complete.");