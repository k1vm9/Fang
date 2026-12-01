'use strict';

function parseTime(input) {
  const s = String(input || '').trim().toLowerCase();
  const m = s.match(/^(\d+)\s*(s|sec|secs|second|seconds|ث|ثانية|ثواني|m|min|mins|minute|minutes|د|دقيقة|دقائق|h|hr|hrs|hour|hours|س|ساعة|ساعات)?$/i);
  if (!m) return null;
  const n = Number(m[1]);
  if (!Number.isFinite(n) || n <= 0) return null;
  const u = m[2] || 's';
  if (['s','sec','secs','second','seconds','ث','ثانية','ثواني'].includes(u)) return n * 1000;
  if (['m','min','mins','minute','minutes','د','دقيقة','دقائق'].includes(u)) return n * 60000;
  if (['h','hr','hrs','hour','hours','س','ساعة','ساعات'].includes(u)) return n * 3600000;
  return null;
}

const MIN_INTERVAL_MS = 5 * 1000;
const MAX_INTERVAL_MS = 24 * 60 * 60 * 1000;
const DEFAULT_RANDOM_MIN_MS = 20 * 1000;
const DEFAULT_RANDOM_MAX_MS = 9 * 60 * 1000;
const ENGINE_COMMAND_NAMES = new Set(['engine','محرك','auto']);

function isOnWord(token) { return ['on','start','تفعيل','تشغيل','enable'].includes(token); }
function isOffWord(token) { return ['off','stop','تعطيل','ايقاف','إيقاف','disable'].includes(token); }

function directEngineRawText(message) {
  if (message && typeof message.engineRawArgs === 'string') return message.engineRawArgs;
  const body = String(message?.body || '');
  const match = body.match(/^(\S+)(?:\s+([\s\S]*))?$/);
  if (!match) return null;
  const name = match[1].replace(/^[^\p{L}\p{N}]+/u, '').toLowerCase();
  if (!ENGINE_COMMAND_NAMES.has(name)) return null;
  return match[2] || '';
}

function normalizeFlagText(text) { return String(text || '').trim().replace(/^t(?=\s)/i, '-t'); }

function parseTokenFlags(tokens) {
  const flags = { t: null, m: null, f: null };
  let current = null;
  for (const tok of tokens) {
    if (tok === '-t' || tok === '-m' || tok === '-f') { current = tok.slice(1); continue; }
    if (current) flags[current] = flags[current] ? flags[current] + ' ' + tok : tok;
  }
  return flags;
}
function parseRawFlags(text) {
  const flags = { t: null, m: null, f: null };
  const parts = String(text || '').split(/(?:^|\s)-(t|m|f)(?=\s|$)\s*/i);
  for (let i = 1; i < parts.length; i += 2) {
    const flag = String(parts[i] || '').toLowerCase();
    if (flag === 't' || flag === 'm' || flag === 'f') flags[flag] = String(parts[i + 1] ?? '');
  }
  return flags;
}
function parseDurationToken(tok) { return parseTime(tok); }

function parseEngineArgs(args, rawText = null, prefixOverride) {
  const raw = rawText !== null && rawText !== undefined ? String(rawText).trim() : '';
  const joined = raw || (Array.isArray(args) ? args.join(' ').trim() : '');
  if (!joined) return { action: 'status' };
  const lower = joined.toLowerCase();
  if (isOffWord(lower)) return { action: 'off' };
  if (isOnWord(lower)) return { action: 'on', config: null };

  let restText = joined;
  let tokens = Array.isArray(args) ? args.slice() : [];
  const firstToken = (restText.split(/\s+/)[0] || '').toLowerCase();
  if (isOnWord(firstToken)) {
    restText = restText.slice(firstToken.length).replace(/^\s+/, '');
    if (tokens.length && String(tokens[0] || '').toLowerCase() === firstToken) tokens = tokens.slice(1);
  } else if (isOffWord(firstToken)) {
    return { action: 'off' };
  }

  const flags = raw ? parseRawFlags(normalizeFlagText(restText)) : parseTokenFlags(tokens);
  let mode = 'fixed', fixedMs = null, minMs = null, maxMs = null;
  if (flags.t) {
    const tval = flags.t.trim();
    const parts = tval.split(/\s+/);
    if (parts[0].toLowerCase() === 'r' || parts[0].toLowerCase() === 'random') {
      mode = 'random';
      if (parts.length === 1) { minMs = DEFAULT_RANDOM_MIN_MS; maxMs = DEFAULT_RANDOM_MAX_MS; }
      else {
        const range = parts.slice(1).join('');
        if (range.includes('-')) {
          const [a, b] = range.split('-');
          const ma = parseDurationToken(a), mb = parseDurationToken(b);
          if (!ma || !mb) return { action: 'on', error: 'Invalid duration in range. Use like 60s-3m.' };
          if (ma > mb) return { action: 'on', error: 'Range min must be <= max.' };
          minMs = ma; maxMs = mb;
        } else {
          const ma = parseDurationToken(range);
          if (!ma) return { action: 'on', error: 'Invalid duration.' };
          minMs = ma; maxMs = ma;
        }
      }
      if (minMs < MIN_INTERVAL_MS || maxMs < minMs || maxMs > MAX_INTERVAL_MS) {
        return { action: 'on', error: 'Random range must be between 5s and 24h, with min <= max.' };
      }
    } else {
      const ms = parseDurationToken(parts.join(''));
      if (!ms) return { action: 'on', error: 'Invalid duration. Use like 60s, 1m, 2h.' };
      if (ms < MIN_INTERVAL_MS) return { action: 'on', error: 'Duration must be at least 5s.' };
      if (ms > MAX_INTERVAL_MS) return { action: 'on', error: 'Duration must be at most 24h.' };
      fixedMs = ms; mode = 'fixed';
    }
  }

  const message = flags.m === null ? null : flags.m.replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, '');
  const finale = flags.f === null ? null : flags.f.replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, '');
  const prefix = (typeof prefixOverride === 'string' && prefixOverride) || '*';
  if (!message) return { action: 'on', error: `Missing -m (engine message). Example: ${prefix}engine on -t r -m hi!` };
  if (!flags.t) return { action: 'on', error: `Missing -t (time). Example: ${prefix}engine on -t 60s -m hi!` };
  return { action: 'on', config: { mode, fixedMs, minMs, maxMs, finale: finale || null }, message };
}

module.exports = {
  name: 'engine',
  aliases: ['محرك', 'auto'],
  description: 'محرك الإرسال التلقائي (موحّد)',
  usage: 'engine on -t 60s -m hi! -f bye | engine off',
  cooldown: 5,
  adminOnly: true,
  parseEngineArgs,
  directEngineRawText,
  MIN_INTERVAL_MS,
  MAX_INTERVAL_MS,

  async execute(api, event) {
    const handler = event.__handler || { settings: event.config, sendMessage: (m,t,id)=>api.sendMessage(m,t,id), getEngineState: event.runtime?.getEngineState?.bind(event.runtime), startEngine: event.runtime?.startEngine?.bind(event.runtime), stopEngine: event.runtime?.stopEngine?.bind(event.runtime), _formatStatusDelay: event.runtime?._formatStatusDelay?.bind(event.runtime), _humanDelayFormat: event.runtime?._humanDelayFormat?.bind(event.runtime) };
    const parsed = parseEngineArgs(event.args, directEngineRawText(event), handler.settings?.prefix || '*');

    if (parsed.action === 'status' || (!parsed.action && (!event.args || event.args.length === 0))) {
      const state = handler.getEngineState?.(event.threadID) || { enabled: false };
      const status = state?.enabled ? '✅ مفعّل' : '❌ معطّل';
      const phase = state?.paused ? '⏸ متوقف مؤقتاً' : '▶️ يرسل';
      const msg = state?.message || 'غير محدد';
      const interval = !state?.enabled ? 'غير محدد' : (handler._formatStatusDelay ? handler._formatStatusDelay(state) : '—');
      const finale = state?.finale || '😂 (افتراضي)';
      const p = handler.settings?.prefix || '*';
      return handler.sendMessage(
        `⚙️ حالة المحرك:\n` +
        `الحالة: ${status}\n` +
        `الطور: ${phase}\n` +
        `الرسالة: ${msg}\n` +
        `الفاصل: ${interval}\n` +
        `رسالة النهاية: ${finale}\n\n` +
        `الاستخدام:\n` +
        `${p}engine on -t 60s -m hi!\n` +
        `${p}engine on -t r 60s-3m -m hi! -f bye\n` +
        `${p}engine off`,
        event.threadID, event.messageID
      );
    }

    if (parsed.action === 'off') {
      if (!handler.getEngineState?.(event.threadID)?.enabled) {
        return handler.sendMessage('⚠️ المحرك معطّل في هذه المحادثة أصلاً.', event.threadID, event.messageID);
      }
      handler.stopEngine?.(event.threadID);
      return handler.sendMessage('✅ تم إيقاف المحرك.', event.threadID, event.messageID);
    }

    if (parsed.error) return handler.sendMessage(`❌ ${parsed.error}`, event.threadID, event.messageID);
    if (!parsed.message) return handler.sendMessage('❌ رسالة المحرك مفقودة (-m).', event.threadID, event.messageID);

    const startConfig = { ...parsed.config, senderID: event.senderID };
    if (typeof event.isGroup === 'boolean') startConfig.isGroup = event.isGroup;
    const started = await handler.startEngine?.(event.threadID, parsed.message, startConfig);
    if (started && started.started === false) {
      return handler.sendMessage(`❌ تعذر تشغيل المحرك: ${started.reason || 'unknown'}`, event.threadID, event.messageID);
    }
    const cfg = parsed.config;
    const timing = cfg.mode === 'random'
      ? `عشوائي ${(handler._humanDelayFormat || _humanDelayFormat)(cfg.minMs)}-${(handler._humanDelayFormat || _humanDelayFormat)(cfg.maxMs)}`
      : (handler._humanDelayFormat || _humanDelayFormat)(cfg.fixedMs);
    return handler.sendMessage(
      `✅ تم تفعيل المحرك\n` +
      `📝 الرسالة: ${parsed.message}\n` +
      `⏱️ الفاصل: ${timing}\n` +
      `🏁 النهاية: ${cfg.finale || '😂 (افتراضي)'}`,
      event.threadID, event.messageID
    );
  }
};

function _humanDelayFormat(ms) {
  const n = Math.max(0, Math.floor(Number(ms) || 0));
  if (n % 3600000 === 0) return (n / 3600000) + 'h';
  if (n % 60000 === 0) return (n / 60000) + 'm';
  if (n % 1000 === 0) return (n / 1000) + 's';
  return n + 'ms';
}