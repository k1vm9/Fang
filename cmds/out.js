'use strict';
module.exports = {
  name: 'out',
  aliases: ['leave','اخرج','غادر'],
  description: 'إخراج البوت من الغروب الحالي',
  category: 'management',
  adminOnly: true,
  cooldown: 5,
  async execute(api, event) {
    const { threadID, messageID } = event;
    let botID = '';
    try { botID = typeof api.getCurrentUserID === 'function' ? String(api.getCurrentUserID() || '') : ''; } catch {}
    if (!botID) return api.sendMessage("❌ تعذر تحديد هوية البوت.", threadID, messageID);
    if (typeof api.removeUserFromGroup !== 'function') return api.sendMessage("❌ FCA لا يدعم إزالة البوت من المجموعة.", threadID, messageID);
    await api.sendMessage(
      "╔══════════════════════════╗\n║  👋 وداعاً يا أصدقاء!  ║\n║  البوت مغادر الآن...    ║\n╚══════════════════════════╝",
      threadID, messageID
    );
    try {
      await new Promise(r => setTimeout(r, 1500));
      await new Promise((res, rej) => {
        const r = api.removeUserFromGroup(String(botID), threadID, e => e ? rej(e) : res());
        if (r && typeof r.then === 'function') r.then(res, rej);
      });
    } catch (e) {
      return api.sendMessage("❌ فشل الخروج، حاول مرة أخرى لاحقاً.", threadID, messageID);
    }
  }
};