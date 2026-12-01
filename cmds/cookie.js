'use strict';
const fs = require('fs');
const path = require('path');

function loadJSON(p, fb) { try { return JSON.parse(fs.readFileSync(p,'utf8')); } catch { return fb; } }
function saveJSON(p, v) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, JSON.stringify(v, null, 2), 'utf8'); }
function normalizeCookies(cookies) {
  return cookies.map(c => (c && typeof c === 'object' && !c.key && typeof c.name === 'string') ? (({name,...r})=>({ ...r, key:name }))(c) : c);
}
function cookieKeyOf(c){ const k = c && (c.key || c.name); return typeof k==='string'?k.toLowerCase():''; }
function hasLoginSession(cookies){ const keys=new Set(cookies.map(cookieKeyOf).filter(Boolean)); return (keys.has('c_user')||keys.has('i_user')) && keys.has('xs'); }

module.exports = {
  name: 'cookie',
  aliases: ['كوكيز','cookies','تحديث_كوكيز'],
  description: 'تحديث الكوكيز في appstate.json و alt.json',
  usage: 'cookie [الكوكيز] أو الرد على رسالة تحتوي الكوكيز',
  cooldown: 10,
  adminOnly: true,
  async execute(api, event) {
    const args = event.args || [];
    let newCookies = null;
    if (args.length > 0) {
      try { newCookies = JSON.parse(args.join(' ').trim()); } catch { return api.sendMessage('❌ تنسيق JSON غير صحيح', event.threadID, event.messageID); }
    } else if (event.messageReply && event.messageReply.body) {
      try { newCookies = JSON.parse(String(event.messageReply.body).trim()); } catch { return api.sendMessage('❌ الرسالة المرجعية لا تحتوي على JSON صحيح', event.threadID, event.messageID); }
    } else {
      const appPath = path.join(process.cwd(), 'appstate.json');
      const altPath = path.join(process.cwd(), 'alt.json');
      const a = loadJSON(appPath, []), b = loadJSON(altPath, []);
      return api.sendMessage(`🍪 حالة الكوكيز:\nappstate.json: ${Array.isArray(a)?a.length:0}\nalt.json: ${Array.isArray(b)?b.length:0}\n\nأرسل: ${event.config?.prefix||'*'}cookie [JSON array] أو رد على رسالة تحتوي الكوكيز`, event.threadID, event.messageID);
    }
    if (!Array.isArray(newCookies) || !newCookies.length) return api.sendMessage('❌ الكوكيز يجب أن تكون JSON array غير فارغ', event.threadID, event.messageID);
    newCookies = normalizeCookies(newCookies);
    if (!hasLoginSession(newCookies)) return api.sendMessage('❌ الكوكيز لا تحتوي جلسة دخول صالحة (c_user/i_user + xs)', event.threadID, event.messageID);
    const appPath = path.join(process.cwd(), 'appstate.json');
    const altPath = path.join(process.cwd(), 'alt.json');
    saveJSON(appPath, newCookies);
    saveJSON(altPath, newCookies);
    return api.sendMessage('✅ تم تحديث الكوكيز في appstate.json و alt.json. قد تحتاج لإعادة تشغيل البوت لتطبيقها.', event.threadID, event.messageID);
  }
};