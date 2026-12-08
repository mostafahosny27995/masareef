/**
 * masareef-stt
 * بياخد مقطع صوتي من صفحة مصاريف ويرجع النص العربي اللي فيه.
 *
 * مفيش أي مفتاح API في الكود: بيستخدم Workers AI binding اسمه AI،
 * فمفيش سر ممكن يتسرب من الصفحة.
 *
 * الراوت: POST / (أو /transcribe) والبادي هو الصوت نفسه.
 * الرد: { text: "..." }
 *
 * الحماية:
 * - الأصل لازم يكون من الموقعين بتوعنا (CORS + فحص Origin).
 * - توكن موقّع من الصفحة: HMAC على الوقت + nonce، وصلاحيته دقيقتين،
 *   ومش بيتقبل مرتين. ده مش مصادقة حقيقية (المفتاح موجود في الصفحة العامة)
 *   لكنه بيخلي أي سكربت عشوائي أو سكانر مايقدرش يستخدم اللينك زي ما هو.
 * - حد لكل IP، وحد يومي كلي للإجمالي، عشان مفيش حد يقدر يستنزف الـ Neurons.
 * - لو أضفت TURNSTILE_SECRET في الإعدادات، بيتطلب توكن Turnstile كمان.
 */

const ALLOWED_ORIGINS = [
    'https://mostafahosny27995.github.io',
    'https://masareefapp.netlify.app'
];

const MODEL = '@cf/openai/whisper-large-v3-turbo';

/* سقف الحجم: 6 ميجا تكفي حوالي دقيقة ونص بصوت مضغوط، والتطبيق بيقف عند 20 ثانية */
const MAX_BYTES = 6 * 1024 * 1024;

const ALLOWED_TYPES = [
    'audio/webm',
    'audio/ogg',
    'audio/mp4',
    'audio/m4a',
    'audio/x-m4a',
    'audio/aac',
    'audio/mpeg',
    'audio/wav',
    'audio/flac',
    'application/octet-stream'
];

/* حد لكل IP: 20 تسجيل في 10 دقايق، كفاية لاستخدام شخصي وبيقطع أي إساءة */
const RATE_LIMIT = 20;
const RATE_WINDOW_MS = 10 * 60 * 1000;

/* حد يومي كلي: بيحمي الـ Neurons لو اللينك اتنسخ في مكان عام */
const DAILY_LIMIT = 400;

/* المفتاح المشترك مع الصفحة. لازم يتغير في app.js و هنا مع بعض. */
const TOKEN_KEY = 'masareef-stt-2026-12';
const TOKEN_WINDOW_MS = 2 * 60 * 1000;

/* العداد في ذاكرة الـ isolate: مش دقيق عبر مراكز البيانات، بس بيمنع الإساءة العادية */
const hits = new Map();
const seenNonces = new Map();
let dayKey = '';
let dayCount = 0;

function corsHeaders(origin) {
    return {
        'access-control-allow-origin': origin,
        'access-control-allow-methods': 'POST, OPTIONS',
        'access-control-allow-headers': 'content-type, x-masareef-token, x-turnstile-token',
        'access-control-max-age': '86400',
        'vary': 'origin'
    };
}

function jsonResponse(body, status, origin) {
    const headers = {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store'
    };
    if (origin) Object.assign(headers, corsHeaders(origin));
    return new Response(JSON.stringify(body), { status, headers });
}

function rateLimited(ip) {
    const now = Date.now();
    const entry = hits.get(ip);
    if (!entry || entry.resetAt <= now) {
        hits.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
        return false;
    }
    entry.count += 1;
    return entry.count > RATE_LIMIT;
}

function overDailyLimit(limit) {
    const today = new Date().toISOString().slice(0, 10);
    if (dayKey !== today) {
        dayKey = today;
        dayCount = 0;
    }
    dayCount += 1;
    return dayCount > limit;
}

function toBase64(bytes) {
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
}

function toHex(buffer) {
    return Array.from(new Uint8Array(buffer)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function sameString(a, b) {
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
}

/* التوكن: <time>.<nonce>.<hmac-sha256 hex> */
async function checkToken(request) {
    const raw = request.headers.get('x-masareef-token') || '';
    const parts = raw.split('.');
    if (parts.length !== 3) return { ok: false, reason: 'missing' };
    const [time, nonce, sig] = parts;
    if (!/^\d{10,16}$/.test(time) || !/^[0-9a-f]{16}$/.test(nonce) || !/^[0-9a-f]{64}$/.test(sig)) {
        return { ok: false, reason: 'malformed' };
    }
    if (Math.abs(Date.now() - Number(time)) > TOKEN_WINDOW_MS) return { ok: false, reason: 'stale' };

    const key = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(TOKEN_KEY),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
    );
    const expected = toHex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(time + '.' + nonce)));
    if (!sameString(expected, sig)) return { ok: false, reason: 'bad-signature' };

    const now = Date.now();
    const seen = seenNonces.get(nonce);
    if (seen && seen > now) return { ok: false, reason: 'replay' };
    seenNonces.set(nonce, now + TOKEN_WINDOW_MS);
    if (seenNonces.size > 2000) {
        for (const [k, exp] of seenNonces) if (exp <= now) seenNonces.delete(k);
    }
    return { ok: true };
}

/* Turnstile اختياري: بيشتغل بس لو السر متظبط في إعدادات الـ Worker */
async function checkTurnstile(request, env) {
    if (!env || !env.TURNSTILE_SECRET) return { ok: true, skipped: true };
    const token = request.headers.get('x-turnstile-token') || '';
    if (!token) return { ok: false };
    try {
        const form = new FormData();
        form.append('secret', env.TURNSTILE_SECRET);
        form.append('response', token);
        const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
        const data = await response.json();
        return { ok: !!(data && data.success) };
    } catch (error) {
        return { ok: false };
    }
}

/* تفريق أخطاء الموديل: خلص الحد اليومي، أو الموديل مشغول، أو خطأ تاني */
function classifyAiError(error) {
    const message = String((error && error.message) || error || '');
    const status = (error && (error.status || error.statusCode)) || 0;
    if (/neuron|quota|daily limit|exceed/i.test(message) || status === 402) return 'quota';
    if (/capacity|overload|rate.?limit|try again/i.test(message) || status === 429 || status === 503) return 'capacity';
    return 'failed';
}

export default {
    async fetch(request, env) {
        const origin = request.headers.get('origin') || '';
        const allowed = ALLOWED_ORIGINS.indexOf(origin) !== -1;
        const url = new URL(request.url);

        if (request.method === 'OPTIONS') {
            if (!allowed) return new Response(null, { status: 403 });
            return new Response(null, { status: 204, headers: corsHeaders(origin) });
        }
        if (request.method !== 'POST') {
            return jsonResponse({ error: 'method-not-allowed' }, 405, allowed ? origin : null);
        }
        if (url.pathname !== '/' && url.pathname !== '/transcribe') {
            return jsonResponse({ error: 'not-found' }, 404, allowed ? origin : null);
        }
        /* من غير الأصل المسموح مفيش خدمة */
        if (!allowed) return jsonResponse({ error: 'origin-not-allowed' }, 403, null);
        if (!env || !env.AI || typeof env.AI.run !== 'function') {
            return jsonResponse({ error: 'ai-binding-missing' }, 500, origin);
        }

        /* التوكن الموقّع من الصفحة: بيقطع السكربتات العشوائية والسكانرز */
        const token = await checkToken(request);
        if (!token.ok) return jsonResponse({ error: 'bad-token', reason: token.reason }, 401, origin);

        const turnstile = await checkTurnstile(request, env);
        if (!turnstile.ok) return jsonResponse({ error: 'turnstile-failed' }, 403, origin);

        const type = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
        if (ALLOWED_TYPES.indexOf(type) === -1) {
            return jsonResponse({ error: 'unsupported-type', type }, 415, origin);
        }

        const declared = parseInt(request.headers.get('content-length') || '0', 10);
        if (declared > MAX_BYTES) return jsonResponse({ error: 'too-large' }, 413, origin);

        const ip = request.headers.get('cf-connecting-ip') || 'unknown';
        if (rateLimited(ip)) {
            return jsonResponse({ error: 'rate-limited', limit: RATE_LIMIT }, 429, origin);
        }

        const dailyLimit = parseInt((env && env.DAILY_LIMIT) || DAILY_LIMIT, 10) || DAILY_LIMIT;
        if (overDailyLimit(dailyLimit)) {
            return jsonResponse({ error: 'budget', limit: dailyLimit, reset: '00:00 UTC' }, 429, origin);
        }

        let buffer;
        try {
            buffer = await request.arrayBuffer();
        } catch (error) {
            return jsonResponse({ error: 'body-unreadable' }, 400, origin);
        }
        if (!buffer || buffer.byteLength === 0) return jsonResponse({ error: 'empty-body' }, 400, origin);
        if (buffer.byteLength > MAX_BYTES) return jsonResponse({ error: 'too-large' }, 413, origin);

        /* اللغة: ar أو en من الصفحة، وغير كده بنسيب الموديل يكتشفها لوحده */
        const langParam = (url.searchParams.get('lang') || request.headers.get('x-masareef-lang') || 'auto').toLowerCase();
        const params = {
            audio: toBase64(new Uint8Array(buffer)),
            task: 'transcribe',
            vad_filter: true
        };
        if (langParam === 'ar' || langParam === 'en') params.language = langParam;

        let result;
        try {
            result = await env.AI.run(MODEL, params);
        } catch (error) {
            const kind = classifyAiError(error);
            const detail = String((error && error.message) || error).slice(0, 200);
            if (kind === 'quota') return jsonResponse({ error: 'quota', reset: '00:00 UTC' }, 503, origin);
            if (kind === 'capacity') return jsonResponse({ error: 'capacity' }, 503, origin);
            return jsonResponse({ error: 'transcription-failed', detail }, 502, origin);
        }

        const text = (result && result.text ? String(result.text) : '').trim();
        /* مش بنسجل الصوت ولا النص في اللوجز، بنرجع بس الحجم */
        return jsonResponse({ text, lang: params.language || 'auto', bytes: buffer.byteLength }, 200, origin);
    }
};
