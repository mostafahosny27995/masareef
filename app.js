/* =========================================================
   مصاريف الشهر — app.js
   تخزين محلي (localStorage) + إدخال بالصوت + جدول + تقسيم
   ========================================================= */
(function () {
    'use strict';

    var P = window.MasareefParser;
    var CATEGORIES = P.CATEGORIES;

    var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    var STORE_KEY = 'masareef.v1';
    var MONTH_KEY = 'masareef.month';
    var BACKUP_KEY = 'masareef.lastBackup';
    var BUDGET_KEY = 'masareef.budgets';
    var RECUR_KEY = 'masareef.recurring';
    var BACKUP_REMIND_DAYS = 30;
    var BUILD = 'v72';

    /* ---------------- helpers ---------------- */

    function $(id) {
        return document.getElementById(id);
    }

    function round2(n) {
        return Math.round(n * 100) / 100;
    }

    function fmt(n) {
        return Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
    }

    function monthKey(date) {
        return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0');
    }

    function daysInMonth(key) {
        var parts = String(key || '').split('-').map(Number);
        if (!parts[0] || !parts[1]) return 31;
        return new Date(parts[0], parts[1], 0).getDate();
    }

    function shiftMonth(key, delta) {
        var parts = key.split('-').map(Number);
        var d = new Date(parts[0], parts[1] - 1 + delta, 1);
        return monthKey(d);
    }

    function monthLabel(key) {
        var parts = key.split('-').map(Number);
        return MONTHS[parts[1] - 1] + ' ' + parts[0];
    }

    function dayLabel(iso) {
        var parts = String(iso || '').split('-').map(Number);
        if (!parts[1] || !parts[2]) return '';
        return parts[2] + ' ' + MONTHS[parts[1] - 1];
    }


    /* أيقونة صغيرة لكل كارت — نفس الحجم والمحاذاة في كل الأقسام */
    var CARD_ICONS = {
        'bills-card': '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5l3.2 2"/>',
        'table-card': '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
        'split-card': '<path d="M3 21h18"/><rect x="4.5" y="12" width="4" height="9" rx="1.2"/><rect x="10" y="6.5" width="4" height="14.5" rx="1.2"/><rect x="15.5" y="15" width="4" height="6" rx="1.2"/>',
        'compare-card': '<path d="M22 6.5l-8.6 8.6-4.4-4.4L2 17.7"/><path d="M16.5 6.5H22v5.5"/>',
        'review-card': '<path d="M21.5 11.2V12a9.5 9.5 0 1 1-5.6-8.7"/><path d="M21.5 4.5L12 14l-3-3"/>',
        'budget-card': '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1.1"/>',
        'recur-card': '<path d="M16.5 2.5l3.5 3.5-3.5 3.5"/><path d="M3.5 11V9.5a3.5 3.5 0 0 1 3.5-3.5h12.5"/><path d="M7.5 21.5L4 18l3.5-3.5"/><path d="M20.5 13v1.5a3.5 3.5 0 0 1-3.5 3.5H4.5"/>',
        'tg-card': '<path d="M21.5 2.5L10.8 13.2"/><path d="M21.5 2.5l-6.8 19-3.9-8.3L2.5 9.3l19-6.8z"/>',
        'backup-card': '<path d="M20.5 15.5v3.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-3.5"/><path d="M7.5 10.5L12 15l4.5-4.5"/><path d="M12 15V2.5"/>',
        'contact-card': '<path d="M6.5 3.5h3l1.4 3.8-1.9 1.4a11.5 11.5 0 0 0 5.3 5.3l1.4-1.9 3.8 1.4v3a2 2 0 0 1-2.1 2A15.9 15.9 0 0 1 4.5 5.6a2 2 0 0 1 2-2.1z"/>',
    };

    function injectCardIcons() {
        Object.keys(CARD_ICONS).forEach(function (cls) {
            var card = document.querySelector('.' + cls);
            if (!card) { return; }
            var head = card.querySelector('.card-head');
            if (!head || head.querySelector('.card-ico')) { return; }
            var box = document.createElement('span');
            box.className = 'card-ico';
            box.setAttribute('aria-hidden', 'true');
            box.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + CARD_ICONS[cls] + '</svg>';
            head.insertBefore(box, head.firstChild);
        });
    }

    function catEmoji(key) {
        return catMeta(key).emoji || '';
    }

    function catMeta(key) {
        for (var i = 0; i < CATEGORIES.length; i++) {
            if (CATEGORIES[i].key === key) return CATEGORIES[i];
        }
        return CATEGORIES[CATEGORIES.length - 1];
    }

    function uid() {
        return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    }

    function countLabel(count) {
        if (count === 0) return 'مفيش حركات';
        if (count === 1) return 'حركة واحدة';
        if (count === 2) return 'حركتين';
        if (count <= 10) return count + ' حركات';
        return count + ' حركة';
    }

    /* ---------------- storage ---------------- */

    var store = { income: {}, items: [] };

    function load() {
        try {
            var raw = localStorage.getItem(STORE_KEY);
            if (!raw) return;
            var data = JSON.parse(raw);
            if (!data || typeof data !== 'object') return;
            store.income = data.income && typeof data.income === 'object' ? data.income : {};
            store.items = Array.isArray(data.items) ? data.items.filter(function (item) {
                return item && typeof item.name === 'string' && isFinite(Number(item.amount));
            }) : [];
        } catch (error) {
            /* تخزين مقفول أو بيانات بايظة: نبدأ فاضي */
        }
    }

    function save() {
        try {
            localStorage.setItem(STORE_KEY, JSON.stringify({ income: store.income, items: store.items }));
            return true;
        } catch (error) {
            toast('مش قادر أحفظ على الجهاز ده. يمكن التخزين مقفول في المتصفح.');
            return false;
        }
    }

    function saveMonth() {
        try {
            localStorage.setItem(MONTH_KEY, view.month);
        } catch (error) {
            /* مش مشكلة */
        }
    }

    /* ---------------- view state ---------------- */

    var todayKey = monthKey(new Date());

    var view = {
        month: todayKey,
        filter: 'all',
        query: '',
        tab: 'home',
        fixed: false,
        cat: 'food',
        confirmId: null,
        confirmTimer: null
    };

    var budgets = {};

    function loadBudgets() {
        budgets = {};
        try {
            var raw = localStorage.getItem(BUDGET_KEY);
            var data = raw ? JSON.parse(raw) : null;
            if (data && typeof data === 'object') {
                Object.keys(data).forEach(function (key) {
                    var value = round2(Number(data[key]) || 0);
                    if (value > 0) budgets[key] = value;
                });
            }
        } catch (error) {
            budgets = {};
        }
    }

    function saveBudgets() {
        try {
            localStorage.setItem(BUDGET_KEY, JSON.stringify(budgets));
            return true;
        } catch (error) {
            toast('مش قادر أحفظ الميزانيات على الجهاز ده.');
            return false;
        }
    }

    var recurring = [];

    function loadRecurring() {
        recurring = [];
        try {
            var raw = localStorage.getItem(RECUR_KEY);
            var data = raw ? JSON.parse(raw) : null;
            if (Array.isArray(data)) {
                data.forEach(function (row) {
                    if (!row || typeof row !== 'object') return;
                    var name = String(row.name || '').replace(/\s+/g, ' ').trim();
                    var amount = round2(Number(row.amount) || 0);
                    if (!name || amount <= 0) return;
                    recurring.push({
                        id: typeof row.id === 'string' && row.id ? row.id : uid(),
                        name: name,
                        amount: amount,
                        cat: CATEGORY_KEYS[row.cat] ? row.cat : 'other',
                        day: Math.min(28, Math.max(1, Number(row.day) || 1)),
                        lastAdded: typeof row.lastAdded === 'string' ? row.lastAdded : ''
                    });
                });
            }
        } catch (error) {
            recurring = [];
        }
    }

    function saveRecurring() {
        try {
            localStorage.setItem(RECUR_KEY, JSON.stringify(recurring));
            return true;
        } catch (error) {
            toast('مش قادر أحفظ الالتزامات على الجهاز ده.');
            return false;
        }
    }

    function loadMonth() {
        try {
            var saved = localStorage.getItem(MONTH_KEY);
            if (saved && /^\d{4}-\d{2}$/.test(saved)) view.month = saved;
        } catch (error) {
            /* ignore */
        }
    }

    /* ---------------- derived ---------------- */

    function monthItems() {
        return store.items.filter(function (item) {
            return item.month === view.month;
        });
    }

    function normalizeAr(text) {
        return String(text || '')
            .toLowerCase()
            .replace(/[\u0623\u0625\u0622]/g, '\u0627')
            .replace(/\u0629/g, '\u0647')
            .replace(/\u0649/g, '\u064a')
            .replace(/[\u064b-\u0652\u0640]/g, '')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function sortByDay(list) {
        return list.slice().sort(function (a, b) {
            if (a.day === b.day) return (b.ts || 0) - (a.ts || 0);
            return a.day < b.day ? 1 : -1;
        });
    }

    /* البحث بيلف على كل الشهور: بالاسم أو المبلغ أو الشهر أو التصنيف */
    function searchItems(query) {
        var needle = normalizeAr(query);
        return store.items.filter(function (item) {
            if (view.filter === 'fixed' && !item.fixed) return false;
            if (view.filter === 'daily' && item.fixed) return false;
            var hay = normalizeAr([
                item.name,
                fmt(item.amount),
                String(item.amount),
                monthLabel(item.month),
                dayLabel(item.day),
                catMeta(item.cat).label
            ].join(' '));
            return hay.indexOf(needle) !== -1;
        });
    }

    function visibleItems() {
        if (view.query) return sortByDay(searchItems(view.query));
        var items = monthItems();
        if (view.filter === 'fixed') items = items.filter(function (i) { return i.fixed; });
        if (view.filter === 'daily') items = items.filter(function (i) { return !i.fixed; });
        return sortByDay(items);
    }

    function totals() {
        var items = monthItems();
        var total = 0;
        var fixedTotal = 0;
        var dailyTotal = 0;
        var paidCount = 0;
        var fixedCount = 0;
        items.forEach(function (item) {
            var amount = Number(item.amount) || 0;
            total += amount;
            if (item.fixed) {
                fixedTotal += amount;
                fixedCount++;
                if (item.paid) paidCount++;
            } else {
                dailyTotal += amount;
            }
        });
        var income = Number(store.income[view.month]) || 0;
        return {
            items: items,
            total: round2(total),
            fixedTotal: round2(fixedTotal),
            dailyTotal: round2(dailyTotal),
            fixedCount: fixedCount,
            paidCount: paidCount,
            income: income,
            remaining: round2(income - total),
            percent: income > 0 ? Math.round((total / income) * 100) : 0,
            share: income > 0 ? Math.min(1, total / income) : 0,
            over: income > 0 && total > income
        };
    }

    /* ---------------- render ---------------- */

    function renderMonthBar() {
        $('monthLabel').textContent = monthLabel(view.month);
        $('monthHint').textContent = view.month === todayKey ? 'الشهر الحالي' : 'شهر تاني';
        $('resetMonth').hidden = view.month === todayKey;
        $('nextMonth').disabled = false;
    }

    function renderSummary() {
        var t = totals();
        $('heroTotal').textContent = fmt(t.total);
        $('statCount').textContent = String(t.items.length);
        $('statIncome').textContent = t.income > 0 ? fmt(t.income) : '—';

        var left = $('statLeft');
        left.textContent = t.income > 0 ? fmt(t.remaining) : '—';
        left.className = 'stat-value' + (t.income > 0 ? (t.remaining < 0 ? ' is-negative' : ' is-positive') : '');

        var pill = $('heroPill');
        if (t.income > 0) {
            pill.textContent = 'صرفت ' + t.percent + '% من دخلك';
            pill.className = 'hero-pill' + (t.over ? ' is-over' : '');
        } else {
            pill.textContent = t.total > 0 ? 'من غير دخل مسجل' : 'لسه';
            pill.className = 'hero-pill';
        }

        var fill = $('heroFill');
        fill.style.width = (t.income > 0 ? t.share * 100 : 0) + '%';
        fill.className = 'track-fill' + (t.over ? ' is-over' : '');
        $('heroTrack').setAttribute('aria-label', t.income > 0 ? 'صرفت ' + t.percent + '% من دخلك' : 'مفيش دخل مسجل');

        var note = $('heroNote');
        if (t.income <= 0) {
            note.textContent = t.total > 0
                ? 'سجل دخلك تحت عشان نعرف الباقي معاك كام ونسبة الصرف.'
                : 'اكتب دخلك تحت عشان نعرف الباقي معاك كام.';
        } else if (t.over) {
            note.textContent = 'صرفت أكتر من دخلك بـ ' + fmt(Math.abs(t.remaining)) + ' ج.م.';
        } else {
            note.textContent = 'فضل معاك ' + fmt(t.remaining) + ' ج.م من ' + fmt(t.income) + ' ج.م.';
        }
    }

    function renderIncome() {
        var input = $('incomeInput');
        var value = store.income[view.month];
        if (document.activeElement !== input) {
            input.value = value ? String(value) : '';
        }
        input.placeholder = '0';
    }

    function renderUnpaid() {
        var items = monthItems().filter(function (item) {
            return item.fixed && !item.paid;
        });
        var section = $('unpaidSection');
        var list = $('unpaidList');
        section.hidden = items.length === 0;
        if (!items.length) return;

        var total = items.reduce(function (sum, item) { return sum + (Number(item.amount) || 0); }, 0);
        $('unpaidTotal').textContent = fmt(round2(total)) + ' ج.م';

        list.textContent = '';
        items.forEach(function (item) {
            var row = document.createElement('li');
            row.className = 'bill-row';

            var main = document.createElement('div');
            main.className = 'bill-main';
            var name = document.createElement('span');
            name.className = 'bill-name';
            name.setAttribute('data-user', '');
            name.textContent = item.name;
            var meta = document.createElement('span');
            meta.className = 'bill-meta';
            meta.textContent = catMeta(item.cat).label + (item.day ? ' · ' + dayLabel(item.day) : '');
            main.appendChild(name);
            main.appendChild(meta);

            var side = document.createElement('div');
            side.className = 'bill-side';
            var amount = document.createElement('span');
            amount.className = 'bill-amount';
            amount.textContent = fmt(item.amount) + ' ج.م';
            var button = document.createElement('button');
            button.type = 'button';
            button.className = 'mini-btn';
            button.setAttribute('data-act', 'paid');
            button.setAttribute('data-id', item.id);
            button.textContent = 'علّم كمدفوع';
            side.appendChild(amount);
            side.appendChild(button);

            row.appendChild(main);
            row.appendChild(side);
            list.appendChild(row);
        });
    }

    function makeCell(className, role) {
        var cell = document.createElement('div');
        cell.className = 'td ' + className;
        if (role) cell.setAttribute('role', role);
        return cell;
    }

    function renderTable() {
        var wrap = $('tableWrap');
        var items = visibleItems();
        var empty = $('tableEmpty');
        var info = $('searchInfo');
        var clearBtn = $('searchClear');
        wrap.textContent = '';

        if (clearBtn) clearBtn.hidden = !view.query;
        if (info) {
            if (view.query) {
                info.hidden = false;
                var count = items.length;
                var countText = count === 1 ? 'نتيجة واحدة' : (count === 2 ? 'نتيجتين' : (count <= 10 ? count + ' نتايج' : count + ' نتيجة'));
                info.textContent = count
                    ? countText + ' في كل الشهور لـ «' + view.query + '»'
                    : 'مفيش نتايج لـ «' + view.query + '»';
            } else {
                info.hidden = true;
                info.textContent = '';
            }
        }

        if (!items.length) {
            empty.hidden = false;
            var total = monthItems().length;
            if (view.query) empty.textContent = 'مفيش نتايج لـ «' + view.query + '». جرّب اسم تاني أو مبلغ تاني.';
            else if (total === 0) empty.textContent = 'لسه مفيش حاجة الشهر ده. اضغط المايك وقول مصروفك، أو اكتبه من الفورم.';
            else if (view.filter === 'fixed') empty.textContent = 'مفيش فواتير أو اشتراكات الشهر ده.';
            else empty.textContent = 'مفيش مصاريف يومية الشهر ده.';
            return;
        }
        empty.hidden = true;

        var table = document.createElement('div');
        table.className = 'table';
        table.setAttribute('role', 'table');
        table.setAttribute('aria-label', 'جدول مصاريف الشهر');

        var head = document.createElement('div');
        head.className = 'tr th';
        head.setAttribute('role', 'row');
        ['المصروف', 'التصنيف', 'التاريخ', 'المبلغ', 'إجراءات'].forEach(function (label, index) {
            var cell = makeCell(['td-name', 'td-cat', 'td-date', 'td-amount', 'td-actions'][index], 'columnheader');
            cell.textContent = label;
            head.appendChild(cell);
        });
        table.appendChild(head);

        items.forEach(function (item) {
            var row = document.createElement('div');
            row.className = 'tr';
            row.setAttribute('role', 'row');
            row.setAttribute('data-id', item.id);
            row.setAttribute('title', 'اضغط لتعديل المصروف');

            var nameCell = makeCell('td-name', 'cell');
            var name = document.createElement('span');
            name.className = 'name';
            name.setAttribute('data-user', '');
            name.textContent = item.name;
            var tag = document.createElement('span');
            tag.className = 'tag' + (item.fixed && item.paid ? ' is-paid' : '');
            tag.textContent = item.fixed ? (item.paid ? 'فاتورة · اتدفعت' : 'فاتورة') : 'مصروف يومي';
            nameCell.appendChild(name);
            nameCell.appendChild(tag);

            var catCell = makeCell('td-cat', 'cell');
            var cat = document.createElement('span');
            cat.className = 'cat';
            var emo = document.createElement('span');
            emo.className = 'cat-emoji';
            emo.textContent = catEmoji(item.cat);
            cat.appendChild(emo);
            cat.appendChild(document.createTextNode(catMeta(item.cat).label));
            catCell.appendChild(cat);

            var dateCell = makeCell('td-date', 'cell');
            dateCell.textContent = item.day ? dayLabel(item.day) : '—';

            var amountCell = makeCell('td-amount', 'cell');
            var amount = document.createElement('bdi');
            amount.textContent = fmt(item.amount);
            amountCell.appendChild(amount);
            amountCell.appendChild(document.createTextNode(' ج.م'));

            var actions = makeCell('td-actions', 'cell');
            if (item.fixed) {
                var paidBtn = document.createElement('button');
                paidBtn.type = 'button';
                paidBtn.className = 'mini-btn' + (item.paid ? ' is-paid' : '');
                paidBtn.setAttribute('data-act', 'paid');
                paidBtn.setAttribute('data-id', item.id);
                paidBtn.textContent = item.paid ? 'اتدفعت' : 'علّم كمدفوع';
                actions.appendChild(paidBtn);
            }
            var editBtn = document.createElement('button');
            editBtn.type = 'button';
            editBtn.className = 'mini-btn';
            editBtn.setAttribute('data-act', 'edit');
            editBtn.setAttribute('data-id', item.id);
            editBtn.textContent = 'تعديل';
            actions.appendChild(editBtn);

            var delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'mini-btn' + (view.confirmId === item.id ? ' is-danger' : '');
            delBtn.setAttribute('data-act', 'del');
            delBtn.setAttribute('data-id', item.id);
            delBtn.textContent = view.confirmId === item.id ? 'متأكد؟' : 'امسح';
            actions.appendChild(delBtn);

            row.appendChild(nameCell);
            row.appendChild(catCell);
            row.appendChild(dateCell);
            row.appendChild(amountCell);
            row.appendChild(actions);
            table.appendChild(row);
        });

        wrap.appendChild(table);
    }

    function renderBreakdown() {
        var t = totals();
        var list = $('breakdown');
        list.textContent = '';
        var rows = CATEGORIES.map(function (category) {
            var sum = 0;
            t.items.forEach(function (item) {
                if (item.cat === category.key) sum += Number(item.amount) || 0;
            });
            return { key: category.key, label: category.label, color: category.color, total: round2(sum) };
        }).filter(function (row) {
            return row.total > 0;
        }).sort(function (a, b) {
            return b.total - a.total;
        });

        $('breakdownEmpty').hidden = rows.length > 0;
        if (!rows.length) return;

        var biggest = rows[0].total || 1;
        rows.forEach(function (row) {
            var item = document.createElement('li');

            var top = document.createElement('div');
            top.className = 'bd-top';

            var name = document.createElement('span');
            name.className = 'bd-name';
            var emo = document.createElement('span');
            emo.className = 'cat-emoji';
            emo.textContent = catEmoji(row.key);
            name.appendChild(emo);
            name.appendChild(document.createTextNode(row.label));

            var value = document.createElement('span');
            value.className = 'bd-value';
            var amount = document.createElement('span');
            amount.textContent = fmt(row.total) + ' ج.م';
            var pct = document.createElement('span');
            pct.className = 'bd-pct';
            pct.textContent = Math.round((row.total / (t.total || 1)) * 100) + '%';
            value.appendChild(amount);
            value.appendChild(pct);

            top.appendChild(name);
            top.appendChild(value);

            var track = document.createElement('div');
            track.className = 'bd-track';
            var fill = document.createElement('span');
            fill.className = 'bd-fill';
            fill.style.width = Math.max(4, (row.total / biggest) * 100) + '%';
            fill.style.background = row.color;
            track.appendChild(fill);

            item.appendChild(top);
            item.appendChild(track);
            list.appendChild(item);
        });
    }

    function budgetFor(cat) {
        var value = Number(budgets[cat]);
        return isFinite(value) && value > 0 ? value : 0;
    }

    function catSpent(month, cat) {
        var sum = 0;
        store.items.forEach(function (item) {
            if (item.month === month && (item.cat || 'other') === cat) sum += Number(item.amount) || 0;
        });
        return round2(sum);
    }

    function renderBudgets() {
        var list = $('budgetList');
        if (!list) return;
        list.textContent = '';

        var rows = CATEGORIES.filter(function (category) {
            return budgetFor(category.key) > 0;
        }).map(function (category) {
            var budget = budgetFor(category.key);
            var spent = catSpent(view.month, category.key);
            return {
                key: category.key,
                label: category.label,
                color: category.color,
                budget: budget,
                spent: spent,
                pct: budget > 0 ? (spent / budget) * 100 : 0
            };
        }).sort(function (x, y) {
            return y.pct - x.pct;
        });

        $('budgetEmpty').hidden = rows.length > 0;
        if (!rows.length) return;

        rows.forEach(function (row) {
            var item = document.createElement('div');
            item.className = 'bud-row';

            var top = document.createElement('div');
            top.className = 'bd-top';

            var name = document.createElement('span');
            name.className = 'bd-name';
            var emo = document.createElement('span');
            emo.className = 'cat-emoji';
            emo.textContent = catEmoji(row.key);
            name.appendChild(emo);
            name.appendChild(document.createTextNode(row.label));

            var value = document.createElement('span');
            value.className = 'bd-value';
            var amount = document.createElement('span');
            amount.className = 'bud-amount';
            amount.textContent = fmt(row.spent) + ' من ' + fmt(row.budget);
            value.appendChild(amount);

            if (row.pct >= 100) {
                var over = document.createElement('span');
                over.className = 'bud-flag is-over';
                over.textContent = 'عدّيت الميزانية';
                value.appendChild(over);
            } else if (row.pct >= 80) {
                var warn = document.createElement('span');
                warn.className = 'bud-flag is-warn';
                warn.textContent = Math.round(row.pct) + '%';
                value.appendChild(warn);
            } else {
                var pct = document.createElement('span');
                pct.className = 'bd-pct';
                pct.textContent = Math.round(row.pct) + '%';
                value.appendChild(pct);
            }

            top.appendChild(name);
            top.appendChild(value);

            var track = document.createElement('div');
            track.className = 'bd-track';
            var fill = document.createElement('span');
            fill.className = 'bd-fill';
            fill.style.width = Math.max(3, Math.min(100, row.pct)) + '%';
            fill.style.background = row.pct >= 100 ? 'var(--red)' : (row.pct >= 80 ? 'var(--gold)' : row.color);
            track.appendChild(fill);

            item.appendChild(top);
            item.appendChild(track);
            list.appendChild(item);
        });
    }

    function renderBudgetForm() {
        var box = $('budgetInputs');
        if (!box) return;
        box.textContent = '';
        CATEGORIES.forEach(function (category) {
            var label = document.createElement('label');
            label.className = 'budget-field';

            var name = document.createElement('span');
            name.textContent = category.label;

            var input = document.createElement('input');
            input.type = 'number';
            input.inputMode = 'decimal';
            input.min = '0';
            input.step = '50';
            input.dir = 'ltr';
            input.placeholder = 'من غير سقف';
            input.setAttribute('data-budget-cat', category.key);
            var current = budgetFor(category.key);
            if (current > 0) input.value = String(current);

            label.appendChild(name);
            label.appendChild(input);
            box.appendChild(label);
        });
    }

    function bindBudgets() {
        var edit = $('budgetEdit');
        var form = $('budgetForm');
        var save = $('budgetSave');
        var cancel = $('budgetCancel');
        if (!edit || !form) return;

        edit.addEventListener('click', function () {
            var willOpen = form.hidden;
            if (willOpen) renderBudgetForm();
            form.hidden = !willOpen;
        });

        if (cancel) {
            cancel.addEventListener('click', function () {
                form.hidden = true;
            });
        }

        if (save) {
            save.addEventListener('click', function () {
                var inputs = $('budgetInputs').querySelectorAll('[data-budget-cat]');
                var next = {};
                Array.prototype.forEach.call(inputs, function (input) {
                    var key = input.getAttribute('data-budget-cat');
                    var value = round2(Number(input.value) || 0);
                    if (value > 0) next[key] = value;
                });
                budgets = next;
                if (saveBudgets()) toast('اتحفظت الميزانيات.');
                form.hidden = true;
                renderBudgets();
            });
        }
    }

    /* ---------------- مقارنة بالشهر اللي فات ---------------- */

    function monthTotalOf(mk) {
        var sum = 0;
        store.items.forEach(function (item) {
            if (item.month === mk) sum += Number(item.amount) || 0;
        });
        return round2(sum);
    }

    function monthCatTotals(mk) {
        var map = {};
        store.items.forEach(function (item) {
            if (item.month !== mk) return;
            var key = item.cat || 'other';
            map[key] = (map[key] || 0) + (Number(item.amount) || 0);
        });
        return map;
    }

    function renderCompare() {
        var headline = $('moHeadline');
        var bars = $('moBars');
        var drivers = $('moDrivers');
        var empty = $('moEmpty');
        if (!headline || !bars || !drivers) return;

        var cur = monthTotalOf(view.month);
        var prevKey = shiftMonth(view.month, -1);
        var prev = monthTotalOf(prevKey);

        headline.textContent = '';
        bars.textContent = '';
        drivers.textContent = '';

        if (cur <= 0 && prev <= 0) {
            if (empty) empty.hidden = false;
            return;
        }
        if (empty) empty.hidden = true;

        if (prev <= 0) {
            headline.appendChild(document.createTextNode('الشهر اللي فات مفيهوش مصاريف مسجلة، فمفيش مقارنة. الشهر ده '));
            var only = document.createElement('b');
            only.textContent = fmt(cur) + ' ج.م';
            headline.appendChild(only);
        } else if (cur === prev) {
            headline.appendChild(document.createTextNode('صرفت نفس اللي صرفته الشهر اللي فات: '));
            var same = document.createElement('b');
            same.textContent = fmt(cur) + ' ج.م';
            headline.appendChild(same);
        } else {
            var pct = Math.round((Math.abs(cur - prev) / prev) * 100);
            headline.appendChild(document.createTextNode('صرفت '));
            var pctEl = document.createElement('b');
            pctEl.className = cur > prev ? 'is-up' : 'is-down';
            pctEl.textContent = pct + '%';
            headline.appendChild(pctEl);
            headline.appendChild(document.createTextNode(cur > prev ? ' أكتر من الشهر اللي فات' : ' أقل من الشهر اللي فات'));
        }

        var max = Math.max(cur, prev, 1);
        [
            { label: 'الشهر ده', value: cur, current: true },
            { label: 'اللي فات', value: prev, current: false }
        ].forEach(function (row) {
            var wrap = document.createElement('div');
            wrap.className = 'compare-row' + (row.current ? ' is-current' : '');

            var label = document.createElement('span');
            label.className = 'compare-label';
            label.textContent = row.label;

            var track = document.createElement('div');
            track.className = 'compare-track';
            var fill = document.createElement('span');
            fill.className = 'compare-fill';
            fill.style.width = Math.max(2, (row.value / max) * 100) + '%';
            track.appendChild(fill);

            var amount = document.createElement('span');
            amount.className = 'compare-amount';
            amount.textContent = fmt(row.value) + ' ج.م';

            wrap.appendChild(label);
            wrap.appendChild(track);
            wrap.appendChild(amount);
            bars.appendChild(wrap);
        });

        var curCats = monthCatTotals(view.month);
        var prevCats = monthCatTotals(prevKey);
        var keys = Object.keys(curCats);
        Object.keys(prevCats).forEach(function (key) {
            if (keys.indexOf(key) === -1) keys.push(key);
        });

        var deltas = keys.map(function (key) {
            return {
                key: key,
                delta: round2((curCats[key] || 0) - (prevCats[key] || 0))
            };
        }).filter(function (row) {
            return Math.abs(row.delta) >= 1;
        }).sort(function (x, y) {
            return Math.abs(y.delta) - Math.abs(x.delta);
        }).slice(0, 3);

        if (!deltas.length) return;

        deltas.forEach(function (row) {
            var meta = catMeta(row.key);
            var item = document.createElement('li');
            item.className = 'compare-driver';

            var name = document.createElement('span');
            name.className = 'cd-name';
            var emo = document.createElement('span');
            emo.className = 'cat-emoji';
            emo.textContent = catEmoji(row.key);
            name.appendChild(emo);
            name.appendChild(document.createTextNode(meta.label));

            var delta = document.createElement('span');
            delta.className = 'cd-delta ' + (row.delta > 0 ? 'is-up' : 'is-down');
            delta.textContent = (row.delta > 0 ? '+' : '−') + fmt(Math.abs(row.delta)) + ' ج.م';

            item.appendChild(name);
            item.appendChild(delta);
            drivers.appendChild(item);
        });
    }

    /* ---------------- خلاصة الشهر ---------------- */

    function esc(text) {
        return String(text == null ? '' : text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function money(value) {
        return fmt(round2(Number(value) || 0)) + ' ج.م';
    }

    /* خلاصة الشهر: خمس حقائق، كل واحدة سطر في جدول */
    function reviewRows() {
        var items = monthItems();
        if (!items.length) return null;

        var total = 0;
        var biggest = null;
        var bills = 0;
        var unpaid = 0;
        var unpaidTotal = 0;
        var cats = {};

        items.forEach(function (item) {
            var amount = Number(item.amount) || 0;
            total += amount;
            if (!biggest || amount > (Number(biggest.amount) || 0)) biggest = item;
            if (item.fixed || item.cat === 'bills' || item.cat === 'subs') {
                bills++;
                if (!item.paid) {
                    unpaid++;
                    unpaidTotal += amount;
                }
            }
            var key = item.cat || 'other';
            cats[key] = (cats[key] || 0) + amount;
        });

        var income = Number(store.income[view.month]) || 0;
        var rows = [];

        /* 1) صرفت كام، من دخل كام، وفاضل كام */
        rows.push({
            label: 'صرفت',
            value: money(total),
            note: income > 0
                ? 'من دخل ' + money(income) + ' · فاضلك ' + money(income - total)
                : 'على ' + items.length + (items.length === 1 ? ' حركة' : ' حركات') + ' الشهر ده'
        });

        /* 2) أكبر تصنيف ونسبته */
        var topKey = null;
        Object.keys(cats).forEach(function (key) {
            if (topKey === null || cats[key] > cats[topKey]) topKey = key;
        });
        if (topKey) {
            var share = total > 0 ? Math.round((cats[topKey] / total) * 100) : 0;
            rows.push({
                label: 'أكبر تصنيف',
                value: money(cats[topKey]),
                note: catEmoji(topKey) + ' ' + catMeta(topKey).label + ' · ' + share + '% من الصرف'
            });
        }

        /* 3) أكبر مصروف واحد */
        if (biggest) {
            rows.push({
                label: 'أكبر مصروف',
                value: money(biggest.amount),
                name: String(biggest.name || ''),
                note: biggest.day ? ' · يوم ' + dayLabel(biggest.day) : ''
            });
        }

        /* 4) أكتر حاجة اتغيرت عن الشهر اللي فات */
        var prevKey = shiftMonth(view.month, -1);
        var prevCats = monthCatTotals(prevKey);
        if (monthTotalOf(prevKey) <= 0) {
            rows.push({
                label: 'التغيير عن الشهر اللي فات',
                value: '—',
                note: 'مفيش شهر سابق فيه مصاريف'
            });
        } else {
            var keys = Object.keys(cats);
            Object.keys(prevCats).forEach(function (key) {
                if (keys.indexOf(key) === -1) keys.push(key);
            });
            var best = null;
            keys.forEach(function (key) {
                var delta = (cats[key] || 0) - (prevCats[key] || 0);
                if (!best || Math.abs(delta) > Math.abs(best.delta)) best = { key: key, delta: round2(delta) };
            });
            if (best && Math.abs(best.delta) >= 1) {
                rows.push({
                    label: 'التغيير عن الشهر اللي فات',
                    value: (best.delta > 0 ? '+' : '−') + fmt(Math.abs(best.delta)) + ' ج.م',
                    tone: best.delta > 0 ? 'up' : 'down',
                    note: catEmoji(best.key) + ' ' + catMeta(best.key).label + (best.delta > 0 ? ' · زاد' : ' · قلّ')
                });
            } else {
                rows.push({
                    label: 'التغيير عن الشهر اللي فات',
                    value: '—',
                    note: 'مصاريفك زي الشهر اللي فات تقريباً'
                });
            }
        }

        /* 5) الفواتير والاشتراكات */
        var billsNote;
        if (!bills) billsNote = 'مفيش فواتير أو اشتراكات متسجلة الشهر ده';
        else if (!unpaid) billsNote = 'كل الفواتير والاشتراكات متدفعة (' + bills + ')';
        else if (unpaid === 1) billsNote = 'فاتورة واحدة لسه ما اتدفعتش';
        else if (unpaid === 2) billsNote = 'فاتورتين لسه ما اتدفعوش';
        else billsNote = unpaid + ' فواتير لسه ما اتدفعوش';
        rows.push({
            label: 'الفواتير والاشتراكات',
            value: unpaid ? money(unpaidTotal) : '—',
            note: billsNote
        });

        return rows;
    }

    function renderReview() {
        var list = $('reviewList');
        var empty = $('reviewEmpty');
        if (!list) return;
        list.textContent = '';

        var rows = reviewRows();
        if (!rows) {
            if (empty) empty.hidden = false;
            return;
        }
        if (empty) empty.hidden = true;

        var head = document.createElement('div');
        head.className = 'rv-row rv-head';
        var headMain = document.createElement('div');
        headMain.className = 'rv-main';
        var headLabel = document.createElement('span');
        headLabel.className = 'rv-label';
        headLabel.textContent = 'البند';
        headMain.appendChild(headLabel);
        var headValue = document.createElement('span');
        headValue.className = 'rv-value';
        headValue.textContent = 'المبلغ';
        head.appendChild(headMain);
        head.appendChild(headValue);
        list.appendChild(head);

        rows.forEach(function (row) {
            var item = document.createElement('div');
            item.className = 'rv-row';

            var main = document.createElement('div');
            main.className = 'rv-main';

            var label = document.createElement('span');
            label.className = 'rv-label';
            label.textContent = row.label;
            main.appendChild(label);

            if (row.note || row.name) {
                var note = document.createElement('span');
                note.className = 'rv-note';
                if (row.name) {
                    var bdi = document.createElement('bdi');
                    bdi.setAttribute('data-user', '');
                    bdi.textContent = row.name;
                    note.appendChild(bdi);
                }
                if (row.note) note.appendChild(document.createTextNode(row.note));
                main.appendChild(note);
            }

            var value = document.createElement('span');
            value.className = 'rv-value' + (row.tone ? ' is-' + row.tone : '');
            value.textContent = row.value;

            item.appendChild(main);
            item.appendChild(value);
            list.appendChild(item);
        });
    }

    /* ---------------- الالتزامات الشهرية ---------------- */

    function recurStatus(row) {
        var now = new Date();
        var mk = monthKey(now);
        if (row.lastAdded === mk) return { state: 'done', label: 'دخل الشهر ده', days: 0 };
        var today = now.getDate();
        var days = Math.min(row.day, daysInMonth(mk)) - today;
        if (days === 0) return { state: 'soon', label: 'النهاردة', days: 0 };
        if (days === 1) return { state: 'soon', label: 'بكرة', days: 1 };
        if (days > 1 && days <= 3) return { state: 'soon', label: 'بعد ' + days + ' أيام', days: days };
        if (days > 3) return { state: 'wait', label: 'بعد ' + days + ' يوم', days: days };
        return { state: 'wait', label: 'يوم ' + row.day, days: days };
    }

    /* بندخل الالتزامات لوحدها أول ما التطبيق يتفتح في يومها أو بعده */
    function applyRecurring() {
        if (!recurring.length) return [];
        var now = new Date();
        var mk = monthKey(now);
        var today = now.getDate();
        var added = [];

        recurring.forEach(function (row) {
            if (row.lastAdded === mk) return;
            var due = Math.min(row.day, daysInMonth(mk));
            if (today < due) return;
            var day = mk + '-' + String(due).padStart(2, '0');
            store.items.unshift({
                id: uid(),
                month: mk,
                name: row.name,
                amount: round2(row.amount),
                cat: row.cat,
                fixed: true,
                paid: false,
                day: day,
                ts: Date.now(),
                source: 'recurring',
                recur: row.id
            });
            row.lastAdded = mk;
            added.push(row);
        });

        if (added.length) {
            save();
            saveRecurring();
        }
        return added;
    }

    function renderRecurring() {
        var list = $('recurList');
        if (!list) return;
        list.textContent = '';
        $('recurEmpty').hidden = recurring.length > 0;
        if (!recurring.length) return;

        recurring.slice().sort(function (x, y) {
            return x.day - y.day;
        }).forEach(function (row) {
            var status = recurStatus(row);

            var item = document.createElement('div');
            item.className = 'recur-row';

            var main = document.createElement('div');
            main.className = 'recur-main';
            var name = document.createElement('span');
            name.className = 'recur-name';
            name.setAttribute('data-user', '');
            name.textContent = row.name;
            var meta = document.createElement('span');
            meta.className = 'recur-meta';
            meta.textContent = fmt(row.amount) + ' ج.م · يوم ' + row.day + ' من كل شهر';
            main.appendChild(name);
            main.appendChild(meta);

            var state = document.createElement('span');
            state.className = 'recur-state' + (status.state === 'done' ? ' is-done' : (status.state === 'soon' ? ' is-soon' : ''));
            state.textContent = status.label;

            var del = document.createElement('button');
            del.type = 'button';
            del.className = 'recur-del';
            del.setAttribute('data-recur-del', row.id);
            del.textContent = 'شيل';

            item.appendChild(main);
            item.appendChild(state);
            item.appendChild(del);
            list.appendChild(item);
        });
    }

    function fillRecurCategories() {
        var select = $('recurCat');
        if (!select || select.children.length) return;
        CATEGORIES.forEach(function (category) {
            var option = document.createElement('option');
            option.value = category.key;
            option.textContent = category.label;
            select.appendChild(option);
        });
        select.value = 'bills';
    }

    function bindRecurring() {
        var add = $('recurAdd');
        var form = $('recurForm');
        var saveBtn = $('recurSave');
        var cancel = $('recurCancel');
        var list = $('recurList');
        if (!add || !form) return;

        fillRecurCategories();

        add.addEventListener('click', function () {
            form.hidden = !form.hidden;
        });

        if (cancel) {
            cancel.addEventListener('click', function () {
                form.hidden = true;
            });
        }

        if (list) {
            list.addEventListener('click', function (event) {
                var button = event.target.closest ? event.target.closest('[data-recur-del]') : null;
                if (!button) return;
                var id = button.getAttribute('data-recur-del');
                var row = null;
                recurring = recurring.filter(function (entry) {
                    if (entry.id === id) {
                        row = entry;
                        return false;
                    }
                    return true;
                });
                if (saveRecurring()) toast('اتشال: ' + (row ? row.name : 'الالتزام'));
                renderRecurring();
            });
        }

        if (saveBtn) {
            saveBtn.addEventListener('click', function () {
                var name = String(($('recurName') || {}).value || '').replace(/\s+/g, ' ').trim();
                var amount = round2(Number(($('recurAmount') || {}).value) || 0);
                var cat = ($('recurCat') || {}).value || 'bills';
                var day = Math.min(28, Math.max(1, Number(($('recurDay') || {}).value) || 1));

                if (!name) {
                    toast('اكتب اسم الالتزام الأول.');
                    return;
                }
                if (amount <= 0) {
                    toast('اكتب مبلغ أكبر من صفر.');
                    return;
                }

                recurring.push({ id: uid(), name: name, amount: amount, cat: CATEGORY_KEYS[cat] ? cat : 'other', day: day, lastAdded: '' });
                if (!saveRecurring()) return;
                var added = applyRecurring();
                $('recurName').value = '';
                $('recurAmount').value = '';
                $('recurDay').value = '1';
                form.hidden = true;
                renderAll();
                toast(added.length
                    ? 'اتحفظ، واتضاف للشهر ده: ' + added[0].name + ' ' + fmt(added[0].amount) + ' ج.م'
                    : 'اتحفظ: ' + name + ' هيدخل لوحده يوم ' + day + ' من كل شهر.');
            });
        }
    }

    function recurringHeadsUp() {
        if (!recurring.length) return '';
        var soon = recurring.filter(function (row) {
            return recurStatus(row).state === 'soon';
        });
        if (!soon.length) return '';
        var first = soon[0];
        var label = recurStatus(first).label;
        var text = 'فاكر: ' + first.name + ' ' + fmt(first.amount) + ' ج.م ' + label;
        if (soon.length > 1) text += '، و' + (soon.length - 1) + ' كمان';
        return text;
    }

    var TAB_NAMES = ['home', 'table', 'reports', 'settings'];

    function showTab(name) {
        if (TAB_NAMES.indexOf(name) === -1) name = 'home';
        view.tab = name;
        Array.prototype.forEach.call(document.querySelectorAll('[data-pane]'), function (el) {
            el.classList.toggle('pane-off', el.getAttribute('data-pane') !== name);
        });
        Array.prototype.forEach.call(document.querySelectorAll('.tabbar [data-tab]'), function (btn) {
            var active = btn.getAttribute('data-tab') === name;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        if (name === 'table') renderTable();
        window.scrollTo(0, 0);
    }

    function syncTabbarHeight() {
        var bar = document.querySelector('.tabbar');
        if (!bar) return;
        var height = Math.round(bar.getBoundingClientRect().height);
        document.documentElement.style.setProperty('--tabbar-h', height + 'px');
    }

    function bindLangSwitch() {
        var btns = document.querySelectorAll('[data-lang]');
        var now = (window.MasareefI18n && window.MasareefI18n.lang) ? window.MasareefI18n.lang() : 'ar';
        for (var i = 0; i < btns.length; i++) {
            var btn = btns[i];
            if (btn.getAttribute('data-lang') === now) btn.classList.add('is-on');
            btn.addEventListener('click', function () {
                var pick = this.getAttribute('data-lang');
                if (window.MasareefI18n) window.MasareefI18n.setLang(pick);
            });
        }
    }


    /* ---------------- دليل التثبيت على الآيفون ---------------- */

    var INSTALL_HIDE_KEY = 'masareef-install-hide';

    function isIOSDevice() {
        var ua = navigator.userAgent || '';
        if (/iPad|iPhone|iPod/.test(ua)) return true;
        return navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1;
    }

    function isStandaloneApp() {
        try {
            if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
            if (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches) return true;
        } catch (e) { }
        return navigator.standalone === true;
    }

    /* جوه واتساب وانستجرام وفيسبوك: مفيش توكن Safari في الـ UA، والمتصفح ده مفيهوش إضافة للشاشة الرئيسية */
    function isIOSInAppBrowser() {
        var ua = navigator.userAgent || '';
        if (!isIOSDevice()) return false;
        if (/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua)) return true;
        return !/Safari\//.test(ua);
    }

    /* أيقونات خط رفيعة بلون التطبيق — مفيش ألوان نظام ولا رسومات جاهزة */
    var IG_SHARE_GLYPH = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">' +
        '<path d="M12 3.2v10.4M8.4 6.4 12 2.8l3.6 3.6M7.2 11.2H5.6A1.6 1.6 0 0 0 4 12.8v6A1.6 1.6 0 0 0 5.6 20.4h12.8A1.6 1.6 0 0 0 20 18.8v-6A1.6 1.6 0 0 0 18.4 11.2h-1.6"' +
        ' fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';

    var IG_COMPASS = '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">' +
        '<circle cx="12" cy="12" r="8.6" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
        '<path d="M15.4 8.6 10.6 10.6 8.6 15.4 13.4 13.4Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>' +
        '</svg>';

    var IG_MORE_GLYPH = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">' +
        '<circle cx="5.4" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/>' +
        '<circle cx="18.6" cy="12" r="1.7" fill="currentColor"/></svg>';

    var IG_ARROW_DOWN = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">' +
        '<path d="M12 3.5v15M6.4 12.9 12 18.6l5.6-5.7" fill="none" stroke="currentColor" stroke-width="1.9" ' +
        'stroke-linecap="round" stroke-linejoin="round"/></svg>';

    function igStep(html) {
        var li = document.createElement('li');
        li.className = 'ig-step';
        li.innerHTML = html;
        return li;
    }

    function bindInstallGuide() {
        var card = $('installGuide');
        if (!card) return;
        var hidden = false;
        try { hidden = localStorage.getItem(INSTALL_HIDE_KEY) === '1'; } catch (e) { }
        if (hidden || isStandaloneApp() || !isIOSDevice()) { card.hidden = true; return; }

        var inApp = isIOSInAppBrowser();
        var steps = $('igSteps');
        steps.innerHTML = '';

        if (inApp) {
            $('igEyebrow').textContent = 'انت جوه تطبيق تاني';
            $('igTitle').textContent = 'افتح اللينك في Safari الأول';
            $('igSub').textContent = 'المتصفح اللي فاتح بيه اللينك ده مفيهوش «إضافة إلى الشاشة الرئيسية».';
            $('igIcon').innerHTML = IG_COMPASS;
            steps.appendChild(igStep('<span class="ig-num">1</span><span class="ig-text">دوس على <b class="ig-glyph">' + IG_MORE_GLYPH + '</b> فوق، واختار «فتح في Safari».</span>'));
            steps.appendChild(igStep('<span class="ig-num">2</span><span class="ig-text">في Safari، اتبع خطوتين التثبيت.</span>'));
        } else {
            $('igEyebrow').textContent = 'على الآيفون';
            $('igTitle').textContent = 'ثبّت مصاريف على شاشتك الرئيسية';
            $('igSub').textContent = 'دوس مرتين وخلاص.';
            $('igIcon').innerHTML = IG_SHARE_GLYPH;
            steps.appendChild(igStep('<span class="ig-num">1</span><span class="ig-text">دوس على زر المشاركة <b class="ig-glyph">' + IG_SHARE_GLYPH + '</b></span>'));
            var point = document.createElement('div');
            point.className = 'ig-point';
            point.innerHTML = IG_ARROW_DOWN + '<span>في شريط Safari تحت</span>';
            steps.appendChild(point);
            steps.appendChild(igStep('<span class="ig-num">2</span><span class="ig-text">اختار «إضافة إلى الشاشة الرئيسية».</span>'));
        }

        card.hidden = false;
        var close = $('installGuideClose');
        if (close) {
            close.addEventListener('click', function () {
                card.hidden = true;
                try { localStorage.setItem(INSTALL_HIDE_KEY, '1'); } catch (e) { }
            });
        }
    }

    function bindTabs() {
        var bar = document.querySelector('.tabbar');
        if (!bar) return;
        syncTabbarHeight();
        window.addEventListener('resize', syncTabbarHeight);
        window.addEventListener('orientationchange', syncTabbarHeight);
        if (window.ResizeObserver) new ResizeObserver(syncTabbarHeight).observe(bar);
        bar.addEventListener('click', function (event) {
            var btn = event.target.closest ? event.target.closest('[data-tab]') : null;
            if (!btn) return;
            showTab(btn.getAttribute('data-tab'));
        });
    }

    function bindSearch() {
        var input = $('searchInput');
        var clearBtn = $('searchClear');
        if (!input) return;

        var timer = null;
        input.addEventListener('input', function () {
            clearTimeout(timer);
            timer = setTimeout(function () {
                view.query = input.value.trim();
                renderTable();
            }, 120);
        });

        input.addEventListener('search', function () {
            view.query = input.value.trim();
            renderTable();
        });

        if (clearBtn) {
            clearBtn.addEventListener('click', function () {
                input.value = '';
                view.query = '';
                renderTable();
                input.focus();
            });
        }
    }

    function renderChips() {
        var catChips = $('catChips');
        catChips.textContent = '';
        CATEGORIES.forEach(function (category) {
            var button = document.createElement('button');
            button.type = 'button';
            button.className = 'chip' + (view.cat === category.key ? ' is-active' : '');
            button.textContent = category.emoji + ' ' + category.label;
            button.setAttribute('data-cat', category.key);
            catChips.appendChild(button);
        });

        Array.prototype.forEach.call($('typeChips').children, function (button) {
            button.classList.toggle('is-active', (button.getAttribute('data-fixed') === '1') === view.fixed);
        });
        Array.prototype.forEach.call($('filters').children, function (button) {
            button.classList.toggle('is-active', button.getAttribute('data-filter') === view.filter);
        });
    }

    function renderAll() {
        renderMonthBar();
        renderSummary();
        renderIncome();
        renderUnpaid();
        renderTable();
        renderBreakdown();
        renderBudgets();
        renderRecurring();
        renderCompare();
        renderReview();
        renderChips();
    }

    /* ---------------- toast ---------------- */

    var toastTimer = null;

    function toast(message) {
        var el = $('toast');
        el.textContent = message;
        el.classList.add('is-visible');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
            el.classList.remove('is-visible');
        }, 2600);
    }

    /* ---------------- نسخة احتياطية (تصدير واسترجاع) ---------------- */

    /* ---------------- تنبيه النسخة الاحتياطية ---------------- */

    var reminderShown = false;

    function lastBackupAt() {
        try {
            var raw = localStorage.getItem(BACKUP_KEY);
            var ts = raw ? Number(raw) : 0;
            return isFinite(ts) && ts > 0 ? ts : 0;
        } catch (error) {
            return 0;
        }
    }

    function firstItemDate() {
        var best = 0;
        store.items.forEach(function (item) {
            var parts = String(item.day || '').split('-').map(Number);
            var ts = 0;
            if (parts[0] && parts[1] && parts[2]) {
                ts = new Date(parts[0], parts[1] - 1, parts[2]).getTime();
            } else if (isFinite(Number(item.ts))) {
                ts = Number(item.ts);
            }
            if (ts && (!best || ts < best)) best = ts;
        });
        return best;
    }

    function hideBackupReminder() {
        var box = $('backupReminder');
        if (box) box.hidden = true;
    }

    function markBackupDone() {
        try {
            localStorage.setItem(BACKUP_KEY, String(Date.now()));
        } catch (error) {
            /* مش مشكلة */
        }
        hideBackupReminder();
    }

    /* تنبيه واحد بس في كل فتحة للتطبيق، ومش بيظهر لو لسه مفيهوش بيانات */
    function maybeShowBackupReminder() {
        if (reminderShown) return;
        var box = $('backupReminder');
        if (!box || !store.items.length) return;
        var since = lastBackupAt() || firstItemDate();
        if (!since) return;
        if ((Date.now() - since) / 86400000 < BACKUP_REMIND_DAYS) return;
        reminderShown = true;
        box.hidden = false;
    }

    function bindBackupReminder() {
        var btn = $('reminderBackup');
        if (btn) {
            btn.addEventListener('click', function () {
                exportBackup();
            });
        }
        var excel = $('reminderExcel');
        if (excel) {
            excel.addEventListener('click', function () {
                exportXlsx();
            });
        }
        var close = $('reminderDismiss');
        if (close) close.addEventListener('click', hideBackupReminder);
    }

    function backupKey(item) {
        return [
            item.month || '',
            item.day || '',
            String(item.name || '').replace(/\s+/g, ' ').trim().toLowerCase(),
            round2(Number(item.amount) || 0)
        ].join('|');
    }

    function buildBackup() {
        var payload = {
            app: 'masareef',
            version: 1,
            exportedAt: new Date().toISOString(),
            income: store.income,
            items: store.items,
            budgets: budgets,
            recurring: recurring.map(function (row) {
                return { id: row.id, name: row.name, amount: row.amount, cat: row.cat, day: row.day, lastAdded: row.lastAdded };
            }),
            settings: {}
        };
        var cfg = tgConfig();
        if (cfg) payload.settings.telegramChat = cfg.chat;
        return payload;
    }

    function downloadBlob(blob, name) {
        try {
            var url = URL.createObjectURL(blob);
            var link = document.createElement('a');
            link.href = url;
            link.download = name;
            link.rel = 'noopener';
            document.body.appendChild(link);
            link.click();
            setTimeout(function () {
                URL.revokeObjectURL(url);
                if (link.parentNode) link.parentNode.removeChild(link);
            }, 1500);
            return true;
        } catch (error) {
            return false;
        }
    }

    function showBackupPanel(text) {
        var panel = $('backupPanel');
        var area = $('backupText');
        if (!panel || !area) return;
        if (typeof text === 'string') area.value = text;
        panel.hidden = false;
    }

    function exportBackup() {
        var json = JSON.stringify(buildBackup(), null, 2);
        var name = 'masareef-backup-' + P.todayISO() + '.json';
        var blob = new Blob([json], { type: 'application/json' });

        /* على الآيفون بنستخدم شيت المشاركة عشان «حفظ في الملفات» يشتغل من غير تحميل */
        var file = null;
        try {
            file = new File([blob], name, { type: 'application/json' });
        } catch (error) {
            file = null;
        }

        if (file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
            navigator.share({ files: [file], title: 'نسخة من بيانات مصاريف' }).then(function () {
                markBackupDone();
                toast('خدت نسخة من بياناتك.');
            }).catch(function (error) {
                if (error && error.name === 'AbortError') return;
                /* المستخدم قفل الشيت أو المشاركة مش شغالة: منعملش حاجة، النص موجود تحت */
            });
            showBackupPanel(json);
            return;
        }

        var downloaded = downloadBlob(blob, name);
        showBackupPanel(json);
        markBackupDone();
        toast(downloaded
            ? 'النسخة جاهزة — لو الملف مانزلش، انسخ النص من تحت.'
            : 'انسخ النص من تحت واحفظه في الملاحظات.');
    }

    function csvCell(value) {
        var text = String(value == null ? '' : value);
        if (/[",\n\r]/.test(text)) text = '"' + text.replace(/"/g, '""') + '"';
        return text;
    }

    function buildCsv() {
        var rows = [['التاريخ', 'الشهر', 'المصروف', 'المبلغ', 'التصنيف', 'النوع', 'مدفوع']];
        store.items.slice().sort(function (a, b) {
            if (a.day === b.day) return (b.ts || 0) - (a.ts || 0);
            return a.day < b.day ? 1 : -1;
        }).forEach(function (item) {
            rows.push([
                item.day || '',
                monthLabel(item.month),
                item.name,
                round2(Number(item.amount) || 0),
                catMeta(item.cat).label,
                item.fixed ? 'فاتورة أو اشتراك' : 'مصروف يومي',
                item.paid ? 'أيوه' : 'لأ'
            ]);
        });
        return '\ufeff' + rows.map(function (row) {
            return row.map(csvCell).join(',');
        }).join('\r\n');
    }

    function exportCsv() {
        if (!store.items.length) {
            toast('مفيش مصاريف تتصدّر لسه.');
            return;
        }
        var name = 'masareef-' + P.todayISO() + '.csv';
        var blob = new Blob([buildCsv()], { type: 'text/csv;charset=utf-8' });
        var file = null;
        try {
            file = new File([blob], name, { type: 'text/csv' });
        } catch (error) {
            file = null;
        }
        if (file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
            navigator.share({ files: [file], title: 'مصاريف CSV' }).then(function () {
                toast('ملف CSV جاهز.');
            }).catch(function () {
                /* المستخدم قفل الشيت: مفيش حاجة تتعمل */
            });
            return;
        }
        toast(downloadBlob(blob, name)
            ? 'نزّل ملف CSV.'
            : 'مش قادر أنزّل الملف هنا. جرّب من كروم.');
    }


    /* ---------------- تصدير Excel (.xlsx) من غير أي مكتبة ---------------- */

    function xmlEscape(text) {
        return String(text == null ? '' : text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    var CRC_TABLE = null;

    function crc32(bytes) {
        if (!CRC_TABLE) {
            CRC_TABLE = [];
            for (var n = 0; n < 256; n++) {
                var c = n;
                for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
                CRC_TABLE[n] = c >>> 0;
            }
        }
        var crc = 0xFFFFFFFF;
        for (var i = 0; i < bytes.length; i++) {
            crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ bytes[i]) & 0xFF];
        }
        return (crc ^ 0xFFFFFFFF) >>> 0;
    }

    function utf8Bytes(text) {
        if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(text);
        var out = [];
        for (var i = 0; i < text.length; i++) {
            var code = text.charCodeAt(i);
            if (code < 0x80) out.push(code);
            else if (code < 0x800) out.push(0xC0 | (code >> 6), 0x80 | (code & 63));
            else out.push(0xE0 | (code >> 12), 0x80 | ((code >> 6) & 63), 0x80 | (code & 63));
        }
        return new Uint8Array(out);
    }

    /* ملف zip من غير ضغط — كفاية تماماً لملف إكسل صغير */
    function zipStore(files) {
        var chunks = [];
        var central = [];
        var offset = 0;
        var u16 = function (v) { return [v & 255, (v >>> 8) & 255]; };
        var u32 = function (v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; };

        files.forEach(function (file) {
            var nameBytes = utf8Bytes(file.name);
            var data = file.data;
            var crc = crc32(data);
            var header = [].concat([0x50, 0x4b, 0x03, 0x04], u16(20), u16(0x0800), u16(0), u16(0), u16(0x21),
                u32(crc), u32(data.length), u32(data.length), u16(nameBytes.length), u16(0));
            chunks.push(new Uint8Array(header), nameBytes, data);
            central.push({ name: nameBytes, crc: crc, size: data.length, offset: offset });
            offset += header.length + nameBytes.length + data.length;
        });

        var centralStart = offset;
        central.forEach(function (entry) {
            var header = [].concat([0x50, 0x4b, 0x01, 0x02], u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21),
                u32(entry.crc), u32(entry.size), u32(entry.size), u16(entry.name.length), u16(0), u16(0),
                u16(0), u16(0), u32(0), u32(entry.offset));
            chunks.push(new Uint8Array(header), entry.name);
            offset += header.length + entry.name.length;
        });

        var end = [].concat([0x50, 0x4b, 0x05, 0x06], u16(0), u16(0), u16(central.length), u16(central.length),
            u32(offset - centralStart), u32(centralStart), u16(0));
        chunks.push(new Uint8Array(end));

        var total = 0;
        chunks.forEach(function (chunk) { total += chunk.length; });
        var out = new Uint8Array(total);
        var pos = 0;
        chunks.forEach(function (chunk) { out.set(chunk, pos); pos += chunk.length; });
        return out;
    }

    /* رقم اليوم في إكسل (من 1899-12-30) */
    function excelSerial(iso) {
        var parts = String(iso || '').split('-').map(Number);
        if (!parts[0] || !parts[1] || !parts[2]) return null;
        var ms = Date.UTC(parts[0], parts[1] - 1, parts[2]) - Date.UTC(1899, 11, 30);
        return Math.round(ms / 86400000);
    }

    function columnName(index) {
        var name = '';
        var n = index;
        while (n >= 0) {
            name = String.fromCharCode(65 + (n % 26)) + name;
            n = Math.floor(n / 26) - 1;
        }
        return name;
    }

    var XLSX_TYPES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        '</Types>';

    var XLSX_RELS = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        '</Relationships>';

    var XLSX_WORKBOOK = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        '<sheets><sheet name="المصاريف" sheetId="1" r:id="rId1"/></sheets>' +
        '</workbook>';

    var XLSX_WORKBOOK_RELS = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
        '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
        '</Relationships>';

    var XLSX_STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
        '<numFmts count="2"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd"/><numFmt numFmtId="165" formatCode="#,##0.00"/></numFmts>' +
        '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
        '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
        '<borders count="1"><border/></borders>' +
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
        '<cellXfs count="4">' +
        '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
        '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
        '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
        '<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
        '</cellXfs>' +
        '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
        '</styleSheet>';

    function xlsxRows() {
        var rows = [[
            { t: 'text', v: 'التاريخ', head: true },
            { t: 'text', v: 'الشهر', head: true },
            { t: 'text', v: 'المصروف', head: true },
            { t: 'text', v: 'المبلغ', head: true },
            { t: 'text', v: 'التصنيف', head: true },
            { t: 'text', v: 'النوع', head: true },
            { t: 'text', v: 'مدفوع', head: true }
        ]];

        store.items.slice().sort(function (a, b) {
            if (a.day === b.day) return (b.ts || 0) - (a.ts || 0);
            return a.day < b.day ? 1 : -1;
        }).forEach(function (item) {
            var serial = excelSerial(item.day);
            rows.push([
                serial === null ? { t: 'text', v: '' } : { t: 'date', v: serial },
                { t: 'text', v: monthLabel(item.month) },
                { t: 'text', v: item.name },
                { t: 'num', v: round2(Number(item.amount) || 0) },
                { t: 'text', v: catMeta(item.cat).label },
                { t: 'text', v: item.fixed ? 'فاتورة أو اشتراك' : 'مصروف يومي' },
                { t: 'text', v: item.paid ? 'أيوه' : 'لأ' }
            ]);
        });
        return rows;
    }

    function sheetXml(rows) {
        var body = rows.map(function (row, r) {
            var cells = row.map(function (cell, c) {
                var ref = columnName(c) + (r + 1);
                if (cell.t === 'num') return '<c r="' + ref + '" s="3"><v>' + (Number(cell.v) || 0) + '</v></c>';
                if (cell.t === 'date') return '<c r="' + ref + '" s="2"><v>' + cell.v + '</v></c>';
                var style = cell.head ? ' s="1"' : '';
                return '<c r="' + ref + '"' + style + ' t="inlineStr"><is><t xml:space="preserve">' + xmlEscape(cell.v) + '</t></is></c>';
            }).join('');
            return '<row r="' + (r + 1) + '">' + cells + '</row>';
        }).join('');

        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
            '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
            '<sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews>' +
            '<sheetFormatPr defaultRowHeight="15"/>' +
            '<cols><col min="1" max="1" width="12" customWidth="1"/><col min="2" max="2" width="14" customWidth="1"/>' +
            '<col min="3" max="3" width="34" customWidth="1"/><col min="4" max="4" width="14" customWidth="1"/>' +
            '<col min="5" max="5" width="16" customWidth="1"/><col min="6" max="6" width="20" customWidth="1"/>' +
            '<col min="7" max="7" width="10" customWidth="1"/></cols>' +
            '<sheetData>' + body + '</sheetData>' +
            '</worksheet>';
    }

    function buildXlsx() {
        var files = [
            { name: '[Content_Types].xml', text: XLSX_TYPES },
            { name: '_rels/.rels', text: XLSX_RELS },
            { name: 'xl/workbook.xml', text: XLSX_WORKBOOK },
            { name: 'xl/_rels/workbook.xml.rels', text: XLSX_WORKBOOK_RELS },
            { name: 'xl/styles.xml', text: XLSX_STYLES },
            { name: 'xl/worksheets/sheet1.xml', text: sheetXml(xlsxRows()) }
        ].map(function (file) {
            return { name: file.name, data: utf8Bytes(file.text) };
        });
        return new Blob([zipStore(files)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    }

    function exportXlsx() {
        if (!store.items.length) {
            toast('مفيش مصاريف تتصدّر لسه.');
            return;
        }
        var name = 'masareef-' + P.todayISO() + '.xlsx';
        var blob = buildXlsx();
        var file = null;
        try {
            file = new File([blob], name, { type: blob.type });
        } catch (error) {
            file = null;
        }
        if (file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
            navigator.share({ files: [file], title: 'مصاريف إكسل' }).then(function () {
                toast('ملف إكسل جاهز.');
            }).catch(function () {
                /* المستخدم قفل الشيت */
            });
            return;
        }
        toast(downloadBlob(blob, name)
            ? 'نزّل ملف إكسل.'
            : 'مش قادر أنزّل الملف هنا. جرّب من كروم.');
    }

    function copyBackupText() {
        var area = $('backupText');
        if (!area) return;
        var text = area.value;
        if (!text) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(function () {
                markBackupDone();
                toast('اتنسخ — الصقه في الملاحظات أو في التطبيق التاني.');
            }).catch(function () {
                area.focus();
                area.select();
                toast('النص اتحدد — دوس نسخ من القائمة.');
            });
            return;
        }
        area.focus();
        area.select();
        try {
            document.execCommand('copy');
            markBackupDone();
            toast('اتنسخ — الصقه في الملاحظات.');
        } catch (error) {
            toast('النص اتحدد — دوس نسخ من القائمة.');
        }
    }

    function restoreFromText() {
        var area = $('backupText');
        if (!area) return;
        var raw = String(area.value || '').trim();
        if (!raw) {
            toast('الصق النسخة في الخانة الأول.');
            return;
        }
        var data = null;
        try {
            data = JSON.parse(raw);
        } catch (error) {
            data = null;
        }
        var result = mergeBackup(data);
        if (!result) {
            toast('النص ده مش نسخة من بيانات مصاريف.');
            return;
        }
        if (!result.added && !result.income && !result.recurring && !result.budgets) {
            toast(result.skipped ? 'كل اللي في النسخة موجود عندك بالفعل.' : 'النسخة فاضية مفيش فيها حاجة.');
            return;
        }
        var message = 'اتضاف ' + result.added + (result.added === 1 ? ' مصروف' : ' مصاريف');
        if (result.income) message += ' ودخل ' + result.income + ' شهر';
        if (result.recurring) message += ' و' + result.recurring + ' التزام';
        if (result.budgets) message += ' و' + result.budgets + ' ميزانية';
        if (result.skipped) message += '، و' + result.skipped + ' كانوا موجودين';
        toast(message);
        area.value = '';
    }

    /* الدمج آمن: بيضيف اللي مش موجود، ومبيمسحش أي حاجة عندك */
    function mergeBackup(data) {
        if (!data || typeof data !== 'object' || !Array.isArray(data.items)) return null;

        var seenIds = {};
        var seenKeys = {};
        store.items.forEach(function (item) {
            seenIds[item.id] = true;
            seenKeys[backupKey(item)] = true;
        });

        var added = 0;
        var skipped = 0;

        data.items.forEach(function (raw) {
            if (!raw || typeof raw !== 'object') { skipped++; return; }
            var name = String(raw.name || '').replace(/\s+/g, ' ').trim();
            var amount = Number(raw.amount);
            if (!name || !isFinite(amount) || amount <= 0) { skipped++; return; }
            var day = /^\d{4}-\d{2}-\d{2}$/.test(String(raw.day || '')) ? String(raw.day) : '';
            var month = /^\d{4}-\d{2}$/.test(String(raw.month || '')) ? String(raw.month) : (day ? day.slice(0, 7) : '');
            if (!month) { skipped++; return; }

            var record = {
                id: typeof raw.id === 'string' && raw.id && !seenIds[raw.id] ? raw.id : uid(),
                month: month,
                name: name,
                amount: round2(amount),
                cat: CATEGORY_KEYS[raw.cat] ? raw.cat : 'other',
                fixed: raw.fixed === true,
                paid: raw.paid === true,
                day: day || (month + '-01'),
                ts: Number(raw.ts) || Date.now(),
                source: typeof raw.source === 'string' && raw.source ? raw.source : 'import'
            };

            var key = backupKey(record);
            if (seenIds[record.id] || seenKeys[key]) { skipped++; return; }
            seenIds[record.id] = true;
            seenKeys[key] = true;
            store.items.push(record);
            added++;
        });

        var incomeAdded = 0;
        if (data.income && typeof data.income === 'object') {
            Object.keys(data.income).forEach(function (month) {
                if (!/^\d{4}-\d{2}$/.test(month)) return;
                var value = Number(data.income[month]);
                if (!isFinite(value) || value <= 0) return;
                if (!store.income[month]) {
                    store.income[month] = round2(value);
                    incomeAdded++;
                }
            });
        }

        var budgetsAdded = 0;
        if (data.budgets && typeof data.budgets === 'object') {
            Object.keys(data.budgets).forEach(function (key) {
                if (!CATEGORY_KEYS[key]) return;
                var value = round2(Number(data.budgets[key]) || 0);
                if (value <= 0 || budgets[key]) return;
                budgets[key] = value;
                budgetsAdded++;
            });
            if (budgetsAdded) saveBudgets();
        }

        var recurringAdded = 0;
        if (Array.isArray(data.recurring)) {
            data.recurring.forEach(function (raw) {
                if (!raw || typeof raw !== 'object') return;
                var name = String(raw.name || '').replace(/\s+/g, ' ').trim();
                var amount = round2(Number(raw.amount) || 0);
                if (!name || amount <= 0) return;
                var day = Math.min(28, Math.max(1, Number(raw.day) || 1));
                var exists = recurring.some(function (row) {
                    return row.name === name && row.amount === amount && row.day === day;
                });
                if (exists) return;
                recurring.push({
                    id: uid(),
                    name: name,
                    amount: amount,
                    cat: CATEGORY_KEYS[raw.cat] ? raw.cat : 'other',
                    day: day,
                    lastAdded: ''
                });
                recurringAdded++;
            });
            if (recurringAdded) saveRecurring();
        }

        if (added || incomeAdded || budgetsAdded || recurringAdded) {
            save();
            renderAll();
        }

        return { added: added, skipped: skipped, income: incomeAdded, budgets: budgetsAdded, recurring: recurringAdded };
    }

    function importBackupFile(file) {
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
            var data = null;
            try {
                data = JSON.parse(String(reader.result || ''));
            } catch (error) {
                data = null;
            }
            var result = mergeBackup(data);
            if (!result) {
                toast('الملف ده مش نسخة من بيانات مصاريف.');
                return;
            }
            if (!result.added && !result.income && !result.recurring && !result.budgets) {
                toast(result.skipped ? 'كل اللي في الملف موجود عندك بالفعل.' : 'الملف فاضي مفيش فيه حاجة تتضاف.');
                return;
            }
            var message = 'اتضاف ' + result.added + (result.added === 1 ? ' مصروف' : ' مصاريف');
            if (result.income) message += ' ودخل ' + result.income + ' شهر';
            if (result.recurring) message += ' و' + result.recurring + ' التزام';
            if (result.budgets) message += ' و' + result.budgets + ' ميزانية';
            if (result.skipped) message += '، و' + result.skipped + ' كانوا موجودين';
            toast(message);
        };
        reader.onerror = function () {
            toast('مش قادر أقرا الملف ده.');
        };
        reader.readAsText(file);
    }

    function bindBackup() {
        var exportBtn = $('backupExport');
        var input = $('backupInput');
        if (exportBtn) {
            exportBtn.addEventListener('click', function () {
                exportBackup();
            });
        }
        if (input) {
            input.addEventListener('change', function () {
                var file = input.files && input.files[0];
                if (file) importBackupFile(file);
                setTimeout(function () {
                    try { input.value = ''; } catch (error) { /* مش مشكلة */ }
                }, 500);
            });
        }
        var xlsxBtn = $('xlsxExport');
        if (xlsxBtn) {
            xlsxBtn.addEventListener('click', function () {
                exportXlsx();
            });
        }
        var toggle = $('backupTextToggle');
        if (toggle) {
            toggle.addEventListener('click', function () {
                var panel = $('backupPanel');
                if (!panel) return;
                if (panel.hidden) {
                    var area = $('backupText');
                    if (area && !area.value) area.value = JSON.stringify(buildBackup(), null, 2);
                    panel.hidden = false;
                    if (area) area.focus();
                } else {
                    panel.hidden = true;
                }
            });
        }
        var copyBtn = $('backupCopy');
        if (copyBtn) copyBtn.addEventListener('click', copyBackupText);
        var restoreBtn = $('backupRestoreText');
        if (restoreBtn) restoreBtn.addEventListener('click', restoreFromText);
    }

    /* ---------------- telegram ---------------- */

    var TG_KEY = 'masareef.tg';
    var TG_CHAT_DEFAULT = '1125425409';
    var TG_API = 'https://api.telegram.org/bot';
    var tgWarned = false;

    function tgConfig() {
        try {
            var raw = localStorage.getItem(TG_KEY);
            if (!raw) return null;
            var data = JSON.parse(raw);
            if (!data || typeof data !== 'object') return null;
            var token = typeof data.token === 'string' ? data.token.trim() : '';
            if (!token) return null;
            var chat = String(data.chat || TG_CHAT_DEFAULT).trim() || TG_CHAT_DEFAULT;
            return { token: token, chat: chat };
        } catch (error) {
            return null;
        }
    }

    function tgStore(token, chat) {
        try {
            if (!token) localStorage.removeItem(TG_KEY);
            else localStorage.setItem(TG_KEY, JSON.stringify({ token: token, chat: chat }));
            return true;
        } catch (error) {
            return false;
        }
    }

    function tgMonthTotal(month) {
        var total = 0;
        store.items.forEach(function (item) {
            if (item.month === month) total += Number(item.amount) || 0;
        });
        return round2(total);
    }

    /* رسالة مقروءة فيها المبلغ والاسم والتصنيف والتاريخ وإجمالي الشهر */
    function tgText(record) {
        var month = record.month || String(record.day || '').slice(0, 7);
        var lines = [
            '💸 مصروف جديد',
            'المبلغ: ' + fmt(record.amount) + ' ج.م',
            'الحاجة: ' + record.name,
            'التصنيف: ' + catMeta(record.cat).label,
            'التاريخ: ' + (record.day ? dayLabel(record.day) + ' ' + record.day.slice(0, 4) : '')
        ];
        if (record.fixed) lines.push('النوع: فاتورة أو اشتراك');
        if (month) {
            lines.push('');
            lines.push('إجمالي ' + monthLabel(month) + ': ' + fmt(tgMonthTotal(month)) + ' ج.م');
        }
        return lines.join('\n');
    }

    /* بنبعت بـ GET عشان مفيش CORS preflight. التوكن مبيظهرش في أي لوج أو رسالة خطأ. */
    function tgRequest(url) {
        if (typeof window.fetch === 'function') {
            return window.fetch(url, {
                method: 'GET',
                mode: 'cors',
                cache: 'no-store',
                credentials: 'omit',
                referrerPolicy: 'no-referrer'
            }).then(function (res) {
                return { ok: res.ok, status: res.status };
            }).catch(function () {
                return { ok: false, status: 0 };
            });
        }
        var img = new Image();
        img.src = url;
        return Promise.resolve({ ok: true, status: 0 });
    }

    function tgSend(text, config) {
        var cfg = config || tgConfig();
        if (!cfg) return Promise.resolve({ ok: false, status: -1 });
        var url = TG_API + cfg.token + '/sendMessage' +
            '?chat_id=' + encodeURIComponent(cfg.chat) +
            '&text=' + encodeURIComponent(text) +
            '&disable_web_page_preview=true';
        return tgRequest(url);
    }

    function tgNotify(record) {
        var cfg = tgConfig();
        if (!cfg) return;
        tgSend(tgText(record), cfg).then(function (result) {
            if (result.ok || tgWarned) return;
            tgWarned = true;
            toast('المصروف اتحفظ، بس مش عارف يبعته على تليجرام. راجع التوكن في إعدادات تليجرام تحت.');
        });
    }

    function tgRender() {
        var input = $('tgToken');
        var chat = $('tgChat');
        var status = $('tgStatus');
        var clear = $('tgClear');
        if (!input || !chat || !status) return;
        var cfg = tgConfig();
        input.value = '';
        if (cfg) {
            input.placeholder = 'متسجل على الجهاز ده — اكتب توكن جديد لو عايز تغيّره';
            chat.value = cfg.chat;
            status.textContent = 'الإرسال شغال. كل مصروف بيتحفظ هيوصلك على تليجرام عند الشات ' + cfg.chat + '.';
            status.classList.add('is-on');
            if (clear) clear.hidden = false;
        } else {
            input.placeholder = 'الصق توكن البوت هنا';
            if (!String(chat.value || '').trim()) chat.value = TG_CHAT_DEFAULT;
            status.textContent = 'الإرسال مقفول. الصق توكن البوت واضغط «احفظ وشغّل».';
            status.classList.remove('is-on');
            if (clear) clear.hidden = true;
        }
    }

    function tgReport(result) {
        if (result.ok) {
            toast('تمام، هيبعتلك على تليجرام.');
            return;
        }
        if (result.status === 401 || result.status === 404) {
            toast('تليجرام رفض التوكن. اتأكد إنك ناسخه كامل ومفيهوش مسافة.');
            return;
        }
        if (result.status === 400) {
            toast('تليجرام رفض الرسالة. اتأكد من رقم الشات.');
            return;
        }
        toast('مش عارف يوصل لتليجرام. جرب تاني بعد شوية.');
    }

    function bindTelegram() {
        var saveBtn = $('tgSave');
        if (!saveBtn) return;

        saveBtn.addEventListener('click', function () {
            var input = $('tgToken');
            var chatInput = $('tgChat');
            var current = tgConfig();
            var token = String(input.value || '').trim().replace(/\s+/g, '');
            var chat = String(chatInput.value || '').trim();

            if (!token && current) token = current.token;

            if (!token) {
                toast('الصق توكن البوت الأول.');
                input.focus();
                return;
            }
            if (token.indexOf(':') === -1 || token.length < 20) {
                toast('شكل التوكن مش مظبوط. انسخه زي ما هو من BotFather.');
                return;
            }
            if (!/^(@[A-Za-z0-9_]{3,}|-?\d{4,})$/.test(chat)) {
                toast('رقم الشات لازم يكون أرقام بس (زي 1125425409).');
                return;
            }
            if (!tgStore(token, chat)) {
                toast('مش قادر أحفظ على الجهاز ده. يمكن التخزين مقفول في المتصفح.');
                return;
            }
            tgWarned = false;
            input.value = '';
            tgRender();
            tgSend('اتربط تمام ✅\nمن دلوقتي كل مصروف هيتحفظ هيوصلك هنا.', { token: token, chat: chat }).then(tgReport);
        });

        var testBtn = $('tgTest');
        if (testBtn) {
            testBtn.addEventListener('click', function () {
                if (!tgConfig()) {
                    toast('شغّل الإرسال الأول بالتوكن.');
                    return;
                }
                tgSend('تجربة من تطبيق مصاريف ✅').then(tgReport);
            });
        }

        var clearBtn = $('tgClear');
        if (clearBtn) {
            clearBtn.addEventListener('click', function () {
                tgStore('', TG_CHAT_DEFAULT);
                tgWarned = false;
                tgRender();
                toast('الإرسال على تليجرام اتقفل.');
            });
        }
    }

    /* ---------------- items ---------------- */

    function buildRecord(data) {
        var day = data.day || P.todayISO();
        var month = day.slice(0, 7);
        return {
            id: uid(),
            month: month,
            name: String(data.name || '').trim() || 'مصروف',
            amount: round2(Number(data.amount) || 0),
            cat: data.cat || 'other',
            fixed: !!data.fixed,
            paid: false,
            day: day,
            ts: Date.now(),
            source: data.source || ''
        };
    }

    function addItem(data) {
        var record = buildRecord(data);
        var before = catSpent(record.month, record.cat || 'other');
        store.items.unshift(record);
        save();
        if (record.month !== view.month) {
            view.month = record.month;
            saveMonth();
        }
        renderAll();
        var message = 'اتضاف: ' + record.name + ' ' + fmt(record.amount) + ' ج.م';
        var budget = budgetFor(record.cat || 'other');
        if (budget > 0) {
            var after = catSpent(record.month, record.cat || 'other');
            var pctBefore = (before / budget) * 100;
            var pctAfter = (after / budget) * 100;
            var label = catMeta(record.cat || 'other').label;
            if (pctAfter >= 100 && pctBefore < 100) {
                message += ' — عدّيت ميزانية ' + label;
            } else if (pctAfter >= 80 && pctBefore < 80) {
                message += ' — ' + label + ' وصل ' + Math.round(pctAfter) + '% من الميزانية';
            }
        }
        toast(message);
        tgNotify(record);
        return record;
    }

    function togglePaid(id) {
        store.items.forEach(function (item) {
            if (item.id === id) item.paid = !item.paid;
        });
        save();
        renderAll();
    }

    function removeItem(id) {
        if (view.confirmId !== id) {
            view.confirmId = id;
            clearTimeout(view.confirmTimer);
            view.confirmTimer = setTimeout(function () {
                view.confirmId = null;
                renderTable();
                renderUnpaid();
            }, 4000);
            renderTable();
            renderUnpaid();
            return;
        }
        store.items = store.items.filter(function (item) {
            return item.id !== id;
        });
        view.confirmId = null;
        clearTimeout(view.confirmTimer);
        save();
        renderAll();
        toast('اتمسح');
    }

    /* ---------------- صورة الفاتورة (OCR في المتصفح) ---------------- */

    var OCR_SRC = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
    var ocrScriptPromise = null;
    var ocrWorker = null;
    var photoBusy = false;

    function setPhotoStatus(text, progress) {
        var el = $('photoStatus');
        if (!el) return;
        if (!text) {
            el.hidden = true;
            el.textContent = '';
            return;
        }
        el.hidden = false;
        el.textContent = typeof progress === 'number' && progress > 0 && progress < 1
            ? text + ' ' + Math.round(progress * 100) + '%'
            : text;
    }

    function loadOcrScript() {
        if (ocrScriptPromise) return ocrScriptPromise;
        ocrScriptPromise = new Promise(function (resolve, reject) {
            var tag = document.createElement('script');
            tag.src = OCR_SRC;
            tag.async = true;
            tag.onload = function () { resolve(); };
            tag.onerror = function () {
                ocrScriptPromise = null;
                reject(new Error('ocr-script'));
            };
            document.head.appendChild(tag);
        });
        return ocrScriptPromise;
    }

    function getOcrWorker() {
        if (ocrWorker) return Promise.resolve(ocrWorker);
        return loadOcrScript().then(function () {
            if (!window.Tesseract || !window.Tesseract.createWorker) throw new Error('ocr-missing');
            return window.Tesseract.createWorker('ara+eng', 1, {
                logger: function (message) {
                    if (!message || !message.status) return;
                    if (message.status === 'loading tesseract core' || message.status === 'initializing tesseract') {
                        setPhotoStatus('بجهز القارئ أول مرة…', message.progress);
                    } else if (message.status === 'loading language traineddata') {
                        setPhotoStatus('بنزّل بيانات العربي أول مرة (بتاخد وقت)', message.progress);
                    } else if (message.status === 'initializing api') {
                        setPhotoStatus('بجهز القارئ…', message.progress);
                    }
                }
            });
        }).then(function (worker) {
            ocrWorker = worker;
            return worker;
        });
    }

    /* نكبّر الصورة قبل القراءة — الأرقام بتتقرا أحسن بكتير على 1600 بكسل */
    function receiptCanvas(file) {
        return new Promise(function (resolve, reject) {
            var url = URL.createObjectURL(file);
            var img = new Image();
            img.onload = function () {
                var target = 1600;
                var scale = target / img.width;
                if (scale < 0.2) scale = 0.2;
                if (scale > 3) scale = 3;
                var w = Math.round(img.width * scale);
                var h = Math.round(img.height * scale);
                var maxH = 2800;
                if (h > maxH) {
                    w = Math.round(w * maxH / h);
                    h = maxH;
                }
                var canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                URL.revokeObjectURL(url);
                resolve(canvas);
            };
            img.onerror = function () {
                URL.revokeObjectURL(url);
                reject(new Error('image'));
            };
            img.src = url;
        });
    }

    function readReceipt(file) {
        if (photoBusy || !file) return;
        photoBusy = true;
        setPhotoStatus('بقرأ الصورة…', 0);

        receiptCanvas(file).then(function (canvas) {
            setPhotoStatus('بقرأ الصورة…', 0);
            return getOcrWorker().then(function (worker) {
                return worker.recognize(canvas);
            });
        }).then(function (result) {
            var text = result && result.data ? String(result.data.text || '') : '';
            var parsed = P.parseReceipt ? P.parseReceipt(text, { today: P.todayISO() }) : null;
            photoBusy = false;
            setPhotoStatus('');

            if (!parsed || !parsed.ok) {
                openSheet({
                    amount: 0,
                    title: parsed && parsed.title ? parsed.title : '',
                    cat: parsed ? parsed.cat : 'other',
                    fixed: false,
                    day: P.todayISO(),
                    transcript: 'صورة فاتورة — مقدرتش أطلع المبلغ'
                });
                toast('مقدرتش أطلع المبلغ من الصورة. اكتبه بنفسك.');
                return;
            }

            openSheet({
                amount: parsed.amount,
                title: parsed.title,
                cat: parsed.cat,
                fixed: false,
                day: parsed.day,
                transcript: parsed.totalLine ? 'صورة: ' + parsed.totalLine : 'صورة فاتورة'
            });
            if (parsed.warnings && parsed.warnings.length) {
                toast('راجع المبلغ قبل الحفظ — الرقم ده اتقرأ من صورة.');
            }
        }).catch(function () {
            photoBusy = false;
            setPhotoStatus('');
            toast('مش قادر أقرا الصورة. جرب صورة أوضح أو أقرب، وتأكد إن فيه نت.');
        });
    }

    function bindPhoto() {
        var input = $('photoInput');
        if (!input) return;
        /* الزرار بقى <label> فـ iOS بيفتح الكاميرا بنفسه من غير ما نعتمد على input.click */
        input.addEventListener('change', function () {
            var file = input.files && input.files[0];
            if (file) readReceipt(file);
            /* نصفّر الخانة عشان لو اختار نفس الصورة تاني أو إلغى، تشتغل عادي */
            setTimeout(function () {
                try { input.value = ''; } catch (error) { /* مش مشكلة */ }
            }, 500);
        });
    }

    /* ---------------- voice ---------------- */

    var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    var recognition = null;
    var listening = false;      /* المايك شغال فعلاً */
    var starting = false;       /* اتضغط عليه وبنستنى إنه يبدأ */
    var stopping = false;       /* اتطلب وقف وبنستنى النتيجة */
    var userStopped = false;
    var finalText = '';
    var interimText = '';
    var errored = false;
    var silenceTimer = null;
    var maxTimer = null;
    var stopReason = '';
    var micIssue = null;        /* سبب فشل طلب المايك من getUserMedia */
    var heldStream = null;      /* ستريم ماسك المايك لو لسه ما اتقفلش */
    var retried = false;        /* جربنا تاني تلقائي مرة واحدة؟ */
    var NO_SPEECH_MS = 8000;
    var SILENCE_MS = 5000;
    var MAX_MS = 20000;
    var APP_DOWNLOAD = './masareef-latest.apk';

    /* ---------------- التعرف على الصوت على السيرفر ---------------- */
    /* سيب اللينك فاضي لحد ما الـ Worker ينتشر. وهو فاضي، الموقع بيستخدم محرك المتصفح بس. */
    /* لغة الواجهة الحالية: ar أو en (الافتراضي عربي) */
    function currentLang() {
        try {
            var saved = localStorage.getItem('masareef-lang');
            if (saved === 'en' || saved === 'ar') return saved;
        } catch (e) { }
        /* من غير اختيار محفوظ: سيب السيرفر يكتشف اللغة، بيجيب العربي والإنجليزي صح */
        return 'auto';
    }

    var STT_ENDPOINT = 'https://masareef-stt.masareef-hosny.workers.dev/';
    /* مفتاح مشترك مع الـ Worker، لازم يتغير في الملفين مع بعض */
    var STT_TOKEN_KEY = 'masareef-stt-2026-12';
    var STT_TIMEOUT_MS = 20000;
    var STT_MAX_BYTES = 6 * 1024 * 1024;
    var STT_LIMIT_MS = 20000;
    var sttPreferred = false;    /* اتقرر نستخدم السيرفر في الجلسة دي */
    var uploading = false;
    var recorder = null;
    var recChunks = [];
    var recStream = null;
    var recTimer = null;
    var recArmed = false;        /* بنستنى إذن المايك قبل ما نسجل */
    var sttBlockedUntil = 0;
    var sttStage = '';
    var recStartedAt = 0;          /* آخر مرحلة وصلها الطلب، بتظهر في سطر الخطأ */     /* خدمة الصوت مش متاحة لحد الوقت ده */

    function sttAvailable() {
        return !!STT_ENDPOINT &&
            !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) &&
            typeof window.MediaRecorder === 'function';
    }

    /* خدمة الصوت وقفت (حد يومي أو مزنوقة): بنقول له يكتب بنفسه بدل زرار ميت */
    function sttIsBlocked() {
        return Date.now() < sttBlockedUntil;
    }

    function blockStt(ms) {
        sttBlockedUntil = Date.now() + ms;
    }

    function msToUtcMidnight() {
        var now = new Date();
        var next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0, 0);
        return Math.max(next - now.getTime(), 60000);
    }

    function sttUnavailable(code, text) {
        setListening(false);
        setMicNote('');
        voiceError(text || 'خدمة الصوت وقفت مؤقتًا. اكتب المصروف بنفسك تحت، وهترجع تشتغل لوحدها بعد منتصف الليل بتوقيت جرينتش.', { code: code, transcript: '' });
    }

    function sttCryptoReady() {
        return !!(window.crypto && window.crypto.subtle && window.TextEncoder);
    }

    /* توكن موقّع بالوقت و nonce: الـ Worker بيرفض أي طلب من غيره أو مكرر */
    function sttToken() {
        if (!sttCryptoReady()) return Promise.resolve('');
        var time = String(Date.now());
        var bytes = new Uint8Array(8);
        window.crypto.getRandomValues(bytes);
        var nonce = Array.prototype.map.call(bytes, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
        var encoder = new window.TextEncoder();
        return window.crypto.subtle.importKey('raw', encoder.encode(STT_TOKEN_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
            .then(function (key) {
                return window.crypto.subtle.sign('HMAC', key, encoder.encode(time + '.' + nonce));
            })
            .then(function (signature) {
                var hex = Array.prototype.map.call(new Uint8Array(signature), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
                return time + '.' + nonce + '.' + hex;
            })
            .catch(function () { return ''; });
    }

    /* كروم على أندرويد محرك التعرف اللي جواه معطوب على مستوى النظام، فبنبدأ بالسيرفر هناك */
    function sttDefaultForThisDevice() {
        var ua = navigator.userAgent || '';
        return /Android/i.test(ua) && /Chrome\/|Chromium\//.test(ua);
    }

    /* تنظيف نص التحويل: أرقام عربية للاتينية، تشكيل وتطويل، وأرقام مكتوبة بفصحى */
    function normalizeTranscript(text) {
        var t = String(text || '');
        t = t.replace(/[\u0640\u064B-\u0652\u0670]/g, '');
        t = t.replace(/[\u200B-\u200F\u202A-\u202E]/g, '');
        t = t.replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); });
        t = t.replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); });
        t = t.replace(/\u066B/g, '.').replace(/\u066C/g, '');
        t = t.replace(/[،؛]/g, ' ');
        var words = [
            ['خمسمائة', '500'], ['خمسمائه', '500'], ['ثلاثمائة', '300'], ['ثلاثمائه', '300'],
            ['أربعمائة', '400'], ['أربعمائه', '400'], ['ستمائة', '600'], ['ستمائه', '600'],
            ['سبعمائة', '700'], ['سبعمائه', '700'], ['ثمانمائة', '800'], ['ثمانمائه', '800'],
            ['تسعمائة', '900'], ['تسعمائه', '900'], ['مائتان', '200'], ['مئتان', '200'],
            ['مائة', '100'], ['مئة', '100'],
            ['ثلاثة آلاف', '3000'], ['خمسة آلاف', '5000'], ['عشرة آلاف', '10000'],
            ['آلاف', 'الاف'], ['ألف', 'الف']
        ];
        for (var i = 0; i < words.length; i++) t = t.split(words[i][0]).join(words[i][1]);
        return t.replace(/\s+/g, ' ').trim();
    }

    function stopRecorderStream() {
        if (recTimer) {
            clearTimeout(recTimer);
            recTimer = null;
        }
        if (recStream) {
            try {
                recStream.getTracks().forEach(function (track) { track.stop(); });
            } catch (error) { /* ignore */ }
            recStream = null;
        }
    }

    function recorderMime() {
        var list = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac', 'audio/ogg;codecs=opus'];
        if (!window.MediaRecorder || !window.MediaRecorder.isTypeSupported) return '';
        for (var i = 0; i < list.length; i++) {
            if (window.MediaRecorder.isTypeSupported(list[i])) return list[i];
        }
        return '';
    }

    function recorderFailed() {
        stopRecorderStream();
        recorder = null;
        recArmed = false;
        starting = false;
        setListening(false);
        setMicNote('');
        voiceError('مش قادر أبدأ التسجيل على المتصفح ده. جرّب تكتب المصروف بنفسك تحت.', { code: 'recorder-failed' });
    }

    function startRecorder() {
        clearVoiceError();
        stopReason = '';
        micIssue = null;
        recArmed = true;
        starting = true;
        setListening(true);
        $('voiceLiveText').textContent = 'بسمعك… قول المصروف.';
        setMicNote('الصوت بيتبعت للسيرفر يحوّله نص، ومش بيتخزن هناك.');

        var devices = navigator.mediaDevices;
        devices.getUserMedia({ audio: true }).then(function (stream) {
            if (!recArmed) {
                try {
                    stream.getTracks().forEach(function (track) { track.stop(); });
                } catch (error) { /* ignore */ }
                return;
            }
            recStream = stream;
            var mime = recorderMime();
            try {
                recorder = mime ? new window.MediaRecorder(stream, { mimeType: mime }) : new window.MediaRecorder(stream);
            } catch (error) {
                recorderFailed();
                return;
            }
            recChunks = [];
            recStartedAt = Date.now();
            recorder.ondataavailable = function (event) {
                if (event && event.data && event.data.size) recChunks.push(event.data);
            };
            recorder.onstop = function () {
                var type = (recorder && recorder.mimeType) || (recChunks[0] && recChunks[0].type) || 'audio/webm';
                var blob = new Blob(recChunks, { type: type });
                recChunks = [];
                stopRecorderStream();
                recorder = null;
                recArmed = false;
                sendAudio(blob);
            };
            try {
                /* timeslice: بناخد بيانات كل نص ثانية، فلو التسجيل اتقطع ما نضيعش كله */
                recorder.start(500);
            } catch (error) {
                recorderFailed();
                return;
            }
            recArmed = false;
            starting = false;
            setListening(true);
            armMax();
            recTimer = setTimeout(function () {
                recTimer = null;
                stopVoice('max');
            }, STT_LIMIT_MS);
        }).catch(function (error) {
            recArmed = false;
            starting = false;
            setListening(false);
            setMicNote('');
            var info = micErrorInfo(error);
            voiceError(info.text, { code: info.code, app: info.app });
        });
    }

    function sttAbort(ms) {
        var controller = typeof window.AbortController === 'function' ? new window.AbortController() : null;
        var timer = setTimeout(function () {
            if (controller) {
                try {
                    controller.abort();
                } catch (error) { /* ignore */ }
            }
        }, ms);
        return { signal: controller ? controller.signal : undefined, clear: function () { clearTimeout(timer); } };
    }

    /* طلب خفيف قبل أي رفع: بيفرّق بين مشكلة شبكة أو CORS وبين مشكلة الرفع نفسه */
    function sttProbe() {
        var started = Date.now();
        var guard = sttAbort(4000);
        return fetch(STT_ENDPOINT + '?probe=1', { method: 'GET', cache: 'no-store', signal: guard.signal })
            .then(function (response) {
                guard.clear();
                sttStage += ' probe:' + response.status + '/' + (Date.now() - started);
                return true;
            })
            .catch(function (error) {
                guard.clear();
                sttStage += ' probe:' + ((error && error.name === 'AbortError') ? 'timeout' : 'fail') + '/' + (Date.now() - started);
                return false;
            });
    }

    function postAudio(blob, attempt) {
        return sttToken().then(function (token) {
            var headers = { 'content-type': blob.type || 'audio/webm' };
            if (token) {
                headers['x-masareef-token'] = token;
            } else {
                sttStage += ' token:none';
            }
            var started = Date.now();
            var guard = sttAbort(STT_TIMEOUT_MS);
            var sttLang = currentLang();
            return fetch(STT_ENDPOINT + '?lang=' + encodeURIComponent(sttLang), {
                method: 'POST',
                headers: headers,
                body: blob,
                signal: guard.signal
            }).then(function (response) {
                guard.clear();
                sttStage += ' post' + attempt + ':' + response.status + '/' + (Date.now() - started);
                return response.json().then(function (data) {
                    return { status: response.status, ok: response.ok, data: data || {} };
                }, function () {
                    return { status: response.status, ok: response.ok, data: {} };
                });
            }).catch(function (error) {
                guard.clear();
                sttStage += ' post' + attempt + ':' + ((error && error.name === 'AbortError') ? 'timeout' : 'fail') + '/' + (Date.now() - started);
                throw error;
            });
        });
    }

    /* فحص محلي للتسجيل قبل أي رفع: نفك الصوت ونقيس مدته الحقيقية */
    function validateRecording(blob) {
        return new Promise(function (resolve) {
            var bytes = blob.size;
            var mime = String(blob.type || '');
            var kind = /webm/.test(mime) ? 'webm' : /mp4|m4a|aac/.test(mime) ? 'mp4'
                : /ogg/.test(mime) ? 'ogg' : /wav/.test(mime) ? 'wav' : (mime || 'unknown');
            var done = function (ok, reason, durMs) { resolve({ ok: ok, reason: reason, bytes: bytes, kind: kind, durMs: durMs || 0 }); };
            var Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx || typeof blob.arrayBuffer !== 'function') { done(true, 'unchecked', 0); return; }
            var ctx = null;
            blob.arrayBuffer().then(function (buf) {
                return new Promise(function (res, rej) {
                    ctx = new Ctx();
                    var maybe = ctx.decodeAudioData(buf.slice(0), res, rej);
                    if (maybe && maybe.then) maybe.then(res, rej);
                });
            }).then(function (audio) {
                var durMs = Math.round(((audio && audio.duration) || 0) * 1000);
                if (ctx && ctx.close) { try { ctx.close(); } catch (e) { } }
                if (!durMs) { done(false, 'no-duration', 0); return; }
                if (durMs < 300) { done(false, 'too-short', durMs); return; }
                done(true, '', durMs);
            }).catch(function () {
                if (ctx && ctx.close) { try { ctx.close(); } catch (e) { } }
                done(false, 'undecodable', 0);
            });
        });
    }

    function sendAudio(blob) {
        if (!blob || !blob.size) {
            uploading = false;
            setListening(false);
            voiceError('ماسمعتش حاجة. دوس على المايك تاني وقول المصروف.', { code: 'recorder-empty', transcript: '' });
            return;
        }
        setMicNote('بفحص التسجيل…');
        validateRecording(blob).then(function (info) {
            setMicNote('');
            if (!info.ok) {
                uploading = false;
                setListening(false);
                var where = info.durMs + 'ms/' + info.bytes + 'b/' + info.kind;
                if (info.reason === 'too-short') {
                    voiceError('التسجيل قصير أوي. دوس على المايك وقول المصروف كامل.', { code: 'rec-too-short · ' + where, transcript: '' });
                } else {
                    voiceError('المتصفح مسجلش صوت سليم المرة دي. دوس على المايك تاني، أو اكتب المصروف بنفسك تحت.', {
                        code: 'rec-' + info.reason + ' · ' + where,
                        transcript: '',
                        retry: function () { sendAudio(blob); }
                    });
                }
                return;
            }
            sendAudioValidated(blob, info);
        });
    }

    function sendAudioValidated(blob, recInfo) {
        if (!blob || !blob.size) {
            uploading = false;
            setListening(false);
            voiceError('ماسمعتش حاجة. دوس على المايك تاني وقول المصروف.', { code: 'recorder-empty', transcript: '' });
            return;
        }
        var recordedMs = recStartedAt ? (Date.now() - recStartedAt) : 0;
        recStartedAt = 0;
        if (recordedMs && recordedMs < 700) {
            uploading = false;
            setListening(false);
            voiceError('التسجيل قصير أوي. دوس على المايك وقول المصروف كامل.', { code: 'recorder-too-short', transcript: '' });
            return;
        }
        if (blob.size > STT_MAX_BYTES) {
            uploading = false;
            setListening(false);
            voiceError('التسجيل طويل أوي. جرّب تسجل جملة أقصر.', { code: 'recorder-too-big', transcript: '' });
            return;
        }
        uploading = true;
        sttStage = recInfo ? ('rec:' + recInfo.durMs + 'ms/' + recInfo.bytes + 'b/' + recInfo.kind) : '';
        setStopping('tap');
        $('voiceLiveText').textContent = 'ببعت الصوت… بستنى النص.';
        $('voiceHint').textContent = 'ثانية واحدة…';

        sttProbe().then(function (probeOk) {
            if (!probeOk) return null;
            /* محاولة تانية أوتوماتيك: النت على الموبايل بيقطع الطلب الأول كتير */
            return postAudio(blob, 1).catch(function () {
                return postAudio(blob, 2);
            });
        }).then(function (result) {
            if (!result || result.ok || result.status < 500) return result;
            /* خطأ من السيرفر: محاولة أخيرة قبل ما نقول له إنها فشلت */
            return postAudio(blob, 3).catch(function () { return result; });
        }).then(function (result) {
            if (!result) {
                uploading = false;
                setListening(false);
                setMicNote('');
                voiceError('مش قادر أوصل لخدمة الصوت من الشبكة دي. اكتب المصروف بنفسك تحت، وجرب الصوت تاني لما النت يظبط.', { code: 'stt-probe-fail · ' + sttStage, transcript: '' });
                return;
            }
            uploading = false;
            setListening(false);
            setMicNote('');
            if (!result.ok) {
                sttPreferred = false;
                var errCode = (result.data && result.data.error) || '';
                var detail = (result.data && result.data.detail) ? String(result.data.detail).slice(0, 90) : '';
                var codeSuffix = ' · ' + sttStage + (detail ? ' · ' + detail : '');
                if (errCode === 'unreadable-audio' || /decode/i.test(detail)) {
                    voiceError('التسجيل مش مقروء. سجّل تاني وخلّي المايك قريب منك.', { code: 'stt-unreadable · ' + sttStage + (detail ? ' · ' + detail : ''), transcript: '' });
                    return;
                }
                if (errCode === 'quota' || errCode === 'budget' || errCode === 'rate-limited') {
                    blockStt(msToUtcMidnight());
                    sttUnavailable('stt-' + errCode + codeSuffix);
                    return;
                }
                if (errCode === 'capacity') {
                    blockStt(2 * 60 * 1000);
                    sttUnavailable('stt-capacity' + codeSuffix, 'خدمة الصوت مشغولة دلوقتي. اكتب المصروف بنفسك تحت، وجرب الصوت تاني بعد شوية.');
                    return;
                }
                if (result.status === 401 || result.status === 403) {
                    sttUnavailable('stt-' + result.status + codeSuffix, 'خدمة الصوت رفضت الطلب. اكتب المصروف بنفسك تحت.');
                    return;
                }
                voiceError('السيرفر مش قادر يحوّل الصوت دلوقتي. جرّب تبع التسجيل تاني، أو اكتب المصروف بنفسك تحت.', {
                    code: 'stt-' + result.status + codeSuffix,
                    transcript: '',
                    retry: function () { sendAudio(blob); }
                });
                return;
            }
            sttBlockedUntil = 0;
            var text = normalizeTranscript(result.data.text || '');
            if (!text) {
                voiceError('السيرفر مسمعش كلام في التسجيل. قرّب من المايك وجرب تاني.', { code: 'stt-empty · ' + sttStage, retry: function () { sendAudio(blob); } });
                return;
            }
            sttPreferred = true;
            handleTranscript(text);
        }).catch(function () {
            uploading = false;
            setListening(false);
            setMicNote('');
            sttPreferred = false;
            voiceError('مش قادر أبعت التسجيل للسيرفر. اتأكد من النت وجرب تاني.', {
                code: 'stt-upload-fail · ' + sttStage,
                transcript: '',
                retry: function () { sendAudio(blob); }
            });
        });
    }

    function voiceError(message, options) {
        options = options || {};
        var box = $('voiceError');
        box.textContent = '';
        box.hidden = false;
        box.appendChild(document.createTextNode(message + ' '));
        if (options.transcript !== undefined) {
            var link = document.createElement('button');
            link.type = 'button';
            link.className = 'link-btn';
            link.textContent = 'افتح الفورم واكتبه بنفسك';
            link.addEventListener('click', function () {
                $('nameInput').value = options.transcript;
                $('amountInput').focus();
                box.hidden = true;
            });
            box.appendChild(link);
        }
        if (options.retry) {
            var again = document.createElement('button');
            again.type = 'button';
            again.className = 'link-btn';
            again.textContent = 'جرّب تبع التسجيل تاني';
            again.addEventListener('click', function () {
                box.hidden = true;
                options.retry();
            });
            box.appendChild(again);
        }
        if (options.app) {
            var appLink = document.createElement('button');
            appLink.type = 'button';
            appLink.className = 'link-btn';
            appLink.textContent = 'نزّل التطبيق وقول المصروف بصوتك من هناك';
            appLink.addEventListener('click', function () {
                window.location.href = APP_DOWNLOAD;
            });
            box.appendChild(appLink);
        }
        if (options.code) {
            var code = document.createElement('span');
            code.className = 'voice-code';
            code.textContent = options.code + ' · mic=' + lastPermState + ' · ' + BUILD;
            box.appendChild(code);
        }
    }

    function clearVoiceError() {
        var box = $('voiceError');
        box.hidden = true;
        box.textContent = '';
    }

    var MIC_PROMPT_KEY = 'masareef.micPrompts';
    var lastPermState = 'unknown';   /* آخر حالة إذن شافها التطبيق، بتظهر في سطر الخطأ */

    function isInAppBrowser() {
        var ua = navigator.userAgent || '';
        return /WhatsApp|FBAN|FBAV|Instagram|Line\/|Snapchat/i.test(ua);
    }

    /* الآيفون ليه حكاية لوحده: التعرف على الصوت بيشتغل في Safari بس،
       وفي أي متصفح تاني أو جوه تطبيق (WKWebView) بيكون موجود بالاسم وبس. */
    function detectPlatform() {
        var ua = navigator.userAgent || '';
        var ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        var otherIOSBrowser = /CriOS|FxiOS|EdgiOS|OPiOS|GSA\//i.test(ua);
        var safari = /Safari\//.test(ua) && !/Chrome|Chromium|Android/i.test(ua) && !otherIOSBrowser;
        var inApp = isInAppBrowser();
        var standalone = (navigator.standalone === true) || !!(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
        return {
            ios: ios,
            safari: safari,
            inApp: inApp,
            webview: ios && (otherIOSBrowser || inApp),
            standalone: standalone
        };
    }

    var platformInfo = detectPlatform();

    function micPromptCount() {
        try {
            return parseInt(localStorage.getItem(MIC_PROMPT_KEY) || '0', 10) || 0;
        } catch (error) {
            return 0;
        }
    }

    function bumpMicPromptCount() {
        try {
            localStorage.setItem(MIC_PROMPT_KEY, String(micPromptCount() + 1));
        } catch (error) { /* ignore */ }
    }

    function setMicNote(text) {
        var note = $('micNote');
        if (!note) return;
        note.textContent = text || '';
        note.hidden = !text;
    }

    function clearVoiceTimers() {
        if (silenceTimer) {
            clearTimeout(silenceTimer);
            silenceTimer = null;
        }
        if (maxTimer) {
            clearTimeout(maxTimer);
            maxTimer = null;
        }
    }

    function armSilence(ms) {
        if (silenceTimer) clearTimeout(silenceTimer);
        silenceTimer = setTimeout(function () {
            silenceTimer = null;
            stopVoice('silence');
        }, ms);
    }

    function armMax() {
        if (maxTimer) clearTimeout(maxTimer);
        maxTimer = setTimeout(function () {
            maxTimer = null;
            stopVoice('max');
        }, MAX_MS);
    }

    function setListening(on) {
        listening = on;
        var btn = $('micBtn');
        btn.classList.toggle('is-listening', on);
        btn.classList.remove('is-stopping');
        btn.setAttribute('aria-label', on ? 'وقف التسجيل' : 'سجّل مصروف بالصوت');
        $('voiceLive').hidden = !on;
        if (on) {
            $('voiceLiveText').textContent = 'بسمعك… قول المصروف.';
            $('voiceHint').textContent = 'دوس على المايك تاني لو عايز توقف.';
        } else {
            $('voiceHint').textContent = 'مثلاً: «صرفت ٣٠٠ بنزين» أو «خمسمية أكل»';
        }
    }

    function setStopping(reason) {
        var btn = $('micBtn');
        btn.classList.remove('is-listening');
        btn.classList.add('is-stopping');
        btn.setAttribute('aria-label', 'سجّل مصروف بالصوت');
        $('voiceLive').hidden = false;
        if (reason === 'max') {
            $('voiceLiveText').textContent = 'وصلنا أقصى مدة… بقرأ اللي قلته.';
        } else if (reason === 'silence') {
            $('voiceLiveText').textContent = 'سكتّ… بقرأ اللي قلته.';
        } else {
            $('voiceLiveText').textContent = 'بطّلت التسجيل… بقرأ اللي قلته.';
        }
        $('voiceHint').textContent = 'بستنى النتيجة…';
    }

    /* بنقفل أي جلسة قديمة الأول عشان ما تفضلش ماسكة المايك */
    function releasePreviousRecognition() {
        if (heldStream) {
            try {
                heldStream.getTracks().forEach(function (track) { track.stop(); });
            } catch (error) { /* ignore */ }
            heldStream = null;
        }
        if (!recognition) return;
        try {
            recognition.onstart = null;
            recognition.onresult = null;
            recognition.onerror = null;
            recognition.onend = null;
            recognition.abort();
        } catch (error) { /* ignore */ }
        recognition = null;
    }

    function resetAttemptState() {
        clearVoiceTimers();
        starting = false;
        stopping = false;
        finalText = '';
        interimText = '';
        errored = false;
        stopReason = '';
    }

    function stopVoice(reason) {
        if (stopping) return;
        if (!starting && !listening) return;
        stopping = true;
        stopReason = reason || 'tap';
        if (reason === 'tap') userStopped = true;
        clearVoiceTimers();
        setStopping(reason);
        if (recArmed) {
            /* لسه بنستنى إذن المايك: بنلغي الطلب بدل ما نسجل */
            recArmed = false;
            stopRecorderStream();
            resetAttemptState();
            setListening(false);
            setMicNote('');
            return;
        }
        if (recorder) {
            var stalled = recorder;
            try {
                recorder.stop();
            } catch (error) { /* ignore */ }
            /* لو التسجيل ما خلصش في 6 ثواني، بنقول له بدل ما يقف مستني */
            recTimer = setTimeout(function () {
                recTimer = null;
                if (!uploading && recorder === stalled) {
                    recorder = null;
                    recArmed = false;
                    stopRecorderStream();
                    setListening(false);
                    voiceError('التسجيل ما خلصش. جرب تاني أو اكتب المصروف بنفسك تحت.', { code: 'stt-recorder-stalled', transcript: '' });
                }
            }, 6000);
            return;
        }
        try {
            recognition.stop();
        } catch (error) {
            /* لسه بيبدأ، هنوقفه أول ما يبدأ في onstart */
        }
    }

    /* كل سبب فشل ليه رسالة واسم خطأ بنفسه، عشان نعرف المشكلة من صورة شاشة */
    function micErrorInfo(error) {
        var name = (error && error.name) || 'UnknownError';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
            return {
                text: 'المتصفح مش سامح للموقع يستخدم المايك. اضغط على أيقونة الإعدادات أو علامة القفل جنب عنوان الموقع فوق، اختار «الأذونات» Permissions، فعّل «المايك» Microphone، ارجع للصفحة واعمل تحديث، وبعدين دوس على المايك تاني.',
                code: name,
                app: false,
                blocked: true
            };
        }
        if (name === 'SecurityError') {
            return {
                text: 'المتصفح رافض المايك لأسباب أمان. اتأكد إن الموقع فاتح على https وإن إعدادات المتصفح مش ممانعة المايك.',
                code: name,
                app: true,
                blocked: true
            };
        }
        if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
            return {
                text: 'المتصفح مش لاقي مايك متاح دلوقتي، وغالبًا تطبيق تاني ماسك المايك. اقفل أي تطبيق بيستخدم المايك وجرب تاني.',
                code: name,
                app: true,
                blocked: false
            };
        }
        if (name === 'NotReadableError' || name === 'TrackStartError') {
            return {
                text: 'المايك موجود بس المتصفح مش قادر يقرأ منه، غالبًا تطبيق تاني شغال عليه. اقفله وجرب تاني.',
                code: name,
                app: true,
                blocked: false
            };
        }
        if (name === 'AbortError') {
            return { text: 'تشغيل المايك اتلغى قبل ما يبدأ. جرب تاني.', code: name, app: false, blocked: false };
        }
        if (name === 'OverconstrainedError') {
            return { text: 'المايك مش مطابق للمطلوب. جرب تاني أو استخدم التطبيق.', code: name, app: true, blocked: false };
        }
        return { text: 'مش قادر أشغل المايك. جرب تاني، ولو نفس الحكاية حصلت استخدم التطبيق.', code: name, app: true, blocked: false };
    }

    function errorMessageFor(code) {
        var ios = platformInfo.ios;
        switch (code) {
            case 'not-allowed':
                return {
                    text: ios
                        ? 'الآيفون رافض المايك للموقع ده. اضغط على زر «aA» جنب العنوان، اختار «إعدادات الموقع» Website Settings، وخلي «المايك» Microphone على «اسمح» Allow، وبعدين جرّب تاني.'
                        : 'المتصفح مش سامح للموقع يستخدم المايك. اضغط على أيقونة الإعدادات أو علامة القفل جنب عنوان الموقع، اختار «الأذونات»، فعّل «المايك»، واعمل تحديث للصفحة.',
                    code: code,
                    app: false
                };
            case 'service-not-allowed':
                return {
                    text: ios
                        ? 'خدمة التعرف على الصوت مش متاحة على الآيفون. اتأكد إن Siri و«الإملاء» شغالين من الإعدادات ← عام ← لوحة المفاتيح ← تفعيل الإملاء، وبعدين جرّب تاني.'
                        : 'المتصفح مش سامح لخدمة التعرف على الصوت تشتغل. جرّب الصوت من التطبيق.',
                    code: code,
                    app: !ios
                };
            case 'no-speech':
                return { text: 'ماسمعتش حاجة. دوس على المايك تاني وقول المصروف.', code: code, app: false };
            case 'audio-capture':
                return { text: 'المتصفح بدأ التعرف بس مش قادر يوصل للمايك. غالبًا مايك تاني شغال أو إذن المايك مش متظبط للجهاز.', code: code, app: true };
            case 'network':
                return {
                    text: ios
                        ? 'التعرف على الصوت على الآيفون محتاج إنترنت وشغّل خدمة Siri. اتأكد من الاتصال وإن Siri شغال، وجرب تاني.'
                        : 'خدمة التعرف على الصوت في المتصفح مش واصلة للإنترنت. التطبيق بيستخدم خدمة الصوت اللي جوه الموبايل، فجرّبه من هناك.',
                    code: code,
                    app: !ios
                };
            case 'language-not-supported':
                return {
                    text: ios
                        ? 'الآيفون مش بيدعم التعرف على العربي هنا. اتأكد إن لغة الإملاء فيها العربي، أو اكتب المصروف بنفسك تحت.'
                        : 'التعرف على العربي مش متاح على الجهاز ده. جرّب الصوت من التطبيق.',
                    code: code,
                    app: !ios
                };
            default:
                return { text: 'حصلت مشكلة في التسجيل. جرب تاني أو استخدم التطبيق.', code: code || 'unknown', app: true };
        }
    }

    function startVoice() {
        if (starting || listening) {
            stopVoice('tap');
            return;
        }
        if (stopping) return;

        clearVoiceError();
        stopReason = '';
        micIssue = null;

        if (!window.isSecureContext) {
            voiceError('الإدخال بالصوت محتاج الموقع يفتح على https. افتح اللينك المباشر للموقع وجرب تاني، أو اكتب المصروف بنفسك.', { code: 'insecure-context' });
            return;
        }
        if (uploading) return;

        if (sttIsBlocked() && (sttDefaultForThisDevice() || platformInfo.webview)) {
            sttUnavailable('stt-blocked');
            return;
        }

        /* محرك المتصفح هو الطريق السريع، والسيرفر بيشتغل لما المحرك مش نافع */
        if (sttAvailable() && !sttIsBlocked() && (sttPreferred || !SpeechRecognition || sttDefaultForThisDevice())) {
            startRecorder();
            return;
        }

        if (!SpeechRecognition) {
            voiceError('المتصفح ده مش بيدعم الإدخال بالصوت. جرّب Chrome على أندرويد، أو استخدم التطبيق، أو اكتب المصروف بنفسك تحت.', { code: 'unsupported', app: true });
            return;
        }

        if (platformInfo.webview) {
            if (sttAvailable()) {
                startRecorder();
                return;
            }
            voiceError('الإدخال بالصوت على الآيفون بيشتغل في Safari بس. انت فاتح اللينك من جوه تطبيق تاني، فالتعرف على الصوت مش هيشتغل هنا. اضغط على النقط اللي فوق واختار «فتح في Safari»، أو اكتب المصروف بنفسك تحت.', { code: 'ios-needs-safari' });
            return;
        }

        retried = false;
        starting = true;
        setListening(true);
        armMax();

        if (platformInfo.ios && platformInfo.standalone) {
            setMicNote('لو الإدخال بالصوت مش شغال وانت فاتح التطبيق من الشاشة الرئيسية، افتح اللينك في Safari — الآيفون بيمنع الصوت جوه التطبيقات المتثبتة.');
        }

        if (platformInfo.safari) {
            /* سفاري بيرفض start لو اتنادى بعد انتظار، فلازم يبدأ جوه الضغطة نفسها */
            beginRecognition();
            return;
        }

        prepareAndStart();
    }

    /* لو الإذن متسجل قبل كده بنروح للتعرف على طول من غير ما نسأل تاني */
    function queryMicPermission() {
        if (!navigator.permissions || !navigator.permissions.query) {
            return Promise.resolve('unknown');
        }
        try {
            return navigator.permissions.query({ name: 'microphone' }).then(function (status) {
                return status.state;
            }).catch(function () {
                return 'unknown';
            });
        } catch (error) {
            return Promise.resolve('unknown');
        }
    }

    function failWith(info) {
        resetAttemptState();
        setListening(false);
        voiceError(info.text, { code: info.code, app: info.app });
    }

    function prepareAndStart() {
        releasePreviousRecognition();
        var devices = navigator.mediaDevices;
        if (!devices || !devices.getUserMedia) {
            micIssue = { text: 'المتصفح ده مش بيسمح بطلب المايك من الصفحة. جرّب الصوت من التطبيق.', code: 'no-getUserMedia', app: true, blocked: false };
            beginRecognition();
            return;
        }
        queryMicPermission().then(function (state) {
            lastPermState = state || 'unknown';
            if (!starting) return;
            if (state === 'granted') {
                /* الإذن متسجل: مفيش داعي نطلب المايك تاني ولا نسأل المستخدم */
                setMicNote('');
                beginRecognition();
                return;
            }
            if (state === 'denied') {
                micIssue = micErrorInfo({ name: 'NotAllowedError' });
                failWith(micIssue);
                return;
            }
            if (isInAppBrowser()) {
                setMicNote('انت فاتح اللينك من جوه تطبيق تاني، والتطبيقات دي مش بتحفظ إذن المايك. اضغط على النقط اللي فوق واختار «فتح في Chrome»، واسمح بالمايك مرة واحدة.');
            } else if (micPromptCount() >= 1) {
                setMicNote('المتصفح بيسأل على المايك كل مرة. افتح اللينك في Chrome نفسه (مش من جوه واتساب ولا في تصفح خفي)، واسمح مرة واحدة — الإذن بيفضل محفوظ للموقع ده بعد كده.');
            }
            bumpMicPromptCount();
            requestMic();
        }).catch(function () {
            requestMic();
        });
    }

    function requestMic() {
        var devices = navigator.mediaDevices;
        devices.getUserMedia({ audio: true }).then(function (stream) {
            heldStream = stream;
            try {
                stream.getTracks().forEach(function (track) { track.stop(); });
            } catch (error) { /* ignore */ }
            heldStream = null;
            if (!starting && !stopping) return;
            beginRecognition();
        }).catch(function (error) {
            var info = micErrorInfo(error);
            micIssue = info;
            if (info.blocked) {
                failWith(info);
                return;
            }
            /* مش مشكلة إذن: بنجرب التعرف برضه، ولو فشل بنقول السبب الحقيقي */
            if (!starting && !stopping) return;
            beginRecognition();
        });
    }

    function beginRecognition() {
        finalText = '';
        interimText = '';
        errored = false;
        try {
            recognition = new SpeechRecognition();
        } catch (error) {
            clearVoiceTimers();
            starting = false;
            setListening(false);
            voiceError('مش قادر أشغل التعرف على الصوت على المتصفح ده. استخدم التطبيق أو اكتب المصروف بنفسك تحت.', { code: 'constructor-failed', app: true });
            return;
        }

        recognition.lang = currentLang() === 'en' ? 'en-US' : 'ar-EG';
        recognition.interimResults = true;
        recognition.continuous = false;
        recognition.maxAlternatives = 1;

        recognition.onstart = function () {
            starting = false;
            if (stopping) {
                try { recognition.stop(); } catch (error) { /* ignore */ }
                return;
            }
            setListening(true);
            armSilence(NO_SPEECH_MS);
            armMax();
        };

        recognition.onresult = function (event) {
            var interim = '';
            for (var i = event.resultIndex; i < event.results.length; i++) {
                var result = event.results[i];
                if (result.isFinal) {
                    finalText += result[0].transcript;
                    interimText = '';
                } else {
                    interim += result[0].transcript;
                }
            }
            if (interim) interimText = interim;
            var shown = interim ? interim.trim() : finalText.trim();
            if (shown) {
                micIssue = null;
                if (!stopping) {
                    $('voiceLiveText').textContent = '«' + shown + '»';
                    armSilence(SILENCE_MS);
                }
            }
        };

        recognition.onerror = function (event) {
            clearVoiceTimers();
            starting = false;
            stopping = false;
            setListening(false);
            if ((event.error === 'aborted' || event.error === 'audio-capture') && !retried && !userStopped) {
                /* المايك كان مشغول أو اتلغى: بنجرب مرة تانية لوحدينا بدل ما نقفلها في وشه */
                retried = true;
                clearVoiceTimers();
                finalText = '';
                interimText = '';
                errored = false;
                stopping = false;
                starting = true;
                setListening(true);
                setTimeout(function () {
                    if (!starting) return;
                    beginRecognition();
                }, 700);
                return;
            }
            if (event.error === 'aborted') return;
            errored = true;
            var info = errorMessageFor(event.error);
            var code = micIssue ? (micIssue.code + ' · ' + info.code) : info.code;
            var text = info.text;
            var withApp = info.app;
            if (micIssue && (event.error === 'audio-capture' || event.error === 'not-allowed')) {
                text = micIssue.text;
                withApp = micIssue.app;
            }
            voiceError(text, { code: code, app: withApp });
            micIssue = null;
        };

        recognition.onend = function () {
            clearVoiceTimers();
            starting = false;
            stopping = false;
            setListening(false);
            var text = (finalText || interimText).trim();
            var reason = stopReason;
            var wasStopped = userStopped;
            finalText = '';
            interimText = '';
            stopReason = '';
            userStopped = false;
            if (errored) {
                errored = false;
                return;
            }
            if (!text) {
                if (micIssue) {
                    voiceError(micIssue.text, { code: micIssue.code, app: micIssue.app });
                } else if (sttAvailable() && sttIsBlocked()) {
                    sttUnavailable('stt-blocked');
                } else if (sttAvailable()) {
                    /* المحرك رجع من غير كلام: بنحول المرة الجاية للسيرفر بدل ما نلف في نفس الدايرة */
                    sttPreferred = true;
                    voiceError('محرك الصوت في المتصفح مردّش أي كلام. دوس على المايك تاني، وهسجّل الصوت وأحوّله لنص.', { code: reason === 'max' ? 'max-duration' : (reason === 'silence' ? 'silence' : 'ended-no-result') });
                } else if (reason === 'silence' || reason === 'max') {
                    voiceError('التسجيل وقف من غير ما يسمع كلام. قرّب من المايك وقول المصروف، أو جرّب الصوت من التطبيق.', { code: reason === 'max' ? 'max-duration' : 'silence', app: true });
                } else if (wasStopped) {
                    voiceError('ماسمعتش حاجة. دوس على المايك تاني وقول المصروف.', { code: 'stopped-no-result' });
                } else {
                    voiceError('المتصفح مسمعش أي كلام خالص. جرّب تاني، ولو نفس الحكاية حصلت يبقى الصوت في المتصفح مش شغال عندك، وجرّبه من التطبيق.', { code: 'ended-no-result', app: true });
                }
                micIssue = null;
                return;
            }
            micIssue = null;
            releasePreviousRecognition();
            handleTranscript(text);
        };

        try {
            recognition.start();
        } catch (error) {
            clearVoiceTimers();
            starting = false;
            setListening(false);
            voiceError('المايك مشغول أو مش متاح دلوقتي. جرب تاني بعد لحظة.', { code: 'start-failed' });
        }
    }
    function handleTranscript(text) {
        var parsed = P.parseExpense(text, { today: P.todayISO() });
        if (parsed.ok) {
            openSheet(parsed);
            return;
        }
        voiceError('سمعت «' + text + '» بس مالقيتش مبلغ فيها. قول مثلًا: «صرفت ٣٠٠ بنزين».', text);
    }

    /* ---------------- sheet ---------------- */

    var sheetState = null;

    function openSheet(parsed, editId) {
        sheetState = {
            amount: parsed.amount,
            name: parsed.title,
            cat: parsed.cat,
            fixed: parsed.fixed,
            day: parsed.day,
            transcript: parsed.transcript,
            editId: editId || null
        };
        if (editId) {
            $('heardField').hidden = true;
            $('sheetHeard').hidden = false;
            $('sheetHeard').textContent = 'بتعدّل: «' + parsed.title + '»';
        } else {
            $('sheetHeard').hidden = true;
            $('heardField').hidden = false;
            $('sheetHeardInput').value = parsed.transcript || '';
            setHeardHint('');
            fitHeardInput();
        }
        $('sheetSave').textContent = editId ? 'احفظ التعديل' : 'احفظ المصروف';
        $('sheetAmount').value = String(parsed.amount);
        $('sheetName').value = parsed.title;
        $('sheetDay').textContent = 'التاريخ: ' + dayLabel(parsed.day) + (parsed.fixed ? ' · هيتحسب ضمن الفواتير والاشتراكات' : '');
        renderSheetChips();
        $('sheet').hidden = false;
        document.body.style.overflow = 'hidden';
        setTimeout(function () {
            $('sheetAmount').focus();
        }, 60);
    }

    /* الكلام اللي اتسمع: بنعرضه كبير وواضح ونقدر نعدّله قبل الحفظ */
    var heardTimer = null;

    function setHeardHint(text) {
        var hint = $('heardHint');
        hint.textContent = text || '';
        hint.hidden = !text;
    }

    function fitHeardInput() {
        var box = $('sheetHeardInput');
        box.style.height = 'auto';
        box.style.height = Math.max(box.scrollHeight, 54) + 'px';
    }

    function applyHeardEdit() {
        heardTimer = null;
        if (!sheetState || sheetState.editId) return;
        var text = $('sheetHeardInput').value.trim();
        if (!text) {
            setHeardHint('اكتب اللي سمعته، أو اقفل واكتب المصروف من الفورم.');
            return;
        }
        var parsed = P.parseExpense(text, { today: P.todayISO() });
        if (!parsed.ok) {
            setHeardHint('مش لاقي مبلغ في الكلام ده. صحّح الكلام أو اكتب المبلغ بنفسك.');
            return;
        }
        setHeardHint('');
        sheetState.amount = parsed.amount;
        sheetState.name = parsed.title;
        sheetState.cat = parsed.cat;
        sheetState.fixed = parsed.fixed;
        sheetState.day = parsed.day;
        sheetState.transcript = parsed.transcript;
        $('sheetAmount').value = String(parsed.amount);
        $('sheetName').value = parsed.title;
        $('sheetDay').textContent = 'التاريخ: ' + dayLabel(parsed.day) + (parsed.fixed ? ' · هيتحسب ضمن الفواتير والاشتراكات' : '');
        renderSheetChips();
    }

    function openEdit(id) {
        var item = store.items.filter(function (row) { return row.id === id; })[0];
        if (!item) return;
        openSheet({
            amount: Number(item.amount) || 0,
            title: item.name,
            cat: item.cat || 'other',
            fixed: !!item.fixed,
            day: item.day,
            transcript: item.name
        }, id);
    }

    function renderSheetChips() {
        var cats = $('sheetCats');
        cats.textContent = '';
        CATEGORIES.forEach(function (category) {
            var button = document.createElement('button');
            button.type = 'button';
            button.className = 'chip' + (sheetState.cat === category.key ? ' is-active' : '');
            button.textContent = category.emoji + ' ' + category.label;
            button.addEventListener('click', function () {
                sheetState.cat = category.key;
                renderSheetChips();
            });
            cats.appendChild(button);
        });
        Array.prototype.forEach.call($('sheetType').children, function (button) {
            button.classList.toggle('is-active', (button.getAttribute('data-fixed') === '1') === sheetState.fixed);
        });
    }

    function closeSheet() {
        $('sheet').hidden = true;
        sheetState = null;
        document.body.style.overflow = '';
        $('sheetSave').textContent = 'احفظ المصروف';
    }

    function saveSheet() {
        if (!sheetState) return;
        var amount = P.parseAmountText($('sheetAmount').value);
        var name = $('sheetName').value.trim();
        if (amount === null || amount <= 0) {
            toast('اكتب مبلغ صحيح أكبر من صفر.');
            $('sheetAmount').focus();
            return;
        }
        if (!name) {
            toast('اكتب اسم للمصروف.');
            $('sheetName').focus();
            return;
        }
        if (sheetState.editId) {
            var target = store.items.filter(function (row) { return row.id === sheetState.editId; })[0];
            if (target) {
                target.name = name;
                target.amount = round2(amount);
                target.cat = sheetState.cat;
                target.fixed = sheetState.fixed;
                save();
                renderAll();
                toast('اتعدّل');
            }
            closeSheet();
            return;
        }

        addItem({
            name: name,
            amount: amount,
            cat: sheetState.cat,
            fixed: sheetState.fixed,
            day: sheetState.day,
            source: 'voice'
        });
        closeSheet();
    }

    /* ---------------- events ---------------- */

    function bind() {
        $('prevMonth').addEventListener('click', function () {
            view.month = shiftMonth(view.month, -1);
            view.confirmId = null;
            saveMonth();
            renderAll();
        });

        $('nextMonth').addEventListener('click', function () {
            view.month = shiftMonth(view.month, 1);
            view.confirmId = null;
            saveMonth();
            renderAll();
        });

        $('resetMonth').addEventListener('click', function () {
            view.month = todayKey;
            saveMonth();
            renderAll();
        });

        $('incomeInput').addEventListener('change', function () {
            var value = P.parseAmountText(this.value);
            if (this.value.trim() && (value === null || value < 0)) {
                toast('الدخل لازم يكون رقم.');
                renderIncome();
                return;
            }
            store.income[view.month] = value ? round2(value) : 0;
            save();
            renderAll();
        });

        $('incomeInput').addEventListener('keydown', function (event) {
            if (event.key === 'Enter') {
                event.preventDefault();
                this.blur();
            }
        });

        $('typeChips').addEventListener('click', function (event) {
            var button = event.target.closest('[data-fixed]');
            if (!button) return;
            view.fixed = button.getAttribute('data-fixed') === '1';
            renderChips();
        });

        $('catChips').addEventListener('click', function (event) {
            var button = event.target.closest('[data-cat]');
            if (!button) return;
            view.cat = button.getAttribute('data-cat');
            renderChips();
        });

        $('filters').addEventListener('click', function (event) {
            var button = event.target.closest('[data-filter]');
            if (!button) return;
            view.filter = button.getAttribute('data-filter');
            renderChips();
            renderTable();
        });

        $('addForm').addEventListener('submit', function (event) {
            event.preventDefault();
            var name = $('nameInput').value.trim();
            var amount = P.parseAmountText($('amountInput').value);
            var error = $('formError');
            error.hidden = true;

            if (!name) {
                error.textContent = 'اكتب اسم المصروف الأول.';
                error.hidden = false;
                $('nameInput').focus();
                return;
            }
            if (amount === null || amount <= 0) {
                error.textContent = 'اكتب مبلغ صحيح أكبر من صفر.';
                error.hidden = false;
                $('amountInput').focus();
                return;
            }
            var day = view.month === todayKey ? P.todayISO() : view.month + '-01';
            addItem({ name: name, amount: amount, cat: view.cat, fixed: view.fixed, day: day });
            $('nameInput').value = '';
            $('amountInput').value = '';
            $('nameInput').focus();
        });

        $('tableWrap').addEventListener('click', function (event) {
            var button = event.target.closest('[data-act]');
            if (button) {
                var id = button.getAttribute('data-id');
                var act = button.getAttribute('data-act');
                if (act === 'paid') togglePaid(id);
                else if (act === 'edit') openEdit(id);
                else removeItem(id);
                return;
            }
            var row = event.target.closest('.tr[data-id]');
            if (row) openEdit(row.getAttribute('data-id'));
        });

        $('unpaidList').addEventListener('click', function (event) {
            var button = event.target.closest('[data-act="paid"]');
            if (!button) return;
            togglePaid(button.getAttribute('data-id'));
        });

        $('micBtn').addEventListener('click', startVoice);

        $('sheet').addEventListener('focusin', function (event) {
            var field = event.target;
            if (!field || !/^(INPUT|TEXTAREA)$/.test(field.tagName)) return;
            /* الآيفون بيفتح الكيبورد فوق الصفحة، فبنقرّب الخانة اللي اتلمست */
            setTimeout(function () {
                try { field.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (error) { /* ignore */ }
            }, 320);
        });

        $('sheetHeardInput').addEventListener('input', function () {
            fitHeardInput();
            if (heardTimer) clearTimeout(heardTimer);
            heardTimer = setTimeout(applyHeardEdit, 220);
        });

        $('sheetClose').addEventListener('click', closeSheet);
        $('sheetCancel').addEventListener('click', closeSheet);
        $('sheetSave').addEventListener('click', saveSheet);
        $('sheet').addEventListener('click', function (event) {
            if (event.target.getAttribute('data-close')) closeSheet();
        });
        $('sheetType').addEventListener('click', function (event) {
            var button = event.target.closest('[data-fixed]');
            if (!button || !sheetState) return;
            sheetState.fixed = button.getAttribute('data-fixed') === '1';
            renderSheetChips();
        });
        $('sheetAmount').addEventListener('keydown', function (event) {
            if (event.key === 'Enter') {
                event.preventDefault();
                saveSheet();
            }
        });
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && !$('sheet').hidden) closeSheet();
        });
    }

    /* ---------------- رسالة البنك من الاختصار (deep link) ---------------- */

    var SMS_SEEN_KEY = 'masareef.sms.seen';

    function readSeen() {
        try {
            var raw = localStorage.getItem(SMS_SEEN_KEY);
            var list = raw ? JSON.parse(raw) : [];
            return Array.isArray(list) ? list : [];
        } catch (error) {
            return [];
        }
    }

    function writeSeen(list) {
        try {
            localStorage.setItem(SMS_SEEN_KEY, JSON.stringify(list.slice(0, 300)));
        } catch (error) {
            /* التخزين مقفول، مفيش حاجة نعملها */
        }
    }

    function rememberSeen(sig) {
        var list = readSeen();
        if (list.indexOf(sig) !== -1) return;
        list.unshift(sig);
        writeSeen(list);
    }

    /* بصمة النص: نفس الرسالة ما تتسجلش مرتين */
    function smsSignature(text) {
        var clean = String(text || '').replace(/\s+/g, ' ').trim();
        var hash = 5381;
        for (var i = 0; i < clean.length; i++) {
            hash = ((hash * 33) ^ clean.charCodeAt(i)) >>> 0;
        }
        return 's' + hash.toString(36) + '-' + clean.length;
    }

    function hashParam(name) {
        var hash = String(location.hash || '');
        if (!hash || hash.indexOf(name + '=') === -1) return '';
        var parts = hash.replace(/^#/, '').split('&');
        for (var i = 0; i < parts.length; i++) {
            if (parts[i].indexOf(name + '=') === 0) {
                var value = parts[i].slice(name.length + 1);
                try {
                    return decodeURIComponent(value.replace(/\+/g, ' '));
                } catch (error) {
                    return value;
                }
            }
        }
        return '';
    }

    function hashPayload() {
        return hashParam('sms');
    }

    function clearHash() {
        if (!location.hash) return;
        try {
            history.replaceState(null, '', location.pathname + location.search);
        } catch (error) {
            location.hash = '';
        }
    }

    var bannerTimer = null;

    function showBanner(text, undo) {
        var old = document.getElementById('smsBanner');
        if (old && old.parentNode) old.parentNode.removeChild(old);

        var banner = document.createElement('div');
        banner.id = 'smsBanner';
        banner.setAttribute('role', 'status');
        banner.setAttribute('aria-live', 'polite');
        banner.style.cssText = 'position:fixed;left:12px;right:12px;bottom:16px;z-index:60;background:#241c19;color:#faf7f3;' +
            'border-radius:18px;padding:14px 16px;box-shadow:0 18px 40px -18px rgba(36,28,25,0.75);' +
            'display:flex;gap:12px;align-items:center;justify-content:space-between;font-size:15px;line-height:1.5;font-family:inherit;';

        var label = document.createElement('span');
        label.textContent = text;
        label.style.cssText = 'flex:1;';
        banner.appendChild(label);

        var undoIds = undo ? (Array.isArray(undo) ? undo.filter(Boolean) : [undo]) : [];
        if (undoIds.length) {
            var undoBtn = document.createElement('button');
            undoBtn.type = 'button';
            undoBtn.textContent = 'تراجع';
            undoBtn.style.cssText = 'background:#e9c877;color:#241c19;border:0;border-radius:999px;padding:8px 14px;' +
                'font-size:14px;font-weight:700;font-family:inherit;cursor:pointer;white-space:nowrap;';
            undoBtn.addEventListener('click', function () {
                undoItems(undoIds);
                if (banner.parentNode) banner.parentNode.removeChild(banner);
            });
            banner.appendChild(undoBtn);
        }

        document.body.appendChild(banner);
        clearTimeout(bannerTimer);
        bannerTimer = setTimeout(function () {
            if (banner.parentNode) banner.parentNode.removeChild(banner);
        }, 12000);
    }

    function undoItems(ids) {
        if (!ids || !ids.length) return;
        var before = store.items.length;
        store.items = store.items.filter(function (item) { return ids.indexOf(item.id) === -1; });
        if (store.items.length !== before) {
            save();
            renderAll();
            toast(before - store.items.length > 1 ? 'اتشالوا ' + (before - store.items.length) : 'اتشال');
        }
    }

    function undoItem(id) {
        undoItems([id]);
    }

    /* ---------------- استيراد دفعة مصاريف ---------------- */

    var CATEGORY_KEYS = {};
    CATEGORIES.forEach(function (category) { CATEGORY_KEYS[category.key] = true; });

    function normalizeName(value) {
        return String(value || '')
            .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
            .replace(/[أإآٱ]/g, 'ا')
            .replace(/[ىئ]/g, 'ي')
            .replace(/ة/g, 'ه')
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase();
    }

    function entryKey(name, amount, day) {
        return normalizeName(name) + '|' + round2(Number(amount) || 0) + '|' + (day || '');
    }

    function handleImportHash() {
        var payload = hashParam('import');
        if (!payload) return false;
        clearHash();

        var list = null;
        try {
            list = JSON.parse(payload);
        } catch (error) {
            list = null;
        }
        if (!Array.isArray(list) || !list.length) {
            showBanner('ملف الاستيراد مش مفهوم، مفيش حاجة اتضافت.', null);
            return true;
        }

        var seen = readSeen();
        var byKey = {};
        store.items.forEach(function (item) {
            var itemKey = entryKey(item.name, item.amount, item.day);
            if (!byKey[itemKey]) byKey[itemKey] = [];
            byKey[itemKey].push(item);
        });

        var added = [];
        var updated = 0;
        var skipped = 0;

        function sameSpelling(a, b) {
            return String(a || '').replace(/\s+/g, ' ').trim() === String(b || '').replace(/\s+/g, ' ').trim();
        }

        list.forEach(function (raw) {
            if (!raw || typeof raw !== 'object') { skipped++; return; }
            var title = String(raw.title || raw.name || '').replace(/\s+/g, ' ').trim();
            var amount = Number(raw.amount);
            if (!title || !isFinite(amount) || amount <= 0) { skipped++; return; }
            var day = /^\d{4}-\d{2}-\d{2}$/.test(String(raw.day || '')) ? String(raw.day) : P.todayISO();
            var cat = CATEGORY_KEYS[raw.cat] ? raw.cat : 'other';
            var fixed = raw.fixed === true || raw.fixed === 1 || raw.fixed === '1';
            var key = entryKey(title, amount, day);
            var matches = byKey[key] || [];

            /* نفس الاسم والمبلغ واليوم موجود؟ نطابق أو نظبطه في مكانه */
            if (matches.length) {
                var identical = null;
                for (var m = 0; m < matches.length; m++) {
                    if (sameSpelling(matches[m].name, title) && matches[m].cat === cat && !!matches[m].fixed === fixed) {
                        identical = matches[m];
                        break;
                    }
                }
                if (identical) { skipped++; return; }

                var target = matches[0];
                if (!sameSpelling(target.name, title)) target.name = title;
                if (target.cat !== cat) target.cat = cat;
                if (!!target.fixed !== fixed) target.fixed = fixed;
                updated++;
                return;
            }

            var sig = 'i' + smsSignature('import|' + title + '|' + amount + '|' + day);
            if (seen.indexOf(sig) !== -1) { skipped++; return; }
            var record = buildRecord({ name: title, amount: amount, cat: cat, fixed: fixed, day: day, source: 'import' });
            store.items.unshift(record);
            byKey[key] = [record];
            seen.unshift(sig);
            added.push(record);
        });

        if (added.length || updated) {
            writeSeen(seen);
            save();
            if (added.length) {
                view.month = added[0].month;
                saveMonth();
            }
            renderAll();
        }

        var message;
        if (added.length && updated) message = 'اتضاف ' + added.length + ' واتظبط ' + updated;
        else if (added.length) message = 'اتضاف ' + added.length + (added.length === 1 ? ' مصروف' : ' مصاريف') + ' من الاستيراد';
        else if (updated) message = 'اتظبط ' + updated + ' مصروف موجود';
        else message = 'مفيش حاجة اتغيرت';
        if (skipped) message += '، و' + skipped + ' مكرر';
        showBanner(message, added.length ? added.map(function (item) { return item.id; }) : null);
        return true;
    }

    function handleHash() {
        if (handleImportHash()) return;
        handleSmsHash();
    }

    function handleSmsHash() {
        var text = hashPayload();
        if (!text) return;
        clearHash();

        var sig = smsSignature(text);
        if (readSeen().indexOf(sig) !== -1) {
            showBanner('الرسالة دي اتسجلت قبل كده، مش هتتضاف تاني.', null);
            return;
        }

        var bank = P.parseBankSms ? P.parseBankSms(text, { today: P.todayISO() }) : null;
        if (bank && bank.kind && bank.kind !== 'unknown') {
            if (bank.kind !== 'outgoing' || !bank.ok) {
                rememberSeen(sig);
                showBanner(bank.message || 'الرسالة دي مش مصروف خارج، مش هتتسجل.', null);
                return;
            }
            var record = addItem({ name: bank.title, amount: bank.amount, cat: bank.cat, day: bank.day, source: 'sms' });
            rememberSeen(sig);
            showBanner('اتضاف من رسالة البنك: ' + record.name + ' ' + fmt(record.amount) + ' ج.م', record.id);
            return;
        }

        var generic = P.parseExpense(text, { today: P.todayISO() });
        if (!generic.ok) {
            rememberSeen(sig);
            showBanner('مش عرفت أطلع مصروف من الرسالة دي.', null);
            return;
        }
        var plain = addItem({ name: generic.title, amount: generic.amount, cat: generic.cat, day: generic.day, source: 'sms' });
        rememberSeen(sig);
        showBanner('اتضاف: ' + plain.name + ' ' + fmt(plain.amount) + ' ج.م', plain.id);
    }

    /* ---------------- تحديث يدوي ---------------- */

    /* بيجيب أحدث نسخة مهما كان الكاش: يمسح كاش الـ SW، يشيل التسجيل، يجيب الملفات من الشبكة، ويعيد التحميل */
    function refreshApp() {
        var btn = $('refreshBtn');
        var label = $('refreshLabel');
        if (btn) btn.classList.add('is-busy');
        if (label) label.textContent = 'بحدث…';

        var files = ['./index.html', './app.js', './styles.css', './fonts.css', './parser.js', './sw.js', './manifest.json'];

        var clearServiceWorker = function () {
            var regs = (navigator.serviceWorker && navigator.serviceWorker.getRegistrations)
                ? navigator.serviceWorker.getRegistrations()
                : Promise.resolve([]);
            return regs.then(function (list) {
                return Promise.all(list.map(function (reg) {
                    return reg.unregister().catch(function () { return false; });
                }));
            }).catch(function () { return null; });
        };

        var clearCaches = function () {
            if (!window.caches || !caches.keys) return Promise.resolve(null);
            return caches.keys().then(function (keys) {
                return Promise.all(keys.map(function (key) {
                    return caches.delete(key).catch(function () { return false; });
                }));
            }).catch(function () { return null; });
        };

        clearServiceWorker().then(clearCaches).then(function () {
            /* نجيب صفحة HTML جديدة بمسار مختلف (مش من كاش المتصفح)، ونشوف هي بتطلب أنهي ملفات */
            return fetch('./index.html?r=' + Date.now(), { cache: 'reload' }).then(function (res) {
                return res ? res.text() : '';
            }).catch(function () { return ''; });
        }).then(function (html) {
            var stamp = Date.now();
            var assets = [];
            var re = /(?:src|href)="\.\/([^"?#]+\.(?:js|css))(?:\?[^"]*)?"/g;
            var match;
            while ((match = re.exec(html || '')) !== null) {
                assets.push('./' + match[1] + '?r=' + stamp);
            }
            var list = assets.length ? assets : files.map(function (path) { return path + '?r=' + stamp; });
            return Promise.all(list.map(function (path) {
                return fetch(path, { cache: 'reload' }).catch(function () { return null; });
            }));
        }).then(function () {
            var url = location.pathname + '?r=' + Date.now() + (location.hash || '');
            location.replace(url);
        }).catch(function () {
            location.reload();
        });
    }

    function bindRefresh() {
        var btn = $('refreshBtn');
        if (!btn) return;
        btn.addEventListener('click', function () {
            refreshApp();
        });
    }

    /* ---------------- PWA ---------------- */

    function registerServiceWorker() {
        if (!('serviceWorker' in navigator)) return;
        if (location.protocol === 'file:') return;
        var hadController = !!navigator.serviceWorker.controller;

        /* أول ما نسخة جديدة تاخد التحكم: نعمل reload مرة واحدة عشان الصفحة تشتغل بالكود الجديد */
        navigator.serviceWorker.addEventListener('controllerchange', function () {
            if (!hadController) return;
            hadController = false;
            location.reload();
        });

        /* نأجل تسجيل السيرفس وركر لبعد ما الصفحة تخلص وتفضى، عشان مياخدش نت من أول فتحة */
        var startServiceWorker = function () {
            navigator.serviceWorker.register('./sw.js').then(function (registration) {
                /* نشوف لو في تحديث كل ما التطبيق يرجع للشاشة */
                registration.update().catch(function () {});
                document.addEventListener('visibilitychange', function () {
                    if (document.visibilityState === 'visible') registration.update().catch(function () {});
                });
            }).catch(function () {
                /* التثبيت مش هيشتغل، بس التطبيق نفسه شغال */
            });
        };

        window.addEventListener('load', function () {
            if ('requestIdleCallback' in window) {
                window.requestIdleCallback(startServiceWorker, { timeout: 2000 });
            } else {
                setTimeout(startServiceWorker, 400);
            }
        });
    }

    var installPrompt = null;

    function bindInstall() {
        /* التطبيق متثبت أصلاً: مفيش أي دعوة للتثبيت في الهيدر */
        if (isStandaloneApp()) {
            $('installBtn').hidden = true;
            return;
        }
        window.addEventListener('beforeinstallprompt', function (event) {
            event.preventDefault();
            installPrompt = event;
            if (isStandaloneApp()) { $('installBtn').hidden = true; return; }
            $('installBtn').hidden = false;
        });
        $('installBtn').addEventListener('click', function () {
            if (!installPrompt) return;
            installPrompt.prompt();
            installPrompt = null;
            $('installBtn').hidden = true;
        });
        window.addEventListener('appinstalled', function () {
            $('installBtn').hidden = true;
            toast('اتثبت على الشاشة الرئيسية');
        });

        /* سفاري على آيفون مش بيطلع تنبيه تثبيت، فبنقول الطريقة */
        if (isIOSDevice()) {
            $('installBtn').hidden = false;
            $('installBtn').addEventListener('click', function () {
                var guide = $('installGuide');
                if (guide && !guide.hidden) {
                    guide.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    return;
                }
                toast('من زر المشاركة تحت: «إضافة إلى الشاشة الرئيسية»');
            });
        }
    }

    /* ---------------- demo data (للمراجعة البصرية بس) ---------------- */

    function maybeSeedDemo() {
        var params = new URLSearchParams(location.search);
        if (!params.has('demo')) return;
        if (store.items.length) return;
        var seed = [
            ['إيجار الشقة', 4500, 'rent', true, true, '2026-12-01'],
            ['نت البيت', 350, 'bills', true, true, '2026-12-02'],
            ['كهربا', 420, 'bills', true, false, '2026-12-03'],
            ['نتفليكس', 180, 'subs', true, false, '2026-12-03'],
            ['سوبر ماركت', 1240, 'food', false, false, '2026-12-04'],
            ['بنزين', 600, 'transport', false, false, '2026-12-05'],
            ['دوا من الصيدلية', 180, 'health', false, false, '2026-12-05'],
            ['قميص', 750, 'shopping', false, false, '2026-12-06'],
            ['قهوة مع أصحابي', 95, 'food', false, false, '2026-12-06'],
            ['أوبر', 75, 'transport', false, false, '2026-12-07']
        ];
        store.income['2026-12'] = 15000;
        seed.forEach(function (row, index) {
            store.items.push({
                id: 'demo' + index,
                month: '2026-12',
                name: row[0],
                amount: row[1],
                cat: row[2],
                fixed: row[3],
                paid: row[4],
                day: row[5],
                ts: 1000 - index,
                source: ''
            });
        });
        save();
        view.month = '2026-12';
    }

    /* ---------------- boot ---------------- */

    function boot() {
        injectCardIcons();
        /* رقم النسخة بيتكتب من الجافاسكريبت — لو مش باين يبقى الكود القديم لسه شغال */
        var tag = $('buildTag');
        if (tag) {
            tag.textContent = BUILD;
            tag.hidden = false;
        }
        load();
        loadBudgets();
        loadRecurring();
        loadMonth();
        maybeSeedDemo();
        bind();
        bindRefresh();
        bindPhoto();
        bindBackup();
        bindBackupReminder();
        bindBudgets();
        bindRecurring();
        bindSearch();
        bindTabs();
        bindLangSwitch();
        bindInstallGuide();
        bindInstall();
        bindTelegram();
        tgRender();
        var autoAdded = applyRecurring();
        renderAll();
        if (autoAdded.length) {
            toast('دخلوا لوحدهم الشهر ده: ' + autoAdded.map(function (row) {
                return row.name + ' ' + fmt(row.amount) + ' ج.م';
            }).join('، '));
        } else {
            var headsUp = recurringHeadsUp();
            if (headsUp) toast(headsUp);
        }
        showTab('home');
        maybeShowBackupReminder();
        registerServiceWorker();

        handleHash();
        window.addEventListener('hashchange', handleHash);

        var params = new URLSearchParams(location.search);
        if (params.get('demo') === 'voice') {
            openSheet(P.parseExpense('صرفت ٣٠٠ بنزين', { today: '2026-12-07' }));
        }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
