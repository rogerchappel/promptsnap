import { execFileSync } from "node:child_process";

const packageName = process.argv[2] ?? "promptsnap";
if (!/^(?:@[a-z0-9._~-]+\/)?[a-z0-9._~-]+$/i.test(packageName)) {
  console.error(`Invalid npm package name: ${packageName}`);
  process.exit(2);
}

try {
  const version = execFileSync("npm", ["view", packageName, "version", "--json"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
  console.log(`${packageName} is available on the npm registry (latest version: ${version}).`);
  console.log(`Install with: npm install --save-dev ${packageName}`);
} catch (error) {
  const detail = `${error.stderr ?? ""}${error.stdout ?? ""}`;
  if (error.status === 1 && /\bE404\b/.test(detail)) {
    console.log(`${packageName} is not available on the npm registry.`);
    process.exit(1);
  }
  console.error(`Could not determine npm registry availability for ${packageName}.`);
  if (detail.trim()) console.error(detail.trim());
  process.exit(error.status || 2);
}
