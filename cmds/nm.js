'use strict';
module.exports = {
  name: 'nm',
  aliases: ['قفل_الاسم','اسم_المجموعة'],
  description: 'قفل اسم المجموعة ومنع تغييره (أساسي)',
  usage: 'nm تفعيل [الاسم] / nm ايقاف',
  cooldown: 5,
  adminOnly: true,
  async execute(api, event) {
    global.__fangNmLocks = global.__fangNmLocks || new Map();
    const key = String(event.threadID);
    const args = event.args || [];
    const p = event.config?.prefix || '*';
    if (!args.length) {
      const st = global.__fangNmLocks.get(key);
      return api.sendMessage(`🔒 حالة قفل الاسم (NM):\nالحالة: ${st?.enabled ? '🟢 مفعل' : '🔴 معطل'}\nالاسم المحمي: ${st?.name || 'غير محدد'}\n\nالاستخدام:\n${p}nm تفعيل [الاسم]\n${p}nm ايقاف`, event.threadID, event.messageID);
    }
    const action = String(args[0]).toLowerCase();
    if (['تفعيل','enable','on'].includes(action)) {
      const name = args.slice(1).join(' ').trim();
      if (!name) return api.sendMessage(`❌ يرجى تحديد الاسم. مثال: ${p}nm تفعيل اسم_المجموعة`, event.threadID, event.messageID);
      global.__fangNmLocks.set(key, { enabled: true, name });
      try { if (typeof api.setTitle === 'function') await new Promise((res,rej)=>{ const r=api.setTitle(name, key, e=>e?rej(e):res()); if(r&&typeof r.then==='function') r.then(res,rej); }); } catch {}
      return api.sendMessage(`✅ تم تفعيل قفل الاسم\n📝 الاسم المحمي: ${name}\n⚠️ ملاحظة: الاستعادة التلقائية عند تغيير الاسم تتطلب دعم حدث التغيير في runtime.`, event.threadID, event.messageID);
    }
    if (['ايقاف','stop','off','تعطيل'].includes(action)) {
      const had = global.__fangNmLocks.get(key)?.enabled;
      global.__fangNmLocks.delete(key);
      return api.sendMessage(had ? '✅ تم إيقاف قفل الاسم' : 'ℹ️ قفل الاسم كان معطلاً بالفعل', event.threadID, event.messageID);
    }
    return api.sendMessage(`❌ إجراء غير معروف\nالاستخدام: ${p}nm تفعيل [الاسم] / ${p}nm ايقاف`, event.threadID, event.messageID);
  }
};