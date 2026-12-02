import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./validate-ci-workflow.mjs", import.meta.url));
const workflowPath = fileURLToPath(new URL("../.github/workflows/ci.yml", import.meta.url));
const packagePath = fileURLToPath(new URL("../package.json", import.meta.url));
const originalWorkflow = readFileSync(workflowPath);
const originalPackage = readFileSync(packagePath);
const fixtureRoot = mkdtempSync(join(tmpdir(), "promptsnap-ci-workflow-"));
const workflowFixture = join(fixtureRoot, "ci.yml");
const packageFixture = join(fixtureRoot, "package.json");

writeFileSync(workflowFixture, originalWorkflow);
writeFileSync(packageFixture, originalPackage);
const run = () => spawnSync(process.execPath, [script], {
  encoding: "utf8",
  env: { ...process.env, PROMPTSNAP_CI_WORKFLOW: workflowFixture, PROMPTSNAP_PACKAGE_JSON: packageFixture },
});
const assertCheckoutUnchanged = () => {
  assert.deepEqual(readFileSync(workflowPath), originalWorkflow, "tracked CI workflow must remain byte-identical");
  assert.deepEqual(readFileSync(packagePath), originalPackage, "tracked package metadata must remain byte-identical");
};

try {
  const valid = run();
  assert.equal(valid.status, 0, valid.stderr || valid.stdout);
  assertCheckoutUnchanged();

  writeFileSync(workflowFixture, originalWorkflow.toString().replace("node-version: [20, 22, 24]", "node-version: [22, 24]"));
  const missingMinimum = run();
  assert.notEqual(missingMinimum.status, 0, "validator must reject a matrix missing package engine minimum");
  assert.match(missingMinimum.stderr, /must include package Node\.js minimum/);
  assertCheckoutUnchanged();

  writeFileSync(workflowFixture, originalWorkflow.toString().replace("run: npm run release:check", "run: npm test"));
  const missingReleaseCheck = run();
  assert.notEqual(missingReleaseCheck.status, 0, "validator must reject a matrix job missing release:check");
  assert.match(missingReleaseCheck.stderr, /must run npm run release:check/);
  assertCheckoutUnchanged();
} finally {
  rmSync(fixtureRoot, { recursive: true, force: true });
  assertCheckoutUnchanged();
}
