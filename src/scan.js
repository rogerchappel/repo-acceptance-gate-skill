import { readFile, readdir, lstat } from "node:fs/promises";
import path from "node:path";
import { mergePolicy } from "./policy.js";

const defaultDetectedDocs = ["README.md", "SKILL.md", "LICENSE", "SECURITY.md", "CHANGELOG.md", "docs/PRD.md", "docs/TASKS.md", "docs/ORCHESTRATION.md", "docs/RELEASE_CANDIDATE.md", "docs/PR_EVIDENCE.md"];

export async function scanRepo(root, policyInput = {}) {
  const absolute = path.resolve(root);
  const policy = mergePolicy(policyInput);
  const packageJson = await readJson(path.join(absolute, "package.json"));
  return {
    root: absolute,
    package: packageJson,
    scripts: packageJson?.scripts || {},
    manifests: {
      python: {
        pyprojectToml: await isRegularFile(path.join(absolute, "pyproject.toml")),
        requirementsTxt: await isRegularFile(path.join(absolute, "requirements.txt"))
      },
      rust: { cargoToml: await isRegularFile(path.join(absolute, "Cargo.toml")) }
    },
    docs: await detectFiles(absolute, unique([...defaultDetectedDocs, ...policy.requiredDocs, ...policy.recommendedDocs])),
    fixtureDirs: await detectFixtureDirs(absolute, unique(policy.fixtureDirs)),
    validationScripts: await listScripts(path.join(absolute, "scripts"))
  };
}

function unique(values) {
  return [...new Set(values)];
}

async function readJson(file) {
  let contents;
  try {
    contents = await readFile(file, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw new Error(`Cannot read package.json: ${error.message}`);
  }

  try {
    return JSON.parse(contents);
  } catch (error) {
    throw new Error(`Cannot parse package.json: ${error.message}`);
  }
}

async function detectFiles(root, files) {
  const result = {};
  for (const file of files) result[file] = await isNonEmptyFile(path.join(root, file));
  return result;
}

async function detectFixtureDirs(root, dirs) {
  const result = {};
  for (const dir of dirs) result[dir] = await fixtureDirState(path.join(root, dir));
  return result;
}

async function listScripts(dir) {
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    return entries.filter((entry) => entry.isFile() && entry.name.endsWith(".sh")).map((entry) => entry.name);
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw new Error(`Cannot read validation scripts directory: ${error.message}`);
  }
}

async function fixtureDirState(dir) {
  let metadata;
  try {
    metadata = await lstat(dir);
  } catch (error) {
    if (error.code === "ENOENT") return "missing";
    return "invalid";
  }
  if (!metadata.isDirectory()) return "invalid";
  return await containsRegularFile(dir, new Set()) ? "present" : "empty";
}

async function containsRegularFile(dir, visited) {
  let metadata;
  try {
    metadata = await lstat(dir);
  } catch {
    return false;
  }
  const identity = `${metadata.dev}:${metadata.ino}`;
  if (visited.has(identity)) return false;
  visited.add(identity);

  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return false;
  }
  for (const entry of entries) {
    if (entry.isFile()) return true;
    if (entry.isDirectory() && await containsRegularFile(path.join(dir, entry.name), visited)) return true;
  }
  return false;
}

async function isNonEmptyFile(file) {
  try {
    const metadata = await lstat(file);
    return metadata.isFile() && metadata.size > 0;
  } catch {
    return false;
  }
}

async function isRegularFile(file) {
  try {
    return (await lstat(file)).isFile();
  } catch {
    return false;
  }
}
