const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadCommands } = require('../utils/commandLoader');

function mk() { return fs.mkdtempSync(path.join(os.tmpdir(), 'fang-cmd-')); }
function rm(dir) { fs.rmSync(dir, { recursive: true, force: true }); }

test('loads Zao config+run command format', () => {
  const dir = mk();
  fs.writeFileSync(path.join(dir, 'ping.js'), `module.exports.config={name:'ping',aliases:['p'],description:'pong',adminOnly:false}; module.exports.run=async function({api,event}){ api.sent = [event.threadID]; };`);
  const r = loadCommands(dir, { error() {} });
  assert.equal(r.errors.length, 0);
  const cmd = r.commands.get('ping');
  assert.ok(cmd);
  assert.equal(cmd.name, 'ping');
  assert.deepEqual(cmd.aliases, ['p']);
  assert.equal(typeof cmd.execute, 'function');
  rm(dir);
});

test('loads Zao config+onStart command format', () => {
  const dir = mk();
  fs.writeFileSync(path.join(dir, 'info.js'), `module.exports={config:{name:'info',aliases:['i'],description:'info'}, onStart: async function({api,event}){ api.ok=true; }};`);
  const r = loadCommands(dir, { error() {} });
  assert.equal(r.errors.length, 0);
  assert.ok(r.commands.get('info'));
  assert.equal(typeof r.commands.get('info').execute, 'function');
  rm(dir);
});

test('loads handler-style execute and preserves handleReply', () => {
  const dir = mk();
  fs.writeFileSync(path.join(dir, 'help.js'), `module.exports={name:'help',aliases:['h'],description:'help',execute: async function(handler,message,args){ handler.got={message,args}; }, handleReply: async function(){ return true; }};`);
  const r = loadCommands(dir, { error() {} });
  assert.equal(r.errors.length, 0);
  const cmd = r.commands.get('help');
  assert.equal(typeof cmd.execute, 'function');
  assert.equal(typeof cmd.handleReply, 'function');
  rm(dir);
});

test('normalizes category and usage metadata', () => {
  const dir = mk();
  fs.writeFileSync(path.join(dir, 'note.js'), `module.exports.config={name:'note',commandCategory:'أدوات',usages:'note text',cooldowns:2,hasPermssion:1}; module.exports.run=async()=>{};`);
  const r = loadCommands(dir, { error() {} });
  const cmd = r.commands.get('note');
  assert.equal(cmd.category, 'أدوات');
  assert.equal(cmd.usage, 'note text');
  assert.equal(cmd.cooldown, 2);
  assert.equal(cmd.adminOnly, true);
  rm(dir);
});