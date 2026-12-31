import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const workflow = await (await import('node:fs/promises')).readFile(join(root, '.github/workflows/ci.yml'), 'utf8');
const start = workflow.indexOf('      - name: Verify npm lockfile');
const end = workflow.indexOf('      - name: Install dependencies', start);
const block = workflow.slice(start, end);
const match = block.match(/        run: \\|\n((?:          .*\n)+)/);
assert.ok(match, 'CI must keep the named npm lockfile guard as an executable shell block');
const guard = match[1].split('\n').filter(Boolean).map(line => line.slice(10)).join('\n');
const fixture = mkdtempSync(join(tmpdir(), 'lockfile-guard-'));
try {
  const run = () => spawnSync('bash', ['-e', '-c', guard], { cwd: fixture, encoding: 'utf8' });
  for (const label of ['missing', 'empty']) {
    if (label === 'empty') writeFileSync(join(fixture, 'package-lock.json'), '');
    const result = run();
    assert.notEqual(result.status, 0, `${label} lockfile must fail`);
    assert.match(result.stdout + result.stderr, /::error::package-lock\.json is missing or empty; npm ci requires a nonempty lockfile\./);
    if (label === 'empty') rmSync(join(fixture, 'package-lock.json'));
  }
  writeFileSync(join(fixture, 'package-lock.json'), '{"lockfileVersion":3}\n');
  const valid = run();
  assert.equal(valid.status, 0, valid.stderr || valid.stdout);
} finally {
  rmSync(fixture, { recursive: true, force: true });
}
console.log('Lockfile guard passes for valid input and emits the expected diagnostic for missing and empty input.');
