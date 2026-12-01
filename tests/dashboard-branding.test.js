const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

test('dashboard branding uses Fang pearl-red theme', () => {
  const index = read('dashboard/public/index.html');
  const login = read('dashboard/public/login.html');
  const css = read('dashboard/public/css/style.css');
  const appJs = read('dashboard/public/js/app.js');
  const loginJs = read('dashboard/public/js/login.js');
  const server = read('dashboard/server.js');

  for (const [name, content] of Object.entries({ index, login, appJs, loginJs, server })) {
    assert.doesNotMatch(content, /VORTEX|vortex-bot|vortex\.sid/, name + ' should not contain Vortex branding');
    assert.match(content, /Fang|fang/, name + ' should contain Fang branding');
  }

  assert.match(css, /#fbfaf8|#f7f4f1|pearl|off-white/i);
  assert.match(css, /#d43b3b|#c62828|#b71c1c|red/i);
  assert.doesNotMatch(css, /#9d75ff|#58e0d0/);
});