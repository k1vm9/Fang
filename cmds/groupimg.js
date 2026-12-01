'use strict';
module.exports = {
  name: 'groupimg',
  aliases: ['gcimg','imglock'],
  description: 'تغيير/قفل صورة المجموعة (أساسي)',
  usage: 'groupimg [url|reply image] | groupimg off | groupimg status',
  cooldown: 5,
  adminOnly: true,
  async execute(api, event) {
    global.__fangGroupImg = global.__fangGroupImg || new Map();
    const tid = String(event.threadID);
    const sub = String((event.args||[])[0]||'').toLowerCase();
    if (sub === 'off') { global.__fangGroupImg.delete(tid); return api.sendMessage('✅ تم إيقاف قفل/حفظ صورة المجموعة (الوضع الأساسي).', tid, event.messageID); }
    if (sub === 'status') { return api.sendMessage(global.__fangGroupImg.has(tid) ? '✅ صورة المجموعة محفوظة في وضع Fang الأساسي.' : '❌ غير مقفلة.', tid, event.messageID); }
    let imageUrl = null;
    const atts = Array.isArray(event.attachments) ? event.attachments : [];
    const replyAtts = Array.isArray(event.messageReply?.attachments) ? event.messageReply.attachments : [];
    for (const src of [atts, replyAtts]) { const p = src.find(a => a.type === 'photo' || a.type === 'image'); if (p) { imageUrl = p.url || p.previewUrl || p.thumbnailUrl; break; } }
    for (const a of (event.args||[])) if (typeof a === 'string' && /^https?:\/\//i.test(a)) { imageUrl = a; break; }
    if (!imageUrl) return api.sendMessage(`❌ أرسل صورة أو رابط صورة. الاستخدام: ${event.config?.prefix||'*'}groupimg <url> | reply صورة`, tid, event.messageID);
    try {
      if (typeof api.changeGroupImage === 'function') {
        const axios = (()=>{ try { return require('axios'); } catch { return null; } })();
        if (!axios) return api.sendMessage('⚠️ تغيير صورة المجموعة يتطلب axios ومتاحية FCA changeGroupImage. تم حفظ الرابط فقط.', tid, event.messageID);
        const res = await axios.get(imageUrl, { responseType:'stream', timeout:20000, maxRedirects:5, headers:{'User-Agent':'Fang/1.0'} });
        await new Promise((resolve,reject)=>{ const r = api.changeGroupImage(res.data, tid, e=>e?reject(e):resolve()); if (r && typeof r.then==='function') r.then(resolve,reject); });
        global.__fangGroupImg.set(tid, { url: imageUrl, at: Date.now() });
        return api.sendMessage('✅ تم تغيير صورة المجموعة (وضع Fang الأساسي).', tid, event.messageID);
      }
      global.__fangGroupImg.set(tid, { url: imageUrl, at: Date.now() });
      return api.sendMessage('⚠️ FCA لا يدعم changeGroupImage هنا؛ تم حفظ الرابط فقط.', tid, event.messageID);
    } catch (e) {
      return api.sendMessage(`❌ فشل: ${String(e?.message||e).slice(0,160)}`, tid, event.messageID);
    }
  }
};