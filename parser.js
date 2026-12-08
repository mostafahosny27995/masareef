/* ------------------------------------------------------------------
   parser.js — فهم جملة المصروف المصري (Egyptian Arabic expense parser)
   يعمل في المتصفح (window.MasareefParser) وفي Node (module.exports)
   ------------------------------------------------------------------ */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.MasareefParser = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';

    /* ---------------- categories ---------------- */

    var CATEGORIES = [
        { key: 'food', label: 'أكل وشرب', color: '#E36D42', emoji: '🍔' },
        { key: 'transport', label: 'مواصلات', color: '#5C76AD', emoji: '🚗' },
        { key: 'bills', label: 'فواتير', color: '#D8B76A', emoji: '🧾' },
        { key: 'rent', label: 'إيجار', color: '#C95F5B', emoji: '🏠' },
        { key: 'subs', label: 'اشتراكات', color: '#706F9C', emoji: '📱' },
        { key: 'health', label: 'صحة', color: '#D99091', emoji: '💊' },
        { key: 'shopping', label: 'تسوق', color: '#987FA0', emoji: '🛒' },
        { key: 'fun', label: 'ترفيه', color: '#A8AF6D', emoji: '🎬' },
        { key: 'transfer', label: 'تحويل لشخص', color: '#4C9A93', emoji: '💸' },
        { key: 'other', label: 'أخرى', color: '#7F9C7D', emoji: '✨' }
    ];

    /* الكلمات مكتوبة بعد التطبيع: ة→ه ، ى→ي ، أإآ→ا ، من غير تشكيل */
    var KEYWORDS = [
        ['subs', ['subscription', 'netflix', 'spotify', 'youtube', 'shahid', 'icloud', 'chatgpt', 'اشتراك', 'اشتراكات', 'نتفليكس', 'نيتفليكس', 'سبوتيفاي', 'سبوتيفى', 'شاهد', 'انغامي', 'يوتيوب', 'باقه', 'باقة', 'ديسكورد']],
        ['rent', ['rent', 'landlord', 'ايجار', 'الايجار', 'ايجارالشقه', 'سكن', 'الشقه']],
        ['bills', ['electricity', 'electric', 'internet', 'water', 'bill', 'invoice', 'mobile', 'phone bill', 'كهربا', 'كهرباء', 'الكهربا', 'نت', 'انترنت', 'النت', 'غاز', 'الغاز', 'مياه', 'ميه', 'الميه', 'فاتوره', 'فاتورة', 'فواتير', 'موبايل', 'تليفون', 'تلفون', 'ارضي', 'عداد', 'اناره']],
        ['transport', ['petrol', 'fuel', 'gasoline', 'gas', 'diesel', 'taxi', 'uber', 'careem', 'bus', 'metro', 'parking', 'car wash', 'بنزين', 'البنزين', 'بنزينه', 'سولار', 'ديزل', 'تاكسي', 'تاكسى', 'اوبر', 'كريم', 'مواصلات', 'اتوبيس', 'مترو', 'ميكروباص', 'توك توك', 'ركنه', 'باركنج', 'غيار زيت', 'صيانه عربيه', 'زيت عربيه']],
        ['food', ['supermarket', 'groceries', 'grocery', 'restaurant', 'lunch', 'dinner', 'breakfast', 'coffee', 'cafe', 'pizza', 'burger', 'shawarma', 'koshary', 'starbucks', 'mcdonald', 'kfc', 'talabat', 'سوبر ماركت', 'سوبرماركت', 'سوبر مركت', 'ماركت', 'بقاله', 'بقالة', 'اكل', 'الاكل', 'مطعم', 'مطاعم', 'قهوه', 'قهوة', 'كافيه', 'كافي', 'كوفي', 'فطار', 'فطور', 'غدا', 'غداء', 'عشا', 'عشاء', 'خضار', 'فاكهه', 'فاكهة', 'لحوم', 'فراخ', 'سمك', 'حلويات', 'عصير', 'بيتزا', 'شاورما', 'كشري', 'برجر', 'ساندوتش', 'سندوتش', 'مكرونه', 'جبنه', 'عيش', 'لبن', 'نسكافيه', 'ستاربكس', 'ماكدونالدز', 'مكدونالدز', 'كنتاكي', 'طلبات', 'فاست فود']],
        ['health', ['pharmacy', 'medicine', 'doctor', 'hospital', 'clinic', 'dentist', 'therapy', 'صيدليه', 'صيدلية', 'دوا', 'دواء', 'ادويه', 'دكتور', 'دكتوره', 'دكتورة', 'مستشفي', 'مستشفى', 'عياده', 'عيادة', 'تحاليل', 'اسنان', 'علاج', 'فيتامين']],
        ['shopping', ['clothes', 'shoes', 'shirt', 'pants', 'bag', 'perfume', 'amazon', 'noon', 'shein', 'laptop', 'headphones', 'هدوم', 'ملابس', 'تسوق', 'جزمه', 'جزمة', 'قميص', 'بنطلون', 'تيشيرت', 'تيشرت', 'شنطه', 'شنطة', 'عطر', 'اكسسوار', 'ساعه', 'امازون', 'نون', 'شي ان', 'لابتوب']],
        ['fun', ['cinema', 'movie', 'concert', 'game', 'gaming', 'playstation', 'outing', 'trip', 'match', 'خروجه', 'خروجة', 'سينما', 'سينيما', 'فيلم', 'ترفيه', 'قعده', 'قعدة', 'حفله', 'حفلة', 'العاب', 'بلايستيشن', 'نزهه', 'نزهة', 'رحله', 'رحلة', 'ماتش', 'كوره', 'شيشه']],
        /* تحويل لشخص: آخر التصنيفات قبل "أخرى" عشان كلمة تحويل متغلبش على تصنيف واضح زي الكهربا أو المطعم */
        ['transfer', ['transfer', 'transferred', 'sent to', 'paid to', 'تحويل', 'تحويله', 'حولت', 'حولته', 'حواله', 'حوالت']]
    ];

    /* ---------------- number words ---------------- */

    var WORDS = {
        واحد: 1, واحده: 1, اتنين: 2, اثنين: 2, تلاته: 3, تلاتة: 3, ثلاثه: 3, ثلاث: 3,
        اربعه: 4, اربعة: 4, خمسه: 5, خمسة: 5, سته: 6, ستة: 6, سبعه: 7, سبعة: 7,
        تمانيه: 8, تمانية: 8, تمنيه: 8, تسعه: 9, تسعة: 9,
        عشره: 10, عشرة: 10, حداشر: 11, اتناشر: 12, تلتاشر: 13, اربعتاشر: 14, خمستاشر: 15,
        ستاشر: 16, سبعتاشر: 17, تمنتاشر: 18, تسعتاشر: 19,
        عشرين: 20, تلاتين: 30, تلاتيين: 30, اربعين: 40, خمسين: 50, ستين: 60,
        سبعين: 70, تمانين: 80, تسعين: 90,
        ميه: 100, مية: 100, مايه: 100, ميتين: 200, متين: 200,
        تلتميه: 300, تلتمية: 300, تلاتميه: 300, ربعميه: 400, ربعمية: 400,
        خمسميه: 500, خمسمية: 500, ستميه: 600, ستمية: 600,
        سبعميه: 700, سبعمية: 700, تمنميه: 800, تمنمية: 800, تسعميه: 900, تسعمية: 900,
        /* جذور الأعداد زي ما بتيجي من محرك الصوت: "تلات مياه" = 300 */
        تلات: 3, تلاته: 3, اربع: 4, خمس: 5, ست: 6, سبع: 7, تمن: 8, تسع: 9, اتنين: 2, اتنان: 2,
        /* أسماء الأعداد اللي محرك الصوت بيرجّعها مشوّشة (تجارب حقيقية) */
        الاتميه: 300, الاتمية: 300, التلاتميه: 300, التلاتمية: 300, تلاتميه: 300, تلاتمية: 300,
        'تلات مياه': 300, 'تلات ميه': 300, 'تلات مية': 300, 'ثلاث مياه': 300,
        خمسميه: 500, خمسمية: 500, 'خمس ميه': 500, 'خمس مياه': 500, 'خمسمائه': 500, 'خمسمائة': 500,
        ستميه: 600, ستمية: 600, سبعميه: 700, سبعمية: 700, تمنميه: 800, تمنمية: 800,
        تسعميه: 900, تسعمية: 900, ربعميه: 400, ربعمية: 400, ميه: 100, مية: 100,
        /* English */
        one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
        ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
        sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
        twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
        a: 1, an: 1
    };

    var THOUSANDS = { الف: 1000, الاف: 1000, الوف: 1000, الفين: 2000, الفان: 2000,
        /* صيغ محرك الصوت للألف */
        'الف جنيه': 1000, الالف: 1000, 'تلات الاف': 3000, 'خمس الاف': 5000, 'عشر الاف': 10000,
        thousand: 1000, grand: 1000 };

    /* إنجليزي: hundred بتتضرب زي الألف — وكمان صيغ المية اللي محرك الصوت بيرجّعها */
    var HUNDREDS = { hundred: 100 };

    /* محرك الصوت بيفصل "تلاتمية" لكلمتين: بنلزقهم قبل التحليل عشان ميطلعش اسم مصروف "مية" */
    var HUNDRED_PHRASES = [
        ['تلات مياه', 'تلاتميه'], ['تلات ميه', 'تلاتميه'], ['تلات مية', 'تلاتميه'],
        ['اربع مياه', 'ربعميه'], ['اربع ميه', 'ربعميه'], ['اربع مية', 'ربعميه'],
        ['خمس مياه', 'خمسميه'], ['خمس ميه', 'خمسميه'], ['خمس مية', 'خمسميه'],
        ['ست مياه', 'ستميه'], ['ست ميه', 'ستميه'], ['ست مية', 'ستميه'],
        ['سبع مياه', 'سبعميه'], ['سبع ميه', 'سبعميه'], ['سبع مية', 'سبعميه'],
        ['تمن مياه', 'تمنميه'], ['تمن ميه', 'تمنميه'], ['تمن مية', 'تمنميه'],
        ['تسع مياه', 'تسعميه'], ['تسع ميه', 'تسعميه'], ['تسع مية', 'تسعميه']
    ];

    var FRACTIONS = { نص: 0.5, ربع: 0.25, تلت: 1 / 3 };

    /* كلمات مش جزء من اسم المصروف */
    var FILLER = {
        /* أفعال */
        صرفت: 1, صرفنا: 1, صرف: 1, دفعت: 1, دفعنا: 1, دفع: 1, اشتريت: 1, اشتري: 1, شريت: 1,
        سجل: 1, سجلت: 1, ضيف: 1, ضفت: 1, حطيت: 1, حط: 1, اتدفع: 1, اتدفعت: 1, خرج: 1, خرجت: 1,
        طلع: 1, طلعت: 1, كان: 1, كاني: 1, اده: 1,
        /* أسماء وحسابات */
        مصروف: 1, مصاريف: 1, حساب: 1, فلوس: 1, تمن: 1, ثمن: 1, سعر: 1, سعره: 1, سعرها: 1,
        /* عملة */
        جنيه: 1, جنيها: 1, جنيهات: 1, جنيهين: 1, جنية: 1, ج: 1, م: 1, جم: 1,
        كاش: 1, كارد: 1, فيزا: 1, باوند: 1, ريال: 1, دولار: 1,
        /* حشو */
        في: 1, من: 1, علي: 1, على: 1, عن: 1, الي: 1, الى: 1, عشان: 1, علشان: 1, بتاع: 1,
        بتاعت: 1, حوالي: 1, تقريبا: 1, كده: 1, كمان: 1, تاني: 1, بس: 1, يا: 1, انا: 1,
        و: 1, ب: 1, ل: 1, ع: 1, مع: 0, ال: 1,
        /* وقت */
        النهارده: 1, اليوم: 1, امبارح: 1, حالا: 1, دلوقتي: 1, الصبح: 1, بالليل: 1,
        بليل: 1, الظهر: 1, العصر: 1, بالظبط: 1, بالضبط: 1, قوي: 1, شويه: 1,
        /* English */
        spent: 1, spend: 1, paid: 1, pay: 1, bought: 1, buy: 1, cost: 1, costs: 1,
        on: 1, for: 1, at: 1, of: 1, the: 1, to: 1, from: 1, with: 1, my: 1, me: 1,
        i: 1, it: 1, was: 1, is: 1, and: 1, about: 1, around: 1, roughly: 1,
        egp: 1, le: 1, pound: 1, pounds: 1, gbp: 1, dollar: 1, dollars: 1, usd: 1,
        expense: 1, expenses: 1, money: 1, paid: 1, record: 1, add: 1, log: 1
    };

    var DATE_WORDS = { النهارده: 0, اليوم: 0, حالا: 0, دلوقتي: 0, امبارح: -1, 'اول امبارح': -2,
        today: 0, now: 0, yesterday: -1 };

    var AR_DIGITS = /[\u0660-\u0669]/g;
    var FA_DIGITS = /[\u06F0-\u06F9]/g;

    function toLatinDigits(text) {
        return String(text || '')
            .replace(AR_DIGITS, function (d) { return String(d.charCodeAt(0) - 0x0660); })
            .replace(FA_DIGITS, function (d) { return String(d.charCodeAt(0) - 0x06F0); });
    }

    /* تطبيع الحروف لمقارنة الكلمات بس (مش للعرض) */
    function normToken(token) {
        return String(token || '')
            .replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g, '')
            .replace(/[أإآٱ]/g, 'ا')
            .replace(/[ىئ]/g, 'ي')
            .replace(/ة/g, 'ه')
            .replace(/[ؤ]/g, 'و')
            .replace(/[^\u0621-\u064A0-9.a-z]/g, '')
            .trim();
    }

    /* نص "ناعم": أرقام لاتيني + مسافات حول الأرقام + فواصل عربية تبقى مسافات */
    function softNormalize(text) {
        var prepared = String(text || '').toLowerCase();
        for (var hp = 0; hp < HUNDRED_PHRASES.length; hp++) {
            prepared = prepared.split(HUNDRED_PHRASES[hp][0]).join(HUNDRED_PHRASES[hp][1]);
        }
        return toLatinDigits(prepared)
            .replace(/[\u066C,£$€]/g, '')
            .replace(/[\u066C,]/g, '')
            .replace(/\u066B/g, '.')
            .replace(/[،؛؟!]/g, ' ')
            .replace(/(\d)\s*([^\d\s.,])/g, '$1 $2')
            .replace(/([^\d\s.,])\s*(\d)/g, '$1 $2')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function digitsOf(token) {
        if (!/^\d+(?:\.\d+)?$/.test(token)) return null;
        var value = Number(token);
        return isFinite(value) ? value : null;
    }

    function numberFromWords(normTokens, consumed) {
        var total = null;
        var used = false;
        for (var i = 0; i < normTokens.length; i++) {
            var token = normTokens[i];
            var bare = token;
            if (bare.length > 2 && bare.charAt(0) === 'و') {
                var withoutWaw = bare.slice(1);
                if (WORDS[withoutWaw] || THOUSANDS[withoutWaw] || FRACTIONS[withoutWaw]) bare = withoutWaw;
            }
            if (HUNDREDS[bare]) {
                total = (total === null || total === 0 ? 1 : total) * HUNDREDS[bare];
                consumed[i] = true;
                used = true;
                continue;
            }
            if (THOUSANDS[bare]) {
                total = (total === null || total === 0 ? 1 : total) * THOUSANDS[bare];
                consumed[i] = true;
                used = true;
                continue;
            }
            if (WORDS[bare]) {
                total = (total === null ? 0 : total) + WORDS[bare];
                consumed[i] = true;
                used = true;
                continue;
            }
            if (FRACTIONS[bare]) {
                total = (total === null ? 0 : total) + FRACTIONS[bare];
                consumed[i] = true;
                used = true;
                continue;
            }
        }
        return used ? total : null;
    }

    /* كلمات الأعداد متبقاش دليل على تصنيف: "الاتمية" مش معناها ميه */
    var NUMBER_STOP = (function () {
        var keep = { 'ميه': 1, 'مية': 1, 'مياه': 1, 'ماء': 1 };
        var out = {};
        Object.keys(WORDS).forEach(function (k) { if (!keep[k] && k.length > 1) out[k] = 1; });
        Object.keys(THOUSANDS).forEach(function (k) { out[k] = 1; });
        return out;
    })();

    function stripNumbers(normText) {
        var parts = String(normText || '').split(' ');
        var kept = [];
        for (var i = 0; i < parts.length; i++) {
            if (parts[i] && !NUMBER_STOP[parts[i]]) kept.push(parts[i]);
        }
        return kept.join(' ');
    }

    function matchCategory(normText) {
        normText = stripNumbers(normText);
        for (var c = 0; c < KEYWORDS.length; c++) {
            var key = KEYWORDS[c][0];
            var words = KEYWORDS[c][1].slice().sort(function (a, b) { return b.length - a.length; });
            for (var w = 0; w < words.length; w++) {
                var word = words[w];
                if (normText.indexOf(word) !== -1) {
                    return { cat: key, keyword: word };
                }
            }
        }
        return { cat: 'other', keyword: '' };
    }

    function todayISO(now) {
        var d = now ? new Date(now) : new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    function shiftISO(iso, days) {
        var parts = iso.split('-').map(Number);
        var d = new Date(parts[0], parts[1] - 1, parts[2]);
        d.setDate(d.getDate() + days);
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    /* ---------------- main ---------------- */

    function parseExpense(text, options) {
        options = options || {};
        var base = options.today || todayISO();
        var raw = String(text || '').trim();
        var soft = softNormalize(raw);
        var tokens = soft ? soft.split(' ') : [];
        var norm = tokens.map(normToken);
        var consumed = {};

        /* المبلغ: أرقام الأول، وبعدها كلام */
        var amount = null;
        for (var i = 0; i < tokens.length; i++) {
            var value = digitsOf(norm[i]);
            if (value !== null && value > 0) {
                amount = value;
                consumed[i] = true;
                break;
            }
        }
        if (amount === null) {
            var fromWords = numberFromWords(norm, consumed);
            if (fromWords !== null && fromWords > 0) amount = fromWords;
        }

        /* اسم المصروف = الكلمات اللي فاضلة بعد المبلغ والحشو */
        var titleTokens = [];
        var restNorm = [];
        for (var t = 0; t < tokens.length; t++) {
            if (consumed[t]) continue;
            var n = norm[t];
            if (!n) continue;
            if (FILLER[n]) continue;
            if (n.length === 1 && n !== '0') continue;
            titleTokens.push(tokens[t]);
            restNorm.push(n);
        }

        /* التصنيف من اسم المصروف الأول، ولو مفيش نرجع للجملة كلها */
        var match = matchCategory(restNorm.join(' '));
        if (match.cat === 'other') {
            var whole = matchCategory(norm.join(' '));
            if (whole.cat !== 'other') match = whole;
        }

        var title = titleTokens.join(' ').replace(/\s+/g, ' ').trim();
        if (!title) {
            if (match.keyword) title = match.keyword;
            else {
                var catMeta = CATEGORIES.filter(function (c) { return c.key === match.cat; })[0];
                title = match.cat === 'other' ? 'مصروف' : (catMeta ? catMeta.label : 'مصروف');
            }
        }

        /* التاريخ */
        var day = base;
        var joined = ' ' + norm.join(' ') + ' ';
        if (joined.indexOf(' اول امبارح ') !== -1) day = shiftISO(base, -2);
        else if (joined.indexOf(' امبارح ') !== -1) day = shiftISO(base, -1);

        var fixed = match.cat === 'rent' || match.cat === 'bills' || match.cat === 'subs' ||
            joined.indexOf(' فاتوره ') !== -1 || joined.indexOf(' اشتراك ') !== -1;

        var result = {
            ok: amount !== null,
            reason: amount === null ? 'no-amount' : '',
            amount: amount === null ? null : Math.round(amount * 100) / 100,
            title: title,
            cat: match.cat,
            matchedKeyword: match.keyword,
            fixed: fixed,
            day: day,
            transcript: raw,
            normalized: soft
        };
        return result;
    }

    /* ---------------- bank SMS (رسائل البنك) ---------------- */

    /* كلمات التجار اللاتينية اللي بتظهر في رسائل البنك */
    var BANK_LATIN = [
        ['food', ['CAFE', 'COFFEE', 'CAFETERIA', 'PIZZA', 'RESTAURANT', 'MCDONALD', 'KFC', 'BURGER', 'BAKERY', 'BAKERS', 'SUPERMARKET', 'HYPERMARKET', 'MARKET', 'CARREFOUR', 'AUCHAN', 'SPINNEYS', 'TALABAT', 'ELMENUS', 'STARBUCKS', 'FOOD', 'GOURMET', 'BUTCHER', 'JUICE', 'ICE CREAM', 'CANDY', 'CILANTRO', 'ABOUELSID', 'SEGO', 'DOMTY', 'JOHINA']],
        ['bills', ['ETISALAT', 'VODAFONE', 'ORANGE', 'TELECOM', 'ELECTRIC', 'ELECTRICITY', 'WATER', 'INTERNET', 'BILL', 'LINKDSL', 'GAS']],
        ['transport', ['UBER', 'CAREEM', 'SWVL', 'PETROL', 'FUEL', 'GAS STATION', 'TAXI', 'METRO', 'TOTAL', 'MOBIL', 'CHILLOUT', 'BENZINE', 'PARKING']],
        ['health', ['PHARMACY', 'HOSPITAL', 'CLINIC', 'LAB', 'MEDICAL', 'PHARMA', 'SEIF', 'ROSHDY']],
        ['shopping', ['AMAZON', 'NOON', 'JUMIA', 'ZARA', 'H&M', 'SHEIN', 'DECATHLON', 'IKEA', 'FASHION', 'BOUTIQUE']],
        ['subs', ['NETFLIX', 'SPOTIFY', 'SHAHID', 'YOUTUBE', 'APPLE', 'GOOGLE', 'MICROSOFT', 'ADOBE', 'ANGHAMI']],
        ['fun', ['CINEMA', 'VOX', 'MOVIE', 'BOWLING']]
    ];

    /* نص الرسالة موحّد للمقارنة بس (مش للعرض) */
    function smsNormalize(text) {
        return toLatinDigits(text)
            .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
            .replace(/[أإآٱ]/g, 'ا')
            .replace(/[ىئ]/g, 'ي')
            .replace(/ة/g, 'ه')
            .replace(/[،؛]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function normTokensOf(text) {
        return String(text || '').split(/\s+/).map(normToken).filter(Boolean).join(' ');
    }

    function pad2(value) {
        return String(value).length < 2 ? '0' + value : String(value);
    }

    /* المبلغ: بعد خصم / بمبلغ / EGP / جم، ومن غير ما نلمس المتاح أو الرصيد أو رقم الكارت */
    function bankAmount(text) {
        var cut = toLatinDigits(text).split(/(?:المتاح|الرصيد|رصيدك|المتاحه|available)/i)[0];
        var patterns = [
            /(?:EGP|L\.?E\.?|ج\.م|جم|جنيه)\s*([0-9]+(?:,[0-9]{3})*(?:\.[0-9]{1,2})?)/i,
            /([0-9]+(?:,[0-9]{3})*(?:\.[0-9]{1,2})?)\s*(?:EGP|L\.?E\.?|ج\.م|جم|جنيه)/i,
            /(?:بمبلغ|بقيمة|مبلغ|بمقدار)\s*(?:EGP|L\.?E\.?|ج\.م|جم|جنيه)?\s*([0-9]+(?:[.,][0-9]{1,2})?)/i,
            /(?:خصم|سحب|دفع|شراء)\s*(?:EGP|L\.?E\.?|ج\.م|جم|جنيه)?\s*([0-9]+(?:[.,][0-9]{1,2})?)/i
        ];
        for (var i = 0; i < patterns.length; i++) {
            var match = patterns[i].exec(cut);
            if (match) {
                var value = Number(String(match[1]).replace(/,/g, ''));
                if (isFinite(value) && value > 0) return value;
            }
        }
        return null;
    }

    /* التاريخ: dd/mm/yy أو dd/mm/yyyy أو yyyy-mm-dd */
    function bankDay(text, base) {
        var clean = toLatinDigits(text);
        var match = /(\d{1,2})\/(\d{1,2})\/(\d{2,4})/.exec(clean);
        if (match) {
            var day = Number(match[1]);
            var month = Number(match[2]);
            var year = Number(match[3]);
            if (year < 100) year += 2000;
            if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
                return year + '-' + pad2(month) + '-' + pad2(day);
            }
        }
        match = /(\d{4})-(\d{1,2})-(\d{1,2})/.exec(clean);
        if (match) {
            var year2 = Number(match[1]);
            var month2 = Number(match[2]);
            var day2 = Number(match[3]);
            if (day2 >= 1 && day2 <= 31 && month2 >= 1 && month2 <= 12) {
                return year2 + '-' + pad2(month2) + '-' + pad2(day2);
            }
        }
        return base || todayISO();
    }

    /* التاجر: اللي بعد «عند» لحد أول كلمة مفتاحية */
    function bankMerchant(text) {
        var match = /(?:عند|لدي)\s+(.{2,60}?)(?=\s+(?:الساعه|يوم|بتاريخ|المتاح|الرصيد|رقم|بنجاح|علي|في)(?:\s|$)|$)/.exec(text);
        if (!match) return '';
        var name = match[1].replace(/\s+/g, ' ').replace(/[.،,]+$/, '').trim();
        return name.length > 48 ? name.slice(0, 48).trim() : name;
    }

    /* التاجر في رسائل البنك الإنجليزية: اللي بعد " at " لحد النقطة أو "available balance" */
    function englishMerchant(text) {
        var match = / at ([^.]{2,90}?)(?=\.|available balance|$)/i.exec(text);
        if (!match) return '';
        var raw = match[1].replace(/\s+/g, ' ').trim();
        if (/^\d{1,2}:\d{2}/.test(raw)) return ''; /* ده وقت مش تاجر */
        return cleanMerchant(raw);
    }

    /* تنظيف اسم التاجر: نشيل كود البنك اللي في الأول و EG في الآخر ونظبط الحروف */
    function cleanMerchant(raw) {
        var name = String(raw || '').replace(/\s+/g, ' ').trim();
        name = name.replace(/\s+EG$/i, '');
        name = name.replace(/^[A-Z0-9]{3,}\s*[-*]\s*/i, '');
        name = name.replace(/\s+\bEG\b/gi, ' ');
        name = name.replace(/\s+/g, ' ').replace(/[.,;:]+$/, '').trim();
        name = name.replace(/[A-Z][A-Z0-9&']{2,}/g, function (word) {
            return word.charAt(0) + word.slice(1).toLowerCase();
        });
        return name.length > 48 ? name.slice(0, 48).trim() : name;
    }

    /* المستلم في التحويل: اللي بعد «إلى» */
    function bankRecipient(text) {
        var match = /(?:الي|الى|إلى)\s+([^\d\n.]{2,40}?)(?=\s*(?:رقم|الساعه|يوم|بتاريخ|بنجاح|في|\.|$))/.exec(text);
        if (!match) return '';
        var name = match[1].replace(/\s+/g, ' ').replace(/[.،,]+$/, '').trim();
        return name.length > 30 ? name.slice(0, 30).trim() : name;
    }

    /* نص من غير الوقت والتاريخ والرصيد، للتصنيف بس */
    function cleanForCategory(text) {
        return smsNormalize(text)
            .split(/(?:المتاح|الرصيد|رصيدك|available)/i)[0]
            .replace(/الساعه\s*\d{1,2}:\d{2}/g, ' ')
            .replace(/\d{1,2}\/\d{1,2}\/\d{2,4}/g, ' ')
            .replace(/\d{4}-\d{1,2}-\d{1,2}(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?/g, ' ')
            .replace(/رقم\s*\d+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    /* التصنيف: كلمات التاجر اللاتينية الأول، وبعدين الكلمات العربية المعتادة */
    function bankCategory(upperText, titleText, cleanText) {
        for (var c = 0; c < BANK_LATIN.length; c++) {
            var words = BANK_LATIN[c][1];
            for (var w = 0; w < words.length; w++) {
                var word = words[w].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                var re = new RegExp('(^|[^A-Z])' + word + '([^A-Z]|$)');
                if (re.test(upperText)) return BANK_LATIN[c][0];
            }
        }
        var fromTitle = matchCategory(normTokensOf(titleText));
        if (fromTitle.cat !== 'other') return fromTitle.cat;
        return matchCategory(normTokensOf(cleanText)).cat;
    }

    /* قراءة رسالة بنك: بيرجع kind = outgoing / incoming / declined / login / other / unknown */
    function parseBankSms(text, options) {
        options = options || {};
        var base = options.today || todayISO();
        var raw = String(text || '').trim();
        var latin = toLatinDigits(raw);
        var norm = smsNormalize(latin);
        var upper = latin.toUpperCase();
        var lower = latin.toLowerCase();

        var result = {
            ok: false,
            kind: 'unknown',
            reason: '',
            amount: null,
            title: '',
            cat: 'other',
            day: base,
            merchant: '',
            message: '',
            raw: raw
        };

        /* رسالة دخول أو رفض أو تحويل داخل، قبل أي كلام عن المبلغ */
        if (/(تم الدخول|تسجيل الدخول|دخول علي خدمه|تم تسجيل)/.test(norm) || /(logged in|login attempt|signed in)/.test(lower)) {
            result.kind = 'login';
            result.message = 'رسالة دخول على الخدمة، مش مصروف.';
            return result;
        }
        if (/(مرفوض|تم الرفض|رفض العمليه|غير كافي|رصيد غير كافي|فشل|لم يتم|تم الغاء)/.test(norm) || /(declined|failed|insufficient)/.test(lower)) {
            result.kind = 'declined';
            result.message = 'عملية مرفوضة، مش هتتسجل.';
            return result;
        }
        /* الفلوس الداخلة تتفحص قبل الخصم: رسالة "you have received" فيها كلام كتير مش خصم */
        if (/(تم استلام|استلمت|ايداع|تم ايداع|اضيف|تم اضافه|وارد|تحويل وارد|دخل حسابك|حواله وارده|تم اضافه مبلغ)/.test(norm) || /(you have received|received a transfer|credited|deposit)/.test(lower)) {
            result.kind = 'incoming';
            result.message = 'فلوس داخلة، مش مصروف.';
            return result;
        }

        /* مش رسالة بنك؟ نرجع unknown عشان التطبيق يستعمل البارس العادي */
        if (!/(بطاق|المتاح|الرصيد|حسابك|رصيد|EGP|تم خصم|تحويل|مشتريات|دفع|خصم)/.test(latin)) return result;

        var outgoing = /(خصم|سحب|دفع|شراء|مشتريات|تحويل|مدفوع|رسوم|عموله)/.test(norm) ||
            /(was debited|has been debited|debited|purchase|withdrawn|paid)/.test(lower);
        var amount = bankAmount(latin);
        if (!outgoing || amount === null) {
            result.kind = 'other';
            result.message = 'الرسالة دي مش مصروف خارج.';
            return result;
        }

        var merchant = bankMerchant(latin) || englishMerchant(latin);
        var recipient = merchant ? '' : bankRecipient(latin);
        var title;
        if (merchant) title = merchant;
        else if (recipient) title = 'تحويل إلى ' + recipient;
        else if (/transfer/i.test(lower)) title = 'تحويل صادر';
        else title = 'مصروف من البنك';

        result.ok = true;
        result.kind = 'outgoing';
        result.amount = Math.round(amount * 100) / 100;
        result.title = title;
        result.cat = bankCategory(merchant ? merchant.toUpperCase() : upper, title, cleanForCategory(latin));
        result.day = bankDay(latin, base);
        result.merchant = merchant;
        result.message = '';
        return result;
    }

    /* ---------------- قراءة صورة فاتورة (OCR) ---------------- */

    var RECEIPT_TOTAL = /(grand\s*total|total\s*due|total|amount\s*due|balance\s*due|net\s*total|الاجمالي|الإجمالي|الاجمالى|الإجمالى|اجمالي|إجمالي|المجموع|مجموع|المستحق|الصافي|صافي|كلي|الكلي)/i;
    var RECEIPT_SUBTOTAL = /(sub\s*total|subtotal|قبل الضريب|بدون ضريب|صافي القيمه|صافي القيمة)/i;
    var RECEIPT_IGNORE = /(tel|phone|mobile|fax|هاتف|تليفون|موبايل|فاكس|date|التاريخ|time|الساعه|الساعة|invoice|receipt|فاتوره|فاتورة|رقم الضريب|tax\s*id|cashier|كاشير|barcode|باركود|كاش|تغيير|change|cash|visa|mastercard|discount|خصم|شكرا|thank)/i;

    function receiptValue(raw) {
        var s = String(raw || '').replace(/\s+/g, '');
        if (!s) return null;
        if (/^[0-9]{1,3}(?:,[0-9]{3})+(?:\.[0-9]{1,2})?$/.test(s)) s = s.replace(/,/g, '');
        else if (/^[0-9]+,[0-9]{1,2}$/.test(s)) s = s.replace(',', '.');
        else s = s.replace(/,/g, '.');
        var value = Number(s);
        return isFinite(value) ? value : null;
    }

    function receiptNumbers(line) {
        var out = [];
        var re = /([0-9]{1,3}(?:[ ,][0-9]{3})+(?:[.,][0-9]{1,2})?|[0-9]+(?:[.,][0-9]{1,2})?)/g;
        var m;
        while ((m = re.exec(String(line || ''))) !== null) {
            var raw = m[1].replace(/\s+/g, '');
            var value = receiptValue(raw);
            if (value === null) continue;
            out.push({ raw: raw, value: value, dec: /[.,][0-9]{1,2}$/.test(raw) });
        }
        return out;
    }

    function receiptPlausible(value) {
        return value > 0 && value < 500000;
    }

    /* المبلغ: سطر الإجمالي الأول، ولو مفيش ناخد أكبر رقم معقول */
    function pickReceiptAmount(lines) {
        var decimals = [];
        lines.forEach(function (line) {
            receiptNumbers(line).forEach(function (n) {
                if (n.dec) decimals.push(n.value);
            });
        });

        for (var i = lines.length - 1; i >= 0; i--) {
            var line = lines[i];
            if (!RECEIPT_TOTAL.test(line) || RECEIPT_SUBTOTAL.test(line)) continue;
            var nums = receiptNumbers(line).filter(function (n) { return receiptPlausible(n.value); });
            if (!nums.length) continue;
            var chosen = nums[nums.length - 1];
            return finishAmount(chosen, decimals, true, line, lines);
        }

        var best = null;
        var bestAny = null;
        lines.forEach(function (line) {
            if (RECEIPT_IGNORE.test(line)) return;
            receiptNumbers(line).forEach(function (n) {
                if (!receiptPlausible(n.value)) return;
                if (n.dec && (!best || n.value > best.value)) best = n;
                if (n.value < 10000 && (!bestAny || n.value > bestAny.value)) bestAny = n;
            });
        });
        if (!best) best = bestAny;
        if (best) return finishAmount(best, decimals, false, '', lines);
        return null;
    }

    /* مجموع أرقام البنود، عشان نتأكد إن الإجمالي منطقي قبل ما نظبط القروش */
    function receiptItemSum(lines) {
        var sum = 0;
        lines.forEach(function (line) {
            if (RECEIPT_TOTAL.test(line) || RECEIPT_IGNORE.test(line)) return;
            var nums = receiptNumbers(line).filter(function (n) { return receiptPlausible(n.value); });
            if (!nums.length) return;
            sum += nums[nums.length - 1].value;
        });
        return sum;
    }

    /* إصلاح القروش اللي بتضيع في OCR: 46227 → 462.27 لو في دليل على كده */
    function finishAmount(chosen, decimals, fromTotalLine, line, lines) {
        var result = { value: chosen.value, raw: chosen.raw, dec: chosen.dec, fromTotalLine: fromTotalLine, line: line, warnings: [] };
        if (chosen.dec) return result;
        var digits = chosen.raw.replace(/[^0-9]/g, '');
        if (!digits) return result;
        var numeric = Number(digits);
        for (var i = 0; i < decimals.length; i++) {
            if (Math.round(decimals[i] * 100) === numeric) {
                result.value = decimals[i];
                result.dec = true;
                result.repaired = true;
                return result;
            }
        }
        /* رقم من غير قروش في سطر الإجمالي، وفي قروش في باقي الفاتورة: نشوف لو /100 منطقي */
        if (fromTotalLine && digits.length >= 4 && digits.length <= 6 && decimals.length) {
            var guess = numeric / 100;
            var items = receiptItemSum(lines || []);
            if (items > 0 && guess >= items * 0.5 && guess <= items * 3) {
                result.value = Math.round(guess * 100) / 100;
                result.dec = true;
                result.repaired = true;
                return result;
            }
        }
        if (digits.length >= 5) result.warnings.push('noCents');
        return result;
    }

    function pickReceiptMerchant(lines) {
        for (var i = 0; i < lines.length && i < 8; i++) {
            var line = String(lines[i] || '').replace(/[|_=~*]+/g, ' ').replace(/\s+/g, ' ').trim();
            if (line.length < 3) continue;
            if (RECEIPT_IGNORE.test(line) || RECEIPT_TOTAL.test(line)) continue;
            var digits = (line.match(/[0-9]/g) || []).length;
            if (digits / line.length > 0.4) continue;
            var letters = (line.match(/[A-Za-z\u0600-\u06FF]/g) || []).length;
            if (letters < 3) continue;
            var name = line
                .replace(/[0-9\u0660-\u0669].*$/, '')
                .replace(/[^\w\u0600-\u06FF\s&'.\-]/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
            if (name.length >= 3) return name;
        }
        return '';
    }

    function pickReceiptDay(text) {
        var t = toLatinDigits(String(text || ''))
            .replace(/[\[\]|\\{}()]/g, '/')
            .replace(/\/{2,}/g, '/');
        var m = /(20[0-9]{2})[-\/.](\d{1,2})[-\/.](\d{1,2})/.exec(t);
        if (m && +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= 31) {
            return m[1] + '-' + pad2(m[2]) + '-' + pad2(m[3]);
        }
        m = /(\d{1,2})[-\/.](\d{1,2})[-\/.](20[0-9]{2}|\d{2})/.exec(t);
        if (m && +m[1] >= 1 && +m[1] <= 31 && +m[2] >= 1 && +m[2] <= 12) {
            var year = m[3].length === 2 ? '20' + m[3] : m[3];
            return year + '-' + pad2(m[2]) + '-' + pad2(m[1]);
        }
        return null;
    }

    /* أسماء محلات وبراندات شائعة في مصر، للتصنيف من صورة الفاتورة */
    var RECEIPT_BRANDS = [
        ['food', ['carrefour', 'spinneys', 'seoudi', 'metro', 'hyper', 'kazyon', 'gourmet', 'kheir', 'zaki', 'bisco', 'supermarket', 'market', 'grocery', 'bakery', 'kfc', 'mcdonald', 'pizza', 'burger', 'talabat', 'elmenus', 'starbucks', 'costa', 'cilantro', 'بقاله', 'سوبر ماركت', 'هايبر', 'كارفور', 'سبينس', 'سعودي', 'خير', 'زكي', 'مخبز', 'مطعم', 'كافيه', 'كافي', 'قهوه', 'بيتزا', 'ماكدونالدز', 'طلبات']],
        ['transport', ['uber', 'careem', 'petrol', 'benz', 'gas station', 'shell', 'mobil', 'total egypt', 'wataniya', 'اوبر', 'كريم', 'بنزين', 'محطه', 'تعاون', 'مواصلات', 'مترو الانفاق']],
        ['bills', ['vodafone', 'orange', 'etisalat', 'electricity', 'water bill', 'gas bill', 'فودافون', 'اتصالات', 'كهربا', 'غاز', 'مياه', 'فاتوره']],
        ['health', ['pharmacy', 'hospital', 'clinic', 'lab', 'صيدليه', 'مستشفي', 'عياده', 'معمل', 'تحاليل']],
        ['shopping', ['amazon', 'noon', 'jumia', 'shein', 'zara', 'h&m', 'decathlon', 'امازون', 'نون', 'جوميا']],
        ['subs', ['netflix', 'spotify', 'shahid', 'youtube', 'نتفليكس', 'شاهد', 'سبوتيفاي']],
        ['fun', ['cinema', 'vox', 'cimatheque', 'سينما', 'بلايستيشن']]
    ];

    function matchReceiptBrand(text) {
        var norm = normTokensOf(text);
        for (var i = 0; i < RECEIPT_BRANDS.length; i++) {
            var key = RECEIPT_BRANDS[i][0];
            var words = RECEIPT_BRANDS[i][1];
            for (var w = 0; w < words.length; w++) {
                if (norm.indexOf(normTokensOf(words[w])) !== -1) return key;
            }
        }
        return '';
    }

    /* نص صورة الفاتورة → مصروف مقترح (المستخدم بيراجعه قبل الحفظ) */
    function parseReceipt(text, options) {
        options = options || {};
        var today = options.today || todayISO();
        var lines = toLatinDigits(String(text || ''))
            .replace(/\u066B/g, '.')
            .replace(/\u066C/g, ',')
            .split(/\r?\n/)
            .map(function (line) { return line.replace(/\s+/g, ' ').trim(); })
            .filter(function (line) { return line.length > 0; });

        if (!lines.length) {
            return { ok: false, message: 'مقدرتش أقرا حاجة من الصورة.', amount: null, title: '', cat: 'other', day: null, warnings: [] };
        }

        var amount = pickReceiptAmount(lines);
        var merchant = pickReceiptMerchant(lines);
        var day = pickReceiptDay(lines.join('\n'));
        var warnings = amount ? amount.warnings.slice() : [];

        var guess = matchCategory(normTokensOf(merchant));
        if (guess.cat === 'other') {
            var brand = matchReceiptBrand(merchant);
            if (brand) guess = { cat: brand, keyword: '' };
        }
        if (guess.cat === 'other') {
            var fromItems = matchCategory(normTokensOf(lines.slice(1).join(' ')));
            if (fromItems.cat !== 'other') guess = fromItems;
            else {
                var brandItems = matchReceiptBrand(lines.slice(1).join(' '));
                if (brandItems) guess = { cat: brandItems, keyword: '' };
            }
        }

        if (!amount) warnings.push('noAmount');

        return {
            ok: !!(amount && amount.value > 0),
            amount: amount ? amount.value : null,
            title: merchant || 'مصروف من صورة',
            cat: guess.cat,
            day: day || today,
            totalLine: amount ? amount.line : '',
            fromTotalLine: amount ? !!amount.fromTotalLine : false,
            warnings: warnings,
            message: amount ? '' : 'مقدرتش أطلع مبلغ من الصورة، اكتبه بنفسك.'
        };
    }

    /* قراءة مبلغ مكتوب (يدوي) */
    function parseAmountText(text) {
        var clean = toLatinDigits(text)
            .replace(/[\u066C,\s]/g, '')
            .replace(/\u066B/g, '.')
            .replace(/[^\d.]/g, '');
        if (!clean) return null;
        var value = Number(clean);
        return isFinite(value) ? value : null;
    }

    return {
        parseExpense: parseExpense,
        parseBankSms: parseBankSms,
        parseAmountText: parseAmountText,
        parseReceipt: parseReceipt,
        normalize: softNormalize,
        normToken: normToken,
        CATEGORIES: CATEGORIES,
        todayISO: todayISO,
        shiftISO: shiftISO
    };
});
