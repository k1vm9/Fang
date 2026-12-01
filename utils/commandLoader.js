const fs = require('node:fs');
const path = require('node:path');

function asArray(v) { return Array.isArray(v) ? v : []; }
function str(v, d = '') { return typeof v === 'string' ? v : d; }
function num(v, d) { const n = Number(v); return Number.isFinite(n) ? n : d; }
function bool(v, d = false) { return typeof v === 'boolean' ? v : d; }

function normalizeCommand(mod, file, logger) {
  const config = mod && typeof mod.config === 'object' && mod.config ? mod.config : {};
  const name = str(mod.name, str(config.name, str(config.commandName, ''))).trim().toLowerCase();
  const aliases = [...asArray(mod.aliases), ...asArray(config.aliases)].map(x => String(x).toLowerCase());
  const description = str(mod.description, str(config.description, str(config.shortDescription, '')));
  const category = str(mod.category, str(config.category, str(config.commandCategory, '')));
  const usage = str(mod.usage, str(config.usages, str(config.usage, str(config.guide?.en, ''))));
  const cooldown = num(mod.cooldown, num(config.cooldowns, num(config.cooldown, undefined)));
  const adminOnly = bool(mod.adminOnly, bool(config.adminOnly, Number(config.hasPermssion ?? config.permission ?? 0) > 0));
  const enabled = mod.enabled !== false && config.enabled !== false;

  let execute = null;
  let handleReply = typeof mod.handleReply === 'function' ? mod.handleReply : null;
  let handleEvent = typeof mod.handleEvent === 'function' ? mod.handleEvent : (typeof mod.onEvent === 'function' ? mod.onEvent : null);
  let onEvent = typeof mod.onEvent === 'function' ? mod.onEvent : (typeof mod.handleEvent === 'function' ? mod.handleEvent : null);
  let onChat = typeof mod.onChat === 'function' ? mod.onChat : null;

  function wrapHandleReply(fn) {
    if (typeof fn !== 'function') return null;
    return async (api, event, hr) => {
      const handler = event.__handler || createBasicHandler(api, event);
      if (fn.length >= 3) return fn(handler, event, hr || event.__replyHandler);
      if (fn.length <= 1) return fn({ api, event, handleReply: hr || event.__replyHandler, message: event, args: event.args || [], ...(event.__zaoContext || {}) });
      // length === 2: ambiguous (api,event) vs (handler,event). Provide a handler that also delegates to api.
      const compat = api && typeof api === 'object' ? Object.assign(Object.create(api), handler) : handler;
      return fn(compat, event, hr);
    };
  }
  handleReply = wrapHandleReply(handleReply);
  handleEvent = wrapHandleReply(handleEvent);
  onEvent = wrapHandleReply(onEvent);
  onChat = wrapHandleReply(onChat);

  if (typeof mod.execute === 'function') {
    const orig = mod.execute;
    if (orig.length >= 3) {
      execute = async (api, event) => orig(event.__handler || createBasicHandler(api, event), event, event.args || []);
    } else {
      execute = orig;
    }
  } else if (typeof mod.run === 'function') {
    const run = mod.run;
    execute = async (api, event) => run({ api, event, args: event.args || [], message: event, ...(event.__zaoContext || {}) });
  } else if (typeof mod.onStart === 'function') {
    const onStart = mod.onStart;
    execute = async (api, event) => onStart({ api, event, args: event.args || [], message: event, ...(event.__zaoContext || {}) });
  }

  return { name, aliases, description, category, usage, cooldown, adminOnly, enabled, execute, handleReply, handleEvent, onEvent, onChat, file, _raw: mod };
}

function createBasicHandler(api, event) {
  const send = (msg, tid, mid, cb) => {
    const threadID = tid || event.threadID;
    const messageID = mid || event.messageID;
    if (typeof api?.sendMessage === 'function') return api.sendMessage(msg, threadID, messageID, cb);
    return Promise.resolve(null);
  };
  return {
    api,
    sendMessage: send,
    send: send,
    sendCompatMessage: send,
    settings: event.config || {},
    commands: event.__commandsMap || new Map(),
    replyHandlers: event.__replyHandlers || [],
    prefix: event.config?.prefix || '*',
    bot: { api },
    getEngineState: event.runtime?.getEngineState?.bind(event.runtime),
    startEngine: event.runtime?.startEngine?.bind(event.runtime),
    stopEngine: event.runtime?.stopEngine?.bind(event.runtime),
    _formatStatusDelay: event.runtime?._formatStatusDelay?.bind(event.runtime),
    _humanDelayFormat: event.runtime?._humanDelayFormat?.bind(event.runtime),
  };
}

function loadCommands(dir, logger = console) {
  const safeDir = path.resolve(dir);
  const commands = new Map();
  const errors = [];
  fs.mkdirSync(safeDir, { recursive: true });
  for (const entry of fs.readdirSync(safeDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.js') || entry.name.endsWith('.test.js') || entry.name.startsWith('.')) continue;
    const file = path.resolve(safeDir, entry.name);
    if (path.dirname(file) !== safeDir) { errors.push({ file: entry.name, error: 'Invalid path' }); continue; }
    try {
      const resolved = require.resolve(file);
      delete require.cache[resolved];
      const mod = require(file);
      const cmd = normalizeCommand(mod, entry.name, logger);
      if (!cmd.name || !/^[\p{L}\p{N}_-]{1,32}$/u.test(cmd.name) || typeof cmd.execute !== 'function') {
        throw new Error('Invalid command schema');
      }
      const names = [cmd.name, ...cmd.aliases].map(x => String(x).toLowerCase());
      if (new Set(names).size !== names.length || names.some(n => commands.has(n))) throw new Error('Duplicate command name or alias');
      const normalized = { ...cmd, name: cmd.name.toLowerCase(), aliases: cmd.aliases.map(x => String(x).toLowerCase()) };
      for (const n of names) commands.set(n, normalized);
    } catch (err) {
      errors.push({ file: entry.name, error: err.message });
      logger.error?.('COMMAND_LOAD_FAILED', { file: entry.name, error: err.message });
    }
  }
  return { commands, errors, unique: [...new Set(commands.values())] };
}

module.exports = { loadCommands, normalizeCommand, createBasicHandler };