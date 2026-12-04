/* «Безпечна мережа» — єдиний скрипт для всіх сторінок.
   Підключайте на кожній сторінці: <script src="./js/script.js"></script>
   Містить: 1) мобільне меню; 2) модуль прогресу BM (localStorage); 3) логіку Головної. */
(function () {
    'use strict';

    /* ---------- 1. Мобільне меню ---------- */
    var toggle = document.querySelector('.nav-toggle');
    var nav = document.querySelector('.navigation');
    if (toggle && nav) {
        toggle.addEventListener('click', function () {
            var open = nav.classList.toggle('open');
            toggle.setAttribute('aria-expanded', String(open));
        });
        nav.addEventListener('click', function (e) {
            if (e.target.tagName === 'A') { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
        });
    }

    /* ---------- 2. Модуль прогресу ---------- */
    var KEY = 'bm_progress_v1';
    var TOTALS = { modules: 7, tasks: 12, labs: 6 };   // змініть, коли додасте нові елементи
    var memory = null;

    function empty() { return { modules: {}, tasks: {}, labs: {}, tests: {} }; }
    function load() {
        try {
            var raw = window.localStorage.getItem(KEY);
            if (raw) { return Object.assign(empty(), JSON.parse(raw)); }
        } catch (e) { /* ігноруємо */ }
        return memory || empty();
    }
    function save(d) {
        memory = d;
        try { window.localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* без збереження */ }
    }
    function mark(group, id) { var d = load(); d[group][String(id)] = true; save(d); }
    function levelByScore12(s) { return s >= 10 ? 'високий' : s >= 7 ? 'достатній' : s >= 4 ? 'середній' : 'початковий'; }

    window.BM = {
        TOTALS: TOTALS,
        get: load,
        markModule: function (n) { mark('modules', n); },   // модуль 1–7
        markTask: function (n) { mark('tasks', n); },       // завдання 1–12
        markLab: function (id, res) {
            var d = load(), prev = d.labs[String(id)];
            if (res && typeof res === 'object') {
                if (prev && typeof prev === 'object' && prev.score >= res.score) { res = prev; }
                d.labs[String(id)] = { score: res.score, max: res.max, date: new Date().toISOString().slice(0, 10) };
            } else { d.labs[String(id)] = true; }
            save(d);
        },
        unmarkTask: function (n) { var d = load(); delete d.tasks[String(n)]; save(d); },
        unmarkModule: function (n) { var d = load(); delete d.modules[String(n)]; save(d); },       // інтерактив кіберлабораторії
        /* kind: 'entry' | 'final' | 'topic1'…'topic7';
           result: { percent: 0..100, components: { cog, act, val, ref } } */
        saveTest: function (kind, r) {
            var d = load();
            var p = Math.max(0, Math.min(100, Math.round(r.percent)));
            d.tests[kind] = { percent: p, score12: Math.round(p * 12 / 100), components: r.components || null, date: new Date().toISOString().slice(0, 10) };
            save(d);
        },
        levelByScore12: levelByScore12,
        reset: function () { memory = null; try { window.localStorage.removeItem('bm_reflection_v1'); window.localStorage.removeItem(KEY); } catch (e) { /* ігноруємо */ } }
    };


    /* ---------- 2а. Сторінка «Навчання» ---------- */
    var marks = document.querySelectorAll('.mark-btn');
    if (marks.length) {
        var refreshLearning = function () {
            var d = load(), done = Object.keys(d.modules).length;
            Array.prototype.forEach.call(marks, function (b) {
                var on = !!d.modules[b.getAttribute('data-module')];
                b.classList.toggle('is-done', on);
                b.setAttribute('aria-pressed', String(on));
                b.textContent = on ? '✓ Модуль опрацьовано (натисни, щоб скасувати)' : 'Позначити модуль опрацьованим';
            });
            Array.prototype.forEach.call(document.querySelectorAll('[data-side]'), function (a) {
                a.classList.toggle('done', !!d.modules[a.getAttribute('data-side')]);
            });
            var cnt = document.getElementById('sideCount'), bar = document.getElementById('sideBar');
            if (cnt) { cnt.textContent = done + ' із ' + TOTALS.modules; }
            if (bar) { bar.style.width = Math.round(done * 100 / TOTALS.modules) + '%'; bar.parentNode.setAttribute('aria-valuenow', String(Math.round(done * 100 / TOTALS.modules))); }
        };
        Array.prototype.forEach.call(marks, function (b) {
            b.addEventListener('click', function () {
                var n = b.getAttribute('data-module');
                if (load().modules[n]) { window.BM.unmarkModule(n); } else { window.BM.markModule(n); }
                refreshLearning();
            });
        });
        refreshLearning();
        window.addEventListener('pageshow', refreshLearning);
    }
    var gs = document.getElementById('glossSearch');
    if (gs) {
        gs.addEventListener('input', function () {
            var v = gs.value.trim().toLowerCase(), shown = 0;
            Array.prototype.forEach.call(document.querySelectorAll('.gloss-item'), function (it) {
                var ok = !v || it.textContent.toLowerCase().indexOf(v) !== -1;
                it.hidden = !ok; if (ok) { shown++; }
            });
            document.getElementById('glossEmpty').hidden = shown > 0;
        });
    }


    /* ---------- 2б. Практикум: список, фільтр, сторінка завдання ---------- */
    var tiles = document.querySelectorAll('.task-tile');
    var taskBtn = document.querySelector('.task-mark');
    var refreshPractice = function () {
        var d = load();
        Array.prototype.forEach.call(tiles, function (t) { t.classList.toggle('done', !!d.tasks[t.getAttribute('data-task')]); });
        if (taskBtn) {
            var on = !!d.tasks[taskBtn.getAttribute('data-task')];
            taskBtn.classList.toggle('is-done', on);
            taskBtn.setAttribute('aria-pressed', String(on));
            taskBtn.textContent = on ? '✓ Виконано (натисни, щоб скасувати)' : 'Позначити виконаним';
        }
    };
    if (tiles.length || taskBtn) {
        refreshPractice();
        window.addEventListener('pageshow', refreshPractice);
        window.addEventListener('storage', refreshPractice);
    }
    if (taskBtn) {
        taskBtn.addEventListener('click', function () {
            var n = taskBtn.getAttribute('data-task');
            if (load().tasks[n]) { window.BM.unmarkTask(n); } else { window.BM.markTask(n); }
            refreshPractice();
        });
    }
    var chips = document.querySelectorAll('.chip[data-filter]');
    if (chips.length) {
        var applyFilter = function (f) {
            var shown = 0;
            Array.prototype.forEach.call(chips, function (c) { c.classList.toggle('active', c.getAttribute('data-filter') === f); });
            Array.prototype.forEach.call(tiles, function (t) {
                var ok = f === 'all' || t.getAttribute('data-block') === f;
                t.hidden = !ok; if (ok) { shown++; }
            });
            var c = document.getElementById('practiceCount');
            if (c) { c.textContent = 'Показано завдань: ' + shown + ' із ' + tiles.length; }
        };
        Array.prototype.forEach.call(chips, function (c) { c.addEventListener('click', function () { applyFilter(c.getAttribute('data-filter')); }); });
        applyFilter('all');
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-print]'), function (b) {
        b.addEventListener('click', function () {
            var teacher = b.getAttribute('data-print') === 'teacher';
            var det = document.getElementById('teacherBlock');
            if (teacher) { document.body.classList.add('print-teacher'); if (det) { det.open = true; } }
            window.print();
        });
    });
    window.addEventListener('afterprint', function () { document.body.classList.remove('print-teacher'); });


    /* ---------- 2в. Пам'ятки: друк однієї пам'ятки ---------- */
    var printBtns = document.querySelectorAll('[data-print-guide]');
    if (printBtns.length) {
        var hidden = [];
        Array.prototype.forEach.call(printBtns, function (b) {
            b.addEventListener('click', function () {
                var target = document.getElementById(b.getAttribute('data-print-guide'));
                Array.prototype.forEach.call(document.querySelectorAll('.header, .footer, .page-hero, .guide-nav, .guide-sec-head, .guide'), function (el) {
                    if (el !== target) { el.classList.add('np'); hidden.push(el); }
                });
                window.print();
            });
        });
        window.addEventListener('afterprint', function () { hidden.forEach(function (el) { el.classList.remove('np'); }); hidden = []; });
    }


    /* ---------- 2г. Про проєкт: копіювання відгуку ---------- */
    var fbBtn = document.getElementById('fbCopy');
    if (fbBtn) {
        fbBtn.addEventListener('click', function () {
            var t = document.getElementById('fbText'), m = document.getElementById('fbMsg');
            if (!t.value.trim()) { m.textContent = 'Спочатку напишіть відгук.'; return; }
            t.select();
            var done = function () { m.textContent = 'Скопійовано. Передайте текст автору чи вчителю.'; };
            if (navigator.clipboard) { navigator.clipboard.writeText(t.value).then(done, function () { document.execCommand('copy'); done(); }); }
            else { try { document.execCommand('copy'); done(); } catch (e) { m.textContent = 'Виділіть текст і скопіюйте вручну.'; } }
        });
    }

    /* ---------- 3. Головна сторінка ---------- */
    if (!document.getElementById('route')) { return; }

    var STATUS = { none: 'не розпочато', progress: 'у процесі', done: 'виконано' };
    function q(s, r) { return (r || document).querySelector(s); }
    function qa(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
    function size(o) { return Object.keys(o).length; }

    function setBar(name, v, t) {
        var fill = q('[data-bar="' + name + '"]');
        if (!fill) { return; }
        var pct = t ? Math.round(v * 100 / t) : 0;
        fill.style.width = pct + '%';
        fill.parentNode.setAttribute('aria-valuenow', String(pct));
    }
    function resultText(t) { return t ? t.percent + '% (' + t.score12 + ' з 12)' : '—'; }
    function levelText(t) { return t ? 'Рівень: ' + levelByScore12(t.score12) : ''; }

    function stepStatus(step, d) {
        var m = size(d.modules), t = size(d.tasks), l = size(d.labs);
        var topics = Object.keys(d.tests).filter(function (k) { return k.indexOf('topic') === 0; }).length;
        if (step === 1) { return d.tests.entry ? 'done' : 'none'; }
        if (step === 2) { return m >= TOTALS.modules ? 'done' : m ? 'progress' : 'none'; }
        if (step === 3) { return t >= TOTALS.tasks ? 'done' : (t + l) ? 'progress' : 'none'; }
        if (step === 4) { return d.tests.final ? 'done' : topics ? 'progress' : 'none'; }
        return 'none';
    }

    function renderDynamics(d) {
        var rows = q('.home-dyn-rows'), hint = q('[data-dynamics-empty]');
        var a = d.tests.entry, b = d.tests.final;
        var ready = !!(a && b && a.components && b.components);
        rows.hidden = !ready; hint.hidden = ready;
        if (!ready) { return; }
        qa('.home-dyn-row').forEach(function (row) {
            var key = row.getAttribute('data-comp');
            [['entry', a], ['final', b]].forEach(function (p) {
                var bar = q('.home-dyn-bar.' + p[0], row);
                var v = Math.max(0, Math.min(100, Math.round(p[1].components[key] || 0)));
                q('i', bar).style.width = v + '%';
                q('b', bar).textContent = v + '%';
            });
        });
    }

    function render() {
        var d = load();
        var m = size(d.modules), t = size(d.tasks), l = size(d.labs);
        qa('[data-total]').forEach(function (el) { var n = el.getAttribute('data-total'); if (TOTALS[n]) { el.textContent = TOTALS[n]; } });
        q('[data-stat="modules"]').textContent = m;
        q('[data-stat="tasks"]').textContent = t;
        q('[data-stat="labs"]').textContent = l;
        setBar('modules', m, TOTALS.modules); setBar('tasks', t, TOTALS.tasks); setBar('labs', l, TOTALS.labs);
        q('[data-result="entry"]').textContent = resultText(d.tests.entry);
        q('[data-level="entry"]').textContent = levelText(d.tests.entry);
        q('[data-result="final"]').textContent = resultText(d.tests.final);
        q('[data-level="final"]').textContent = levelText(d.tests.final);
        q('[data-result="level"]').textContent = d.tests.final ? levelByScore12(d.tests.final.score12) : '—';
        qa('.home-step').forEach(function (li) {
            var s = stepStatus(Number(li.getAttribute('data-step')), d);
            var badge = q('.home-status', li);
            badge.setAttribute('data-status', s);
            badge.textContent = STATUS[s];
            li.classList.toggle('is-done', s === 'done');
        });
        renderDynamics(d);
    }

    var btn = document.getElementById('resetProgress');
    if (btn) {
        btn.addEventListener('click', function () {
            if (window.confirm('Скинути весь прогрес у цьому браузері? Цю дію не можна скасувати.')) { window.BM.reset(); render(); }
        });
    }
    window.addEventListener('storage', render);
    window.addEventListener('pageshow', render);
    render();
})();
