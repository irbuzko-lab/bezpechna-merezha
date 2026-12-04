/* Кіберлабораторія: інтерактиви. Усі дані вигадані; нічого не надсилається. */
(function () {
    'use strict';
    var BM = window.BM, stage = document.getElementById('labStage');
    if (!BM || !stage) { return; }

    function $(s, r) { return (r || document).querySelector(s); }
    function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function rnd(n) { if (window.crypto && crypto.getRandomValues) { var b = new Uint32Array(1); crypto.getRandomValues(b); return b[0] % n; } return Math.floor(Math.random() * n); }
    var timers = [];
    function clearTimers() { timers.forEach(clearInterval); timers = []; }

    /* ---------- результат ---------- */
    function finish(root, key, score, max, summary, module, task) {
        BM.markLab(key, { score: score, max: max });
        var pct = Math.round(score * 100 / max);
        var box = document.createElement('div');
        box.className = 'lab-result';
        box.innerHTML = '<h3>Готово! Результат: ' + score + ' з ' + max + ' (' + pct + '%)</h3><p>' + summary + '</p>' +
            '<p class="lab-result-links"><a href="learning.html#module-' + module + '">Повторити теорію: модуль ' + module + '</a>' +
            (task ? ' · <a href="task-' + task + '.html">Завдання ' + task + ' у Практикумі</a>' : '') + '</p>' +
            '<p class="hint">Результат збережено в цьому браузері й додано до статистики на <a href="index.html#stats">Головній</a>.</p>' +
            '<button type="button" class="btn-ghost" data-restart>Спробувати ще раз</button>';
        root.appendChild(box);
        box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    function fb(el, ok, html) { el.className = 'lab-fb ' + (ok ? 'ok' : 'bad'); el.innerHTML = html; }

    /* ---------- 1. Лабораторія паролів ---------- */
    var COMMON = ['123456', '12345678', 'qwerty', 'password', 'qwerty123', 'p@ssw0rd', 'admin', '111111'];
    function charset(p) {
        var k = 0;
        if (/[a-z]/.test(p)) { k += 26; } if (/[A-Z]/.test(p)) { k += 26; } if (/[0-9]/.test(p)) { k += 10; }
        if (/[а-щьюяіїєґ]/.test(p)) { k += 33; } if (/[А-ЩЬЮЯІЇЄҐ]/.test(p)) { k += 33; }
        if (/[^A-Za-z0-9а-щьюяіїєґА-ЩЬЮЯІЇЄҐ]/.test(p)) { k += 32; }
        return k;
    }
    function logN(p) { var k = charset(p); return p.length * Math.log(k || 1) / Math.LN10; }
    function sci(l) { var e = Math.floor(l), m = Math.pow(10, l - e); return m.toFixed(1).replace('.', ',') + '·10<sup>' + e + '</sup>'; }
    function human(l) {
        var lt = l - Math.log(2e10) / Math.LN10;           // середній час = N / 2 / 10^10, секунди
        if (lt < 0) { return 'менше ніж за секунду'; }
        var s = Math.pow(10, lt);
        if (s < 60) { return Math.round(s) + ' с'; }
        if (s < 3600) { return Math.round(s / 60) + ' хв'; }
        if (s < 86400) { return Math.round(s / 3600) + ' год'; }
        if (s < 86400 * 365) { return Math.round(s / 86400) + ' діб'; }
        var y = lt - Math.log(86400 * 365) / Math.LN10;
        return y < 6 ? Math.round(Math.pow(10, y)).toLocaleString('uk-UA') + ' років' : '≈10<sup>' + Math.floor(y) + '</sup> років';
    }
    var WORDS = ('чайка ліхтар вітер зима ріка гора лис місяць сонце зірка хмара дощ сніг лід вогонь камінь ліс поле місто міст човен море острів пісок трава квітка яблуко груша мед хліб чай молоко сир борщ пиріг книга зошит олівець ручка лінійка годинник ключ двері вікно стіл стілець лампа ковдра подушка кіт пес кінь вовк ведмідь заєць їжак сова орел дельфін кит жук бджола метелик павук мураха дуб клен сосна береза верба мак ромашка кактус гриб ягода вишня слива лимон диня кавун цукерка ліфт велосипед потяг літак ракета космос планета комета гітара піаніно барабан скрипка малюнок фарба пензель глобус компас').split(' ');
    var PAIRS = [
        ['qwerty', 'зелений-слон-п’є-чай', 1, 'qwerty входить до списків найпоширеніших паролів: його перевіряють у першу чергу.'],
        ['12345678', 'k9#Vt2!q', 1, 'Послідовності цифр підбирають за секунди, навіть якщо вони довгі.'],
        ['P@ssw0rd', 'чайка-ліхтар-вітер-зима', 1, 'Підміна літер символами («@», «0») давно відома зловмисникам і не рятує.'],
        ['k9#Vt2!q', 'чайка-ліхтар-вітер-зима', 1, 'Довжина важить більше за «екзотичні» символи: 23 символи з малих літер дають більше комбінацій, ніж 8 символів зі спецсимволами.'],
        ['abcdefgh', 'abcdefghijklmnop', 1, 'За однакового складу символів довший пароль завжди надійніший. Кожен додатковий символ множить кількість варіантів на k.'],
        ['Maks2010', 'біла-хмара-грає-на-скрипці', 1, 'Ім’я та рік народження легко вгадати, тому «Maks2010» підбирають за словником. Фраза з випадкових слів не пов’язана з тобою.']
    ];
    function initPass(root) {
        root.innerHTML =
            '<div class="lab-tabs" role="tablist"><button class="chip active" data-tab="calc">1. Калькулятор</button><button class="chip" data-tab="game">2. Обери надійніший</button><button class="chip" data-tab="gen">3. Генератор фраз</button></div>' +
            '<div class="lab-pane" data-pane="calc">' +
            '<p>Формула: <b>N = k<sup>L</sup></b>, де k — кількість можливих символів, L — довжина. Час підбору: припускаємо 10<sup>10</sup> спроб за секунду, у середньому підбирають за половину N / 10<sup>10</sup> с (табл. 2.7).</p>' +
            '<div class="presets">Приклади для аркуша: ' + ['12345678', 'qwerty', 'Olena2011', 'P@ssw0rd', 'k9#Vt2!q', 'чайка-ліхтар-вітер-зима'].map(function (p) { return '<button type="button" class="chip" data-preset="' + esc(p) + '">' + esc(p) + '</button>'; }).join('') + '</div>' +
            '<label class="lab-label" for="pw">Навчальний пароль (вигаданий; справжній не вводь!)</label><input type="text" id="pw" autocomplete="off" spellcheck="false" placeholder="наприклад, k9#Vt2!q">' +
            '<div class="calc-out" id="calcOut"></div></div>' +
            '<div class="lab-pane" data-pane="game" hidden></div>' +
            '<div class="lab-pane" data-pane="gen" hidden>' +
            '<p>Фраза з випадкових слів: довга й легка для запам’ятовування. У цьому навчальному генераторі лише 100 слів, тому <b>не використовуй згенеровану тут фразу як справжній пароль</b>. У реальних менеджерах паролів словники містять тисячі слів.</p>' +
            '<label class="lab-label" for="wc">Кількість слів: <b id="wcv">4</b></label><input type="range" id="wc" min="3" max="7" value="4">' +
            '<label class="lab-label"><input type="checkbox" id="wsep" checked> з дефісами</label>' +
            '<p><button type="button" class="btn" id="genBtn">Згенерувати</button></p><div class="calc-out" id="genOut"></div></div>';
        var out = $('#calcOut', root), pw = $('#pw', root);
        function calc() {
            var p = pw.value;
            if (!p) { out.innerHTML = '<p class="hint">Введи вигаданий пароль або обери приклад.</p>'; return; }
            var k = charset(p), l = logN(p), common = COMMON.indexOf(p.toLowerCase()) !== -1;
            out.innerHTML = '<p>k = <b>' + k + '</b>, L = <b>' + p.length + '</b>, N = k<sup>L</sup> ≈ <b>' + sci(l) + '</b></p>' +
                '<p>Орієнтовний середній час підбору: <b>' + human(l) + '</b></p>' +
                (common ? '<div class="lab-fb bad">Цей пароль входить до списків найпоширеніших, його підберуть миттєво незалежно від формули.</div>' : '') +
                '<p class="hint">Пароль обробляється лише в цьому браузері й нікуди не надсилається.</p>';
        }
        pw.addEventListener('input', calc); calc();
        $$('[data-preset]', root).forEach(function (b) { b.addEventListener('click', function () { pw.value = b.getAttribute('data-preset'); calc(); }); });
        // гра
        var gp = $('[data-pane="game"]', root), round = 0, score = 0, order = shuffle(PAIRS);
        function showRound() {
            if (round >= order.length) {
                gp.innerHTML = '<p>Гру завершено: правильно <b>' + score + ' з ' + order.length + '</b>.</p>';
                finish(gp, 'pass', score, order.length, 'Надійність пароля визначають довжина, випадковість і унікальність, а не «хитрі» заміни літер.', 5, 1);
                return;
            }
            var pr = order[round], flip = rnd(2) === 1, a = flip ? pr[1] : pr[0], b = flip ? pr[0] : pr[1], good = flip ? 0 : 1;
            gp.innerHTML = '<p class="hint">Раунд ' + (round + 1) + ' з ' + order.length + '. Який пароль надійніший?</p><div class="duel">' +
                [a, b].map(function (p, i) { return '<button type="button" class="option" data-pick="' + i + '"><code>' + esc(p) + '</code></button>'; }).join('') +
                '</div><div class="lab-fb" id="gfb"></div>';
            $$('[data-pick]', gp).forEach(function (btn) {
                btn.addEventListener('click', function () {
                    var i = +btn.getAttribute('data-pick'), ok = i === good;
                    $$('[data-pick]', gp).forEach(function (x) { x.disabled = true; });
                    btn.classList.add(ok ? 'correct' : 'wrong'); if (!ok) { $$('[data-pick]', gp)[good].classList.add('correct'); }
                    if (ok) { score++; }
                    var la = logN(a), lb = logN(b);
                    fb($('#gfb', gp), ok, (ok ? '<b>Правильно.</b> ' : '<b>Не зовсім.</b> ') + pr[3] + '<br>Комбінації: «' + esc(a) + '» ≈ ' + sci(la) + ', «' + esc(b) + '» ≈ ' + sci(lb) + '.' +
                        '<p><button type="button" class="btn" id="gnext">' + (round + 1 >= order.length ? 'Результат' : 'Далі') + '</button></p>');
                    $('#gnext', gp).addEventListener('click', function () { round++; showRound(); });
                });
            });
        }
        showRound();
        gp.addEventListener('click', function (e) { if (e.target.hasAttribute('data-restart')) { round = 0; score = 0; order = shuffle(PAIRS); showRound(); } });
        // генератор
        var wc = $('#wc', root);
        wc.addEventListener('input', function () { $('#wcv', root).textContent = wc.value; });
        $('#genBtn', root).addEventListener('click', function () {
            var n = +wc.value, w = []; for (var i = 0; i < n; i++) { w.push(WORDS[rnd(WORDS.length)]); }
            var phrase = w.join($('#wsep', root).checked ? '-' : ' ');
            $('#genOut', root).innerHTML = '<p class="phrase">' + esc(phrase) + '</p><p>Можливих варіантів у цьому словнику: 100<sup>' + n + '</sup> = 10<sup>' + (2 * n) + '</sup>. Час підбору за 10<sup>10</sup> спроб/с: <b>' + human(2 * n) + '</b>.</p>' +
                '<p class="hint">Додавай слова: кожне множить кількість варіантів у ' + WORDS.length + ' разів.</p>';
        });
        $$('[data-tab]', root).forEach(function (t) {
            t.addEventListener('click', function () {
                $$('[data-tab]', root).forEach(function (x) { x.classList.toggle('active', x === t); });
                $$('.lab-pane', root).forEach(function (p) { p.hidden = p.getAttribute('data-pane') !== t.getAttribute('data-tab'); });
            });
        });
    }

    /* ---------- 2. Симулятор входу з 2FA ---------- */
    var FACTORS = [['Пароль', 0, 'Пароль ти знаєш: його можуть підгледіти або вкрасти.'], ['PIN-код', 0, 'PIN-код належить до того, що ти знаєш.'], ['Секретне питання', 0, 'Відповідь «знаєш» ти, а часто її можна знайти в соцмережах, тож це слабкий фактор.'],
        ['Код із SMS', 1, 'SMS приходить на телефон, який ти маєш. Але SMS можна перехопити, тому застосунок надійніший.'], ['Застосунок-генератор кодів', 1, 'Код створює твій телефон: це те, що ти маєш.'], ['Ключ безпеки', 1, 'Фізичний пристрій, який ти маєш.'],
        ['Резервні коди', 1, 'Заздалегідь збережені одноразові коди. Їх треба тримати окремо від телефона.'], ['Відбиток пальця', 2, 'Це ти сам: біометрія.']];
    var COLS = ['Знаю', 'Маю', 'Є мною'];
    function init2fa(root) {
        var sel = null, ok = 0, tries = 0, done = {};
        FACTORS.forEach(function (f) { f.wrong = false; });
        root.innerHTML = '<h3>Частина 1. Розподіли методи входу</h3><p class="hint">Натисни метод, потім колонку (або перетягни метод у колонку).</p>' +
            '<div class="pool" id="pool">' + FACTORS.map(function (f, i) { return '<button type="button" class="chip-item" draggable="true" data-i="' + i + '">' + esc(f[0]) + '</button>'; }).join('') + '</div>' +
            '<div class="cols">' + COLS.map(function (c, i) { return '<div class="col" data-col="' + i + '"><h4>' + c + '</h4><div class="col-items"></div></div>'; }).join('') + '</div><div class="lab-fb" id="cfb"></div><div id="part2" hidden></div>';
        function place(i, c) {
            if (done[i] !== undefined) { return; }
            var f = FACTORS[i], good = f[1] === c, btn = $('[data-i="' + i + '"]', root);
            tries++;
            if (good) { ok++; done[i] = c; $('[data-col="' + c + '"] .col-items', root).appendChild(btn); btn.draggable = false; btn.classList.remove('sel'); sel = null; fb($('#cfb', root), true, '<b>Так.</b> ' + f[2]); }
            else { btn.classList.add('shake'); setTimeout(function () { btn.classList.remove('shake'); }, 400); fb($('#cfb', root), false, '<b>Ні, це не «' + COLS[c] + '».</b> Подумай: ти це запам’ятовуєш, маєш у руках чи це частина тебе?'); f.wrong = true; }
            if (Object.keys(done).length === FACTORS.length) { startPart2(); }
        }
        $$('.chip-item', root).forEach(function (b) {
            b.addEventListener('click', function () { if (done[+b.getAttribute('data-i')] !== undefined) { return; } $$('.chip-item', root).forEach(function (x) { x.classList.remove('sel'); }); b.classList.add('sel'); sel = +b.getAttribute('data-i'); });
            b.addEventListener('dragstart', function (e) { sel = +b.getAttribute('data-i'); e.dataTransfer.setData('text/plain', String(sel)); });
        });
        $$('.col', root).forEach(function (c) {
            c.addEventListener('click', function () { if (sel !== null) { place(sel, +c.getAttribute('data-col')); } });
            c.addEventListener('dragover', function (e) { e.preventDefault(); });
            c.addEventListener('drop', function (e) { e.preventDefault(); var i = +e.dataTransfer.getData('text/plain'); place(i, +c.getAttribute('data-col')); });
        });
        function startPart2() {
            var firstTry = FACTORS.filter(function (f) { return !f.wrong; }).length;
            var p2 = $('#part2', root); p2.hidden = false;
            var codeNow = '', backup = []; for (var i = 0; i < 6; i++) { backup.push(String(1000 + rnd(9000)) + '-' + String(1000 + rnd(9000))); }
            var used = {}, steps = 0;
            function newCode() { codeNow = String(100000 + rnd(900000)); var el = $('#appCode', root); if (el) { el.textContent = codeNow.slice(0, 3) + ' ' + codeNow.slice(3); } }
            p2.innerHTML = '<h3>Частина 2. Увійди з другим фактором</h3><div class="login-sim"><div class="mock"><b>Вхід у «Навчальний сервіс»</b><p>Логін: student@example.org<br>Пароль: ••••••••••</p><button type="button" class="btn" id="goLogin">Увійти</button></div>' +
                '<div class="mock phone" id="phone" hidden><b>Телефон: застосунок-генератор</b><p class="code" id="appCode">——</p><div class="home-bar"><div class="home-bar-fill" id="codeBar" style="width:100%"></div></div><p class="hint">Код змінюється кожні 30 с. Нікому його не повідомляй!</p></div></div>' +
                '<div id="codeStep" hidden><label class="lab-label" for="codeIn">Введи 6-значний код із застосунку</label><input id="codeIn" type="text" inputmode="numeric" maxlength="7" autocomplete="off"><p><button type="button" class="btn" id="codeOk">Підтвердити</button></p></div>' +
                '<div id="backupStep" hidden><h4>Сценарій 2: телефон загублено</h4><p>Раніше ти зберіг резервні коди окремо від телефона. Введи будь-який невикористаний код:</p><p class="backup">' + backup.map(function (b) { return '<code>' + b + '</code>'; }).join(' ') + '</p><input id="bkIn" type="text" autocomplete="off" placeholder="0000-0000"><p><button type="button" class="btn" id="bkOk">Увійти з резервним кодом</button></p></div><div class="lab-fb" id="lfb"></div>';
            var t = 30, bar;
            $('#goLogin', root).addEventListener('click', function () {
                $('#phone', root).hidden = false; $('#codeStep', root).hidden = false; newCode(); bar = $('#codeBar', root);
                clearTimers(); timers.push(setInterval(function () { t--; if (t <= 0) { t = 30; newCode(); } bar.style.width = Math.round(t * 100 / 30) + '%'; }, 1000));
                fb($('#lfb', root), true, 'Пароль прийнято. Але цього мало: сервіс просить другий фактор, тобто те, що ти <b>маєш</b>.');
            });
            $('#codeOk', root).addEventListener('click', function () {
                var v = $('#codeIn', root).value.replace(/\s/g, '');
                if (!codeNow) { return; }
                if (v === codeNow) { steps++; clearTimers(); $('#codeStep', root).hidden = true; $('#backupStep', root).hidden = false; fb($('#lfb', root), true, '<b>Вхід виконано.</b> Навіть якщо пароль украдуть, без твого телефона зловмисник не ввійде.'); }
                else { fb($('#lfb', root), false, 'Код не збігається або вже застарів. Спробуй ще: код у застосунку оновлюється кожні 30 с.'); }
            });
            $('#bkOk', root).addEventListener('click', function () {
                var v = $('#bkIn', root).value.trim();
                if (used[v]) { fb($('#lfb', root), false, 'Цей резервний код уже використано: вони <b>одноразові</b>. Візьми інший.'); return; }
                if (backup.indexOf(v) === -1) { fb($('#lfb', root), false, 'Такого коду немає в списку. Перевір написання (формат 0000-0000).'); return; }
                used[v] = 1; steps++;
                fb($('#lfb', root), true, '<b>Вхід виконано без телефона.</b> Ось навіщо резервні коди: їх зберігають окремо від пристрою й після входу одразу налаштовують новий спосіб.');
                $('#backupStep', root).hidden = true;
                finish(p2, 'twofa', firstTry + steps, 10, 'Другий фактор захищає акаунт навіть після витоку пароля. Застосунок-генератор надійніший за SMS, а резервні коди потрібно зберігати окремо.', 5, 2);
            });
        }
    }

    /* ---------- 3. Імітація перевірки витоку ---------- */
    var STEPS = [
        ['Змінити пароль у скомпрометованому сервісі', 0], ['Змінити пароль у всіх сервісах із таким самим паролем', 0],
        ['Увімкнути двофакторну автентифікацію', 1], ['Перевірити пошту на підозрілі листи', 2],
        ['Не переходити за посиланнями з «листів про витік»', 2], ['Надалі використовувати унікальні паролі', 3]];
    function initBreach(root) {
        var mails = [['anna.example@example.org', true, 'у вигаданій базі «ГрайЛенд-2021»: потрапили e-mail і хеш пароля'], ['oleg.test@example.net', true, 'у вигаданій базі «ФотоХмара-2022»: потрапили e-mail, ім’я та дата народження'], ['maria.demo@example.com', false, '']];
        var checked = {};
        root.innerHTML = '<h3>Частина 1. Перевірка (демонстрація на вигаданих адресах)</h3><p class="hint">Тут немає поля для введення: обери одну з вигаданих адрес. У реальних сервісах перевірки свою пошту вводь лише з дозволу дорослих, а на уроці це робить вчитель на тестовій адресі.</p>' +
            '<div class="presets">' + mails.map(function (m, i) { return '<button type="button" class="chip" data-m="' + i + '">' + m[0] + '</button>'; }).join('') + '</div><div id="mres" class="lab-fb"></div><div id="p2" hidden></div>';
        $$('[data-m]', root).forEach(function (b) {
            b.addEventListener('click', function () {
                var m = mails[+b.getAttribute('data-m')]; checked[b.getAttribute('data-m')] = 1;
                fb($('#mres', root), !m[1], m[1] ? '<b>Знайдено в витоку:</b> ' + m[2] + '. Це означає, що пароль до того сервісу більше не секрет.' : '<b>У відомих витоках не знайдено.</b> Але це не гарантія: перевірка охоплює не всі бази, тому унікальні паролі й 2FA потрібні в будь-якому разі.');
                if (Object.keys(checked).length === mails.length) { startOrder(); }
            });
        });
        function startOrder() {
            var p2 = $('#p2', root); if (!p2.hidden) { return; } p2.hidden = false;
            var next = 0, mistakes = 0, picked = [], cards = shuffle(STEPS.map(function (s, i) { return i; }));
            p2.innerHTML = '<h3>Частина 2. Що робити? Обери кроки в правильній послідовності</h3><p class="hint">Найпершими йдуть дії, що найшвидше закривають доступ.</p><div class="order-list">' + cards.map(function (i) { return '<button type="button" class="option" data-s="' + i + '">' + esc(STEPS[i][0]) + '</button>'; }).join('') + '</div><ol class="order-done" id="od"></ol><div class="lab-fb" id="ofb"></div>';
            function groupOf(i) { return STEPS[i][1]; }
            $$('[data-s]', p2).forEach(function (b) {
                b.addEventListener('click', function () {
                    var i = +b.getAttribute('data-s'), cur = groupOf(picked.length ? picked[picked.length - 1] : 0);
                    var lowest = Math.min.apply(null, STEPS.map(function (s, k) { return picked.indexOf(k) === -1 ? s[1] : 99; }));
                    if (groupOf(i) === lowest) {
                        picked.push(i); b.disabled = true; b.classList.add('correct');
                        $('#od', p2).insertAdjacentHTML('beforeend', '<li>' + esc(STEPS[i][0]) + '</li>');
                        fb($('#ofb', p2), true, 'Так.');
                        if (picked.length === STEPS.length) {
                            finish(p2, 'breach', Math.max(0, 6 - mistakes), 6, 'Після витоку: спершу змінити пароль скрізь, де він використовувався, потім увімкнути 2FA, перевірити пошту, не вірити «листам про витік» і надалі мати унікальні паролі.', 5, 3);
                        }
                    } else { mistakes++; b.classList.add('shake'); setTimeout(function () { b.classList.remove('shake'); }, 400); fb($('#ofb', p2), false, 'Ні, зарано. Спершу виконай кроки, що закривають доступ до акаунтів.'); }
                });
            });
        }
    }

    /* ---------- 4. Детектив адрес ---------- */
    var ADDR = [
        ['https://bank.example.org/login', true, 'Справжня адреса: домен example.org, захищене з’єднання.'],
        ['http://bank.example.org/login', true, 'Домен справжній, але http:// не шифрує з’єднання. Дані на такій сторінці вводити не можна.'],
        ['https://bank.example.org.login-check.example.net/', false, 'Домен власника читаємо справа наліво: login-check.example.net. «bank.example.org» — лише піддомен, імітація.'],
        ['https://secure-bank.example.org/', false, 'Офіційна адреса — bank.example.org. «secure-bank» — інша адреса, схожа за назвою.'],
        ['https://bank-example.org/', false, 'Дефіс замість крапки: це зовсім інший домен bank-example.org.'],
        ['https://bank.example.org/cabinet?lang=uk', true, 'Домен example.org, шлях і параметри після «/» домену не змінюють.'],
        ['https://bank.example.com/', false, 'Інше закінчення: .com замість .org — інший власник домену.'],
        ['https://login.example.net/bank.example.org', false, 'Домен — example.net, а «bank.example.org» лише записано в шляху після «/».']];
    function initAddr(root) {
        var i = 0, pts = 0, order = shuffle(ADDR);
        function show() {
            if (i >= order.length) { root.innerHTML = '<p>Усі адреси розібрано.</p>'; finish(root, 'address', pts, order.length * 3, 'Читай домен справа наліво до першої «/». Замочок і https означають лише шифрування, а не те, що сайт справжній.', 2, 4); return; }
            var a = order[i], m = a[0].match(/^(https?:\/\/)([^/]+)(.*)$/), toks = m[2].split('.'), https = m[1] === 'https://', dom = toks.length - 2;
            root.innerHTML = '<p>Офіційний сайт вигаданого банку: <b>bank.example.org</b>. Перевір адресу ' + (i + 1) + ' з ' + order.length + '.</p>' +
                '<div class="browser"><span class="lock ' + (https ? 'ok' : 'bad') + '">' + (https ? '🔒' : '⚠ Не захищено') + '</span><span class="url"><span class="muted">' + m[1] + '</span>' +
                toks.map(function (t, k) { return '<button type="button" class="tok" data-k="' + k + '">' + esc(t) + '</button>'; }).join('<span class="dot">.</span>') + '<span class="muted">' + esc(m[3]) + '</span></span></div>' +
                '<div class="q" id="q1"><p><b>1.</b> Клікни на назву домену власника (слово перед останньою крапкою: .org, .net, .com).</p></div><div class="q" id="q2" hidden><p><b>2.</b> З’єднання шифроване?</p><button type="button" class="option" data-p="1">HTTPS (шифроване)</button><button type="button" class="option" data-p="0">HTTP (не шифроване)</button></div>' +
                '<div class="q" id="q3" hidden><p><b>3.</b> Це справжній сайт банку чи імітація?</p><button type="button" class="option" data-v="1">Справжній</button><button type="button" class="option" data-v="0">Імітація</button></div><div class="lab-fb" id="afb"></div>';
            var got = 0;
            $$('.tok', root).forEach(function (t) {
                t.addEventListener('click', function () {
                    if (+t.getAttribute('data-k') === dom) { pts++; got++; $$('.tok', root).forEach(function (x) { x.disabled = true; }); t.classList.add('hit'); fb($('#afb', root), true, '<b>Так</b>, головне — «' + esc(toks[dom]) + '.' + esc(toks[dom + 1]) + '».'); $('#q2', root).hidden = false; }
                    else { fb($('#afb', root), false, 'Ні. Домен власника — це два останні слова: назва й закінчення.'); }
                });
            });
            $$('[data-p]', root).forEach(function (b) { b.addEventListener('click', function () {
                var ok = (b.getAttribute('data-p') === '1') === https; if (ok) { pts++; } $$('[data-p]', root).forEach(function (x) { x.disabled = true; }); b.classList.add(ok ? 'correct' : 'wrong');
                fb($('#afb', root), ok, ok ? '<b>Правильно.</b>' : '<b>Ні:</b> дивись на початок адреси та позначку біля неї.'); $('#q3', root).hidden = false; }); });
            $$('[data-v]', root).forEach(function (b) { b.addEventListener('click', function () {
                var ok = (b.getAttribute('data-v') === '1') === a[1]; if (ok) { pts++; } $$('[data-v]', root).forEach(function (x) { x.disabled = true; }); b.classList.add(ok ? 'correct' : 'wrong');
                fb($('#afb', root), ok, (ok ? '<b>Вірно.</b> ' : '<b>Помилка.</b> ') + a[2] + (https && !a[1] ? ' <b>Замочок ≠ гарантія:</b> у підробленого сайту він теж може бути.' : '') + '<p><button type="button" class="btn" id="anext">' + (i + 1 >= order.length ? 'Результат' : 'Наступна адреса') + '</button></p>');
                $('#anext', root).addEventListener('click', function () { i++; show(); }); }); });
        }
        show();
        root.addEventListener('click', function (e) { if (e.target.hasAttribute('data-restart')) { i = 0; pts = 0; order = shuffle(ADDR); show(); } });
    }

    /* ---------- 5. Інтерактивний лист ---------- */
    var SIGNS = { sender: 'Адреса відправника не належить банку (bank-support.example.net).', urgency: 'Терміновість і погроза «протягом 2 годин» змушують діяти без роздумів.', greet: 'Безособове звертання: справжній банк звертається на ім’я.', link: 'Справжній домен у посиланні — confirm-card.example.net, а не банк.', creds: 'Жоден справжній сервіс не просить пароль і код із SMS у листі.' };
    var MSGS = [
        ['SMS', 'Ваша картка заблокована! Перейдіть за посиланням bit.example/ua і введіть код із SMS.', 1, 'Фішинг: тиск, скорочене посилання, прохання ввести код.'],
        ['Пошта (школа)', 'Нагадування: завтра о 10:00 контрольна з інформатики. Конспект у класі, посилань немає.', 0, 'Не фішинг: звичайне нагадування без посилань і прохань про дані.'],
        ['Месенджер («друг»)', 'Привіт! Це ти на фото? Глянь: vote.example.net/photo', 1, 'Фішинг: акаунт друга могли зламати. Перевір іншим каналом, не переходь.'],
        ['SMS (ти щойно сам входив в акаунт)', 'Код підтвердження входу: 482913. Нікому його не повідомляйте.', 0, 'Не фішинг, бо ти сам ініціював вхід. Але код нікому не передають.'],
        ['Пошта', 'Вітаємо! Ви виграли смартфон! Сплатіть доставку 49 грн за посиланням.', 1, 'Фішинг: «виграш» в акції, у якій ти не брав участі, і прохання заплатити.'],
        ['SMS («служба безпеки банку»)', 'З вашої картки списано 8000 грн. Якщо це не ви, повідомте код із SMS оператору.', 1, 'Фішинг: код із SMS не просить жоден працівник банку.'],
        ['Пошта (бібліотека)', 'Термін повернення книги — завтра. Продовжити можна в застосунку бібліотеки, який ти встановив.', 0, 'Не фішинг: немає тиску й прохань про дані, ти використовуєш відомий застосунок.'],
        ['Месенджер (мама)', 'Купи, будь ласка, хліб по дорозі додому.', 0, 'Не фішинг: знайома людина, звичайне прохання без посилань.']];
    function initLetter(root) {
        var found = {}, nFound = 0;
        root.innerHTML = '<h3>Частина 1. Знайди ознаки шахрайства (їх 5)</h3><p class="hint">Клікай по частинах листа. Знайдено: <b id="lf">0</b> з 5.</p>' +
            '<div class="letter"><p class="lh"><span class="hot" data-s="sender">Від: «Підтримка банку» &lt;security@bank-support.example.net&gt;</span></p><p class="lh"><span class="hot" data-s="none">Дата: 12 березня</span></p>' +
            '<p class="lh"><b>Тема:</b> <span class="hot" data-s="urgency">ТЕРМІНОВО! Ваш рахунок буде заблоковано</span></p><hr>' +
            '<p><span class="hot" data-s="greet">Шановний клієнте,</span></p><p>Ми виявили підозрілу активність. <span class="hot" data-s="urgency">Протягом 2 годин вашу картку буде заблоковано</span>, якщо ви не підтвердите дані.</p>' +
            '<p>Перейдіть за посиланням: <span class="hot link" data-s="link">Підтвердити дані</span> <span class="hint" id="realurl" hidden>(насправді: https://bank.example.org.confirm-card.example.net/login)</span></p><p><span class="hot" data-s="creds">На сторінці введіть пароль від особистого кабінету та код із SMS.</span></p><p><span class="hot" data-s="none">З повагою, служба безпеки.</span></p></div>' +
            '<div class="lab-fb" id="lfb"></div><div id="gm" hidden></div>';
        $$('.hot', root).forEach(function (h) {
            h.addEventListener('click', function () {
                var s = h.getAttribute('data-s'), f = $('#lfb', root);
                if (s === 'none') { fb(f, false, 'Це не ознака шахрайства сама по собі. Шукай те, що тисне, обманює адресу або просить дані.'); return; }
                if (s === 'link') { $('#realurl', root).hidden = false; }
                h.classList.add('found');
                if (!found[s]) { found[s] = 1; nFound++; $('#lf', root).textContent = nFound; }
                fb(f, true, '<b>Ознака:</b> ' + SIGNS[s]);
                if (nFound === 5) { startGame(); }
            });
        });
        function startGame() {
            var gm = $('#gm', root); if (!gm.hidden) { return; } gm.hidden = false;
            var k = 0, sc = 0, list = shuffle(MSGS);
            function show() {
                if (k >= list.length) { gm.innerHTML = '<p>Міні-гра завершена: правильно <b>' + sc + ' з ' + list.length + '</b>.</p>'; finish(gm, 'letter', 5 + sc, 5 + list.length, 'Фішинг тисне на емоції, просить пароль чи код і веде на підроблену адресу. Підозрюєш — зупинись, перевір іншим каналом, повідом.', 4, 5); return; }
                var m = list[k];
                gm.innerHTML = '<h3>Частина 2. Вхідні: фішинг чи ні? (' + (k + 1) + ' з ' + list.length + ')</h3><div class="msg"><b>' + esc(m[0]) + '</b><p>' + esc(m[1]) + '</p></div><button type="button" class="option" data-a="1">Фішинг</button><button type="button" class="option" data-a="0">Не фішинг</button><div class="lab-fb" id="mfb"></div>';
                $$('[data-a]', gm).forEach(function (b) { b.addEventListener('click', function () {
                    var ok = +b.getAttribute('data-a') === m[2]; if (ok) { sc++; } $$('[data-a]', gm).forEach(function (x) { x.disabled = true; }); b.classList.add(ok ? 'correct' : 'wrong');
                    fb($('#mfb', gm), ok, (ok ? '<b>Правильно.</b> ' : '<b>Не так.</b> ') + m[3] + '<p><button type="button" class="btn" id="mnext">' + (k + 1 >= list.length ? 'Результат' : 'Далі') + '</button></p>');
                    $('#mnext', gm).addEventListener('click', function () { k++; show(); }); }); });
            }
            show();
            gm.addEventListener('click', function (e) { if (e.target.hasAttribute('data-restart')) { k = 0; sc = 0; list = shuffle(MSGS); show(); } });
        }
    }

    /* ---------- 6. Кафе з Wi-Fi ---------- */
    var CAFE = {
        start: { t: 'Ти в кафе й хочеш підключитися до інтернету. Телефон показує мережі. Що обереш?', c: [['Cafe_Free (відкрита, без пароля)', 'open'], ['Cafe_Guest (захищена, пароль надруковано на чеку)', 'secure'], ['Cafe_Guest_Free (відкрита, сигнал найсильніший, назва схожа на кафе)', 'twin'], ['Не підключатимусь, скористаюсь мобільним інтернетом', 'mobile']] },
        open: { t: 'Мережа відкрита: дані між твоїм пристроєм і роутером не шифруються, а нею користуються незнайомі люди. Що зробиш далі?', c: [['Зайду в банківський застосунок', 'end0a'], ['Відкрию лише сайти з https:// і нічого важливого не вводитиму', 'end1'], ['Відключуся й спитаю персонал про захищену мережу', 'secure']] },
        secure: { t: 'Мережа з паролем і шифруванням WPA2 безпечніша, але нею користуються й інші гості. Що зробиш далі?', c: [['Зайду в банківський застосунок: мережа ж з паролем', 'end2'], ['Відкрию сайти з https://, банк — через мобільний інтернет, автопідключення вимкну', 'end3']] },
        twin: { t: 'Телефон підключився. З’явилась сторінка: «Увійди через соцмережу, щоб отримати інтернет».', c: [['Введу логін і пароль від соцмережі', 'end0b'], ['Закрию сторінку, відключусь і спитаю персонал точну назву мережі', 'end2b']] },
        mobile: { t: 'Мобільний інтернет не залежить від мережі кафе.', c: [['Зайду в банківський застосунок і зроблю потрібні справи', 'end3b']] },
        end0a: { t: 'Ризикований вибір (0 з 3). У відкритій мережі чутливі дані можуть перехопити, а мережа може виявитися підробленою. Для банку краще мобільний інтернет.', p: 0 },
        end0b: { t: 'Небезпечно (0 з 3). Це підроблена точка доступу («двійник») зі схожою назвою. Логін і пароль потрапили до зловмисника: зміни пароль, увімкни 2FA й повідом дорослого.', p: 0 },
        end1: { t: 'Прийнятно (1 з 3). HTTPS шифрує дані між тобою й сайтом, але відкрита мережа лишається ризикованою: не заходь в акаунти й нічого важливого не вводь.', p: 1 },
        end2: { t: 'Непогано (2 з 3). Шифрування Wi-Fi є, але мережа спільна. Для банку безпечніше мобільний інтернет.', p: 2 },
        end2b: { t: 'Добре (2 з 3). Ти зупинився вчасно: назву справжньої мережі краще уточнити в персоналу, а не вибирати за силою сигналу.', p: 2 },
        end3: { t: 'Відмінно (3 з 3). Захищена мережа, HTTPS, банк через мобільний інтернет і вимкнене автопідключення — правильний набір правил.', p: 3 },
        end3b: { t: 'Відмінно (3 з 3). Мобільний інтернет — найнадійніший вибір для важливих справ у публічному місці.', p: 3 }
    };
    function initCafe(root) {
        var best = 0;
        function node(k) {
            var n = CAFE[k];
            if (n.p !== undefined) {
                best = Math.max(best, n.p);
                root.innerHTML = '<div class="msg"><p>' + n.t + '</p></div><p><b>Правила:</b> не передавай чутливих даних у відкритих мережах · користуйся захищеним з’єднанням (HTTPS) · вимикай автоматичне підключення · не обирай мережу за силою сигналу.</p>';
                finish(root, 'cafe', n.p, 3, 'Публічний Wi-Fi спільний з незнайомцями, а «двійник» мережі видає себе за справжню. Важливі справи роби через мобільний інтернет.', 1, 6);
                return;
            }
            root.innerHTML = '<div class="msg"><p>' + n.t + '</p></div>' + n.c.map(function (c) { return '<button type="button" class="option" data-to="' + c[1] + '">' + esc(c[0]) + '</button>'; }).join('');
            $$('[data-to]', root).forEach(function (b) { b.addEventListener('click', function () { node(b.getAttribute('data-to')); }); });
        }
        node('start');
        root.addEventListener('click', function (e) { if (e.target.hasAttribute('data-restart')) { node('start'); } });
    }

    /* ---------- реєстр і сторінка ---------- */
    var LABS = [
        { k: 'pass', n: 'Лабораторія паролів', pr: 'Обов’язково', task: 1, mod: 5, anchors: ['task-1', 'lab-5'], d: 'Калькулятор N = k^L і часу підбору, гра «обери надійніший», генератор парольних фраз.', init: initPass },
        { k: 'address', n: 'Детектив адрес', pr: 'Обов’язково', task: 4, mod: 2, anchors: ['task-4', 'lab-2', 'lab-3'], d: '8 навчальних адрес: знайди домен, визнач HTTPS/HTTP і відрізни справжню від імітації.', init: initAddr },
        { k: 'letter', n: 'Інтерактивний лист', pr: 'Обов’язково', task: 5, mod: 4, anchors: ['task-5', 'lab-4'], d: 'Знайди 5 ознак у листі, потім міні-гра «фішинг чи ні?» з 8 повідомлень.', init: initLetter },
        { k: 'cafe', n: 'Кафе з Wi-Fi', pr: 'Обов’язково', task: 6, mod: 1, anchors: ['task-6', 'lab-1'], d: 'Розгалужена ситуація: відкрита, захищена мережа чи «двійник». Які наслідки вибору?', init: initCafe },
        { k: 'twofa', n: 'Симулятор входу з 2FA', pr: 'Обов’язково', task: 2, mod: 5, anchors: ['task-2'], d: 'Розподіли методи на «знаю / маю / є мною» і пройди вхід із кодом та резервним кодом.', init: init2fa },
        { k: 'breach', n: 'Імітація перевірки витоку', pr: 'Бажано', task: 3, mod: 5, anchors: ['task-3'], d: 'Вигадані адреси, вигадані результати; впорядкуй 6 кроків реагування.', init: initBreach },
        { k: 'fact', n: 'Фактчекінг-майстерня', pr: 'Бажано', task: 9, mod: 7, anchors: ['task-9', 'lab-7'], d: '4 вигадані повідомлення, кроки перевірки та «паспорт достовірності» для друку.' },
        { k: 'profile', n: 'Профіль вигаданого героя', pr: 'Бажано', task: 7, mod: 6, anchors: ['task-7', 'lab-6'], d: 'За 3 публікаціями з’ясувати, де герой живе й навчається; симулятор налаштувань приватності.' },
        { k: 'story', n: 'Розгалужена історія про кібербулінг', pr: 'Бажано', task: 8, mod: 6, anchors: ['task-8'], d: 'Ролі «постраждалий» і «свідок», вибір дій, пам’ятка зі збереження доказів, контакти допомоги.' },
        { k: 'quest', n: 'Онлайн-квест «Кіберпатруль»', pr: 'Додатково', task: 10, mod: 1, anchors: ['task-10'], d: '6 станцій, «ключі», фінальний код і таймер; маршрутний лист для друку.' },
        { k: 'short', n: 'Короткі випробування', pr: 'Додатково', task: 0, mod: 1, anchors: [], d: 'Челенджі на 2–3 хвилини з балами та бейджами за модулями.' }
    ];
    var grid = $('#labGrid'), cur = null;
    grid.innerHTML = LABS.map(function (l) {
        return '<a class="task-tile card lab-tile" href="#' + l.k + '" data-lab="' + l.k + '"><span class="tile-done" aria-hidden="true">✓</span><h3>' + esc(l.n) + '</h3><div class="tile-badges"><span class="badge ' + (l.pr === 'Обов’язково' ? 'ok' : l.pr === 'Бажано' ? '' : 'warn') + '">' + l.pr + '</span>' +
            (l.task ? '<span class="badge">Завдання ' + l.task + '</span>' : '<span class="badge">усі завдання</span>') + (l.init ? '' : '<span class="badge warn">у розробці</span>') + '</div><p>' + esc(l.d) + '</p></a>';
    }).join('');
    function refreshTiles() { var d = BM.get(); $$('.lab-tile').forEach(function (t) { t.classList.toggle('done', !!d.labs[t.getAttribute('data-lab')]); }); var n = Object.keys(d.labs).length; $('#labCount').textContent = n + ' із ' + BM.TOTALS.labs; }
    function open(key) {
        var l = LABS.filter(function (x) { return x.k === key || x.anchors.indexOf(key) !== -1; })[0];
        if (!l) { return; }
        clearTimers(); cur = l;
        $$('.lab-tile').forEach(function (t) { t.classList.toggle('active', t.getAttribute('data-lab') === l.k); });
        stage.hidden = false;
        stage.innerHTML = '<div class="card lab-card"><div class="lab-top"><span class="badge">' + l.pr + '</span><h2>' + esc(l.n) + '</h2><p>' + esc(l.d) + (l.task ? ' Інтерактив до <a href="task-' + l.task + '.html">завдання ' + l.task + '</a> Практикуму.' : '') + '</p></div>' +
            '<div class="callout warn"><b>Застереження.</b> Усі дані тут вигадані. Не вводь справжні паролі, адреси чи номери: у лабораторії немає полів для реальних даних, і нічого нікуди не надсилається.</div><div class="lab-body" id="labBody"></div></div>';
        var body = $('#labBody');
        if (l.init) { l.init(body); }
        else { body.innerHTML = '<div class="callout">🚧 Цей інтерактив ще у розробці. Поки що виконуй завдання' + (l.task ? ' <a href="task-' + l.task + '.html">' + l.task + '</a> у Практикумі' : '') + ' за друкованими матеріалами.</div>'; }
        stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    // «Спробувати ще»: якщо інтерактив сам не перезапустився, ініціалізуємо його наново
    stage.addEventListener('click', function (e) {
        if (!e.target.hasAttribute('data-restart') || !cur || !cur.init) { return; }
        var host = e.target.closest('.lab-result');
        if (host && host.isConnected) { clearTimers(); cur.init(document.getElementById('labBody')); }
    });
    window.addEventListener('hashchange', function () { var h = location.hash.slice(1); if (h) { open(h); } });
    $$('.lab-tile').forEach(function (t) { t.addEventListener('click', function (e) { e.preventDefault(); history.replaceState(null, '', '#' + t.getAttribute('data-lab')); open(t.getAttribute('data-lab')); }); });
    window.addEventListener('pageshow', refreshTiles); window.addEventListener('storage', refreshTiles);
    var _mark = BM.markLab; BM.markLab = function (id, r) { _mark(id, r); refreshTiles(); };
    refreshTiles();
    if (location.hash) { open(location.hash.slice(1)); }
})();
