'use strict';
module.exports = {
  name: 'ping',
  aliases: ['وضع','status','حالة','pong','صحة','بنغ'],
  description: 'فحص سرعة استجابة البوت وصحة النظام',
  category: 'معلومات',
  cooldown: 3,
  async execute(api, event) {
    const t0 = Date.now();
    try { await api.sendMessage('🏓 جاري القياس...', event.threadID, event.messageID); } catch {}
    const rtt = Date.now() - t0;
    const rttLabel = rtt < 300 ? '🟢 ممتاز' : rtt < 700 ? '🟡 جيد' : rtt < 1500 ? '🟠 متوسط' : '🔴 بطيء';
    const mem = process.memoryUsage();
    const fmtMem = b => b >= 1024*1024*1024 ? (b/1024/1024/1024).toFixed(1)+' GB' : (b/1024/1024).toFixed(0)+' MB';
    const up = Math.floor(process.uptime());
    const h = Math.floor(up/3600), m = Math.floor((up%3600)/60), s = up%60;
    const uptime = h ? `${h}س ${m}د` : m ? `${m}د ${s}ث` : `${s}ث`;
    const cmds = event.runtime?.getCommands?.()?.length ?? event.__commandsMap?.size ?? '—';
    const state = event.runtime?.getState?.() || {};
    return api.sendMessage([
      '🏓 Fang — فحص الصحة',
      '',
      `⚡ الاستجابة : ${rtt}ms  ${rttLabel}`,
      `⏱️ مدة التشغيل: ${uptime}`,
      '',
      '💾 الذاكرة:',
      `   Heap : ${fmtMem(mem.heapUsed)} / ${fmtMem(mem.heapTotal)}`,
      `   RSS  : ${fmtMem(mem.rss)}`,
      '',
      `📡 الاتصال   : ${state.connected ? '🟢 متصل' : '🔴 غير متصل'}`,
      `📋 الأوامر   : ${cmds} أمر`,
      `⚙️ Node.js   : ${process.version}`,
    ].join('\n'), event.threadID, event.messageID);
  }
};