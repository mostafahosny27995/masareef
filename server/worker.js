/**
 * masareef-stt
 * بياخد مقطع صوتي من صفحة مصاريف ويرجع النص العربي اللي فيه.
 *
 * مفيش أي مفتاح في الكود: بيستخدم Workers AI binding اسمه AI،
 * فمفيش سر يتسرب من الصفحة ولا من المخزن.
 *
 * الراوت: POST / (أو /transcribe) والبادي هو الصوت نفسه.
 * الرد: { text: "..." }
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

/* حد بسيط لكل IP: 20 تسجيل في 10 دقايق، كفاية لاستخدام شخصي وبيقطع أي إساءة */
const RATE_LIMIT = 20;
const RATE_WINDOW_MS = 10 * 60 * 1000;

/* العداد في ذاكرة الـ isolate: مش دقيق عبر مراكز البيانات، بس بيمنع الإساءة العادية */
const hits = new Map();

function corsHeaders(origin) {
    return {
        'access-control-allow-origin': origin,
        'access-control-allow-methods': 'POST, OPTIONS',
        'access-control-allow-headers': 'content-type',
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

function toBase64(bytes) {
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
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

        let buffer;
        try {
            buffer = await request.arrayBuffer();
        } catch (error) {
            return jsonResponse({ error: 'body-unreadable' }, 400, origin);
        }
        if (!buffer || buffer.byteLength === 0) return jsonResponse({ error: 'empty-body' }, 400, origin);
        if (buffer.byteLength > MAX_BYTES) return jsonResponse({ error: 'too-large' }, 413, origin);

        let result;
        try {
            result = await env.AI.run(MODEL, {
                audio: toBase64(new Uint8Array(buffer)),
                task: 'transcribe',
                language: 'ar',
                vad_filter: true
            });
        } catch (error) {
            const detail = String((error && error.message) || error).slice(0, 200);
            return jsonResponse({ error: 'transcription-failed', detail }, 502, origin);
        }

        const text = (result && result.text ? String(result.text) : '').trim();
        /* مش بنسجل الصوت ولا النص في اللوجز، بنرجع بس الحجم */
        return jsonResponse({ text, bytes: buffer.byteLength }, 200, origin);
    }
};
