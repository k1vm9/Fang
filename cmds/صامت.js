'use strict';
module.exports = {
  name: 'صامت',
  aliases: ['silent', 'silentmode', 'وضع_صامت', 'كتم'],
  description: 'تفعيل/إيقاف وضع الصمت (admin only) — البوت ينفذ الأوامر دون إرسال ردود للمحادثة',
  category: 'إدارة',
  adminOnly: true,
  cooldown: 3,
  async execute(api, event) {
    const arg = String((event.args || [])[0] || '').toLowerCase().trim();
    const send = (t) => api.sendMessage(t, event.threadID, event.messageID);
    if (arg === 'on' || arg === 'تفعيل' || arg === '1') {
      if (global._silentMode) return send('⚠️ وضع الصمت مفعّل بالفعل.');
      await send('🔇 وضع الصمت مُفعَّل. لن يرسل البوت ردود الأوامر حتى يتم إيقافه.');
      global._silentMode = true;
      return;
    }
    if (arg === 'off' || arg === 'إيقاف' || arg === 'ايقاف' || arg === '0') {
      if (!global._silentMode) return send('⚠️ وضع الصمت غير مفعّل أصلاً.');
      global._silentMode = false;
      return send('🔊 وضع الصمت مُوقَف. البوت يعمل بشكل طبيعي الآن.');
    }
    if (global._silentMode) {
      global._silentMode = false;
      return send('🔊 وضع الصمت مُوقَف. البوت يعمل بشكل طبيعي الآن.');
    }
    await send('🔇 وضع الصمت مُفعَّل. لن يرسل البوت ردود الأوامر حتى يتم إيقافه.');
    global._silentMode = true;
  }
};