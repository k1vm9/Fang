'use strict';
const fs = require('fs');
const path = require('path');

function dataFile(config) { return path.join(config?.dataDir || path.join(process.cwd(),'data'), 'addlock.json'); }
function load(cfg){ try { return JSON.parse(fs.readFileSync(dataFile(cfg),'utf8')); } catch { return {}; } }
function save(cfg,d){ fs.mkdirSync(path.dirname(dataFile(cfg)),{recursive:true}); fs.writeFileSync(dataFile(cfg), JSON.stringify(d,null,2)); }
function ids(v){ return [...new Set((Array.isArray(v)?v:[v]).map(x=>String(x||'').replace(/[^0-9]/g,'')).filter(Boolean))]; }

async function addUser(api, uid, tid) {
  const fn = api?.addUserToGroup; if (typeof fn !== 'function') throw new Error('addUserToGroup غير مدعوم');
  return new Promise((resolve,reject)=>{ let done=false; const t=setTimeout(()=>{ if(done) return; done=true; reject(new Error('timeout')); },15000);
    const cb=(e)=>{ if(done) return; done=true; clearTimeout(t); e?reject(e):resolve(); };
    try { const r=fn.call(api,[String(uid)],String(tid),cb); if(r&&typeof r.then==='function') r.then(()=>cb(),cb); } catch(e){ cb(e); }
  });
}

module.exports = {
  name: 'addlock',
  aliases: ['قفل-الأعضاء','memberlock','قفل_الاعضاء'],
  description: 'قفل عدد أعضاء المجموعة بالتعويض عند المغادرة/الطرد (نسخة Fang الأساسية)',
  usage: 'addlock <uid...> | addlock on|off|status|list|clear',
  category: 'إدارة المجموعة',
  cooldown: 5,
  adminOnly: true,
  async execute(api, event) {
    const cfg = event.config || {};
    const db = load(cfg);
    const tid = String(event.threadID);
    const args = event.args || [];
    const sub = String(args[0]||'').toLowerCase();
    const send = (t)=>api.sendMessage(t, tid, event.messageID);
    if (!db[tid]) db[tid] = { enabled:false, accounts:[], pending:0 };
    const rec = db[tid];

    if (['on','تفعيل'].includes(sub)) { rec.enabled=true; save(cfg,db); return send('✅ تم تفعيل AddLock.'); }
    if (['off','ايقاف','إيقاف'].includes(sub)) { rec.enabled=false; save(cfg,db); return send('🔓 تم إيقاف AddLock.'); }
    if (['status','حالة'].includes(sub)) { return send(`🔒 AddLock\nالحالة: ${rec.enabled?'✅ مفعّل':'⏹ موقوف'}\nالحسابات: ${rec.accounts.length}\nمعلّق: ${rec.pending||0}`); }
    if (['list','قائمة'].includes(sub)) { const lines = Object.entries(db).map(([id,r])=>`${r.enabled?'✅':'⏹'} ${id} | ${r.accounts.length} حساب`); return send(lines.length?('📋 AddLock\n'+lines.join('\n')):'📋 لا توجد مجموعات محفوظة.'); }
    if (['clear','مسح'].includes(sub)) { delete db[tid]; save(cfg,db); return send('✅ تم مسح إعدادات AddLock لهذه المجموعة.'); }

    const clean = ids(args);
    if (!clean.length) return send('❌ أرسل UID أو استخدم on/off/status/list/clear');
    rec.accounts = [...new Set([...(rec.accounts||[]), ...clean])];
    rec.enabled = true;
    save(cfg,db);
    return send(`✅ تم تجهيز وتفعيل AddLock\n👤 الحسابات المحفوظة: ${rec.accounts.length}`);
  },
  async onEvent(handler, event) {
    const type = String(event?.logMessageType || event?.type || '');
    const isLeave = type === 'log:unsubscribe' || type === 'log:thread-remove-members';
    if (!isLeave) return;
    const tid = String(event?.threadID || ''); if (!tid) return;
    const cfg = handler.settings || handler.config || {};
    const db = load(cfg); const rec = db[tid]; if (!rec?.enabled || !rec.accounts?.length) return;
    const botID = String(handler.api?.getCurrentUserID?.() || '');
    const removed = ids([event?.logMessageData?.leftParticipantFbId, event?.logMessageData?.removedParticipantFbId, ...(event?.logMessageData?.removed_participants||[])]);
    if (botID && removed.includes(botID)) return;
    rec.pending = (rec.pending||0) + Math.max(1, removed.filter(x=>x!==botID).length || 1);
    save(cfg,db);
    // best-effort compensation
    while ((rec.pending||0) > 0 && rec.accounts.length) {
      const uid = rec.accounts[0];
      try {
        await addUser(handler.api, uid, tid);
        rec.accounts.shift();
        rec.pending = Math.max(0, (rec.pending||0)-1);
        save(cfg,db);
      } catch {
        // rotate failed
        rec.accounts.push(rec.accounts.shift());
        save(cfg,db);
        break;
      }
    }
  }
};