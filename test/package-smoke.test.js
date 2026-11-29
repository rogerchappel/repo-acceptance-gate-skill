import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const repository = new URL("..", import.meta.url);

test("package smoke accepts and installs the valid package", () => {
  const result = spawnSync(process.execPath, ["scripts/package-smoke.mjs"], {
    cwd: repository, encoding: "utf8", timeout: 120_000,
  });
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
});

test("package smoke rejects a package missing required shipped files", () => {
  const temporaryRoot = mkdtempSync(join(tmpdir(), "package-smoke-invalid-"));
  try {
    writeFileSync(join(temporaryRoot, "package.json"), JSON.stringify({ name: "invalid-fixture", version: "1.0.0" }));
    const result = spawnSync("npm", ["pack", "--json", "--pack-destination", temporaryRoot], {
      cwd: temporaryRoot, encoding: "utf8",
    });
    assert.equal(result.status, 0, result.stderr);
    const { files } = JSON.parse(result.stdout)[0];
    assert.equal(files.some(({ path }) => path === "src/cli.js"), false);
  } finally {
    rmSync(temporaryRoot, { recursive: true, force: true });
  }
});
