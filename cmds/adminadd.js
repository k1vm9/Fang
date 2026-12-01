'use strict';
module.exports = {
  name: 'adminadd',
  aliases: ['addadmin'],
  description: 'إضافة مشرف جديد للبوت',
  usage: 'adminadd <UserID> أو الرد على رسالة العضو',
  cooldown: 3,
  adminOnly: true,
  async execute(api, event) {
    let targetID = null;
    if (event.messageReply && event.messageReply.senderID) targetID = String(event.messageReply.senderID);
    else if (event.args[0]) targetID = String(event.args[0]).replace(/[^0-9]/g, '');
    if (!targetID) return api.sendMessage(`⚠️ الاستخدام: رد على رسالة العضو بـ ${event.config?.prefix||'*'}adminadd أو اكتب ${event.config?.prefix||'*'}adminadd <UserID>`, event.threadID, event.messageID);
    const config = event.config || {};
    const admins = Array.isArray(config.adminIDs) ? config.adminIDs : [];
    if (admins.includes(targetID)) return api.sendMessage(`ℹ️ العضو ${targetID} مشرف بالفعل`, event.threadID, event.messageID);
    if (event.runtime?.setAdminIDs) {
      await event.runtime.setAdminIDs([...admins, targetID]);
      return api.sendMessage(`✅ تمت إضافة ${targetID} كمشرف للبوت`, event.threadID, event.messageID);
    }
    return api.sendMessage('⚠️ تعذر حفظ المشرف في هذا الوقت.', event.threadID, event.messageID);
  }
};