'use strict';

module.exports.config = {
  name: 'note',
  aliases: ['notes', 'ملاحظة', 'نوت'],
  version: '1.0.0',
  hasPermssion: 2,
  credits: 'ZAO Team',
  description: 'إضافة ملاحظة Messenger لحساب البوت باستخدام Note API',
  commandCategory: 'الإدارة',
  usages: 'note <النص>',
  cooldowns: 5,
  enabled: true,
  adminOnly: true
};

module.exports.run = async function ({ api, event, args }) {
  const { threadID, messageID } = event;
  const text = args.join(' ').trim();

  if (!text) {
    return api.sendMessage(
      '📝 الاستخدام: note <النص>\nمثال: note مرحباً بالجميع\n\nالأسماء البديلة: note / notes / ملاحظة / نوت',
      threadID,
      messageID
    );
  }

  if (!api.notes || typeof api.notes.create !== 'function') {
    return api.sendMessage('❌ Note API غير متاحة حالياً (api.notes).', threadID, messageID);
  }

  try {
    const status = await api.notes.create(text);
    const statusText = typeof status === 'string' ? status : JSON.stringify(status);
    return api.sendMessage(
      `✅ تم إضافة ملاحظة Messenger بنجاح.\n\n📝 النص: ${text}\n📌 الحالة: ${statusText || 'created'}`,
      threadID,
      messageID
    );
  } catch (error) {
    const msg = error?.message || String(error);
    // Known Facebook quirk: note can be created even when API returns this error.
    if (/noncoercible_variable_value|1675012/i.test(msg)) {
      try {
        const current = await api.notes?.check?.();
        const curText = String(current?.description?.text || current?.description || current?.text || '');
        if (current && curText.includes(text.slice(0, 20))) {
          return api.sendMessage(
            `✅ تم إضافة ملاحظة Messenger (تم التأكيد بعد استجابة Facebook غير واضحة).\n\n📝 النص: ${text}`,
            threadID,
            messageID
          );
        }
      } catch (_) {}
      return api.sendMessage(
        `⚠️ أرسلت Facebook استجابة غير واضحة (noncoercible_variable_value)، لكن الملاحظة قد تكون أُنشئت بالفعل. تحقق من ملاحظات Messenger.\n\n📝 النص: ${text}`,
        threadID,
        messageID
      );
    }
    return api.sendMessage(`❌ فشل إنشاء الملاحظة: ${msg}`, threadID, messageID);
  }
};
