'use strict';
const os = require('os');

function fmtBytes(bytes) {
  const b = Number(bytes) || 0;
  if (b < 1024) return b + ' B';
  if (b < 1024*1024) return (b/1024).toFixed(1) + ' KB';
  if (b < 1024*1024*1024) return (b/1024/1024).toFixed(1) + ' MB';
  return (b/1024/1024/1024).toFixed(2) + ' GB';
}
function fmtUptime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const d = Math.floor(s/86400), h = Math.floor((s%86400)/3600), m = Math.floor((s%3600)/60);
  return [d?d+'d':'', h?h+'h':'', m?m+'m':'', (!d&&!h&&!m)?(s%60)+'s':''].filter(Boolean).join(' ');
}

module.exports = {
  name: 'server',
  aliases: ['سيرفر','معلومات_النظام'],
  description: 'تقرير النظام وصحة البوت',
  usage: 'server',
  cooldown: 10,
  async execute(api, event) {
    let si = null;
    try { si = require('systeminformation'); } catch {}
    const st = event.runtime?.getState?.() || {};
    const mem = process.memoryUsage();
    const lines = [
      '🖥️ تقرير سيرفر Fang',
      '',
      `🤖 البوت: ${st.bot || 'Fang'}`,
      `📡 الحالة: ${st.connected ? '🟢 متصل' : '🔴 غير متصل'}`,
      `⏱️ الأبتايم: ${fmtUptime(process.uptime())}`,
      `📋 الأوامر: ${st.commands ?? '—'}`,
      `🔁 إعادة الاتصال: ${st.reconnects ?? 0}`,
      '',
      '💾 الذاكرة',
      `├─ RSS: ${fmtBytes(mem.rss)}`,
      `├─ Heap: ${fmtBytes(mem.heapUsed)} / ${fmtBytes(mem.heapTotal)}`,
      `└─ System Free: ${fmtBytes(os.freemem())} / ${fmtBytes(os.totalmem())}`,
      '',
      `⚙️ Node: ${process.version}`,
      `🖥️ OS: ${os.type()} ${os.release()} (${os.arch()})`,
    ];
    if (si) {
      try {
        const [cpu, load] = await Promise.all([si.cpu(), si.currentLoad()]);
        lines.push('', '🧠 CPU', `├─ ${cpu.manufacturer} ${cpu.brand}`, `└─ Load: ${Number(load.currentLoad||0).toFixed(1)}%`);
      } catch {}
    }
    return api.sendMessage(lines.join('\n'), event.threadID, event.messageID);
  }
};