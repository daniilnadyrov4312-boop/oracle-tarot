/* =========================================================================
   СПРАВОЧНИК v3 — поиск по темам и материал по выбранной теме.
   Тексты берутся из js/reference.js и js/cards.js без новых трактовок.
   ========================================================================= */
(function () {
  'use strict';

  var T = window.TAROT;
  var REF = window.TAROT_REF;
  var SUITS = T.suits;
  var ELEMENTS = T.elements;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function scrollBehavior() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  }

  var GUIDE_GROUPS = [
    { title: 'База', topics: ['suits', 'elements', 'numbers', 'courts'] },
    { title: 'Приёмы', topics: ['missing', 'gaze', 'repeats', 'significator'] },
    { title: 'Разбор', topics: ['howto', 'layers'] }
  ];

  var guideState = { query: '', open: 'suits' };
  var GUIDE_TOPICS = null;

  /* ---------- База ---------- */
  function suitCardHTML(k) {
    var s = SUITS[k];
    var el = ELEMENTS[s.element];
    var emblem = '<svg viewBox="0 0 100 100"><use href="#sym-' + (k === 'major' ? 'major' : k) +
      '" width="100" height="100"></use></svg>';
    return '<article class="suit-card" style="--accent:' + s.color + '">' +
      '<div class="suit-card-top">' +
        '<span class="suit-emblem">' + emblem + '</span>' +
        '<div><span class="suit-element">' + (el ? el.name : '') + '</span>' +
        '<h3>' + s.name + '</h3></div>' +
      '</div>' +
      '<p>' + s.about + '</p>' +
      '<dl>' +
        '<dt>Сфера</dt><dd>' + s.sphere + '</dd>' +
        '<dt>Люди масти</dt><dd>' + s.people + '</dd>' +
        '<dt>В раскладе</dt><dd>' + s.inSpread.charAt(0).toUpperCase() + s.inSpread.slice(1) + '.</dd>' +
      '</dl>' +
    '</article>';
  }

  function suitsHTML() {
    var cards = ['wands', 'cups', 'swords', 'pentacles'].map(suitCardHTML).join('');
    var note = '<article class="suit-card suit-note" style="--accent:var(--gold)">' +
      '<div class="suit-card-top">' +
        '<span class="suit-emblem">✦</span>' +
        '<div><span class="suit-element">подсказка</span><h3>Как читать масти</h3></div>' +
      '</div>' +
      '<p>Масть, которой в раскладе больше всего, задаёт тему: о чём вообще этот расклад. ' +
        'Масть, которой нет совсем, показывает, чего ситуации не хватает.</p>' +
      '<p>Два Меча и ни одного Кубка — спор и логика без тепла. Два Кубка и ни одного Пентакля — ' +
        'чувства есть, а опоры и денег нет.</p>' +
      '<p>Старшие арканы стоят отдельно: они не про сферу жизни, а про масштаб — ' +
        'насколько происходящее важнее бытового эпизода.</p>' +
    '</article>';

    return '<div class="section-title"><h2>Младшие масти</h2><span class="rule"></span></div>' +
      '<div class="suit-grid">' + cards + '</div>' +
      '<div class="ref-block">' + note + '</div>' +
      '<div class="section-title" style="margin-top:26px"><h2>Старшие арканы</h2><span class="rule"></span></div>' +
      '<p class="guide-category">Отдельная категория · не пятая масть</p>' +
      '<div class="suit-grid">' + suitCardHTML('major') + '</div>';
  }

  function pairsHTML() {
    return '<div class="ref-card">' +
      '<h3>Как соседние карты влияют друг на друга</h3>' +
      '<p>' + REF.pairs.lead + '</p>' +
      '<div class="pair-rules">' +
        REF.pairs.rules.map(function (r) {
          return '<div class="pair-rule pair-rule--' + r.kind + '">' +
            '<span class="pair-title">' + r.title + '</span>' +
            '<span class="pair-text">' + r.text + '</span></div>';
        }).join('') +
      '</div>' +
      '<p class="ref-example">' + REF.pairs.example + '</p>' +
    '</div>';
  }

  function elementsHTML() {
    var cards = ['fire', 'water', 'air', 'earth'].map(function (k) {
      var el = ELEMENTS[k];
      return '<article class="elem-card" style="--accent:' + el.color + '">' +
        '<h3>' + el.name + '</h3>' +
        '<div class="elem-keys">' + el.keys + '</div>' +
        '<p><b>Когда много:</b> ' + el.over + '</p>' +
        '<p><b>Когда мало:</b> ' + el.under + '</p>' +
      '</article>';
    }).join('');
    return '<div class="elem-grid">' + cards + '</div>' +
      '<div class="ref-block">' + pairsHTML() + '</div>';
  }

  function numbersHTML() {
    return '<div class="note-box" style="margin-bottom:16px">' +
        '<b>' + REF.families.title + '.</b> ' + REF.families.lead +
        '<span class="ref-example">' + REF.families.example + '</span>' +
      '</div>' +
      '<div class="number-list">' + REF.numbers.map(function (n) {
        return '<article class="num-item">' +
          '<div class="num-top">' +
            '<span class="num-big">' + n.n + '</span>' +
            '<div>' +
              '<div class="num-name">' + n.name + ' <span>— ' + n.principle + '</span></div>' +
              '<div class="num-majors">' + n.majors.join(' · ') + '</div>' +
            '</div>' +
          '</div>' +
          '<p class="num-kw">' + n.keywords.join(' · ') + '</p>' +
          '<p class="num-feels">Как ощущается: ' + n.feels + '</p>' +
          '<p class="num-essence">' + n.essence + '</p>' +
          (n.note ? '<p class="num-note">' + n.note + '</p>' : '') +
        '</article>';
      }).join('') + '</div>';
  }

  function courtsHTML() {
    var courts = REF.courts.map(function (c) {
      return '<article class="court-card">' +
        '<div class="court-rank">' + c.rank + '</div>' +
        '<div class="court-title">' + c.title + '</div>' +
        '<p class="court-line">' + c.line + '</p>' +
        '<dl>' +
          '<dt>Ключевые слова</dt><dd>' + c.keywords.join(' · ') + '</dd>' +
          '<dt>Как ощущается</dt><dd>' + c.feels + '</dd>' +
          '<dt>Обратная сторона</dt><dd>' + c.shadow + '</dd>' +
        '</dl>' +
      '</article>';
    }).join('');

    var kings = REF.kings.map(function (k) {
      return '<div class="king-row" style="--accent:' + SUITS[{
        'Пентакли': 'pentacles', 'Жезлы': 'wands', 'Мечи': 'swords', 'Кубки': 'cups'
      }[k.suit]].color + '">' +
        '<span class="king-suit">' + k.suit + '</span>' +
        '<span class="king-type">' + k.type + '</span>' +
        '<span class="king-about">' + k.about + '</span>' +
      '</div>';
    }).join('');

    return '<div class="court-grid">' + courts + '</div>' +
      '<div class="ref-block"><div class="ref-card">' +
        '<h3>Четыре короля — четыре типажа</h3>' +
        '<div class="kings">' + kings + '</div>' +
      '</div></div>' +
      '<div class="note-box" style="margin-top:14px">' + REF.courtNote + '</div>';
  }

  /* ---------- Приёмы ---------- */
  function missingHTML() {
    return '<div class="ref-card">' +
      '<p>' + REF.missing.lead + '</p>' +
      '<div class="miss-grid">' +
        REF.missing.items.map(function (m) {
          var s = SUITS[m.suit];
          return '<div class="miss" style="--accent:' + s.color + '">' +
            '<i class="dot"></i><b>' + s.name + '</b><span>' + m.text + '</span></div>';
        }).join('') +
      '</div>' +
      '<p class="ref-caveat">' + REF.missing.caveat + '</p>' +
    '</div>';
  }

  function gazeHTML() {
    return '<div class="ref-card">' +
      '<p>' + REF.gaze.lead + '</p>' +
      '<div class="gaze-grid">' +
        REF.gaze.items.map(function (g) {
          return '<div class="gaze"><span class="gaze-title">' + g.title + '</span>' +
            '<span class="gaze-text">' + g.text + '</span></div>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function repeatsHTML() {
    return '<div class="ref-card">' +
      '<p>' + REF.repeats.lead + '</p>' +
      '<div class="repeat-grid">' +
        REF.repeats.items.map(function (r) {
          return '<div class="repeat"><span class="repeat-label">' + r.label + '</span>' +
            '<span class="repeat-text">' + r.text + '</span></div>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function significatorHTML() {
    return '<div class="ref-card">' +
      '<p>' + REF.significator.lead + '</p>' +
      '<div class="ways">' +
        REF.significator.ways.map(function (w) {
          return '<div class="way"><span class="way-title">' + w.title + '</span>' +
            '<span class="way-text">' + w.text + '</span></div>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  /* ---------- Разбор ---------- */
  function stepsHTML() {
    var steps = [
      {
        title: 'Сначала общая картина',
        text: 'Посмотрите на масти и стихии, не читая отдельные карты. Много Мечей — тема про мысли и конфликты. ' +
          'Много Кубков — про чувства. Жезлы — про вдохновение и действие, Пентакли — про деньги и быт. ' +
          'И отдельно отметьте, какой масти нет совсем.'
      },
      {
        title: 'Потом старшие арканы',
        text: 'Один-два старших аркана — есть важный урок. Больше половины — ситуация крупнее бытового эпизода, ' +
          'и решает её сам этап, а не ваша ловкость. Помните: старшая карта даёт принцип, младшая — ситуацию.'
      },
      {
        title: 'Затем позиции',
        text: 'Каждая карта отвечает на свой вопрос: что было, что есть, что советуют, чем закончится. ' +
          'Не смешивайте ответы — читайте по одной позиции.'
      },
      {
        title: 'Соберите историю',
        text: 'Соедините значения в одно предложение: «в основе конфликт, совет — уйти, итог — облегчение». ' +
          'Если карты спорят между собой, доверяйте общей картине, а не одной карте.'
      }
    ];
    return '<div class="steps">' + steps.map(function (s, i) {
      return '<div class="step"><span class="step-num">' + (i + 1) + '</span><div>' +
        '<h3>' + s.title + '</h3>' +
        '<p>' + s.text + '</p>' +
      '</div></div>';
    }).join('') + '</div>' +
    '<div class="note-box" style="margin-top:16px">' +
      '<b>Только прямое положение.</b> Все значения на этом сайте даны для прямого положения карт — ' +
      'так, как вы привыкли делать расклады. Перевёрнутые значения не используются.' +
    '</div>';
  }

  function layersHTML() {
    return '<div class="ref-card">' +
      '<p>' + REF.layers.lead + '</p>' +
      '<div class="layer-grid">' +
        REF.layers.items.map(function (l, i) {
          return '<div class="layer"><span class="layer-n">' + (i + 1) + '</span>' +
            '<span class="layer-name">' + l.name + '</span>' +
            '<span class="layer-text">' + l.text + '</span></div>';
        }).join('') +
      '</div>' +
    '</div>' +
    REF.layers.caseStudies.map(function (cs) {
      return '<div class="ref-card case">' +
        '<div class="case-head"><span class="case-numeral">' + cs.numeral + '</span>' +
          '<h3>' + cs.card + '</h3><span class="case-tag">разбор по слоям</span></div>' +
        cs.steps.map(function (s) {
          return '<div class="case-step"><span class="case-name">' + s.name + '</span>' +
            '<p>' + s.text + '</p></div>';
        }).join('') +
        '<p class="case-summary">' + cs.summary + '</p>' +
      '</div>';
    }).join('');
  }

  /* ---------- поиск ---------- */
  function stripHTML(html) {
    var d = document.createElement('div');
    d.innerHTML = html;
    return String(d.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function buildGuideTopics() {
    if (GUIDE_TOPICS) return GUIDE_TOPICS;
    GUIDE_TOPICS = [
      {
        id: 'suits', group: 'База', title: 'Масти',
        short: 'Масть, которой в раскладе больше всего, задаёт тему; которой нет — показывает, чего ситуации не хватает.',
        html: suitsHTML()
      },
      {
        id: 'elements', group: 'База', title: 'Стихии',
        short: 'У каждой стихии есть перебор и нехватка; соседние стихии усиливают друг друга или гасят.',
        html: elementsHTML()
      },
      {
        id: 'numbers', group: 'База', title: 'Числа',
        short: 'За каждой младшей картой стоит старшая — сложите цифры номера, и семья подскажет значение.',
        html: numbersHTML()
      },
      {
        id: 'courts', group: 'База', title: 'Придворные карты',
        short: 'Паж, рыцарь, королева и король — это не возраст и не пол, а ранг и направление мастерства.',
        html: courtsHTML()
      },
      {
        id: 'missing', group: 'Приёмы', title: 'Чего не хватает в раскладе',
        short: REF.missing.lead,
        html: missingHTML()
      },
      {
        id: 'gaze', group: 'Приёмы', title: 'Направления взглядов',
        short: REF.gaze.lead,
        html: gazeHTML()
      },
      {
        id: 'repeats', group: 'Приёмы', title: 'Повторы карт',
        short: REF.repeats.lead,
        html: repeatsHTML()
      },
      {
        id: 'significator', group: 'Приёмы', title: 'Сигнификатор',
        short: 'Сигнификатор — карта человека, вокруг которого читается весь расклад.',
        html: significatorHTML()
      },
      {
        id: 'howto', group: 'Разбор', title: 'Как читать расклад',
        short: 'Сначала общая картина, потом старшие арканы, затем позиции — и одна общая история.',
        html: stepsHTML()
      },
      {
        id: 'layers', group: 'Разбор', title: 'Четыре слоя и примеры',
        short: 'Карту можно читать слоями: число, рисунок, каббала, астрология.',
        html: layersHTML()
      }
    ];
    GUIDE_TOPICS.forEach(function (t) {
      t.body = t.short + ' ' + stripHTML(t.html);
      t.plain = t.title + ' ' + t.body;
      t.search = t.plain.toLowerCase().replace(/ё/g, 'е');
      t.bodySearch = t.body.toLowerCase().replace(/ё/g, 'е');
    });
    return GUIDE_TOPICS;
  }

  function guideTopic(id) {
    var list = buildGuideTopics();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0];
  }

  function escapeHTML(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function normalQuery(q) {
    return String(q).toLowerCase().replace(/ё/g, 'е').trim();
  }

  function guideSnippet(topic, q) {
    var needle = normalQuery(q);
    if (!needle) return topic.short;
    var body = topic.body || topic.short;
    var lower = (topic.bodySearch || body.toLowerCase().replace(/ё/g, 'е'));
    var i = lower.indexOf(needle);
    if (i === -1) return topic.short;
    var start = Math.max(0, i - 38);
    var end = Math.min(body.length, i + needle.length + 74);
    var frag = body.slice(start, end).replace(/\s+/g, ' ').trim();
    var fragLower = frag.toLowerCase().replace(/ё/g, 'е');
    var fi = fragLower.indexOf(needle);
    var out = escapeHTML(frag);
    if (fi !== -1) {
      out = escapeHTML(frag.slice(0, fi)) + '<mark>' +
        escapeHTML(frag.slice(fi, fi + needle.length)) + '</mark>' +
        escapeHTML(frag.slice(fi + needle.length));
    }
    return (start > 0 ? '… ' : '') + out + (end < body.length ? ' …' : '');
  }

  function markText(text, q) {
    var needle = normalQuery(q);
    if (!needle) return escapeHTML(text);
    var lower = text.toLowerCase().replace(/ё/g, 'е');
    var i = lower.indexOf(needle);
    if (i === -1) return escapeHTML(text);
    return escapeHTML(text.slice(0, i)) + '<mark>' +
      escapeHTML(text.slice(i, i + needle.length)) + '</mark>' +
      escapeHTML(text.slice(i + needle.length));
  }

  function guideResultsHTML(q) {
    var needle = normalQuery(q);
    var list = buildGuideTopics().filter(function (t) {
      return needle && t.search.indexOf(needle) !== -1;
    });
    if (!list.length) {
      return '<p class="guide-empty">Ничего не нашлось. Попробуйте «кубки», «повторы» или «сигнификатор».</p>';
    }
    return '<div class="guide-results-head">Найдено: ' + list.length + '</div>' +
      list.map(function (t) {
        return '<button class="guide-result" type="button" data-topic="' + t.id + '">' +
          '<b>' + markText(t.title, q) + '</b><span>' + guideSnippet(t, q) + '</span>' +
        '</button>';
      }).join('');
  }

  function guideTopicsHTML() {
    return GUIDE_GROUPS.map(function (g) {
      return '<div class="guide-group">' +
        '<div class="guide-group-title">' + g.title + '</div>' +
        g.topics.map(function (id) {
          var t = guideTopic(id);
          return '<button class="guide-topic' + (t.id === guideState.open ? ' is-active' : '') +
            '" type="button" data-topic="' + t.id + '">' +
            '<b>' + t.title + '</b><span>' + t.short + '</span>' +
          '</button>';
        }).join('') +
      '</div>';
    }).join('');
  }

  function bodyWithoutAnswer(html, short) {
    var box = document.createElement('div');
    box.innerHTML = html;
    var ps = box.querySelectorAll('p');
    for (var i = 0; i < ps.length; i++) {
      if (ps[i].textContent.trim() === String(short).trim()) {
        ps[i].parentNode.removeChild(ps[i]);
        break;
      }
    }
    return box.innerHTML;
  }

  function guideDetailHTML(t) {
    var backLabel = normalQuery(guideState.query) ? '← К результатам' : '← Все темы';
    return '<div class="guide-topic-head">' +
        '<button class="guide-back" id="guideBack" type="button">' + backLabel + '</button>' +
        '<span class="guide-category">' + t.group + '</span>' +
      '</div>' +
      '<h2>' + t.title + '</h2>' +
      '<p class="guide-answer">' + t.short + '</p>' +
      '<div class="guide-body">' + bodyWithoutAnswer(t.html, t.short) + '</div>';
  }

  function renderGuide() {
    var topicsBox = $('#guideTopics');
    var resultsBox = $('#guideResults');
    var detailBox = $('#guideDetail');
    if (!topicsBox || !resultsBox || !detailBox) return;

    if (normalQuery(guideState.query)) {
      resultsBox.innerHTML = guideResultsHTML(guideState.query);
      resultsBox.hidden = false;
      topicsBox.hidden = true;
      topicsBox.innerHTML = '';
    } else {
      resultsBox.hidden = true;
      resultsBox.innerHTML = '';
      topicsBox.hidden = false;
      topicsBox.innerHTML = guideTopicsHTML();
    }

    var t = guideTopic(guideState.open);
    detailBox.innerHTML = guideDetailHTML(t);
    var back = $('#guideBack');
    if (back) back.addEventListener('click', guideBack);
  }

  function guideOpen(id) {
    guideState.open = id;
    var section = $('#tab-guide');
    if (section) section.classList.add('is-detail');
    renderGuide();
    var back = $('#guideBack');
    if (back) back.focus();
    if (section) {
      var top = section.getBoundingClientRect().top + window.pageYOffset - 66;
      window.scrollTo({ top: Math.max(0, top), behavior: scrollBehavior() });
    }
  }

  function guideBack() {
    var section = $('#tab-guide');
    if (section) section.classList.remove('is-detail');
    renderGuide();
    var input = $('#guideSearch');
    if (input) input.focus();
    if (section) {
      var top = section.getBoundingClientRect().top + window.pageYOffset - 66;
      window.scrollTo({ top: Math.max(0, top), behavior: scrollBehavior() });
    }
  }

  function bindGuide() {
    var input = $('#guideSearch');
    var wrap = $('#guideSearchWrap');
    var clear = $('#guideClear');
    var topicsBox = $('#guideTopics');
    var resultsBox = $('#guideResults');
    if (!input || !topicsBox || !resultsBox) return;

    input.addEventListener('input', function () {
      guideState.query = input.value;
      if (wrap) wrap.classList.toggle('has-value', !!input.value);
      var section = $('#tab-guide');
      if (section) section.classList.remove('is-detail');
      renderGuide();
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && input.value) {
        input.value = '';
        guideState.query = '';
        if (wrap) wrap.classList.remove('has-value');
        renderGuide();
      }
    });
    if (clear) clear.addEventListener('click', function () {
      input.value = '';
      guideState.query = '';
      if (wrap) wrap.classList.remove('has-value');
      renderGuide();
      input.focus();
    });

    topicsBox.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-topic]');
      if (btn) guideOpen(btn.dataset.topic);
    });
    resultsBox.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-topic]');
      if (btn) guideOpen(btn.dataset.topic);
    });
  }

  window.GUIDE = { render: renderGuide, open: guideOpen, topics: buildGuideTopics };
  bindGuide();
  renderGuide();
})();
