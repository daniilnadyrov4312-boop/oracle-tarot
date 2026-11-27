/* =========================================================================
   СТОЛ — раскладка карт на столе (отдельный модуль, использует window.ORACLE)
   Один объект board для поля и мобильного списка позиций.
   ========================================================================= */
(function () {
  'use strict';

  var O = window.ORACLE;
  var byId = O.byId;
  var CARDS = O.CARDS;
  var SUITS = O.SUITS;
  var ELEMENTS = O.ELEMENTS;
  var TONE_LABEL = O.TONE_LABEL;
  var cardImage = O.cardImage;
  var emblemSVG = O.emblemSVG;
  var miniCard = O.miniCard;
  var suitLabel = O.suitLabel;
  var summaryHTML = O.summaryHTML;

  var CARD_W = 124;
  var CARD_H = 186;
  var NODE_H = CARD_H + 26;
  var COL = CARD_W + 38;
  var ROW = NODE_H + 64;
  var BASE_W = 1000;

  var MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  var MONTHS_FULL = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  var WEEKDAYS = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
  var WEEKDAYS_LC = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'];
  var WEEKDAYS_GEN = ['понедельника', 'вторника', 'среды', 'четверга', 'пятницы', 'субботы', 'воскресенья'];
  var TEMPORAL = ['прошлое', 'настоящее', 'будущее'];

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  function norm(s) { return String(s).toLowerCase().replace(/ё/g, 'е').trim(); }
  function escapeHTML(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function plural(n, forms) {
    var a = Math.abs(n) % 100;
    var b = a % 10;
    if (a > 10 && a < 20) return forms[2];
    if (b === 1) return forms[0];
    if (b >= 2 && b <= 4) return forms[1];
    return forms[2];
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  /* ---------- локальные календарные даты ---------- */
  function parseISO(iso) {
    var p = String(iso || '').split('-');
    var y = Number(p[0]), m = Number(p[1]), d = Number(p[2]);
    if (!y || !m || !d) return new Date();
    return new Date(y, m - 1, d, 12, 0, 0, 0);
  }
  function isoOf(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function todayISO() { return isoOf(new Date()); }
  function addDays(iso, n) {
    var d = parseISO(iso);
    d.setDate(d.getDate() + n);
    return d;
  }
  function weekIndex(iso) { return (parseISO(iso).getDay() + 6) % 7; }
  function mondayOf(iso) { return isoOf(addDays(iso, -weekIndex(iso))); }
  function isMonday(iso) { return weekIndex(iso) === 0; }
  function mondayISO() { return mondayOf(todayISO()); }
  function thisMonth() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1);
  }
  function dateLabel(iso) {
    var d = parseISO(iso);
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }
  function dateFull(iso) { return dateLabel(iso) + ', ' + WEEKDAYS_LC[weekIndex(iso)]; }
  function dateSub(iso) {
    var d = parseISO(iso);
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ', ' + WEEKDAYS_LC[weekIndex(iso)];
  }
  function dateShort(iso) {
    var d = parseISO(iso);
    return d.getDate() + ' ' + MONTHS[d.getMonth()];
  }
  function fmtISO(iso) {
    var d = parseISO(iso);
    return pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1) + '.' + d.getFullYear();
  }
  function weekRangeLabel(start) {
    return dateLabel(start) + ' — ' + dateLabel(isoOf(addDays(start, 6)));
  }
  function weekRangeISO(start) {
    return fmtISO(start) + ' — ' + fmtISO(isoOf(addDays(start, 6)));
  }
  function monthLabel(ym, offset) {
    var parts = (ym || thisMonth()).split('-');
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1 + (offset || 0), 1);
    return MONTHS_FULL[d.getMonth()] + ' ' + d.getFullYear();
  }
  function monthISO(ym, offset) {
    var parts = (ym || thisMonth()).split('-');
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1 + (offset || 0), 1);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1);
  }
  var monthSupport = null;
  function supportsMonthInput() {
    if (monthSupport == null) {
      var probe = document.createElement('input');
      probe.type = 'month';
      monthSupport = probe.type === 'month';
    }
    return monthSupport;
  }

  var uidCounter = 0;
  function uid() { return 's' + Math.random().toString(36).slice(2, 7) + (uidCounter++); }

  function defaultMeta() {
    return { date: todayISO(), weekStart: mondayISO(), startMonth: thisMonth(), monthCount: 3 };
  }

  var TEMPLATES = [
    { id: 'situation3', name: 'Расклад на ситуацию', note: 'центр и два дополнения' },
    { id: 'ppf3', name: '3 карты', note: 'прошлое · настоящее · будущее' },
    { id: 'five', name: '5 карт', note: 'ситуация и итог' },
    { id: 'grid9', name: '9 карт', note: 'мысли · чувства · действия' },
    { id: 'week', name: 'Неделя', note: '7 дней' },
    { id: 'day3', name: 'День', note: '3 карты на дату' },
    { id: 'months', name: 'Месяцы', note: 'по 3 карты' },
    { id: 'free', name: 'Свободный стол', note: 'как положите' }
  ];

  function templateById(id) {
    for (var i = 0; i < TEMPLATES.length; i++) if (TEMPLATES[i].id === id) return TEMPLATES[i];
    return TEMPLATES[0];
  }

  function tplDefs(id) {
    var defs = [];
    var total3 = 3 * CARD_W + 2 * 38;
    var x3 = Math.max(30, Math.round((BASE_W - total3) / 2));
    var y = 40;

    if (id === 'situation3') {
      defs.push({ label: 'Дополнение · слева', x: x3, y: y, col: 0 });
      defs.push({ label: 'Ситуация', x: x3 + COL, y: y, col: 1 });
      defs.push({ label: 'Дополнение · справа', x: x3 + 2 * COL, y: y, col: 2 });
    } else if (id === 'ppf3') {
      defs.push({ label: 'Прошлое', x: x3, y: y, col: 0 });
      defs.push({ label: 'Настоящее', x: x3 + COL, y: y, col: 1 });
      defs.push({ label: 'Будущее', x: x3 + 2 * COL, y: y, col: 2 });
    } else if (id === 'five') {
      var step = CARD_W + 32;
      var x5 = Math.max(20, Math.round((BASE_W - (5 * CARD_W + 4 * 32)) / 2));
      ['Ситуация', 'Что мешает', 'Что помогает', 'Совет', 'Итог'].forEach(function (label, i) {
        defs.push({ label: label, x: x5 + i * step, y: y, col: i });
      });
    } else if (id === 'grid9') {
      ['Мысли', 'Чувства', 'Действия'].forEach(function (row, ri) {
        TEMPORAL.forEach(function (col, ci) {
          defs.push({ label: row + ' · ' + col, x: x3 + ci * COL, y: y + ri * ROW, row: ri, col: ci });
        });
      });
    } else if (id === 'week') {
      var step7 = CARD_W + 30;
      var x7 = Math.max(20, Math.round((BASE_W - (7 * CARD_W + 6 * 30)) / 2));
      WEEKDAYS.forEach(function (day, i) {
        defs.push({ label: day, x: x7 + i * step7, y: y, col: i });
      });
    } else if (id === 'day3') {
      defs.push({ label: 'Позиция 1', x: x3, y: y, col: 0 });
      defs.push({ label: 'Позиция 2', x: x3 + COL, y: y, col: 1 });
      defs.push({ label: 'Позиция 3', x: x3 + 2 * COL, y: y, col: 2 });
    }
    return defs;
  }

  function monthDefs(count) {
    var defs = [];
    var gap = 30;
    var x0 = Math.max(30, Math.round((BASE_W - (3 * CARD_W + 2 * gap)) / 2));
    for (var i = 0; i < count; i++) {
      var y = 70 + i * (ROW + 34);
      ['Начало', 'Середина', 'Конец'].forEach(function (label, j) {
        defs.push({ label: label, x: x0 + j * (CARD_W + gap), y: y, group: 'm' + i, col: j });
      });
    }
    return defs;
  }

  function makeSlot(label, x, y, extra) {
    var s = {
      id: uid(), cardId: null, label: label || '',
      x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)),
      parentId: null, group: null, row: null, col: null
    };
    if (extra) Object.keys(extra).forEach(function (k) { s[k] = extra[k]; });
    return s;
  }

  var board = {
    template: 'situation3',
    slots: [],
    meta: defaultMeta(),
    selected: null,
    reparent: null,
    includeClar: true,
    view: 'list',
    settingsOpen: false,
    dialogSlot: null,
    picker: { mode: null, slotId: null }
  };

  var boardEl, listEl, nodeBar, readingsEl, pickerEl, pickerGrid, pickerSearch, textModal;
  var openDialogEls = [];
  var dialogReturnFocus = null;
  var statusTimer = null;

  function slotById(id) {
    for (var i = 0; i < board.slots.length; i++) if (board.slots[i].id === id) return board.slots[i];
    return null;
  }
  function childrenOf(id) {
    return board.slots.filter(function (s) { return s.parentId === id; });
  }
  function mains() {
    return board.slots.filter(function (s) { return !s.parentId; });
  }

  function groupName(g) {
    if (!g || g.indexOf('m') !== 0) return '';
    return monthLabel(board.meta.startMonth, Number(g.slice(1)));
  }

  function slotLabel(slot) {
    if (!slot) return 'Позиция';
    if (board.template === 'week' && WEEKDAYS.indexOf(slot.label) !== -1) {
      var idx = mains().indexOf(slot);
      if (idx >= 0 && idx < 7) {
        return WEEKDAYS[weekIndex(isoOf(addDays(board.meta.weekStart, idx)))];
      }
    }
    return slot.label || 'Позиция';
  }

  function subFor(slot) {
    if (slot.parentId) return '';
    if (board.template === 'week') {
      var idx = mains().indexOf(slot);
      if (idx < 0 || idx > 6) return '';
      return dateShort(isoOf(addDays(board.meta.weekStart, idx)));
    }
    if (board.template === 'day3') return dateSub(board.meta.date);
    if (board.template === 'grid9' && slot.col != null) return TEMPORAL[slot.col] || '';
    return '';
  }

  function buildBoard(templateId) {
    board.template = templateId;
    board.selected = null;
    board.reparent = null;
    board.settingsOpen = false;
    board.view = templateId === 'situation3' ? 'trio' : 'list';
    var defs = templateId === 'months' ? monthDefs(board.meta.monthCount) :
      (templateId === 'free' ? [] : tplDefs(templateId));
    board.slots = defs.map(function (d) {
      return makeSlot(d.label, d.x, d.y, {
        row: d.row == null ? null : d.row,
        col: d.col == null ? null : d.col,
        group: d.group || null
      });
    });
  }

  /* ---------- сохранение и ссылки ---------- */
  function snapshot() {
    return {
      v: 3, t: board.template, m: board.meta, inc: board.includeClar,
      s: board.slots.map(function (s) {
        return [s.cardId || '', s.label, s.x, s.y, s.parentId || '', s.group || '',
          s.row == null ? -1 : s.row, s.col == null ? -1 : s.col, s.id];
      })
    };
  }

  function applySnapshot(data) {
    var ids = TEMPLATES.map(function (t) { return t.id; });
    board.template = ids.indexOf(data.t) !== -1 ? data.t : 'situation3';
    var meta = defaultMeta();
    if (data.m) Object.keys(data.m).forEach(function (k) { if (data.m[k]) meta[k] = data.m[k]; });
    board.meta = meta;
    board.includeClar = data.inc !== false;
    board.slots = (data.s || []).map(function (a) {
      return {
        id: a[8] || uid(),
        cardId: a[0] || null,
        label: a[1] || '',
        x: Number(a[2]) || 0,
        y: Number(a[3]) || 0,
        parentId: a[4] || null,
        group: a[5] || null,
        row: Number(a[6]) === -1 ? null : Number(a[6]),
        col: Number(a[7]) === -1 ? null : Number(a[7])
      };
    });
    board.selected = null;
    board.reparent = null;
    board.settingsOpen = false;
    board.view = board.template === 'situation3' ? 'trio' : 'list';
  }

  function saveBoard() {
    try { localStorage.setItem('oracle-board-v3', JSON.stringify(snapshot())); } catch (e) { }
  }
  function loadBoard() {
    var raw = null;
    try { raw = localStorage.getItem('oracle-board-v3'); } catch (e) { return false; }
    if (!raw) return false;
    try { applySnapshot(JSON.parse(raw)); return true; } catch (e) { return false; }
  }

  function encodeBoard() {
    try {
      return btoa(unescape(encodeURIComponent(JSON.stringify(snapshot()))))
        .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    } catch (e) { return ''; }
  }
  function decodeBoard(str) {
    try {
      var s = str.replace(/-/g, '+').replace(/_/g, '/');
      while (s.length % 4) s += '=';
      return JSON.parse(decodeURIComponent(escape(atob(s))));
    } catch (e) { return null; }
  }

  /* ---------- размеры ---------- */
  function boardSize() {
    var maxX = 0, maxY = 0;
    board.slots.forEach(function (s) {
      maxX = Math.max(maxX, s.x + CARD_W);
      maxY = Math.max(maxY, s.y + NODE_H);
    });
    return {
      w: Math.max(BASE_W, Math.round(maxX + 90)),
      h: Math.max(380, Math.round(maxY + 90))
    };
  }

  /* ---------- отрисовка ---------- */
  function refresh() {
    renderBoard();
    renderReadings();
    saveBoard();
  }

  function renderBoard() {
    renderTemplates();
    renderSettings();
    renderCanvas();
    renderList();
    renderSituation();
    renderNodeBar();
    renderReparentHint();
    updateStatus();
    applyView();
  }

  function renderTemplates() {
    var tpl = templateById(board.template);
    $('#templateChips').innerHTML = TEMPLATES.map(function (t) {
      return '<button class="template-chip' + (t.id === board.template ? ' is-active' : '') +
        '" data-template="' + t.id + '"><b>' + t.name + '</b><span>' + t.note + '</span></button>';
    }).join('');
    $('#tplName').textContent = tpl.name;
    $('#tplNote').textContent = tpl.note;
    var changeBtn = $('#changeTemplate');
    if (changeBtn) changeBtn.textContent = board.template === 'situation3' ? 'Шаблоны' : 'Сменить';
  }

  function renderPeriod() {
    var bar = $('#periodBar');
    if (!bar) return;
    var html = '';
    var kicker = '';
    var label = '';
    var iso = '';
    var note = '';
    var actions = '';

    if (board.template === 'week') {
      kicker = 'Неделя';
      label = weekRangeLabel(board.meta.weekStart);
      iso = weekRangeISO(board.meta.weekStart);
      if (!isMonday(board.meta.weekStart)) {
        note = 'Старый расклад: неделя начинается с ' +
          WEEKDAYS_GEN[weekIndex(board.meta.weekStart)] + '. Даты и карты сохранены как есть — ' +
          'выберите дату, чтобы выровнять неделю на понедельник.';
      }
      actions = '<button class="b-btn" type="button" data-period="today">Эта неделя</button>' +
        '<button class="b-btn" type="button" data-period="edit">Изменить</button>';
    } else if (board.template === 'day3') {
      kicker = 'День';
      label = dateFull(board.meta.date);
      iso = fmtISO(board.meta.date);
      actions = '<button class="b-btn" type="button" data-period="today">Сегодня</button>' +
        '<button class="b-btn" type="button" data-period="edit">Изменить</button>';
    } else if (board.template === 'months') {
      var count = board.meta.monthCount;
      kicker = 'Период';
      label = count === 1 ? monthLabel(board.meta.startMonth) :
        monthLabel(board.meta.startMonth) + ' — ' + monthLabel(board.meta.startMonth, count - 1);
      iso = monthISO(board.meta.startMonth) + ' → ' + monthISO(board.meta.startMonth, count - 1) +
        ' · ' + count + ' ' + plural(count, ['месяц', 'месяца', 'месяцев']);
      actions = '<button class="b-btn" type="button" data-period="edit">Изменить</button>';
    }

    if (!label) {
      bar.innerHTML = '';
      return;
    }
    html = '<div class="period-main">' +
      '<span class="period-kicker">' + kicker + '</span>' +
      '<span class="period-label">' + label + '</span>' +
      '<span class="period-iso">' + iso + '</span>' +
      (note ? '<span class="period-note">' + note + '</span>' : '') +
    '</div>' +
    '<div class="period-actions">' + actions + '</div>';
    bar.innerHTML = html;
  }

  function renderSettings() {
    renderPeriod();
    var el = $('#boardSettings');
    var html = '';
    function field(label, control) {
      return '<label class="set-field"><span class="set-label">' + label + '</span>' + control + '</label>';
    }

    if (board.template === 'week') {
      html = field('Любая дата недели', '<input type="date" id="setWeek" value="' + board.meta.weekStart + '">') +
        '<span class="set-hint">Возьмём понедельник этой недели. Карты и подписи останутся на местах.</span>';
    } else if (board.template === 'day3') {
      html = field('Дата', '<input type="date" id="setDate" value="' + board.meta.date + '">') +
        '<span class="set-hint">Подписи позиций можно изменить: откройте позицию → «Подпись».</span>';
    } else if (board.template === 'months') {
      var parts = board.meta.startMonth.split('-');
      var curYear = new Date().getFullYear();
      if (supportsMonthInput()) {
        html += field('Первый месяц', '<input type="month" id="setMonth" value="' + board.meta.startMonth + '">');
      } else {
        var yearOptions = '';
        var fromYear = Math.min(Number(parts[0]), curYear - 2);
        var toYear = Math.max(Number(parts[0]), curYear + 4);
        for (var y = fromYear; y <= toYear; y++) {
          yearOptions += '<option value="' + y + '"' + (y === Number(parts[0]) ? ' selected' : '') + '>' + y + '</option>';
        }
        html += '<div class="set-field"><span class="set-label">Первый месяц</span>' +
          '<div class="set-pair">' +
            '<select id="setMonthNum" aria-label="Месяц">' +
              MONTHS_FULL.map(function (name, i) {
                var v = i + 1;
                return '<option value="' + v + '"' + (v === Number(parts[1]) ? ' selected' : '') + '>' + name + '</option>';
              }).join('') +
            '</select>' +
            '<select id="setMonthYear" aria-label="Год">' + yearOptions + '</select>' +
          '</div></div>';
      }
      html += field('Сколько месяцев', '<select id="setCount">' +
        [1, 2, 3, 4, 5, 6].map(function (n) {
          return '<option value="' + n + '"' + (n === board.meta.monthCount ? ' selected' : '') + '>' + n + '</option>';
        }).join('') + '</select>');
    }

    if (html) html += '<button class="b-btn set-done" type="button" data-settings-done>Готово</button>';
    el.innerHTML = html;
    el.hidden = !html || !board.settingsOpen;
  }

  function renderCanvas() {
    var size = boardSize();
    boardEl.style.width = size.w + 'px';
    boardEl.style.height = size.h + 'px';

    var html = '';

    var groups = {};
    board.slots.forEach(function (s) { if (s.group) (groups[s.group] = groups[s.group] || []).push(s); });
    Object.keys(groups).forEach(function (g) {
      var list = groups[g];
      var minX = Math.min.apply(null, list.map(function (s) { return s.x; })) - 18;
      var minY = Math.min.apply(null, list.map(function (s) { return s.y; })) - 42;
      var maxX = Math.max.apply(null, list.map(function (s) { return s.x + CARD_W; })) + 18;
      var maxY = Math.max.apply(null, list.map(function (s) { return s.y + NODE_H; })) + 16;
      html += '<div class="board-group" style="left:' + minX + 'px;top:' + minY + 'px;width:' +
        (maxX - minX) + 'px;height:' + (maxY - minY) + 'px">' +
        '<span class="group-title">' + groupName(g) + '</span></div>';
    });

    html += '<svg class="board-links" width="' + size.w + '" height="' + size.h + '"></svg>';
    board.slots.forEach(function (s) { html += slotHTML(s); });
    boardEl.innerHTML = html;
    drawLinks();
  }

  function slotHTML(s) {
    var card = s.cardId ? byId[s.cardId] : null;
    var cls = 'slot' + (card ? ' is-filled' : '') + (s.parentId ? ' is-clar' : '') +
      (board.selected === s.id ? ' is-selected' : '');
    var sub = subFor(s);
    var label = slotLabel(s);
    var aria = label + (card ? ', ' + card.name : ', пустая позиция');
    return '<div class="' + cls + '" data-id="' + s.id + '" tabindex="0" role="button" ' +
      'aria-label="' + escapeHTML(aria) + '" ' +
      'style="left:' + s.x + 'px;top:' + s.y + 'px">' +
      '<div class="slot-card">' +
        (card
          ? '<span class="slot-emblem" style="--accent:' + SUITS[card.suit].color + '">' +
              emblemSVG(card) + '</span>' +
            '<img src="' + cardImage(card) + '" alt="" loading="lazy" draggable="false" ' +
              'onload="this.classList.add(\'is-loaded\')" onerror="this.remove()">'
          : '<span class="slot-plus">+</span>') +
      '</div>' +
      '<div class="slot-label">' + escapeHTML(label) +
        (sub ? '<i>' + escapeHTML(sub) + '</i>' : '') + '</div>' +
      (s.parentId ? '<span class="clar-tag">уточнение</span>' : '') +
    '</div>';
  }

  function drawLinks() {
    var svg = boardEl.querySelector('.board-links');
    if (!svg) return;
    var paths = '';
    board.slots.forEach(function (s) {
      if (!s.parentId) return;
      var p = slotById(s.parentId);
      if (!p) return;
      var x1 = p.x + CARD_W / 2;
      var y1 = p.y + NODE_H - 8;
      var x2 = s.x + CARD_W / 2;
      var y2 = s.y - 4;
      var mid = (y1 + y2) / 2;
      paths += '<path d="M' + x1 + ' ' + y1 + ' C' + x1 + ' ' + mid + ' ' + x2 + ' ' + mid + ' ' + x2 + ' ' + y2 + '" />' +
        '<circle cx="' + x2 + '" cy="' + y2 + '" r="2.6" />';
    });
    svg.innerHTML = paths;
  }

  /* ---------- мобильный список позиций ---------- */
  function listGroups() {
    var groups = [];
    var mainsList = mains();
    var tpl = board.template;

    if (tpl === 'months') {
      for (var i = 0; i < board.meta.monthCount; i++) {
        var g = 'm' + i;
        groups.push({
          title: monthLabel(board.meta.startMonth, i),
          slots: mainsList.filter(function (s) { return s.group === g; })
        });
      }
      var extra = mainsList.filter(function (s) { return !s.group || s.group.indexOf('m') !== 0; });
      if (extra.length) groups.push({ title: 'Дополнительные позиции', slots: extra });
    } else if (tpl === 'grid9') {
      ['Мысли', 'Чувства', 'Действия'].forEach(function (title, row) {
        groups.push({
          title: title,
          slots: mainsList.filter(function (s) { return s.row === row; })
        });
      });
      var rest = mainsList.filter(function (s) { return s.row == null; });
      if (rest.length) groups.push({ title: 'Дополнительные позиции', slots: rest });
    } else if (tpl === 'week') {
      groups.push({ title: 'Дни недели · по датам', slots: mainsList.slice(0, 7) });
      if (mainsList.length > 7) {
        groups.push({ title: 'Дополнительные позиции', slots: mainsList.slice(7) });
      }
    } else {
      groups.push({ title: 'Позиции', slots: mainsList });
    }
    return groups.filter(function (g) { return g.slots.length; });
  }

  function listSub(s) {
    if (s.parentId) {
      var p = slotById(s.parentId);
      return 'уточнение к «' + (p ? slotLabel(p) : 'позиции') + '»';
    }
    return subFor(s);
  }

  function rowHTML(s) {
    var card = s.cardId ? byId[s.cardId] : null;
    var sub = listSub(s);
    var label = slotLabel(s);
    var isTarget = board.reparent && card && s.id !== board.reparent;
    var cls = 'slot-row' + (card ? ' is-filled' : ' is-empty') +
      (s.parentId ? ' is-clar' : '') +
      (board.selected === s.id ? ' is-selected' : '') +
      (isTarget ? ' is-target' : '');

    var out = '<div class="' + cls + '" data-slot="' + s.id + '">' +
      '<button class="slot-row-main" type="button" data-slot-main="' + s.id + '" ' +
        'aria-label="' + escapeHTML(label + (card ? ': ' + card.name : ': выбрать карту')) + '">' +
        '<span class="slot-row-thumb">' +
          (card
            ? '<span class="slot-row-emblem" style="--accent:' + SUITS[card.suit].color + '">' +
                emblemSVG(card) + '</span>' +
              '<img src="' + cardImage(card) + '" alt="" loading="lazy" ' +
                'onload="this.classList.add(\'is-loaded\')" onerror="this.remove()">'
            : '<span aria-hidden="true">+</span>') +
        '</span>' +
        '<span class="slot-row-body">' +
          '<span class="slot-row-label">' + escapeHTML(label) + '</span>' +
          (sub ? '<span class="slot-row-sub">' + escapeHTML(sub) + '</span>' : '') +
          '<span class="slot-row-card">' +
            (card ? escapeHTML(card.name) : (board.reparent ? 'Выбрать родителя' : 'Выбрать карту')) +
          '</span>' +
        '</span>' +
      '</button>' +
      '<button class="slot-row-menu" type="button" data-slot-menu="' + s.id + '" ' +
        'aria-label="Действия: ' + escapeHTML(label) + '" aria-haspopup="dialog">⋯</button>' +
    '</div>';

    childrenOf(s.id).forEach(function (k) { out += rowHTML(k); });
    return out;
  }

  function renderList() {
    if (!listEl) return;
    var groups = listGroups();
    if (!groups.length) {
      listEl.innerHTML = '<p class="blist-empty">Стол пуст. Нажмите «+ Карта», чтобы поставить первую карту, ' +
        'или выберите пустую позицию в шаблоне.</p>';
      return;
    }
    listEl.innerHTML = groups.map(function (g) {
      var filled = g.slots.filter(function (s) { return s.cardId; }).length;
      return '<div class="blist-group">' +
        '<div class="blist-group-head"><span>' + g.title + '</span>' +
          '<span class="blist-count">' + filled + ' из ' + g.slots.length + '</span></div>' +
        g.slots.map(rowHTML).join('') +
      '</div>';
    }).join('');
  }

  /* ---------- «Расклад на ситуацию»: роли по колонкам шаблона ---------- */
  var QUESTION_KEY = 'oracle-situation-question';
  var SITUATION_ROLES = [
    { key: 'left', col: 0 },
    { key: 'center', col: 1, center: true },
    { key: 'right', col: 2 }
  ];

  function isSituation() { return board.template === 'situation3'; }

  function situationDef(key) {
    var defs = tplDefs('situation3');
    for (var i = 0; i < SITUATION_ROLES.length; i++) {
      if (SITUATION_ROLES[i].key === key) return defs[SITUATION_ROLES[i].col];
    }
    return defs[0];
  }

  /* роль ищем только по колонке шаблона: подпись, порядок и координаты не важны */
  function findRoleSlot(role) {
    var found = null;
    board.slots.forEach(function (s) {
      if (found || s.parentId) return;
      if (s.col === role.col) found = s;
    });
    return found;
  }

  function situationRoles() {
    return SITUATION_ROLES.map(function (role) {
      var slot = findRoleSlot(role);
      return {
        key: role.key,
        center: !!role.center,
        slot: slot,
        card: slot && slot.cardId ? byId[slot.cardId] : null
      };
    });
  }

  function isRoleSlot(slot) {
    for (var i = 0; i < SITUATION_ROLES.length; i++) {
      if (findRoleSlot(SITUATION_ROLES[i]) === slot) return true;
    }
    return false;
  }

  function roleByKey(key) {
    var roles = situationRoles();
    for (var i = 0; i < roles.length; i++) if (roles[i].key === key) return roles[i];
    return null;
  }

  function shortMeaning(card) {
    var text = String(card.meaning || '').trim();
    var m = text.match(/^[\s\S]*?[.!?](?=\s|$)/);
    if (m && m[0].length >= 40) text = m[0];
    if (text.length > 180) {
      text = text.slice(0, 177).replace(/[ ,;:—–-]+\S*$/, '') + '…';
    }
    return text;
  }

  function ruleByKind(kind) {
    var rules = (window.TAROT_REF && window.TAROT_REF.pairs && window.TAROT_REF.pairs.rules) || [];
    for (var i = 0; i < rules.length; i++) {
      if (rules[i].kind === kind) return rules[i];
    }
    return { kind: kind, title: '', text: '' };
  }

  function effectWord(kind) {
    if (kind === 'clash') return 'ослабляется';
    if (kind === 'friend') return 'усиливается';
    if (kind === 'neutral') return 'не усиливается и не ослабляется';
    return '';
  }

  function sideVerdict(side, kind) {
    var who = side === 'left' ? 'Слева' : 'Справа';
    if (kind === 'same') return who + ' та же стихия, что у центра — карта звучит в полную силу.';
    return who + ' стихия центральной карты ' + effectWord(kind) + '.';
  }

  function pairInfo(side, sideCard, centerCard) {
    var info = {
      ready: !!(sideCard && centerCard),
      kind: 'unknown',
      rule: null,
      ambiguous: false,
      verdict: ''
    };
    if (!info.ready) return info;
    if (!ELEMENTS[sideCard.element] || !ELEMENTS[centerCard.element]) {
      info.ambiguous = true;
      return info;
    }
    var rel = elementRelation(sideCard, centerCard);
    info.kind = rel.kind;
    info.rule = ruleByKind(rel.kind);
    info.verdict = sideVerdict(side, rel.kind);
    return info;
  }

  function pairCardsHTML(first, second) {
    function one(card) {
      var el = ELEMENTS[card.element];
      return '<b>' + escapeHTML(card.name) + '</b>' +
        '<span class="sit-el"> · ' + escapeHTML(suitLabel(card)) +
        (el ? ' · ' + escapeHTML(el.name) : '') + '</span>';
    }
    return '<p class="sit-pair-cards">' + one(first) +
      '<span class="sep">↔</span>' + one(second) + '</p>';
  }

  function pairBlockHTML(title, side, sideCard, centerCard, missingLabel) {
    var info = pairInfo(side, sideCard, centerCard);
    if (!info.ready) {
      var missing = !centerCard ? 'центральной карты' :
        'карты в позиции «' + escapeHTML(missingLabel) + '»';
      return '<article class="sit-pair is-missing">' +
        '<div class="sit-pair-head"><span class="sit-pair-title">' + title + '</span></div>' +
        '<p class="sit-verdict">Не хватает ' + missing + '.</p>' +
      '</article>';
    }
    if (info.ambiguous) {
      return '<article class="sit-pair">' +
        '<div class="sit-pair-head"><span class="sit-pair-title">' + title + '</span></div>' +
        pairCardsHTML(side === 'left' ? sideCard : centerCard, side === 'left' ? centerCard : sideCard) +
        '<p class="sit-verdict">Однозначного вывода нет: у одной из карт не указана стихия.</p>' +
      '</article>';
    }
    var ruleTitle = info.rule.title;
    var ruleText = info.rule.text ? ' — ' + escapeHTML(info.rule.text) : '';
    return '<article class="sit-pair">' +
      '<div class="sit-pair-head">' +
        '<span class="sit-pair-title">' + title + '</span>' +
        (ruleTitle ? '<span class="pair-rel pair-rel--' + info.kind + '">' +
          escapeHTML(ruleTitle) + '</span>' : '') +
      '</div>' +
      pairCardsHTML(side === 'left' ? sideCard : centerCard, side === 'left' ? centerCard : sideCard) +
      '<p class="sit-verdict">' + info.verdict + '</p>' +
      (ruleTitle ? '<span class="sit-rule">Правило: <b>' + escapeHTML(ruleTitle) + '</b>' + ruleText + '</span>' : '') +
    '</article>';
  }

  function togetherText(leftInfo, rightInfo) {
    if (leftInfo.ambiguous || rightInfo.ambiguous) {
      return 'Однозначного вывода по стихиям нет: для одной из карт не указана стихия.';
    }
    if (leftInfo.kind === rightInfo.kind) {
      if (leftInfo.kind === 'same') {
        return 'Слева и справа та же стихия, что у центра — карты звучат в полную силу.';
      }
      return 'Слева и справа стихия центральной карты ' + effectWord(leftInfo.kind) + '.';
    }
    var leftPart = leftInfo.kind === 'same' ? 'та же стихия, что у центра' :
      'стихия центральной карты ' + effectWord(leftInfo.kind);
    var rightPart = rightInfo.kind === 'same' ? 'та же, что у центра' : effectWord(rightInfo.kind);
    return 'Слева ' + leftPart + ', справа — ' + rightPart + '.';
  }

  function roleCardHTML(role) {
    var slot = role.slot;
    var card = role.card;
    var label = slot ? slotLabel(slot) : situationDef(role.key).label;
    var clars = slot ? childrenOf(slot.id).filter(function (k) { return k.cardId; }) : [];
    var cls = 'trio-slot' + (card ? ' is-filled' : ' is-empty') + (role.center ? ' is-center' : '') +
      (board.reparent && card ? ' is-target' : '');
    var accent = card && SUITS[card.suit] ? SUITS[card.suit].color : 'var(--gold)';
    var art = card
      ? '<span class="trio-emblem" style="--accent:' + accent + '">' + emblemSVG(card) + '</span>' +
        '<img src="' + cardImage(card) + '" alt="" loading="lazy" draggable="false" ' +
          'onload="this.classList.add(\'is-loaded\')" onerror="this.remove()">'
      : '<span class="trio-plus" aria-hidden="true">+</span>';
    var aria = card
      ? label + ': ' + card.name + '. Открыть действия'
      : 'Выбрать карту: ' + label;

    return '<div class="' + cls + '">' +
      '<button class="trio-card" type="button" data-role-card="' + role.key + '"' +
        (slot ? ' data-trio-slot="' + slot.id + '"' : '') +
        ' aria-label="' + escapeHTML(aria) + '">' +
        '<span class="trio-art" style="--accent:' + accent + '">' + art +
          (role.center ? '<span class="trio-role">центр</span>' : '') +
          (card ? '<span class="trio-dot" aria-hidden="true">⋯</span>' : '') +
        '</span>' +
        '<span class="trio-label">' + escapeHTML(label) + '</span>' +
        (card ? '<span class="trio-name">' + escapeHTML(card.name) + '</span>' : '') +
      '</button>' +
      (clars.length ? '<div class="trio-clars">' + clars.map(function (k) {
        var c = byId[k.cardId];
        return '<button class="trio-clar" type="button" data-clar="' + k.id + '" ' +
          'aria-label="Уточнение ' + escapeHTML(c.name) + ': действия">' +
          escapeHTML(c.name) + '</button>';
      }).join('') + '</div>' : '') +
    '</div>';
  }

  function renderSituationReading(roles) {
    var left = roles[0], center = roles[1], right = roles[2];
    var leftCard = left.card, centerCard = center.card, rightCard = right.card;
    var html = '';

    /* А. Ситуация */
    html += '<section class="sit-block sit-situation"><h3>Ситуация</h3>';
    if (centerCard) {
      var centerEl = ELEMENTS[centerCard.element];
      html += '<div class="sit-center-head">' +
        '<span class="sit-card-name">' + escapeHTML(centerCard.name) + '</span>' +
        '<span class="sit-meta">' + escapeHTML(suitLabel(centerCard)) +
          (centerEl ? ' · ' + escapeHTML(centerEl.name) : '') + '</span>' +
      '</div>' +
      '<p class="sit-short">' + escapeHTML(shortMeaning(centerCard)) + '</p>' +
      '<details class="sit-details">' +
        '<summary>Полное значение и совет</summary>' +
        '<p>' + centerCard.meaning + '</p>' +
        '<p><b>Совет:</b> ' + centerCard.advice + '</p>' +
      '</details>';
    } else {
      html += '<p class="sit-prompt"><b>Начните с центральной карты</b> — она описывает ситуацию. ' +
        'Заполненные боковые карты останутся на месте.</p>';
    }
    html += '</section>';

    /* Б. Что добавляют боковые карты */
    if (leftCard || centerCard || rightCard) {
      html += '<section class="sit-block sit-sides"><h3>Что добавляют боковые карты</h3>';
      if (centerCard) {
        html += '<p class="sit-note">Две пары: «левая ↔ центр» и «центр ↔ правая». ' +
          'Уточнения в расчёт не входят.</p>' +
          '<div class="sit-pairs">' +
            pairBlockHTML('Левая ↔ Центр', 'left', leftCard, centerCard,
              left.slot ? slotLabel(left.slot) : situationDef(left.key).label) +
            pairBlockHTML('Центр ↔ Правая', 'right', rightCard, centerCard,
              right.slot ? slotLabel(right.slot) : situationDef(right.key).label) +
          '</div>';
      } else {
        html += '<p class="sit-prompt">Пары появятся, когда будет выбрана центральная карта.</p>';
      }
      html += '</section>';
    }

    /* В. Вместе — только когда есть все три карты */
    if (leftCard && centerCard && rightCard) {
      var leftInfo = pairInfo('left', leftCard, centerCard);
      var rightInfo = pairInfo('right', rightCard, centerCard);
      var titles = [];
      [leftInfo, rightInfo].forEach(function (info) {
        if (info.rule && info.rule.title && titles.indexOf(info.rule.title) === -1) {
          titles.push(info.rule.title);
        }
      });

      html += '<section class="sit-block sit-together">' +
        '<h3>Вместе</h3>' +
        '<p class="sit-together-text">' + togetherText(leftInfo, rightInfo) + '</p>' +
        (titles.length ? '<p class="sit-rule">' + (titles.length > 1 ? 'Правила: ' : 'Правило: ') +
          titles.map(escapeHTML).join(' · ') + '.</p>' : '') +
        '<details class="sit-stats">' +
          '<summary>Масти и стихии — подробности</summary>' +
          '<p class="sit-note">Считаются три карты расклада, без уточнений.</p>' +
          summaryHTML([leftCard, centerCard, rightCard], { hideTitle: true }) +
        '</details>' +
      '</section>';
    }

    return html;
  }

  function renderSituation() {
    var trio = $('#trioView');
    var reading = $('#situationReading');
    if (!trio || !reading) return;
    if (!isSituation()) {
      trio.innerHTML = '';
      reading.innerHTML = '';
      return;
    }
    var roles = situationRoles();
    var extras = mains().filter(function (s) { return !isRoleSlot(s); });
    var html = '<h2 class="trio-title">' + escapeHTML(templateById('situation3').name) + '</h2>' +
      '<div class="trio-row">' + roles.map(roleCardHTML).join('') + '</div>';
    if (extras.length) {
      html += '<div class="trio-extras">' +
        '<div class="trio-extras-head">Дополнительные позиции</div>' +
        extras.map(rowHTML).join('') +
      '</div>';
    }
    trio.innerHTML = html;
    reading.innerHTML = renderSituationReading(roles);
    requestAnimationFrame(function () {
      $$('.bar-fill', reading).forEach(function (el) { el.style.width = el.dataset.w + '%'; });
    });
  }

  function setBoardView(view) {
    board.view = view;
    if (isSituation()) renderSituation();
    applyView();
    if (view === 'field') {
      var wrap = $('#boardWrap');
      requestAnimationFrame(function () {
        if (!wrap || wrap.hidden) return;
        if (window.matchMedia('(max-width: 767px)').matches) wrap.scrollLeft = 0;
        else centerBoard();
      });
    }
  }


  function applyView() {
    var mobile = window.matchMedia('(max-width: 767px)').matches;
    var page = $('#tab-table');
    var situation = isSituation();
    var toggle = $('#boardViewToggle');
    var wrap = $('#boardWrap');
    var trioBtn = $('#trioViewBtn');
    var addBtn = $('#addCardBtn');
    var readBtn = $('#readingsBtn');
    var trio = $('#trioView');
    var sitRead = $('#situationReading');
    var question = $('#questionBox');

    if (page) page.classList.toggle('is-situation', situation);
    if (trioBtn) {
      trioBtn.hidden = !situation;
      trioBtn.textContent = board.view === 'field' ? 'Расклад' : 'Поле';
    }

    if (situation) {
      var field = board.view === 'field';
      if (toggle) toggle.hidden = true;
      if (trio) trio.hidden = field;
      if (sitRead) sitRead.hidden = field;
      if (question) question.hidden = field;
      if (listEl) listEl.hidden = true;
      if (wrap) wrap.hidden = !field;
      if (addBtn) addBtn.hidden = !field;
      if (readBtn) readBtn.hidden = !field || !board.slots.some(function (s) { return s.cardId; });
      if (readingsEl) readingsEl.hidden = !field;
      if (nodeBar && !field) nodeBar.hidden = true;
      return;
    }

    if (trio) trio.hidden = true;
    if (sitRead) sitRead.hidden = true;
    if (question) question.hidden = true;
    if (readingsEl) readingsEl.hidden = false;
    if (addBtn) addBtn.hidden = false;
    if (toggle) toggle.hidden = !mobile;

    if (!mobile) {
      if (listEl) listEl.hidden = true;
      if (wrap) wrap.hidden = false;
      return;
    }
    var listView = board.view !== 'field';
    if (listEl) listEl.hidden = !listView;
    if (wrap) wrap.hidden = listView;
    $$('#boardViewToggle [data-view]').forEach(function (b) {
      b.classList.toggle('is-active', (b.dataset.view === 'list') === listView);
    });
  }

  function renderReparentHint() {
    var hint = $('#reparentHint');
    if (!hint) return;
    var clar = board.reparent ? slotById(board.reparent) : null;
    if (!clar) { hint.hidden = true; return; }
    var card = clar.cardId ? byId[clar.cardId] : null;
    $('#reparentText').textContent = 'Куда привязать уточнение «' +
      (card ? card.name : slotLabel(clar)) + '»? Нажмите карту-родителя.';
    hint.hidden = false;
  }

  function updateStatus() {
    var filled = board.slots.filter(function (s) { return s.cardId; }).length;
    var clar = board.slots.filter(function (s) { return s.parentId && s.cardId; }).length;
    var extra = board.slots.length - mains().length;
    var text;
    if (isSituation() && board.view !== 'field') {
      text = situationRoles().filter(function (r) { return r.card; }).length + ' из 3 карт';
    } else {
      text = filled + ' из ' + board.slots.length + ' карт' +
        (clar ? ' · уточнений: ' + clar : '') +
        (extra && !clar ? ' · дополнительных позиций: ' + extra : '');
    }
    $('#boardStatus').textContent = text;
    var readingsBtn = $('#readingsBtn');
    if (readingsBtn) readingsBtn.hidden = filled === 0;
  }

  function announce(msg) {
    var el = $('#boardStatus');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-warn');
    clearTimeout(statusTimer);
    statusTimer = setTimeout(function () {
      el.classList.remove('is-warn');
      updateStatus();
    }, 3400);
  }

  function centerBoard() {
    var wrap = $('#boardWrap');
    if (!wrap || wrap.hidden) return;
    var max = wrap.scrollWidth - wrap.clientWidth;
    if (max > 0) wrap.scrollLeft = Math.round(max / 2);
  }

  function focusSlot(id) {
    var el = document.querySelector('[data-trio-slot="' + id + '"]') ||
      document.querySelector('[data-slot-main="' + id + '"]') ||
      document.querySelector('.slot[data-id="' + id + '"]');
    if (el) {
      try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
    }
  }

  /* выделение без перерисовки списка: кнопка-источник остаётся в DOM */
  function markListSelection(id) {
    board.selected = id;
    if (listEl) {
      $$('.slot-row', listEl).forEach(function (row) {
        row.classList.toggle('is-selected', row.dataset.slot === id);
      });
    }
    $$('.slot', boardEl).forEach(function (el) {
      el.classList.toggle('is-selected', el.dataset.id === id);
    });
    renderNodeBar();
  }

  /* ---------- диалоги: фон недоступен, фокус возвращается ---------- */
  function setBackgroundInert(on) {
    ['#main', '.topbar', '.footer', '#bottomNav', '#jumpBtn', '#panelBackdrop'].forEach(function (sel) {
      var el = document.querySelector(sel);
      if (!el) return;
      if (on) el.setAttribute('inert', '');
      else el.removeAttribute('inert');
    });
  }

  function beginDialog(el, trigger, focusSelector) {
    dialogReturnFocus = trigger || document.activeElement;
    el.hidden = false;
    if (openDialogEls.indexOf(el) === -1) openDialogEls.push(el);
    setBackgroundInert(true);
    if (focusSelector) {
      var target = el.querySelector(focusSelector);
      if (target) setTimeout(function () { try { target.focus(); } catch (e) { } }, 40);
    } else {
      var first = el.querySelector('input:not([type="hidden"]), button, select, [tabindex="0"]');
      if (first) setTimeout(function () { try { first.focus(); } catch (e) { } }, 40);
    }
  }

  function endDialog(el, restoreFocus) {
    if (!el || el.hidden) {
      openDialogEls = openDialogEls.filter(function (x) { return x !== el; });
      return;
    }
    el.hidden = true;
    openDialogEls = openDialogEls.filter(function (x) { return x !== el; });
    if (!openDialogEls.length) setBackgroundInert(false);
    if (restoreFocus !== false && dialogReturnFocus && document.contains(dialogReturnFocus)) {
      try { dialogReturnFocus.focus({ preventScroll: true }); } catch (e) { }
    }
    if (!openDialogEls.length) dialogReturnFocus = null;
  }

  function topDialog() {
    return openDialogEls.length ? openDialogEls[openDialogEls.length - 1] : null;
  }

  /* ---------- выделение ---------- */
  function renderNodeBar() {
    if (isSituation() && board.view !== 'field') {
      nodeBar.hidden = true;
      return;
    }
    var s = board.selected ? slotById(board.selected) : null;
    if (!s) { nodeBar.hidden = true; return; }
    var card = s.cardId ? byId[s.cardId] : null;
    nodeBar.hidden = false;
    $('#nodeBarTitle').textContent = slotLabel(s) + (card ? ' · ' + card.name : '');
    $$('[data-act]', nodeBar).forEach(function (btn) {
      var act = btn.dataset.act;
      if (act === 'detach') btn.hidden = !s.parentId;
      if (act === 'reparent') btn.hidden = !s.parentId;
      if (act === 'clarify') btn.hidden = !s.cardId;
      if (act === 'replace') btn.hidden = false;
    });
  }

  function selectSlot(id) {
    board.selected = id;
    $$('.slot', boardEl).forEach(function (el) {
      el.classList.toggle('is-selected', el.dataset.id === id);
    });
    renderNodeBar();
    renderList();
  }

  function deselect() {
    board.selected = null;
    board.reparent = null;
    boardEl.classList.remove('is-reparenting');
    $$('.slot', boardEl).forEach(function (el) { el.classList.remove('is-selected'); });
    renderNodeBar();
    renderList();
    renderReparentHint();
  }

  /* перепривязка уточнения: явное действие «К другой» + выбор карты */
  function isDescendant(candidate, ancestorId) {
    var s = slotById(candidate);
    while (s && s.parentId) {
      if (s.parentId === ancestorId) return true;
      s = slotById(s.parentId);
    }
    return false;
  }

  function attachClarifier(clar, parent) {
    clar.parentId = parent.id;
    childrenOf(parent.id).forEach(function (k, i) {
      k.x = parent.x + 16 + i * 14;
      k.y = parent.y + NODE_H + 54 + i * (CARD_H + 34);
    });
  }

  function startReparent(slot) {
    if (!slot) return;
    board.reparent = slot.id;
    board.selected = slot.id;
    boardEl.classList.add('is-reparenting');
    renderSituation();
    renderList();
    renderReparentHint();
    announce('Нажмите карту-родителя в списке или на поле');
  }

  function cancelReparent() {
    board.reparent = null;
    boardEl.classList.remove('is-reparenting');
    renderSituation();
    renderList();
    renderReparentHint();
    announce('Перенос уточнения отменён');
  }

  function chooseParent(targetId) {
    var clar = board.reparent ? slotById(board.reparent) : null;
    var target = targetId ? slotById(targetId) : null;
    if (!clar || !target) return;
    if (!target.cardId) {
      announce('У этой позиции нет карты — выберите заполненную');
      return;
    }
    if (target.id === clar.id || isDescendant(target.id, clar.id)) {
      announce('Нельзя привязать уточнение к самому себе или к своему уточнению');
      return;
    }
    attachClarifier(clar, target);
    board.reparent = null;
    board.selected = clar.id;
    boardEl.classList.remove('is-reparenting');
    refresh();
    focusSlot(clar.id);
    announce('Уточнение перенесено к «' + slotLabel(target) + '»');
  }

  /* ---------- действия ---------- */
  function detachClarification(s) {
    if (!s) return;
    s.parentId = null;
    if (/^Уточнение/.test(s.label)) s.label = 'Позиция ' + mains().length;
    var i = board.slots.indexOf(s);
    if (i !== -1) {
      board.slots.splice(i, 1);
      board.slots.push(s);
    }
  }

  function deleteSlot(id) {
    childrenOf(id).forEach(function (k) { deleteSlot(k.id); });
    var s = slotById(id);
    var i = s ? board.slots.indexOf(s) : -1;
    if (i !== -1) board.slots.splice(i, 1);
    if (board.selected === id) board.selected = null;
  }

  function nextFreePosition() {
    var list = mains();
    if (!list.length) return { x: Math.round((BASE_W - CARD_W) / 2), y: 60 };
    var maxY = Math.max.apply(null, list.map(function (s) { return s.y + NODE_H; }));
    var perRow = 4;
    return { x: 70 + (list.length % perRow) * COL, y: maxY + 40 };
  }

  function addClarifier(parent, cardId) {
    var k = childrenOf(parent.id).length;
    var s = makeSlot('Уточнение ' + (k + 1),
      parent.x + 16 + k * 14,
      parent.y + NODE_H + 54 + k * (CARD_H + 34),
      { parentId: parent.id });
    s.cardId = cardId;
    board.slots.push(s);
    board.selected = s.id;
  }

  function placeCard(cardId) {
    var p = board.picker;
    var focusId = null;
    var roleFocus = null;
    if (p.mode === 'role') {
      var def = situationDef(p.role);
      var roleSlot = makeSlot(def.label, def.x, def.y, { col: def.col });
      roleSlot.cardId = cardId;
      board.slots.push(roleSlot);
      board.selected = roleSlot.id;
      focusId = roleSlot.id;
      roleFocus = p.role;
    } else if (p.mode === 'add') {
      var pos = nextFreePosition();
      var s = makeSlot('Позиция ' + (mains().length + 1), pos.x, pos.y);
      s.cardId = cardId;
      board.slots.push(s);
      board.selected = s.id;
      focusId = s.id;
    } else if (p.mode === 'clarify') {
      var parent = slotById(p.slotId);
      if (parent) {
        addClarifier(parent, cardId);
        focusId = parent.id;
      }
    } else {
      var slot = slotById(p.slotId);
      if (slot) { slot.cardId = cardId; board.selected = slot.id; focusId = slot.id; }
    }
    endDialog(pickerEl, false);
    document.body.classList.remove('picker-open');
    board.picker = { mode: null, slotId: null, role: null };
    refresh();
    if (roleFocus) {
      var roleEl = document.querySelector('[data-role-card="' + roleFocus + '"]');
      if (roleEl) {
        try { roleEl.focus({ preventScroll: true }); } catch (e) { }
      }
    } else if (focusId) {
      focusSlot(focusId);
    }
  }

  function alignSituation() {
    var defs = tplDefs('situation3');
    var extraIndex = 0;
    mains().forEach(function (s) {
      var d = (s.col === 0 || s.col === 1 || s.col === 2) ? defs[s.col] : null;
      if (d) {
        s.x = d.x;
        s.y = d.y;
      } else {
        s.x = 70 + (extraIndex % 4) * COL;
        s.y = 320 + Math.floor(extraIndex / 4) * ROW;
        extraIndex++;
      }
      childrenOf(s.id).forEach(function (k, j) {
        k.x = s.x + 16 + j * 14;
        k.y = s.y + NODE_H + 54 + j * (CARD_H + 34);
      });
    });
  }

  function alignBoard() {
    if (board.template === 'situation3') { alignSituation(); return; }
    if (board.template === 'months') syncMonths();
    var list = mains();
    var defs = board.template === 'months' ? monthDefs(board.meta.monthCount) :
      (board.template === 'free' ? [] : tplDefs(board.template));
    var lastY = 40;
    list.forEach(function (s, i) {
      var d = defs[i];
      if (!d) {
        var per = 4;
        var k = i - defs.length;
        d = { x: 70 + (k % per) * COL, y: lastY + 40 + Math.floor(k / per) * ROW };
      }
      s.x = d.x;
      s.y = d.y;
      if (d.row != null) s.row = d.row;
      if (d.col != null) s.col = d.col;
      if (d.group) s.group = d.group;
      lastY = Math.max(lastY, s.y + NODE_H);
      childrenOf(s.id).forEach(function (k2, j) {
        k2.x = s.x + 16 + j * 14;
        k2.y = s.y + NODE_H + 54 + j * (CARD_H + 34);
      });
    });
  }

  function syncMonths() {
    var count = board.meta.monthCount;
    var byGroup = {};
    board.slots.forEach(function (s) {
      if (s.group && s.group.indexOf('m') === 0) {
        var idx = Number(s.group.slice(1));
        if (idx < count) (byGroup[s.group] = byGroup[s.group] || []).push(s);
      }
    });
    var slots = [];
    for (var i = 0; i < count; i++) {
      var g = 'm' + i;
      var list = (byGroup[g] || []).slice(0, 3);
      while (list.length < 3) {
        list.push(makeSlot(['Начало', 'Середина', 'Конец'][list.length], 0, 0, { group: g }));
      }
      slots = slots.concat(list);
    }
    board.slots = slots.concat(board.slots.filter(function (s) { return !s.group; }));
    var defs = monthDefs(count);
    defs.forEach(function (d, idx) {
      var s = board.slots[idx];
      if (!s) return;
      s.x = d.x; s.y = d.y; s.group = d.group; s.col = d.col;
      if (!s.label) s.label = d.label;
    });
    mains().forEach(function (s) {
      childrenOf(s.id).forEach(function (k, j) {
        k.x = s.x + 16 + j * 14;
        k.y = s.y + NODE_H + 54 + j * (CARD_H + 34);
      });
    });
  }

  /* ---------- перетаскивание (мышь) и тапы (касание) ---------- */
  var dragState = null;
  var touchTap = null;

  function onPointerDown(e) {
    var el = e.target.closest('.slot');
    if (!el) return;
    var s = slotById(el.dataset.id);
    if (!s) return;

    if (e.pointerType !== 'mouse') {
      touchTap = { id: s.id, x: e.clientX, y: e.clientY, el: el };
      return;
    }
    if (e.button !== 0) return;

    var kids = childrenOf(s.id).map(function (k) {
      return { slot: k, el: boardEl.querySelector('.slot[data-id="' + k.id + '"]'), x: k.x, y: k.y };
    });

    dragState = {
      slot: s, el: el, kids: kids,
      startX: e.clientX, startY: e.clientY,
      ox: s.x, oy: s.y, moved: false, id: s.id
    };
    try { el.setPointerCapture(e.pointerId); } catch (err) { }
    el.classList.add('is-grabbing');
    e.preventDefault();
  }

  function onPointerMove(e) {
    if (!dragState) return;
    var dx = e.clientX - dragState.startX;
    var dy = e.clientY - dragState.startY;
    if (!dragState.moved && Math.abs(dx) + Math.abs(dy) < 6) return;
    dragState.moved = true;

    var s = dragState.slot;
    s.x = Math.max(0, dragState.ox + dx);
    s.y = Math.max(0, dragState.oy + dy);
    dragState.el.style.left = s.x + 'px';
    dragState.el.style.top = s.y + 'px';
    dragState.el.classList.add('is-dragging');

    dragState.kids.forEach(function (k) {
      k.slot.x = Math.max(0, k.x + dx);
      k.slot.y = Math.max(0, k.y + dy);
      if (k.el) {
        k.el.style.left = k.slot.x + 'px';
        k.el.style.top = k.slot.y + 'px';
      }
    });
    drawLinks();
  }

  function onPointerUp(e) {
    if (!dragState) {
      if (touchTap) {
        var tap = touchTap;
        touchTap = null;
        var dist = Math.abs((e.clientX || 0) - tap.x) + Math.abs((e.clientY || 0) - tap.y);
        if (dist > 12) return;
        handleSlotTap(tap.id, tap.el);
      }
      return;
    }
    var st = dragState;
    dragState = null;
    st.el.classList.remove('is-grabbing', 'is-dragging');
    if (st.moved) {
      renderCanvas();
      saveBoard();
    } else {
      var s = slotById(st.id);
      if (board.reparent) {
        chooseParent(st.id);
        return;
      }
      if (s && s.cardId) selectSlot(st.id);
      else if (s) openPicker('fill', st.id, st.el);
    }
  }

  function onPointerCancel() {
    touchTap = null;
    if (!dragState) return;
    var st = dragState;
    dragState = null;
    st.el.classList.remove('is-grabbing', 'is-dragging');
    renderCanvas();
  }

  function handleSlotTap(id, el) {
    var s = slotById(id);
    if (!s) return;
    if (board.reparent) { chooseParent(id); return; }
    if (s.cardId) {
      selectSlot(id);
      openSlotDialog(id, el);
    } else {
      openPicker('fill', id, el);
    }
  }

  /* ---------- выбор карты ---------- */
  function pickerTitle() {
    var p = board.picker;
    var s = p.slotId ? slotById(p.slotId) : null;
    if (p.mode === 'role') return situationDef(p.role).label;
    if (p.mode === 'clarify' && s) return 'Уточнение к «' + slotLabel(s) + '»';
    if (p.mode === 'add') return 'Новая позиция';
    if (s) return slotLabel(s);
    return 'Выберите карту';
  }

  function openPicker(mode, slotId, trigger, roleKey) {
    board.picker = { mode: mode, slotId: slotId || null, role: roleKey || null };
    $('#bpickerPos').textContent = pickerTitle();
    var s = slotId ? slotById(slotId) : null;
    $('#bpickerRemove').hidden = !(s && s.cardId);
    pickerSearch.value = '';
    renderPickerGrid('');
    document.body.classList.add('picker-open');
    beginDialog(pickerEl, trigger, '#bpickerSearch');
  }

  function closePicker(restoreFocus) {
    endDialog(pickerEl, restoreFocus);
    document.body.classList.remove('picker-open');
    board.picker = { mode: null, slotId: null, role: null };
  }

  function renderPickerGrid(query) {
    var q = norm(query || '');
    var items = CARDS.filter(function (c) {
      if (!q) return true;
      return norm([c.name, c.en, c.keywords.join(' '), SUITS[c.suit].name].join(' ')).indexOf(q) !== -1;
    });
    var cur = board.selected ? slotById(board.selected) : null;
    pickerGrid.innerHTML = items.map(function (c) {
      return '<button class="pick' + (cur && cur.cardId === c.id ? ' is-current' : '') +
        '" data-pick="' + c.id + '" draggable="true" type="button">' +
        miniCard(c) +
        '<span class="pick-name">' + c.name + '</span>' +
      '</button>';
    }).join('') || '<p class="no-results">Ничего не нашлось.</p>';
  }

  /* ---------- подпись ---------- */
  function openLabel(slot, trigger) {
    if (!slot) return;
    textModal.dataset.slot = slot.id;
    $('#textTitle').textContent = slot.parentId ? 'Подпись уточнения' : 'Подпись позиции';
    $('#textInput').value = slot.label || '';
    document.body.classList.add('picker-open');
    beginDialog(textModal, trigger, '#textInput');
    setTimeout(function () {
      var input = $('#textInput');
      if (input) { try { input.focus(); input.select(); } catch (e) { } }
    }, 50);
  }
  function closeLabel(restoreFocus) {
    endDialog(textModal, restoreFocus);
    document.body.classList.remove('picker-open');
  }

  /* ---------- трактовки ---------- */
  function readGroupHTML(slot) {
    var card = byId[slot.cardId];
    var kids = childrenOf(slot.id).filter(function (k) { return k.cardId; });
    var sub = subFor(slot);
    var place = slotLabel(slot) + (sub ? ' · ' + sub : '') + (slot.group ? ' · ' + groupName(slot.group) : '');

    var clar = kids.map(function (k, i) {
      var c = byId[k.cardId];
      return '<div class="clar-item">' +
        '<div class="clar-top"><span class="clar-num">уточнение ' + (i + 1) + '</span>' +
          '<span class="clar-name">' + c.name + '</span></div>' +
        '<p class="clar-meaning">' + c.meaning + '</p>' +
        '<p class="clar-advice">' + c.advice + '</p>' +
      '</div>';
    }).join('');

    return '<article class="read">' +
      '<div class="read-head">' +
        miniCard(card) +
        '<div>' +
          '<span class="read-pos">' + place + '</span>' +
          '<h3 class="read-name">' + card.name + '</h3>' +
          '<div class="sel-meta"><i class="dot"></i>' + suitLabel(card) +
            '<span class="sep">·</span>' + ELEMENTS[card.element].name +
            '<span class="sep">·</span>' + TONE_LABEL[card.tone] +
          '</div>' +
        '</div>' +
      '</div>' +
      '<p class="read-lens"><b>' + slotLabel(slot) + ':</b> ' + card.keywords.slice(0, 4).join(', ') + '.</p>' +
      '<p class="read-meaning">' + card.meaning + '</p>' +
      '<p class="read-advice"><b>Совет карты</b>' + card.advice + '</p>' +
      (clar ? '<div class="clar-list"><span class="clar-head">Уточнения</span>' + clar + '</div>' : '') +
    '</article>';
  }

  function elementRelation(a, b) {
    if (a.element === b.element) {
      return { kind: 'same', label: 'одна стихия', text: 'Рядом родная стихия — карта звучит на полную.' };
    }
    var key = [a.element, b.element].sort().join('+');
    var names = ELEMENTS[a.element].name + ' и ' + ELEMENTS[b.element].name.toLowerCase();
    if (key === 'air+fire' || key === 'earth+water') {
      return { kind: 'friend', label: 'усиливают', text: names + ' — друзья, карты подпитывают друг друга.' };
    }
    if (key === 'air+water' || key === 'earth+fire') {
      return { kind: 'neutral', label: 'нейтральны', text: names + ' — нейтральны: не мешают и не помогают.' };
    }
    return { kind: 'clash', label: 'гасят', text: names + ' — гасят друг друга, карта теряет силу.' };
  }

  function pairsBlock(list) {
    var withCards = list.filter(function (s) { return s.cardId; });
    if (withCards.length < 2) return '';

    var pairs = [];
    var grid = withCards.filter(function (s) { return s.row != null && s.col != null; });
    if (grid.length >= 2) {
      for (var i = 0; i < withCards.length; i++) {
        for (var j = i + 1; j < withCards.length; j++) {
          var a = withCards[i], b = withCards[j];
          if (a.row == null || b.row == null) continue;
          if (a.group !== b.group) continue;
          if (Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1) pairs.push([a, b]);
        }
      }
    } else {
      for (var k = 0; k < withCards.length - 1; k++) {
        if (withCards[k].group !== withCards[k + 1].group) continue;
        pairs.push([withCards[k], withCards[k + 1]]);
      }
    }
    if (!pairs.length) return '';

    var rows = pairs.map(function (p) {
      var rel = elementRelation(byId[p[0].cardId], byId[p[1].cardId]);
      return '<div class="pair">' +
        '<div class="pair-top">' +
          '<span class="pair-cards">«' + escapeHTML(slotLabel(p[0])) + '» ↔ «' +
            escapeHTML(slotLabel(p[1])) + '»</span>' +
          '<span class="pair-rel pair-rel--' + rel.kind + '">' + rel.label + '</span>' +
        '</div>' +
        '<p>' + byId[p[0].cardId].name + ' + ' + byId[p[1].cardId].name + '. ' + rel.text + '</p>' +
      '</div>';
    }).join('');

    return '<div class="section-title"><h2>Связки соседних карт</h2><span class="rule"></span></div>' +
      '<div class="pairs">' + rows + '</div>' +
      '<p class="pairs-note">Пары считаются по структуре расклада — соседние позиции, а не расстояние на столе. Перетаскивание карт связи не меняет.</p>';
  }

  function summaryBlock(list) {
    if (list.length < 2) return '';
    var cards = list.map(function (s) { return byId[s.cardId]; });

    if (board.includeClar) {
      list.forEach(function (m) {
        childrenOf(m.id).forEach(function (k) {
          if (k.cardId) cards.push(byId[k.cardId]);
        });
      });
    }

    var seg = '<div class="sum-tools"><div class="seg" id="sumSeg">' +
      '<button type="button" data-inc="1" class="' + (board.includeClar ? 'is-active' : '') + '">С уточнениями</button>' +
      '<button type="button" data-inc="0" class="' + (board.includeClar ? '' : 'is-active') + '">Только основные</button>' +
      '</div><span class="sum-note">' + (board.includeClar
        ? 'уточнения учтены в мастях и стихиях'
        : 'считаются только основные карты') + '</span></div>';

    return '<div class="section-title"><h2>Общая картина</h2><span class="rule"></span></div>' +
      seg + summaryHTML(cards, { hideTitle: true });
  }

  function renderReadings() {
    var filledMains = mains().filter(function (s) { return s.cardId; });
    var filled = board.slots.filter(function (s) { return s.cardId; });

    if (!filled.length) {
      readingsEl.innerHTML = '<div class="table-empty">' +
        '<div class="empty-mark"><svg viewBox="0 0 100 100"><rect x="18" y="18" width="26" height="30" rx="3"/>' +
        '<rect x="56" y="18" width="26" height="30" rx="3"/><rect x="18" y="56" width="26" height="30" rx="3"/>' +
        '<rect x="56" y="56" width="26" height="30" rx="3"/></svg></div>' +
        '<h3>Стол пуст</h3>' +
        '<p>Нажмите на позицию и выберите карту. Или добавьте карту кнопкой «+ Карта» — трактовки появятся ниже.</p>' +
      '</div>';
      return;
    }

    var html = '<div class="section-title"><h2>Трактовки по позициям</h2><span class="rule"></span></div>' +
      '<div class="reads">' + filledMains.map(readGroupHTML).join('') + '</div>';

    html += pairsBlock(mains());
    html += summaryBlock(filledMains);
    readingsEl.innerHTML = html;

    requestAnimationFrame(function () {
      $$('.bar-fill', readingsEl).forEach(function (el) { el.style.width = el.dataset.w + '%'; });
    });
  }

  /* ---------- диалог шаблонов ---------- */
  function openTemplateDialog(trigger) {
    var body = $('#templateDlgBody');
    if (!body) return;
    body.innerHTML = TEMPLATES.map(function (t) {
      var current = t.id === board.template;
      return '<button class="dlg-choice' + (current ? ' is-active' : '') + '" type="button" ' +
        'data-template="' + t.id + '">' +
        '<b>' + t.name + (current ? ' · текущий' : '') + '</b>' +
        '<span>' + t.note + '</span></button>';
    }).join('') +
      '<p class="dlg-note">«Расклад на ситуацию» — центр и два дополнения; ' +
      '«3 карты» — прошлое · настоящее · будущее.</p>';
    beginDialog($('#templateDlg'), trigger);
  }

  function chooseTemplate(id) {
    if (id === board.template) {
      endDialog($('#templateDlg'));
      return;
    }
    var tpl = templateById(id);
    var hasCards = board.slots.some(function (s) { return s.cardId; });
    if (hasCards && !window.confirm('Сменить шаблон на «' + tpl.name + ' — ' + tpl.note +
      '»? Карты со стола будут убраны.')) return;
    buildBoard(id);
    endDialog($('#templateDlg'));
    refresh();
    centerBoard();
    setTimeout(centerBoard, 60);
  }

  /* ---------- меню стола ---------- */
  function openBoardMenu(trigger) {
    var body = $('#boardMenuBody');
    if (!body) return;
    body.innerHTML =
      '<button class="dlg-action" type="button" data-board-menu="slot">+ Позиция</button>' +
      '<button class="dlg-action" type="button" data-board-menu="align">Выровнять</button>' +
      '<button class="dlg-action" type="button" data-board-menu="share">Ссылка на расклад</button>' +
      '<div class="dlg-group-title">Очистить</div>' +
      '<button class="dlg-action dlg-action--danger" type="button" data-board-menu="clear">Убрать все карты со стола</button>';
    beginDialog($('#boardMenu'), trigger);
    var btn = $('#boardMenuBtn');
    if (btn) btn.setAttribute('aria-expanded', 'true');
  }

  function closeBoardMenu() {
    endDialog($('#boardMenu'));
    var btn = $('#boardMenuBtn');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  function shareBoard() {
    var url = location.origin + location.pathname + '#tab=table&d=' + encodeBoard();
    var btn = $('#shareBoard');
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url);
    } catch (e) { }
    try { history.replaceState(null, '', '#tab=table&d=' + encodeBoard()); } catch (e) { }
    if (btn) {
      var old = btn.textContent;
      btn.textContent = 'Скопировано';
      setTimeout(function () { btn.textContent = old; }, 1600);
    }
    announce('Ссылка скопирована');
  }

  function clearBoardFlow() {
    if (!board.slots.length) return;
    if (!window.confirm('Убрать все карты со стола? Позиции шаблона останутся.')) return;
    buildBoard(board.template);
    refresh();
  }

  /* ---------- диалог позиции ---------- */
  function slotAction(act, label) {
    return '<button class="dlg-action" type="button" data-slot-act="' + act + '">' + label + '</button>';
  }

  function openSlotDialog(id, trigger) {
    var s = slotById(id);
    if (!s) return;
    var card = s.cardId ? byId[s.cardId] : null;
    var kids = childrenOf(id);
    var title = slotLabel(s) + (card ? ' · ' + card.name : '');
    $('#slotDlgTitle').textContent = title;

    var html = '';
    if (!card) {
      html += slotAction('fill', 'Выбрать карту');
      html += slotAction('label', 'Подпись позиции');
    } else {
      html += slotAction('replace', 'Заменить карту');
      html += slotAction('label', 'Изменить подпись');
      html += slotAction('clarify', 'Добавить уточнение');
      if (s.parentId) {
        html += slotAction('reparent', 'К другой карте');
        html += slotAction('detach', 'Сделать отдельной позицией');
      }
      html += '<button class="dlg-action dlg-action--danger" type="button" data-slot-act="delete">' +
        'Удалить позицию' + (kids.length ? ' и ' + kids.length + ' ' +
          plural(kids.length, ['уточнение', 'уточнения', 'уточнений']) : '') + '</button>';
    }
    board.dialogSlot = id;
    $('#slotDlgBody').innerHTML = html;
    beginDialog($('#slotDlg'), trigger);
  }

  function deleteWithConfirm(id) {
    var s = slotById(id);
    if (!s) return;
    var card = s.cardId ? byId[s.cardId] : null;
    var kids = childrenOf(id);
    var name = '«' + slotLabel(s) + '»' + (card ? ' (' + card.name + ')' : '');
    var text;
    if (kids.length) {
      var names = kids.map(function (k) {
        var c = k.cardId ? byId[k.cardId] : null;
        return c ? c.name : 'пустая позиция';
      });
      text = 'Удалить ' + name + ' вместе с уточнениями (' + kids.length + '): ' +
        names.join(', ') + '? Будут удалены и связи.';
    } else {
      text = 'Удалить ' + name + '?';
    }
    if (!window.confirm(text)) return;
    deleteSlot(id);
    refresh();
    if (isSituation() && board.view !== 'field') {
      var roleBtn = document.querySelector('.trio-card');
      if (roleBtn) { try { roleBtn.focus({ preventScroll: true }); } catch (e) { } }
      return;
    }
    var next = document.querySelector('.slot-row-main, .slot-row-menu');
    if (next) { try { next.focus({ preventScroll: true }); } catch (e) { } }
  }

  /* ---------- инициализация ---------- */
  function init() {
    boardEl = $('#board');
    listEl = $('#boardList');
    readingsEl = $('#bReadings');
    nodeBar = $('#nodeBar');
    pickerEl = $('#bpicker');
    pickerGrid = $('#bpickerGrid');
    pickerSearch = $('#bpickerSearch');
    textModal = $('#textModal');
    if (!boardEl) return;

    /* необязательный вопрос: только локально, в ссылку и снимок не попадает */
    var questionInput = $('#questionInput');
    if (questionInput) {
      try {
        var savedQuestion = localStorage.getItem(QUESTION_KEY);
        if (savedQuestion) questionInput.value = savedQuestion;
      } catch (e) { }
      questionInput.addEventListener('input', function () {
        try { localStorage.setItem(QUESTION_KEY, questionInput.value); } catch (e) { }
      });
    }

    boardEl.addEventListener('pointerdown', onPointerDown);
    boardEl.addEventListener('pointermove', onPointerMove);
    boardEl.addEventListener('pointerup', onPointerUp);
    boardEl.addEventListener('pointercancel', onPointerCancel);
    boardEl.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var el = e.target.closest('.slot');
      if (!el) return;
      e.preventDefault();
      handleSlotTap(el.dataset.id, el);
    });

    /* шаблон: рабочий стол — чипы, телефон — кнопка «Сменить» */
    function onTemplateClick(e) {
      var chip = e.target.closest('[data-template]');
      if (!chip) return;
      chooseTemplate(chip.dataset.template);
    }
    $('#templateChips').addEventListener('click', onTemplateClick);
    $('#changeTemplate').addEventListener('click', function () {
      openTemplateDialog(this);
    });
    var tplDlg = $('#templateDlg');
    if (tplDlg) tplDlg.addEventListener('click', function (e) {
      if (e.target === tplDlg || e.target.closest('[data-dlg-close]')) { endDialog(tplDlg); return; }
      var choice = e.target.closest('[data-template]');
      if (choice) chooseTemplate(choice.dataset.template);
    });

    /* период */
    var periodBar = $('#periodBar');
    if (periodBar) periodBar.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-period]');
      if (!btn) return;
      var act = btn.dataset.period;
      if (act === 'edit') {
        board.settingsOpen = !board.settingsOpen;
        renderSettings();
        if (board.settingsOpen) {
          var input = $('#boardSettings input, #boardSettings select');
          if (input) input.focus();
        }
        return;
      }
      if (act === 'today') {
        if (board.template === 'week') board.meta.weekStart = mondayISO();
        else if (board.template === 'day3') board.meta.date = todayISO();
        board.settingsOpen = false;
        refresh();
      }
    });

    var settingsEl = $('#boardSettings');
    if (settingsEl) {
      settingsEl.addEventListener('click', function (e) {
        if (e.target.closest('[data-settings-done]')) {
          board.settingsOpen = false;
          renderSettings();
        }
      });
      settingsEl.addEventListener('change', function (e) {
        var target = e.target;
        var id = target.id;
        if (id === 'setWeek') {
          var iso = target.value || todayISO();
          board.meta.weekStart = mondayOf(iso);
          refresh();
        }
        if (id === 'setDate') {
          board.meta.date = target.value || todayISO();
          refresh();
        }
        if (id === 'setMonth') {
          board.meta.startMonth = target.value || thisMonth();
          refresh();
        }
        if (id === 'setMonthNum' || id === 'setMonthYear') {
          var num = Number($('#setMonthNum').value) || 1;
          var year = Number($('#setMonthYear').value) || new Date().getFullYear();
          board.meta.startMonth = year + '-' + pad2(num);
          refresh();
        }
        if (id === 'setCount') {
          changeMonthCount(Number(target.value) || 1);
        }
      });
    }

    function changeMonthCount(n) {
      if (n === board.meta.monthCount) return;
      if (n < board.meta.monthCount) {
        var lost = board.slots.filter(function (s) {
          return s.group && s.group.indexOf('m') === 0 && Number(s.group.slice(1)) >= n && s.cardId;
        });
        if (lost.length) {
          var months = [];
          for (var i = n; i < board.meta.monthCount; i++) months.push(monthLabel(board.meta.startMonth, i));
          var ok = window.confirm('Уменьшить период до ' + n + ' ' +
            plural(n, ['месяца', 'месяцев', 'месяцев']) + '? Будут убраны заполненные позиции: ' +
            lost.length + ' — в ' + months.join(', ') + '.');
          if (!ok) {
            renderSettings();
            return;
          }
        }
        /* убираем позиции лишних месяцев вместе с их уточнениями */
        board.slots.slice().forEach(function (s) {
          if (s.group && s.group.indexOf('m') === 0 && Number(s.group.slice(1)) >= n) {
            deleteSlot(s.id);
          }
        });
      }
      board.meta.monthCount = n;
      syncMonths();
      refresh();
    }

    /* действия стола */
    $('#addCardBtn').addEventListener('click', function () {
      var empty = board.slots.filter(function (s) { return !s.cardId && !s.parentId; })[0];
      if (empty) openPicker('fill', empty.id, this);
      else openPicker('add', null, this);
    });

    $('#addSlotBtn').addEventListener('click', function () {
      var pos = nextFreePosition();
      var s = makeSlot('Позиция ' + (mains().length + 1), pos.x, pos.y);
      board.slots.push(s);
      refresh();
      selectSlot(s.id);
      openLabel(s, this);
    });

    $('#alignBtn').addEventListener('click', function () {
      alignBoard();
      refresh();
      announce('Карты выровнены');
    });

    $('#shareBoard').addEventListener('click', shareBoard);
    $('#clearBoard').addEventListener('click', clearBoardFlow);

    var menuBtn = $('#boardMenuBtn');
    if (menuBtn) menuBtn.addEventListener('click', function () { openBoardMenu(this); });
    var menuDlg = $('#boardMenu');
    if (menuDlg) menuDlg.addEventListener('click', function (e) {
      if (e.target === menuDlg || e.target.closest('[data-dlg-close]')) { closeBoardMenu(); return; }
      var item = e.target.closest('[data-board-menu]');
      if (!item) return;
      var act = item.dataset.boardMenu;
      if (act === 'slot') { closeBoardMenu(); $('#addSlotBtn').click(); }
      if (act === 'align') { closeBoardMenu(); $('#alignBtn').click(); }
      if (act === 'share') { closeBoardMenu(); shareBoard(); }
      if (act === 'clear') { closeBoardMenu(); clearBoardFlow(); }
    });

    var readingsBtn = $('#readingsBtn');
    if (readingsBtn) readingsBtn.addEventListener('click', function () {
      var el = $('#bReadings');
      if (!el) return;
      var offset = window.matchMedia('(max-width: 767px)').matches ? 58 : 74;
      var y = el.getBoundingClientRect().top + window.pageYOffset - offset;
      var behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      window.scrollTo({ top: Math.max(0, y), behavior: behavior });
      var first = el.querySelector('.read');
      if (first) first.setAttribute('tabindex', '-1');
    });

    /* выделение и перенос уточнений */
    nodeBar.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act]');
      if (!btn) return;
      var act = btn.dataset.act;
      if (act === 'close') { deselect(); return; }
      var s = board.selected ? slotById(board.selected) : null;
      if (!s) return;
      if (act === 'clarify') openPicker('clarify', s.id, btn);
      if (act === 'reparent') { startReparent(s); return; }
      if (act === 'replace') openPicker('replace', s.id, btn);
      if (act === 'label') openLabel(s, btn);
      if (act === 'delete') deleteWithConfirm(s.id);
      if (act === 'detach') {
        detachClarification(s);
        refresh();
      }
    });

    var reparentCancel = $('#reparentCancel');
    if (reparentCancel) reparentCancel.addEventListener('click', cancelReparent);

    /* список позиций */
    if (listEl) listEl.addEventListener('click', function (e) {
      var menu = e.target.closest('[data-slot-menu]');
      if (menu) {
        var mid = menu.dataset.slotMenu;
        markListSelection(mid);
        openSlotDialog(mid, menu);
        return;
      }
      var mainBtn = e.target.closest('[data-slot-main]');
      if (!mainBtn) return;
      var id = mainBtn.dataset.slotMain;
      var s = slotById(id);
      if (!s) return;
      if (board.reparent) { chooseParent(id); return; }
      if (s.cardId) {
        markListSelection(id);
        openSlotDialog(id, mainBtn);
      } else {
        openPicker('fill', id, mainBtn);
      }
    });

    /* тройка «Расклад на ситуацию» */
    var trioEl = $('#trioView');
    if (trioEl) trioEl.addEventListener('click', function (e) {
      var roleBtn = e.target.closest('[data-role-card]');
      if (roleBtn) {
        var role = roleByKey(roleBtn.dataset.roleCard);
        if (!role) return;
        if (board.reparent) {
          if (role.slot) chooseParent(role.slot.id);
          else announce('Выберите карту-родителя');
          return;
        }
        if (role.slot && role.card) {
          selectSlot(role.slot.id);
          openSlotDialog(role.slot.id, roleBtn);
        } else if (role.slot) {
          openPicker('fill', role.slot.id, roleBtn);
        } else {
          openPicker('role', null, roleBtn, role.key);
        }
        return;
      }
      var clarBtn = e.target.closest('[data-clar]');
      if (clarBtn) {
        selectSlot(clarBtn.dataset.clar);
        openSlotDialog(clarBtn.dataset.clar, clarBtn);
        return;
      }
      var extraMenu = e.target.closest('[data-slot-menu]');
      if (extraMenu) {
        markListSelection(extraMenu.dataset.slotMenu);
        openSlotDialog(extraMenu.dataset.slotMenu, extraMenu);
        return;
      }
      var extraMain = e.target.closest('[data-slot-main]');
      if (extraMain) {
        var extraId = extraMain.dataset.slotMain;
        var extraSlot = slotById(extraId);
        if (!extraSlot) return;
        if (board.reparent) { chooseParent(extraId); return; }
        if (extraSlot.cardId) {
          markListSelection(extraId);
          openSlotDialog(extraId, extraMain);
        } else {
          openPicker('fill', extraId, extraMain);
        }
      }
    });

    /* диалог позиции */
    var slotDlg = $('#slotDlg');
    if (slotDlg) slotDlg.addEventListener('click', function (e) {
      if (e.target === slotDlg || e.target.closest('[data-dlg-close]')) { endDialog(slotDlg); return; }
      var btn = e.target.closest('[data-slot-act]');
      if (!btn) return;
      var id = board.dialogSlot;
      var s = slotById(id);
      if (!s) { endDialog(slotDlg); return; }
      var act = btn.dataset.slotAct;
      var rowEl = document.querySelector('[data-trio-slot="' + id + '"]') ||
        document.querySelector('[data-clar="' + id + '"]') ||
        document.querySelector('[data-slot-main="' + id + '"]') ||
        document.querySelector('[data-slot-menu="' + id + '"]') || btn;
      if (act === 'delete') { endDialog(slotDlg, false); deleteWithConfirm(id); return; }
      if (act === 'reparent') { endDialog(slotDlg, false); startReparent(s); return; }
      if (act === 'detach') {
        detachClarification(s);
        endDialog(slotDlg, false);
        refresh();
        focusSlot(id);
        return;
      }
      if (act === 'label') {
        endDialog(slotDlg, false);
        openLabel(s, rowEl);
        return;
      }
      endDialog(slotDlg, false);
      openPicker(act === 'clarify' ? 'clarify' : act, id, rowEl);
    });

    /* выбор карты */
    pickerGrid.addEventListener('click', function (e) {
      var btn = e.target.closest('.pick');
      if (btn) placeCard(btn.dataset.pick);
    });

    $('#bpickerRemove').addEventListener('click', function () {
      var s = board.picker.slotId ? slotById(board.picker.slotId) : null;
      if (s) s.cardId = null;
      closePicker(false);
      refresh();
      if (s) focusSlot(s.id);
    });

    $('#bpickerClose').addEventListener('click', function () { closePicker(); });
    pickerEl.addEventListener('click', function (e) { if (e.target === pickerEl) closePicker(); });
    pickerSearch.addEventListener('input', function () { renderPickerGrid(pickerSearch.value); });

    pickerGrid.addEventListener('dragstart', function (e) {
      var btn = e.target.closest('.pick');
      if (!btn) return;
      e.dataTransfer.setData('text/plain', btn.dataset.pick);
      e.dataTransfer.effectAllowed = 'copy';
      pickerEl.classList.add('is-dragging');
    });
    pickerGrid.addEventListener('dragend', function () { pickerEl.classList.remove('is-dragging'); });

    boardEl.addEventListener('dragover', function (e) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    });
    boardEl.addEventListener('drop', function (e) {
      e.preventDefault();
      var id = e.dataTransfer.getData('text/plain');
      if (!id || !byId[id]) return;
      var rect = boardEl.getBoundingClientRect();
      var x = Math.max(0, Math.round(e.clientX - rect.left - CARD_W / 2));
      var y = Math.max(0, Math.round(e.clientY - rect.top - CARD_H / 2));
      var s = makeSlot('Позиция ' + (mains().length + 1), x, y);
      s.cardId = id;
      board.slots.push(s);
      board.selected = s.id;
      pickerEl.classList.remove('is-dragging');
      closePicker(false);
      refresh();
      focusSlot(s.id);
    });

    /* подпись */
    $('#textSave').addEventListener('click', function () {
      var s = slotById(textModal.dataset.slot);
      if (s) {
        var v = ($('#textInput').value || '').trim();
        if (v) s.label = v;
        var id = s.id;
        closeLabel(false);
        refresh();
        focusSlot(id);
      }
    });
    $('#textCancel').addEventListener('click', function () { closeLabel(); });
    $('#textInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); $('#textSave').click(); }
    });

    readingsEl.addEventListener('click', function (e) {
      var btn = e.target.closest('#sumSeg [data-inc]');
      if (!btn) return;
      board.includeClar = btn.dataset.inc === '1';
      renderReadings();
      saveBoard();
    });

    /* вид «Позиции / Поле» и «Поле» для тройки */
    var viewToggle = $('#boardViewToggle');
    if (viewToggle) viewToggle.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-view]');
      if (!btn) return;
      setBoardView(btn.dataset.view === 'field' ? 'field' : 'list');
    });
    var trioViewBtn = $('#trioViewBtn');
    if (trioViewBtn) trioViewBtn.addEventListener('click', function () {
      setBoardView(board.view === 'field' ? 'trio' : 'field');
    });

    window.addEventListener('resize', applyView);
    window.addEventListener('orientationchange', function () {
      setTimeout(applyView, 160);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var top = topDialog();
      if (top) {
        e.preventDefault();
        if (top === pickerEl) closePicker();
        else if (top === textModal) closeLabel();
        else if (top === $('#boardMenu')) closeBoardMenu();
        else endDialog(top);
        return;
      }
      if (board.reparent) { cancelReparent(); return; }
      if (board.selected) deselect();
    });

    /* старт: ссылка → сохранённый стол → шаблон по умолчанию */
    var started = false;
    var pickIdx = null;
    var raw = location.hash.replace(/^#/, '');
    if (raw) {
      raw.split('&').forEach(function (part) {
        var kv = part.split('=');
        if (kv[0] === 'd' && kv[1]) {
          var data = decodeBoard(kv[1]);
          if (data) { applySnapshot(data); started = true; }
        }
        if (kv[0] === 'l' && kv[1] && !started) {
          var legacy = { row3: 'ppf3', row5: 'five', grid9: 'grid9' }[kv[1]] || 'situation3';
          buildBoard(legacy);
          started = true;
        }
        if (kv[0] === 't' && kv[1] && started) {
          var ids = kv[1].split(',');
          var list = mains();
          ids.forEach(function (id, i) {
            if (byId[id] && list[i]) list[i].cardId = id;
          });
        }
        if (kv[0] === 'pick' && kv[1] != null) pickIdx = Number(kv[1]);
      });
    }
    if (!started) started = loadBoard();
    if (!started) buildBoard('situation3');

    renderBoard();
    renderReadings();
    centerBoard();
    if (pickIdx != null && mains()[pickIdx]) openPicker('fill', mains()[pickIdx].id);
    if (!raw) saveBoard();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.BOARD = {
    encode: function () { return encodeBoard(); },
    reset: function (tpl) { buildBoard(tpl || 'situation3'); renderBoard(); renderReadings(); saveBoard(); },
    state: function () { return board; },
    snapshot: snapshot,
    refresh: refresh
  };
})();
