import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./validate-ci-workflow.mjs", import.meta.url));
const workflowPath = new URL("../.github/workflows/ci.yml", import.meta.url);
const run = () => spawnSync(process.execPath, [script], { encoding: "utf8" });
const original = readFileSync(workflowPath, "utf8");

const valid = run();
assert.equal(valid.status, 0, valid.stderr || valid.stdout);
try {
  writeFileSync(workflowPath, original.replace("node-version: [20, 22, 24]", "node-version: [22, 24]"));
  const missingMinimum = run();
  assert.notEqual(missingMinimum.status, 0, "validator must reject a matrix missing package engine minimum");
  assert.match(missingMinimum.stderr, /must include package Node\.js minimum/);

  writeFileSync(workflowPath, original.replace("run: npm run release:check", "run: npm test"));
  const missingReleaseCheck = run();
  assert.notEqual(missingReleaseCheck.status, 0, "validator must reject a matrix job missing release:check");
  assert.match(missingReleaseCheck.stderr, /must run npm run release:check/);
} finally {
  writeFileSync(workflowPath, original);
}
