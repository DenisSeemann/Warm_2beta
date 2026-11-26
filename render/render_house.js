window.RenderHouse = (function () {
  'use strict';

  var SVG = {
    window: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#1D6CE0" stroke-width="1.9"><rect x="3" y="3" width="18" height="18" rx="2.5" fill="#EFF6FF"/><line x1="12" y1="3" x2="12" y2="21"/><line x1="12" y1="11" x2="21" y2="11"/></svg>',
    floor: '<svg viewBox="0 0 28 24" width="26" height="22" fill="none" stroke="#1D6CE0" stroke-width="1.8" stroke-linejoin="round"><polygon points="14,6 26,12 14,18 2,12" fill="#EFF6FF"/><line x1="8" y1="9" x2="20" y2="15"/><line x1="20" y1="9" x2="8" y2="15"/></svg>',
    overhang: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#1D6CE0" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h18v4H3z" fill="#EFF6FF"/><path d="M13 14v6M6 14v3"/></svg>',
    stairs: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#0F172A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19h4v-4h4v-4h4V7h4"/><path d="M6 7v5m0 0l-2-2m2 2l2-2" stroke="#1D6CE0" stroke-width="1.8"/></svg>'
  };

  function renderTab1(container, state, geom, handlers) {
    var cards = state.cards || {};
    var forms = window.DLC_HOUSES || [];
    var curForm = forms.find(function (h) { return h.id === state.house.formId; }) || forms;

    var roofName = (state.roof && state.roof.type === 'flat') ? 'Плоская' : 'Скатная';
    var upperTitle = state.upper.type === 'mansard' ? 'Мансарда' : '2 этаж';
    var anLeftTitle = cards.annexLeft ? (geom.annexLeft.name || state.annexLeft.name || 'Пристрой 1') : 'Пристрой 1';
    var anRightTitle = cards.annexRight ? (geom.annexRight.name || state.annexRight.name || 'Пристрой 2') : 'Пристрой 2';

    var upperFormLine = cards.upper ? (geom.upperFormName || 'Квадратный') : '';
    var upperMetrics = cards.upper
      ? (state.upper.type === 'mansard'
          ? (geom.upperArea + ' м² · P ' + geom.upperPerim + ' м')
          : (geom.upperArea + ' м² · h ' + state.upper.height + ' м · P ' + geom.upperPerim + ' м'))
      : '+ Добавить';

    var hasOverhang = geom.overhangArea > 0;
    var overCls = hasOverhang ? 'active' : 'empty';
    var overSub = hasOverhang ? (geom.overhangArea + ' м²') : 'нет консоли';

    var annexTotalArea = (geom.annexLeft.enabled ? geom.annexLeft.area : 0) + (geom.annexRight.enabled ? geom.annexRight.area : 0);
    var socleOutArea = (geom.socleJoint && geom.socleJoint.socleOutArea) || 0;
    var hasSocleOut = annexTotalArea > 0 || socleOutArea > 0;
    var socOutCls = hasSocleOut ? 'active' : 'empty';
    var socOutSub = annexTotalArea > 0
      ? ('пристрой ' + annexTotalArea + ' м²')
      : (socleOutArea > 0 ? ('выступ ' + socleOutArea + ' м²') : 'нет выступа');

    container.innerHTML =
      '<div class="doll-grid">' +
        '<button type="button" class="doll-slot slot-roof mandatory-blue active" data-slot="roof">' +
          '<span class="slot-ico">🔺</span>' +
          '<div class="slot-info"><b>Крыша (' + roofName + ')</b><small>Площадь кровли: ' + geom.roofArea + ' м²</small></div>' +
        '</button>' +

        buildOptionalSlot('annexLeft', '🏚️', anLeftTitle, cards.annexLeft, '',
          geom.annexLeft.enabled ? (geom.annexLeft.area + ' м²' + (geom.annexLeft.heated ? ' · отапл.' : '')) : '+ Добавить') +

        buildOptionalSlot('upper', '🏢', upperTitle, cards.upper, upperFormLine, upperMetrics) +

        buildOptionalSlot('annexRight', '🌿', anRightTitle, cards.annexRight, '',
          geom.annexRight.enabled ? (geom.annexRight.area + ' м²' + (geom.annexRight.heated ? ' · отапл.' : '')) : '+ Добавить') +

        buildOptionalSlot('windows', SVG.window, 'Остекление', cards.windows, '',
          cards.windows ? (geom.windowsArea + ' м²') : '+ Добавить') +

        '<button type="button" class="doll-slot slot-core mandatory-blue active" data-slot="core">' +
          '<span class="slot-ico big">🏠</span>' +
          '<b>1 этаж</b>' +
          '<span style="font-size:11px;font-weight:600;color:var(--text-main);line-height:1.1">' + (curForm ? curForm.name : 'Квадратный') + '</span>' +
          '<small>' + geom.area1 + ' м² · h ' + geom.height1 + ' м · P ' + geom.perim1 + ' м</small>' +
        '</button>' +

        buildOptionalSlot('doors', '🚪', 'Двери', cards.doors, '',
          cards.doors ? (geom.doorsCount + ' шт (' + geom.doorsArea + ' м²)') : '+ Добавить') +

        '<div class="dual-overhang-slot">' +
          '<button type="button" class="doll-slot half-slot ' + overCls + '" data-slot="overhang">' +
            '<div class="half-txt"><b>Консоль / Балкон</b><small>' + overSub + '</small></div>' +
          '</button>' +
          '<button type="button" class="doll-slot half-slot ' + socOutCls + '" data-slot="socleOut">' +
            '<div class="half-txt"><b>Отмостка / Терраса</b><small>' + socOutSub + '</small></div>' +
          '</button>' +
        '</div>' +

        '<button type="button" class="doll-slot slot-floor mandatory-blue active" data-slot="floor">' +
          '<span class="slot-ico">' + SVG.floor + '</span>' +
          '<b>Пол</b>' +
          '<small>' + (geom.hasSocle ? 'Над подвалом' : 'По грунту') + ' · ' + geom.floorArea + ' м²</small>' +
        '</button>' +

        buildOptionalSlot('socle', SVG.stairs, 'Подвал', cards.socle, '',
          cards.socle ? ((geom.socleHeated ? 'Отапл. ' : 'Холод. ') + geom.socleArea + ' м²') : '+ Добавить', 'slot-basement') +
      '</div>' +

      '<div class="card summary-calc-card">' +
        '<div class="summary-calc-title">Таблица общего расчёта</div>' +
        '<div class="summary-row"><span>Площадь дома (отапливаемая):</span><b>' + geom.totalHeatedArea + ' м²</b></div>' +
        '<div class="summary-row"><span>Площадь стен (нетто):</span><b>' + (geom.netWall1 + geom.upperWallArea).toFixed(1) + ' м²</b></div>' +
        '<div class="summary-row"><span>Площадь остекления:</span><b>' + geom.windowsArea + ' м²</b></div>' +
        '<div class="summary-row"><span>Площадь крыши:</span><b>' + geom.roofArea + ' м²</b></div>' +
        '<div class="summary-row"><span>Площадь прилегающих пристроек:</span><b>' + annexTotalArea + ' м²</b></div>' +
      '</div>';

    container.querySelectorAll('[data-remove-slot]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var slot = btn.getAttribute('data-remove-slot');
        if (slot && handlers && handlers.onSlotRemove) handlers.onSlotRemove(slot);
      });
    });

    container.querySelectorAll('[data-slot]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        if (e.target.closest('[data-remove-slot]')) return;
        var slot = el.getAttribute('data-slot');
        if (slot && handlers && handlers.onSlotClick) handlers.onSlotClick(slot);
      });
    });
  }

  function buildOptionalSlot(slotKey, icon, title, isEnabled, formLine, subText, extraClass) {
    var delBtn = isEnabled
      ? '<span class="card-del-x" data-remove-slot="' + slotKey + '" title="Убрать">✕</span>'
      : '';
    var midHtml = (isEnabled && formLine)
      ? '<span style="font-size:11px;font-weight:600;color:var(--text-main);line-height:1.1">' + formLine + '</span>'
      : '';
    return (
      '<button type="button" class="doll-slot ' + (isEnabled ? 'active' : 'empty') + ' ' + (extraClass || '') + '" data-slot="' + slotKey + '">' +
        delBtn +
        '<span class="slot-ico">' + (isEnabled ? icon : '➕') + '</span>' +
        '<b>' + title + '</b>' +
        midHtml +
        '<small>' + subText + '</small>' +
      '</button>'
    );
  }

  return { renderTab1: renderTab1 };
})();
