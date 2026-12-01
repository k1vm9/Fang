'use strict';
/**
 * help.js — Fang help/categories (ported from Zao 2.3.5, adapted to Fang runtime)
 */

const CAT_MERGE = {
  'admin': 'إدارة البوت',
  'إدارة': 'إدارة المجموعة',
  'المجموعة': 'إدارة المجموعة',
  'النظام': 'نظام',
  'System': 'نظام',
  'system': 'نظام',
  'Security': 'نظام',
  'الأدوات': 'أدوات',
  'utility': 'أدوات',
  'management': 'إدارة المجموعة',
  'معلومات': 'معلومات',
  'ألعاب': 'ألعاب',
  'ترفيه': 'ترفيه',
  'ميديا': 'ميديا',
};

const CAT_ORDER = [
  ['إدارة البوت', '🪭'],
  ['إدارة المجموعة', '☕'],
  ['نظام', '⚖️'],
  ['أدوات', '🪙'],
  ['ألعاب', '🕸'],
  ['ترفيه', '🪶'],
  ['ذكاء اصطناعي', '🧲'],
  ['ميديا', '☢️'],
  ['معلومات', '🪅'],
  ['مطور', '🧬'],
];

const CAT_EMOJI_MAP = new Map(CAT_ORDER);
const EXTRA_EMOJIS = ['🌀','🔮','🎯','🧩','🎲','🌙','⚡','🔭','🎪','🧸'];
const HEADER = `⌗ ∝ 𝐅𝐚𝐧𝐠  𖣴 𝕭𝖔𝖙 🩸`;
const _BOLD_DIGITS = ['𝟎','𝟏','𝟐','𝟑','𝟒','𝟓','𝟔','𝟕','𝟖','𝟗'];

function _boldNum(n) { return String(n).split('').map(c => _BOLD_DIGITS[parseInt(c)] || c).join(''); }
function _normCat(raw) { const c = (raw || 'عام').trim(); return CAT_MERGE[c] || c; }
function _buildCategoryMap(cmdMap) {
  const cats = new Map();
  if (!cmdMap) return cats;
  const seen = new Set();
  for (const cmd of cmdMap.values ? cmdMap.values() : Object.values(cmdMap)) {
    if (!cmd || cmd.enabled === false) continue;
    const key = cmd.name || cmd.file || Math.random();
    if (seen.has(key)) continue;
    seen.add(key);
    const cat = _normCat(cmd.category || 'عام');
    if (!cats.has(cat)) cats.set(cat, []);
    cats.get(cat).push(cmd.name || '?');
  }
  return cats;
}
function _sortedCats(cats) {
  const orderedNames = CAT_ORDER.map(([n]) => n);
  return [...orderedNames.filter(n => cats.has(n)), ...[...cats.keys()].filter(n => !orderedNames.includes(n))];
}
function _catEmoji(catName, idx) { if (CAT_EMOJI_MAP.has(catName)) return CAT_EMOJI_MAP.get(catName); return EXTRA_EMOJIS[idx % EXTRA_EMOJIS.length]; }
function _permLabel(cmd) {
  const p = Number(cmd.permission ?? (cmd.adminOnly ? 1 : 0)) || 0;
  return p === 0 ? 'الجميع' : p === 1 ? 'أدمن المجموعة' : p === 2 ? 'أدمن البوت' : 'المطوّر';
}

module.exports = {
  name: 'help',
  aliases: ['اوامر','cmds','commands','أوامر','الاوامر','helpme','h','مساعدة'],
  description: 'عرض فئات الأوامر — رد برقم الفئة لعرض أوامرها',
  usage: 'اوامر | اوامر أمر [اسم]',
  cooldown: 4,
  enabled: true,

  async execute(handler, message, args) {
    const { threadID, messageID, senderID } = message;
    const cmdMap = handler.commands;
    const P = handler.settings?.prefix || handler.prefix || '*';

    if (!cmdMap || (cmdMap.size !== undefined ? cmdMap.size === 0 : Object.keys(cmdMap).length === 0)) {
      return handler.sendMessage('⚠️ لم تُحمَّل الأوامر بعد. انتظر لحظة وأعد المحاولة.', threadID, messageID);
    }

    if (args[0] === 'أمر' || args[0] === 'cmd' || args[0] === 'info') {
      const search = args.slice(1).join(' ').toLowerCase();
      if (!search) return handler.sendMessage(`ℹ️ مثال: ${P}اوامر أمر ping`, threadID, messageID);
      let found = null;
      const vals = cmdMap.values ? [...cmdMap.values()] : Object.values(cmdMap);
      for (const cmd of vals) {
        const nm = (cmd.name || '').toLowerCase();
        const ali = (cmd.aliases || []).map(a => String(a).toLowerCase());
        if (nm === search || ali.includes(search)) { found = cmd; break; }
      }
      if (!found) return handler.sendMessage(`❌ الأمر "${args.slice(1).join(' ')}" غير موجود.`, threadID, messageID);
      const lines = [
        HEADER, '',
        `📋 ${found.name}`,
        `📝 الوصف: ${found.description || '—'}`,
        `🔤 الاستخدام: ${P}${found.usage || found.name}`,
        `🏷️ الفئة: ${_normCat(found.category || '—')}`,
        `⏱️ التهدئة: ${found.cooldown || 0}ث`,
        `🔐 الصلاحية: ${_permLabel(found)}`,
      ];
      if (found.aliases?.length) lines.push(`🔗 البدائل: ${found.aliases.join(', ')}`);
      return handler.sendMessage(lines.join('\n'), threadID, messageID);
    }

    const cats = _buildCategoryMap(cmdMap);
    const sorted = _sortedCats(cats);
    const vals = cmdMap.values ? [...new Set([...cmdMap.values()])] : [...new Set(Object.values(cmdMap))];
    const total = vals.filter(c => c && c.enabled !== false).length;

    const catIndex = [];
    let extraIdx = 0;
    const lines = [HEADER, ''];

    let num = 0;
    for (const cat of sorted) {
      const names = cats.get(cat) || [];
      if (!names.length) continue;
      num++;
      const emoji = _catEmoji(cat, extraIdx);
      if (!CAT_EMOJI_MAP.has(cat)) extraIdx++;
      catIndex.push(cat);
      lines.push(`≼${_boldNum(num)}≽ ⥽ ${cat} ↴ ${emoji}  · ${names.length} أمر`);
    }

    lines.push('');
    lines.push(`📊 ${total} أمر · ${cats.size} فئة`);
    lines.push(`↩️ رد برقم الفئة لعرض أوامرها`);
    lines.push(`💡 ${P}اوامر أمر [اسم] — تفاصيل أمر`);

    const text = lines.join('\n');
    const info = await handler.sendCompatMessage(text, threadID, messageID);
    const sentID = info && typeof info === 'object' ? info.messageID : info;
    if (sentID && Array.isArray(handler.replyHandlers)) {
      handler.replyHandlers.push({
        name: 'help', messageID: sentID, author: String(senderID), threadID: String(threadID),
        createdAt: Date.now(), catIndex, cats: Object.fromEntries(cats)
      });
    }
  },

  async handleReply(handler, message, hr) {
    const { threadID, messageID, senderID, body } = message;
    if (hr && hr.author && String(hr.author) !== String(senderID)) return false;
    const P = handler.settings?.prefix || handler.prefix || '*';
    const num = parseInt(String(body || '').trim(), 10);
    if (isNaN(num) || num < 1 || num > hr.catIndex.length) {
      return handler.sendMessage(`⚠️ ابعث رقم بين 1 و ${hr.catIndex.length} لعرض أوامر الفئة.`, threadID, messageID);
    }
    const cat = hr.catIndex[num - 1];
    const names = hr.cats[cat] || [];
    const emoji = CAT_EMOJI_MAP.get(cat) || '🌀';
    const lines = [HEADER, '', `≼${_boldNum(num)}≽ ⥽ ${cat} ↴ ${emoji}`, '', ...names.map(n => `  • ${P}${n}`), '', `💡 ${P}اوامر أمر [اسم] — تفاصيل أمر`, `↩️ رد برقم آخر للتنقل بين الفئات`];
    const text = lines.join('\n');
    const info = await handler.sendCompatMessage(text, threadID, messageID);
    const sentID = info && typeof info === 'object' ? info.messageID : info;
    if (sentID && Array.isArray(handler.replyHandlers)) {
      handler.replyHandlers.push({
        name: 'help', messageID: sentID, author: String(senderID), threadID: String(threadID),
        createdAt: Date.now(), catIndex: hr.catIndex, cats: hr.cats
      });
    }
    return true;
  }
};