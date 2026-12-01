'use strict';
/**
 * song.js — تحميل أغاني من يوتيوب  v7.0
 * ==========================================
 * لا يستخدم ytdl-core مطلقاً — يعمل على Railway و Replit و Render.
 *
 * سلسلة الاحتياط (Fallback chain):
 *  1. nixhost API      — أسرع وأكثر موثوقية
 *  2. apis-store API   — احتياط (resolves from aryannix config `api` key)
 *  3. nixhost retry    — إعادة المحاولة عند أخطاء 5xx المؤقتة
 *  4. No undeclared optional runtime dependency is required
 */

const fs   = require('fs');
const path = require('path');
let axios; function getAxios(){ if(!axios) axios=require('axios'); return axios; }

const CACHE_DIR        = path.join(__dirname, 'cache');
const MAX_BYTES        = 25 * 1024 * 1024;   // 25 MB — Messenger limit
const MAX_DURATION_SEC = 20 * 60;            // 20 minutes
const BROWSER_UA       = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

// ── Cached config from aryannix (TTL 30 min) ─────────────────────────────────
let _cfgCache = { data: null, ts: 0 };

async function _getConfig() {
  const now = Date.now();
  if (_cfgCache.data && now - _cfgCache.ts < 30 * 60 * 1000) return _cfgCache.data;
  const r = await getAxios().get('https://raw.githubusercontent.com/aryannix/stuffs/master/raw/apis.json', {
    timeout: 8000, headers: { 'User-Agent': BROWSER_UA }
  });
  if (!r.data) throw new Error('config empty');
  _cfgCache = { data: r.data, ts: now };
  return r.data;
}

// ── API 1: nixhost (primary, fastest) ────────────────────────────────────────
async function _nixhostDl(videoUrl) {
  const r = await getAxios().get('https://api.nixhost.top/aryan/ytdl', {
    params: { url: videoUrl, type: 'audio' },
    timeout: 30000,
    headers: { 'User-Agent': BROWSER_UA },
  });
  if (!r.data?.status || !r.data?.downloadUrl) throw new Error('nixhost: no downloadUrl');
  return { url: r.data.downloadUrl, title: r.data.title || null };
}

// ── API 2: apis-store (config-driven fallback) ───────────────────────────────
// The aryannix config now exposes a single `api` base (e.g. apis-store.my.id/aryan).
// Older `baby` / `alldl` keys are gone, so we resolve the base from `cfg.api`
// and fall back to the known-good apis-store host.
async function _apisStoreDl(videoUrl) {
  const cfg  = await _getConfig();
  const base = cfg.api || cfg.baby || 'https://www.apis-store.my.id/aryan';
  const r    = await getAxios().get(`${base}/ytdl`, {
    params:  { url: videoUrl, type: 'audio' },
    timeout: 30000,
    headers: { 'User-Agent': BROWSER_UA },
  });
  if (!r.data?.status || !r.data?.downloadUrl) throw new Error('apis-store: no downloadUrl');
  return { url: r.data.downloadUrl, title: r.data.title || null };
}

// ── API 3: nixhost retry (handles transient 5xx) ─────────────────────────────
async function _nixhostRetryDl(videoUrl) {
  await new Promise(resolve => setTimeout(resolve, 1500));
  return _nixhostDl(videoUrl);
}

// ── Download a URL to file ────────────────────────────────────────────────────
async function _download(url, outPath) {
  const res = await getAxios().get(url, {
    responseType:   'stream',
    timeout:        180_000,
    maxRedirects:   8,
    headers:        { 'User-Agent': BROWSER_UA },
  });

  const len = parseInt(res.headers['content-length'] || '0', 10);
  if (len && len > MAX_BYTES) {
    res.data.destroy();
    throw new Error('file too large');
  }

  await new Promise((resolve, reject) => {
    const out = fs.createWriteStream(outPath);
    let total = 0, aborted = false;

    const kill = setTimeout(() => {
      aborted = true;
      try { res.data.destroy(); } catch (_) {}
      try { out.destroy(new Error('download timeout')); } catch (_) {}
    }, 180_000);

    res.data.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BYTES) {
        aborted = true;
        try { res.data.destroy(); } catch (_) {}
        try { out.destroy(new Error('file too large')); } catch (_) {}
      }
    });
    res.data.on('error', (e) => { clearTimeout(kill); out.destroy(e); reject(e); });
    out.on('finish', () => { clearTimeout(kill); if (aborted) return reject(new Error('aborted')); resolve(); });
    out.on('error', (e) => { clearTimeout(kill); reject(e); });
    res.data.pipe(out);
  });
}

// ── YouTube search using the already-installed axios dependency ──────────────
function _parseDuration(value) {
  const parts = String(value || '').split(':').map(Number);
  if (!parts.length || parts.some(n => !Number.isFinite(n))) return 0;
  return parts.reduce((total, part) => total * 60 + part, 0);
}

function _extractInitialData(html) {
  const marker = 'ytInitialData = ';
  const markerIndex = html.indexOf(marker);
  if (markerIndex < 0) throw new Error('لم يُعثر على نتائج البحث');
  const start = html.indexOf('{', markerIndex + marker.length);
  if (start < 0) throw new Error('استجابة بحث يوتيوب غير صالحة');
  let depth = 0, inString = false, escaped = false;
  for (let i = start; i < html.length; i++) {
    const ch = html[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0) return JSON.parse(html.slice(start, i + 1));
  }
  throw new Error('بيانات بحث يوتيوب غير مكتملة');
}

function _findVideoRenderer(value) {
  if (!value || typeof value !== 'object') return null;
  if (value.videoRenderer?.videoId) return value.videoRenderer;
  for (const child of Object.values(value)) {
    const found = _findVideoRenderer(child);
    if (found) return found;
  }
  return null;
}

async function _search(query) {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await getAxios().get('https://www.youtube.com/results', {
        params: { search_query: query },
        timeout: 15000,
        headers: { 'User-Agent': BROWSER_UA, 'Accept-Language': 'en-US,en;q=0.9' }
      });
      const renderer = _findVideoRenderer(_extractInitialData(String(response.data || '')));
      if (!renderer) throw new Error('لم يُعثر على النتيجة');
      const title = renderer.title?.runs?.map(run => run.text || '').join('') ||
        renderer.title?.simpleText || query;
      return {
        url: 'https://www.youtube.com/watch?v=' + renderer.videoId,
        title,
        seconds: _parseDuration(renderer.lengthText?.simpleText || '')
      };
    } catch (error) {
      lastError = error;
      if (attempt < 3) await new Promise(resolve => setTimeout(resolve, 1200 * attempt));
    }
  }
  throw lastError;
}

function _videoId(url) {
  const m = String(url).match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

// ─────────────────────────────────────────────────────────────────────────────
module.exports.config = {
  name:            'song',
  aliases:         ['music', 'play', 'أغنية', 'اغنية'],
  version:         '7.0.0',
  hasPermssion:    0,
  credits:         'ZAO Team',
  description:     'تحميل أغنية من يوتيوب (يعمل على Railway بدون ytdl)',
  commandCategory: 'ميديا',
  usages:          'song [اسم الأغنية أو رابط يوتيوب]',
  cooldowns:       15,
  enabled:         true,
  timeout:         75000,  // YouTube downloads can take 60-70s — opt into extended budget
};

module.exports.run = async function ({ api, event, args }) {
  const { threadID, messageID } = event;
  const query = args.join(' ').trim();

  if (!query) {
    return api.sendMessage(
      '🎵 أرسل اسم الأغنية أو رابط يوتيوب.\nمثال: .song faded alan walker',
      threadID, messageID
    );
  }

  if (typeof api.setMessageReaction === 'function') api.setMessageReaction('⏳', messageID, () => {}, true);
  if (!fs.existsSync(CACHE_DIR)) fs.mkdirSync(CACHE_DIR, { recursive: true });

  const outPath = path.join(CACHE_DIR, `song_${Date.now()}.mp3`);

  try {
    // ── 1. Resolve video URL ───────────────────────────────────────────────────
    let videoUrl = query;
    let title    = query;
    let seconds  = 0;

    const isYtLink = /youtu(be\.com|\.be)\//i.test(query);
    if (!isYtLink) {
      const found = await _search(query);
      videoUrl = found.url;
      title    = found.title;
      seconds  = found.seconds;
    } else {
      const id = _videoId(videoUrl);
      if (id) videoUrl = `https://www.youtube.com/watch?v=${id}`;
    }

    if (seconds && seconds > MAX_DURATION_SEC) {
      throw new Error('الأغنية طويلة جداً (أكثر من 20 دقيقة)');
    }

    api.sendMessage(`🔍 جاري تحميل: ${title}`, threadID, messageID);

    // ── 2. Try download APIs in order ─────────────────────────────────────────
    let downloadUrl = null;
    const APIS = [
      { name: 'nixhost',    fn: () => _nixhostDl(videoUrl) },
      { name: 'apis-store', fn: () => _apisStoreDl(videoUrl) },
      { name: 'nixhost-retry', fn: () => _nixhostRetryDl(videoUrl) },
    ];

    let info = null;

    for (const api_item of APIS) {
      try {
        info = await api_item.fn();
        if (info.url) { downloadUrl = info.url; break; }
      } catch (e) {
        console.log(`[SONG] ${api_item.name} failed: ${e.message}`);
      }
    }

    if (!downloadUrl) {
      throw new Error('all download methods failed: no download service returned a file URL');
    }
    if (info?.title) title = info.title;
    await _download(downloadUrl, outPath);

    // ── 4. Validate file ──────────────────────────────────────────────────────
    if (!fs.existsSync(outPath) || fs.statSync(outPath).size < 8000) {
      throw new Error('الملف الصوتي فارغ أو تالف');
    }
    if (fs.statSync(outPath).size > MAX_BYTES) {
      throw new Error('file too large');
    }

    if (typeof api.setMessageReaction === 'function') api.setMessageReaction('✅', messageID, () => {}, true);

    return api.sendMessage(
      {
        body:       `🎵 ${title}\n🔗 ${videoUrl}`,
        attachment: fs.createReadStream(outPath),
      },
      threadID,
      messageID,
      () => { try { fs.unlinkSync(outPath); } catch (_) {} }
    );

  } catch (e) {
    if (typeof api.setMessageReaction === 'function') api.setMessageReaction('❌', messageID, () => {}, true);
    try { if (fs.existsSync(outPath)) fs.unlinkSync(outPath); } catch (_) {}

    const msg = String(e?.message || e);
    const friendly =
      msg.includes('file too large')       ? '❌ الملف كبير جداً. جرب أغنية أقصر.' :
      msg.includes('download timeout')     ? '❌ استغرق التحميل وقتاً طويلاً. جرب مرة أخرى.' :
      /طويلة جداً/.test(msg)               ? `❌ ${msg}` :
      /لم يُعثر/.test(msg)                 ? `❌ ${msg}` :
      /sign[- ]?in|login|age|confirm/i.test(msg) ? '❌ الفيديو يتطلب تسجيل دخول أو محجوب بالعمر.' :
      /unavailable|private|removed/i.test(msg)   ? '❌ الفيديو غير متاح.' :
      /all download methods failed/.test(msg)     ? '❌ فشلت جميع خدمات التحميل. جرب لاحقاً أو جرب أغنية أخرى.' :
      `❌ خطأ: ${msg.slice(0, 120)}`;

    return api.sendMessage(friendly, threadID, messageID);
  }
};


