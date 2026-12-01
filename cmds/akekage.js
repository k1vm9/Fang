'use strict';
const fs = require('fs');
const path = require('path');

function loadSettings(){ const p=path.join(process.cwd(),'settings.json'); try { return JSON.parse(fs.readFileSync(p,'utf8')); } catch { return {}; } }
function saveSettings(s){ const p=path.join(process.cwd(),'settings.json'); fs.writeFileSync(p, JSON.stringify(s,null,2)); }
const sleep = ms => new Promise(r=>setTimeout(r,ms));
function validId(v){ const id=String(v||'').replace(/[^0-9]/g,''); return id||null; }

module.exports = {
  name: 'akekage',
  aliases: ['alliance','اكيكاجي','اكيكاج','تحالف','package'],
  description: 'نسخ أعضاء مجموعة المصدر إلى هذه المجموعة (نسخة Fang الأساسية)',
  usage: 'akekage <groupID> | akekage | akekage reset',
  cooldown: 30,
  adminOnly: true,
  async execute(api, event) {
    const tid = String(event.threadID);
    const args = event.args || [];
    const p = event.config?.prefix || '*';
    const sub = String(args[0]||'').toLowerCase();

    if (sub === 'reset' || sub === 'clear') {
      const s = loadSettings(); delete s.akekageSourceGroup; saveSettings(s);
      return api.sendMessage('✅ تم مسح مجموعة المصدر.', tid, event.messageID);
    }
    if (sub === 'id' || sub === 'set' || /^\d{5,}$/.test(sub)) {
      const id = validId(sub === 'id' || sub === 'set' ? args[1] : args[0]);
      if (!id) return api.sendMessage(`❌ أرسل معرف مجموعة صحيح. مثال: ${p}akekage 123456789`, tid, event.messageID);
      const s = loadSettings(); s.akekageSourceGroup = id; saveSettings(s);
      return api.sendMessage(`✅ تم حفظ مجموعة المصدر: ${id}\nالآن أرسل ${p}akekage داخل المجموعة الهدف للبدء.`, tid, event.messageID);
    }

    const s = loadSettings();
    const source = validId(s.akekageSourceGroup);
    if (!source) return api.sendMessage(`❌ لم يتم تعيين مجموعة المصدر.\nاستخدم: ${p}akekage <groupID>`, tid, event.messageID);
    if (source === tid) return api.sendMessage('❌ مجموعة المصدر هي نفس المجموعة الحالية.', tid, event.messageID);

    await api.sendMessage(`⏳ جاري جلب أعضاء المصدر ${source}...`, tid, event.messageID);
    try {
      const info = await new Promise((res,rej)=>{ const r=api.getThreadInfo(source,(e,d)=>e?rej(e):res(d)); if(r&&typeof r.then==='function') r.then(res,rej); });
      const members = [...new Set((info?.participantIDs||[]).map(String).filter(Boolean))];
      const botID = String(api.getCurrentUserID?.()||'');
      const toAdd = members.filter(x=>x!==botID);
      if (!toAdd.length) return api.sendMessage('❌ لا يوجد أعضاء لإضافتهم.', tid, event.messageID);
      let ok=0, fail=0;
      for (const uid of toAdd) {
        try {
          await new Promise((res,rej)=>{ const r=api.addUserToGroup(uid, tid, e=>e?rej(e):res()); if(r&&typeof r.then==='function') r.then(res,rej); });
          ok++; await sleep(1500);
        } catch { fail++; await sleep(800); }
      }
      return api.sendMessage(`✅ اكتمال akekage\nالمصدر: ${source}\nنجاح: ${ok}\nفشل: ${fail}`, tid, event.messageID);
    } catch (e) {
      return api.sendMessage(`❌ فشل: ${String(e?.message||e).slice(0,160)}`, tid, event.messageID);
    }
  }
};