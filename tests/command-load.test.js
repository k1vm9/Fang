const test = require('node:test');
const assert = require('node:assert/strict');
const { loadCommands } = require('../utils/commandLoader');

test('Fang command set loads expected Zao-ported commands', () => {
  const res = loadCommands(require('node:path').join(__dirname, '..', 'cmds'), console);
  const names = new Set(res.unique.map(c => c.name));
  const task5 = ['كرة8','note','out','ping','song','صراحة','uid','info','اعلام','صامت','صواب_خطأ'];
  for (const n of task5) assert.ok(names.has(n), 'missing ' + n);
  const task6 = ['engine','help','nm','lock','addlock','adminadd','groupimg','nicknames','restart','server','cp','cookie','akekage','قفل'];
  for (const n of task6) assert.ok(names.has(n), 'missing ' + n);
  assert.ok(!names.has('vortex'), 'vortex should be replaced');
  const bad = res.errors.filter(e => !e.file.endsWith('.test.js'));
  assert.deepEqual(bad, []);
});