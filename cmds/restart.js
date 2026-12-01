'use strict';
module.exports = {
  name: 'restart',
  aliases: ['إعادة_تشغيل','ريستارت','reboot'],
  description: 'إعادة تشغيل البوت',
  usage: 'restart',
  cooldown: 10,
  adminOnly: true,
  async execute(api, event) {
    await api.sendMessage('🔄 جاري إعادة تشغيل البوت...', event.threadID, event.messageID);
    setTimeout(() => {
      if (global.bot && typeof global.bot.restart === 'function') {
        Promise.resolve(global.bot.restart()).catch(() => process.exit(1));
      } else {
        process.exit(1);
      }
    }, 1000);
  }
};