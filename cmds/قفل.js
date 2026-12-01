'use strict';
module.exports = {
  name: 'قفل',
  aliases: ['lock-cmd'],
  description: 'قفل البوت ومنع استخدامه إلا للمشرفين',
  category: 'إدارة البوت',
  adminOnly: true,
  cooldown: 2,
  async execute(api, event) {
    const action = String((event.args || [])[0] || '').trim();
    if (!global.__fangLock) global.__fangLock = { locked: false, by: null, at: null };
    const on = ['تفعيل','enable','on','قفل'];
    const off = ['ايقاف','إيقاف','disable','off','stop','فتح','تعطيل'];
    if (!action) return api.sendMessage('📌 الاستخدام: قفل تفعيل | قفل ايقاف', event.threadID, event.messageID);
    if (on.includes(action)) {
      if (global.__fangLock.locked) return api.sendMessage('⚠️ البوت مقفل مسبقاً.', event.threadID, event.messageID);
      global.__fangLock = { locked: true, by: String(event.senderID), at: Date.now() };
      global.lockBot = true;
      return api.sendMessage('🔒 تم تفعيل قفل البوت بنجاح.\nلا يستطيع غير المشرفين استخدام الأوامر.', event.threadID, event.messageID);
    }
    if (off.includes(action)) {
      if (!global.__fangLock.locked) return api.sendMessage('⚠️ البوت غير مقفل أصلاً.', event.threadID, event.messageID);
      global.__fangLock = { locked: false, by: null, at: null };
      global.lockBot = false;
      return api.sendMessage('🔓 تم إيقاف قفل البوت بنجاح.\nيمكن للجميع استخدام الأوامر الآن.', event.threadID, event.messageID);
    }
    return api.sendMessage('📌 الاستخدام: قفل تفعيل | قفل ايقاف', event.threadID, event.messageID);
  }
};