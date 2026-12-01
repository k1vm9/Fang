'use strict';
module.exports = {
  name: 'lock',
  aliases: ['قفل_البوت', 'lockbot'],
  description: 'قفل البوت ومنع غير المشرفين من استخدامه',
  usage: 'lock تفعيل / lock ايقاف',
  cooldown: 5,
  adminOnly: true,
  async execute(api, event) {
    const arg = String((event.args||[])[0]||'').toLowerCase();
    if (!global.__fangLock) global.__fangLock = { locked: false, by: null, at: null };
    if (!arg) {
      const s = global.__fangLock;
      return api.sendMessage(`🔒 حالة قفل البوت:\nالحالة: ${s.locked ? '🔴 مقفل' : '🟢 مفتوح'}\nبواسطة: ${s.by || 'لا أحد'}\nالوقت: ${s.at ? new Date(s.at).toLocaleString('ar-SA') : 'غير محدد'}`, event.threadID, event.messageID);
    }
    if (['تفعيل','enable','on','قفل'].includes(arg)) {
      if (global.__fangLock.locked) return api.sendMessage('ℹ️ البوت مقفل بالفعل', event.threadID, event.messageID);
      global.__fangLock = { locked: true, by: String(event.senderID), at: Date.now() };
      global.lockBot = true;
      return api.sendMessage('🔒 تم قفل البوت. لا يمكن لغير المشرفين استخدام الأوامر الآن.', event.threadID, event.messageID);
    }
    if (['ايقاف','إيقاف','stop','off','فتح','تعطيل','disable'].includes(arg)) {
      if (!global.__fangLock.locked) return api.sendMessage('ℹ️ البوت مفتوح بالفعل', event.threadID, event.messageID);
      global.__fangLock = { locked: false, by: null, at: null };
      global.lockBot = false;
      return api.sendMessage('🔓 تم فتح البوت. يمكن للجميع استخدام الأوامر الآن.', event.threadID, event.messageID);
    }
    return api.sendMessage('❌ إجراء غير معروف. الاستخدام: lock تفعيل / lock ايقاف', event.threadID, event.messageID);
  }
};