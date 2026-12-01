// Local checks without new dependencies. Run from any working directory.
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname, '..');
const full = process.argv.includes('--full');
function discoverTests(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).sort((a,b) => a.name.localeCompare(b.name)).flatMap(entry => {
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? discoverTests(file) : entry.isFile() && entry.name.endsWith('.test.mjs') ? [file] : [];
  });
}
const testFiles = discoverTests(path.join(root, 'tests'));
if (!testFiles.length) throw Error('No test files found');
console.log('Discovered ' + testFiles.length + ' test files.');
const checks = [
  ['All functional tests (Node 24)', null],
  ['TypeScript', 'npx --no-install tsc --noEmit'],
  ['ESLint', 'npm run lint'],
  ['Expo dependencies', 'npx --no-install expo install --check'],
];
if (full) {
  checks.push(['Expo Doctor', 'npx --yes expo-doctor']);
  checks.push(['iOS JS bundle', 'npx --no-install expo export --platform ios --output-dir dist/verify-ios']);
}
let failures = 0;
for (const [label, command] of checks) {
  console.log('\n=== ' + label + ' ===');
  const options = { cwd: root, stdio: 'inherit', env: { ...process.env, CI: '1' } };
  const result = command === null
    ? spawnSync(process.execPath, ['--test', ...testFiles], options)
    : spawnSync(command, { ...options, shell: true });
  if (result.error || result.status !== 0) {
    failures++;
    console.error('FAILED: ' + label + (result.error ? ': ' + result.error.message : ' (exit ' + result.status + ')'));
  }
}
console.log('\n' + (checks.length - failures) + '/' + checks.length + ' checks passed.');
process.exitCode = failures ? 1 : 0;
