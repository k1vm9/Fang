'use strict';
module.exports = {
  name: 'cp',
  aliases: ['control','panel','لوحة'],
  description: 'لوحة تحكم Fang الأساسية',
  usage: 'cp | cp status | cp engine off | cp lock on/off',
  cooldown: 3,
  adminOnly: true,
  async execute(api, event) {
    const args = event.args || [];
    const sub = String(args[0]||'').toLowerCase();
    const tid = event.threadID;
    const p = event.config?.prefix || '*';
    const send = (t)=>api.sendMessage(t, tid, event.messageID);
    const st = event.runtime?.getState?.() || {};
    if (!sub || sub === 'status') {
      const eng = event.runtime?.getEngineState?.(tid) || { enabled:false };
      const lock = !!(global.__fangLock?.locked || global.lockBot);
      return send([
        '🛠️ Fang Control Panel (أساسي)',
        '━━━━━━━━━━━━━━━',
        `🤖 البوت: ${st.bot || 'Fang'}`,
        `📡 الاتصال: ${st.connected ? '🟢 متصل' : '🔴 غير متصل'}`,
        `⚙️ المحرك: ${eng.enabled ? '🟢 مفعل' : '⚪ متوقف'}`,
        `🔒 قفل البوت: ${lock ? '🔴 مقفل' : '🟢 مفتوح'}`,
        `📋 الأوامر: ${st.commands ?? '—'}`,
        `⏱️ الأبتايم: ${Math.floor((st.uptimeMs||0)/1000)}s`,
        '━━━━━━━━━━━━━━━',
        `${p}cp engine off`,
        `${p}cp lock on|off`,
        `${p}engine on -t 60s -m hello`,
      ].join('\n'));
    }
    if (sub === 'engine' && ['off','stop'].includes(String(args[1]||'').toLowerCase())) {
      event.runtime?.stopEngine?.(tid);
      return send('✅ تم إيقاف المحرك لهذه المحادثة.');
    }
    if (sub === 'lock') {
      const v = String(args[1]||'').toLowerCase();
      if (['on','تفعيل'].includes(v)) { global.__fangLock={locked:true,by:String(event.senderID),at:Date.now()}; global.lockBot=true; return send('🔒 تم قفل البوت.'); }
      if (['off','ايقاف','إيقاف','فتح'].includes(v)) { global.__fangLock={locked:false,by:null,at:null}; global.lockBot=false; return send('🔓 تم فتح البوت.'); }
      return send(`الاستخدام: ${p}cp lock on|off`);
    }
    return send(`❌ خيار غير معروف. استخدم ${p}cp status`);
  }
};