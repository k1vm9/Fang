'use strict';
module.exports = {
  name: 'info',
  aliases: ['boxinfo','threadinfo','معلومات-الغروب','معلومات'],
  description: 'معلومات عن الغروب أو شخص معين',
  category: 'utility',
  cooldown: 5,
  async execute(api, event) {
    const { threadID, senderID, mentions, messageReply } = event;
    const tagIDs = Object.keys(mentions || {});
    const targetUser = tagIDs[0] || messageReply?.senderID;
    if (targetUser) {
      return api.sendMessage(
        `╔══════════════════════════╗\n` +
        `║  👤  معلومات المستخدم   ║\n` +
        `╠══════════════════════════╣\n` +
        `║  🆔 ID : ${targetUser}\n` +
        `║  💬 الغروب : ${threadID}\n` +
        `╚══════════════════════════╝`,
        threadID, event.messageID
      );
    }
    try {
      const info = await new Promise((res, rej) => api.getThreadInfo(threadID, (e, d) => e ? rej(e) : res(d)));
      const name = info?.threadName || 'محادثة خاصة';
      const members = (info?.participantIDs || []).length;
      const admins = (info?.adminIDs || []).length;
      const isGroup = info?.isGroup ? 'نعم' : 'لا';
      const approval = info?.approvalMode ? 'مفعّل' : 'معطّل';
      return api.sendMessage(
        `╔═══════════════════════════════╗\n` +
        `║  📋  معلومات الغروب           ║\n` +
        `╠═══════════════════════════════╣\n` +
        `║  📛 الاسم    : ${String(name).slice(0,20)}\n` +
        `║  🆔 ID       : ${threadID}\n` +
        `║  👥 الأعضاء  : ${members}\n` +
        `║  👑 الأدمن   : ${admins}\n` +
        `║  🔒 موافقة   : ${approval}\n` +
        `║  🤝 غروب؟   : ${isGroup}\n` +
        `╚═══════════════════════════════╝`,
        threadID, event.messageID
      );
    } catch (e) {
      return api.sendMessage(`❌ فشل: ${e.message}`, threadID, event.messageID);
    }
  }
};