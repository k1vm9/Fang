'use strict';
function parseTime(input){
  const s=String(input||'').trim().toLowerCase();
  const m=s.match(/^(\d+)\s*(s|m|h)?$/); if(!m) return null; const n=+m[1]; const u=m[2]||'s';
  const ms = u==='h'?n*3600000:u==='m'?n*60000:n*1000; return ms>0?ms:null;
}
function fmt(ms){ ms=+ms||0; if(ms%3600000===0) return (ms/3600000)+'h'; if(ms%60000===0) return (ms/60000)+'m'; return Math.floor(ms/1000)+'s'; }

module.exports = {
  name: 'nicknames',
  aliases: ['كنيات','ألقاب','لقب'],
  description: 'حماية الألقاب (نسخة Fang الأساسية)',
  usage: 'كنيات تفعيل [اللقب] / كنيات وقت [الوقت] / كنيات ايقاف',
  cooldown: 5,
  adminOnly: true,
  async execute(api, event) {
    global.__fangNick = global.__fangNick || new Map();
    const tid = String(event.threadID);
    const args = event.args || [];
    const p = event.config?.prefix || '*';
    const st = global.__fangNick.get(tid) || { enabled:false, nickname:null, intervalMs:30000, timer:null };
    if (!args.length) {
      return api.sendMessage(`🏷️ حالة حماية الألقاب:\nالحالة: ${st.enabled?'🟢 مفعل':'🔴 معطل'}\nاللقب المحمي: ${st.nickname||'غير محدد'}\nفترة التغيير: ${fmt(st.intervalMs||30000)}\n\nالاستخدام:\n${p}كنيات تفعيل [اللقب]\n${p}كنيات وقت 30s\n${p}كنيات ايقاف`, tid, event.messageID);
    }
    const action = String(args[0]).toLowerCase();
    const stop = ()=>{ if(st.timer) clearInterval(st.timer); st.timer=null; st.enabled=false; global.__fangNick.set(tid,st); };
    const start = async ()=>{
      if(st.timer) clearInterval(st.timer);
      st.enabled=true; global.__fangNick.set(tid,st);
      const tick = async ()=>{
        if (st._running) return;
        st._running = true;
        try {
          const info = await new Promise((res,rej)=>{ const r=api.getThreadInfo(tid,(e,d)=>e?rej(e):res(d)); if(r&&typeof r.then==='function') r.then(res,rej); });
          const ids = (info?.participantIDs||[]).map(String).filter(Boolean);
          for (const uid of ids) {
            try { const r = api.changeNickname(st.nickname, tid, uid, ()=>{}); if(r&&typeof r.then==='function') await r; } catch {}
          }
        } catch {} finally { st._running = false; }
      };
      await tick();
      st.timer = setInterval(tick, Math.max(30000, st.intervalMs||30000));
      st.timer.unref?.();
    };
    if (['تفعيل','enable','on','بدء','start'].includes(action)) {
      const nickname = args.slice(1).join(' ').trim();
      if (!nickname) return api.sendMessage(`❌ يرجى تحديد اللقب. مثال: ${p}كنيات تفعيل عضو`, tid, event.messageID);
      st.nickname = nickname; st.threadID = tid; if (!st.intervalMs) st.intervalMs = 30000;
      await start();
      return api.sendMessage(`✅ تم تفعيل حماية الألقاب\n🏷️ اللقب: ${nickname}\n⏱️ كل: ${fmt(st.intervalMs)}`, tid, event.messageID);
    }
    if (['وقت','time','فترة','interval'].includes(action)) {
      const ms = parseTime(args[1]); if (!ms) return api.sendMessage('❌ تنسيق وقت غير صحيح. مثال: 30s, 5m, 1h', tid, event.messageID);
      if (ms < 30000) return api.sendMessage('❌ الحد الأدنى 30 ثانية', tid, event.messageID);
      st.intervalMs = ms; global.__fangNick.set(tid,st);
      if (st.enabled && st.nickname) { await start(); return api.sendMessage(`✅ تم تحديث الفترة وإعادة التشغيل: ${fmt(ms)}`, tid, event.messageID); }
      return api.sendMessage(`✅ تم تعيين الفترة: ${fmt(ms)}`, tid, event.messageID);
    }
    if (['ايقاف','إيقاف','stop','off','تعطيل'].includes(action)) {
      if (!st.enabled) return api.sendMessage('ℹ️ حماية الألقاب متوقفة بالفعل', tid, event.messageID);
      stop(); return api.sendMessage('🛑 تم إيقاف حماية الألقاب.', tid, event.messageID);
    }
    return api.sendMessage(`❌ إجراء غير معروف. الاستخدام: ${p}كنيات تفعيل [اللقب] / ${p}كنيات وقت [الوقت] / ${p}كنيات ايقاف`, tid, event.messageID);
  }
};