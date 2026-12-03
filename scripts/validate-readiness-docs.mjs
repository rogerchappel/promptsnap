import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
const security = readFileSync(new URL("../SECURITY.md", import.meta.url), "utf8");
const prd = readFileSync(new URL("../docs/PRD.md", import.meta.url), "utf8");

const registryCheck = readme.indexOf("node scripts/check-registry-availability.mjs");
const unavailableSource = readme.indexOf("If the check reports that the package is not available");
const sourceInstall = readme.indexOf("npm ci", unavailableSource);
const sourceBuild = readme.indexOf("npm run build", sourceInstall);
const cliCheck = readme.indexOf("node dist/cli.js --help", sourceBuild);
const registryInstall = readme.indexOf("npm install --save-dev promptsnap");
const availableRegistry = readme.indexOf("If the check reports an available version");

assert(registryCheck >= 0, "README must document the reproducible registry availability check");
assert(unavailableSource > registryCheck, "README must direct unavailable packages to source installation");
assert(sourceInstall > unavailableSource, "README must lead source users through a clean install");
assert(sourceBuild > sourceInstall, "README must build after installing source dependencies");
assert(cliCheck > sourceBuild, "README must verify the built CLI");
assert(availableRegistry > cliCheck, "README must reserve registry install guidance for available packages");
assert(registryInstall > availableRegistry, "README registry install must appear after its availability qualifier");

const quickstart = readme.match(/## Quickstart\s+([\s\S]*?)\n## /);
assert(quickstart, "README must contain a Quickstart section");
assert.match(quickstart[1], /source checkout[\s\S]*node dist\/cli\.js init/, "Quickstart must explain and use the built source CLI");
assert.doesNotMatch(quickstart[1], /\bnpx\s+promptsnap\b/, "Quickstart must not require the unpublished npm package");
const quickstartCommands = quickstart[1].match(/^node dist\/cli\.js .+$/gm) ?? [];
assert.deepEqual(quickstartCommands, [
  "node dist/cli.js init",
  "node dist/cli.js update prompts",
  "node dist/cli.js check --format markdown",
  "node dist/cli.js diff --format markdown",
], "Quickstart must list the supported source-checkout commands");

assert.doesNotMatch(
  security,
  /private vulnerability reporting/i,
  "SECURITY.md must not claim disabled GitHub private vulnerability reporting",
);
assert.match(security, /miscanalysis@gmail\.com/, "SECURITY.md must name an available private reporting route");
assert.match(security, /Do not include[\s\S]*public GitHub[\s\S]*issue/i, "SECURITY.md must discourage public sensitive disclosure");

const expectedPrdCommands = [
  "promptsnap init",
  "promptsnap update ./skills ./prompts",
  "promptsnap check ./skills ./prompts",
  "promptsnap diff ./skills ./prompts --format markdown",
];
const commandBlock = prd.match(/## CLI\/API Sketch\s+```bash\n([\s\S]*?)\n```/);
assert(commandBlock, "docs/PRD.md must contain a bash CLI/API Sketch");
const documentedCommands = commandBlock[1].split("\n").map((line) => line.trim()).filter(Boolean);
assert.deepEqual(documentedCommands, expectedPrdCommands, "PRD CLI sketch must match the supported executable workflow");

const fixture = mkdtempSync(join(tmpdir(), "promptsnap-prd-"));
const cli = join(dirname(fileURLToPath(import.meta.url)), "../dist/cli.js");
try {
  execFileSync("npm", ["run", "build"], { cwd: dirname(dirname(fileURLToPath(import.meta.url))), stdio: "pipe" });
  mkdirSync(join(fixture, "skills"));
  for (const command of documentedCommands) {
    const args = command.split(/\s+/).slice(1);
    execFileSync(process.execPath, [cli, ...args], { cwd: fixture, stdio: "pipe" });
  }
  const quickstartFixture = mkdtempSync(join(tmpdir(), "promptsnap-quickstart-"));
  try {
    mkdirSync(join(quickstartFixture, "prompts"));
    for (const command of quickstartCommands) {
      const args = command.split(/\s+/).slice(2);
      execFileSync(process.execPath, [cli, ...args], { cwd: quickstartFixture, stdio: "pipe" });
    }
  } finally {
    rmSync(quickstartFixture, { recursive: true, force: true });
  }
} finally {
  rmSync(fixture, { recursive: true, force: true });
}

console.log("Pre-release, security, and executable README/PRD guidance are ready.");
