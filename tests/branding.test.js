const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

test('core branding defaults use Fang', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.match(pkg.name, /fang/i);
  assert.match(pkg.description, /fang/i);

  const cfg = JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8'));
  assert.equal(cfg.botName, 'Fang');

  const configSrc = fs.readFileSync(path.join(root, 'utils', 'config.js'), 'utf8');
  assert.match(configSrc, /'Fang'/);
  assert.doesNotMatch(configSrc, /'VORTEX'/);
});