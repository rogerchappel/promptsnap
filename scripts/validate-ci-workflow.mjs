import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const packageJson = JSON.parse(readFileSync(process.env.PROMPTSNAP_PACKAGE_JSON ?? new URL("../package.json", import.meta.url), "utf8"));
const workflow = readFileSync(process.env.PROMPTSNAP_CI_WORKFLOW ?? new URL("../.github/workflows/ci.yml", import.meta.url), "utf8");
const minimum = Number(packageJson.engines?.node?.match(/>=\s*(\d+)/)?.[1]);
assert.ok(Number.isInteger(minimum), "package.json must declare a numeric Node.js minimum");

const matrix = workflow.match(/^\s+node-version:\s*\[([^\]]+)\]\s*$/m);
assert.ok(matrix, "CI must declare a Node.js version matrix");
const versions = matrix[1].split(",").map((value) => Number(value.trim()));
assert.ok(versions.length > 0 && versions.every(Number.isInteger), "CI matrix entries must be integer Node.js majors");
assert.ok(versions.includes(minimum), `CI matrix must include package Node.js minimum ${minimum}`);
assert.ok(versions.every((version) => version >= minimum), `CI matrix versions must not be below package Node.js minimum ${minimum}`);

const jobs = workflow.split(/^  [\w-]+:\s*$/m).slice(1);
const nodeJobs = jobs.filter((job) => /matrix\.node-version/.test(job));
assert.ok(nodeJobs.length > 0, "CI must have a matrix-driven Node.js job");
for (const [index, job] of nodeJobs.entries()) {
  assert.match(job, /run:\s*npm ci\s*(?:\n|$)/, `Node.js matrix job ${index + 1} must run npm ci`);
  assert.match(job, /run:\s*npm run release:check\s*(?:\n|$)/, `Node.js matrix job ${index + 1} must run npm run release:check`);
}
