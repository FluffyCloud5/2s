// Guards against hijacked npm packages (Kieran, 19 December 2026; docs/updates.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');

test('no package runs code when it is installed', () => {
    // Install scripts are how a hijacked package usually steals keys (the
    // Cloudflare login on the deploying computer above all).
    const npmrc = read('.npmrc').split('\n').map((line) => line.trim()).filter((line) => line && !line.startsWith('#'));
    assert.ok(npmrc.includes('ignore-scripts=true'), '.npmrc must keep ignore-scripts=true');
});

test('package.json has no pre- or post- hooks, which ignore-scripts would skip without a word', () => {
    // A hook skipped silently would drop a step, such as the tests before a deploy.
    const scripts = JSON.parse(read('package.json')).scripts;
    const hooks = Object.keys(scripts).filter((name) => /^(pre|post)/.test(name) && (scripts[name.replace(/^(pre|post)/, '')] !== undefined || ['install', 'prepare', 'publish', 'pack'].some((k) => name.endsWith(k))));
    assert.deepEqual(hooks, [], 'Put these steps into the command itself: ' + hooks.join(', '));
});

test('every package is pinned to one exact version', () => {
    // A range such as ^1.2.0 lets an install pick up a version nobody reviewed.
    const pkg = JSON.parse(read('package.json'));
    const loose = Object.entries({ ...pkg.dependencies, ...pkg.devDependencies }).filter(([, v]) => !/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(v));
    assert.deepEqual(loose, []);
});

test('Dependabot waits 7 days before an ordinary update, for every kind it watches', () => {
    const config = read('.github/dependabot.yml');
    const kinds = config.split(/\n  - package-ecosystem: /).slice(1);
    assert.ok(kinds.some((kind) => kind.startsWith('npm')), 'npm packages are watched');
    for (const kind of kinds) assert.match(kind, /\n    cooldown:\n      default-days: 7\n/, 'no 7-day wait for ' + kind.split('\n')[0]);
});

test('the tests check for packages with known security holes', () => {
    assert.match(read('.github/workflows/tests.yml'), /npm audit --audit-level=high/);
});
