window.RenderHouse = (function () {
  'use strict';

  var SVG = {
    roofPitched: '<svg viewBox="0 0 32 24" width="28" height="22" fill="none" stroke="#1D6CE0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 16L16 5l14 11" /><path d="M6 13.5L16 5.5l10 8V19H6v-5.5z" fill="#EFF6FF" stroke="none"/><path d="M5 19h22" stroke-width="1.8"/><circle cx="16" cy="13.5" r="2.2" fill="#FF7A00" stroke="#1D6CE0" stroke-width="1.4"/></svg>',
    roofFlat: '<svg viewBox="0 0 32 24" width="28" height="22" fill="none" stroke="#1D6CE0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="24" height="8" rx="1.5" fill="#EFF6FF"/><path d="M4 10V7.5M28 10V7.5M2 18h28"/><line x1="8" y1="14" x2="24" y2="14" stroke="#FF7A00" stroke-width="1.6" stroke-dasharray="3 2"/></svg>',
    window: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#1D6CE0" stroke-width="1.9"><rect x="3" y="3" width="18" height="18" rx="2.5" fill="#EFF6FF"/><line x1="12" y1="3" x2="12" y2="21"/><line x1="12" y1="11" x2="21" y2="11"/></svg>',
    floor: '<svg viewBox="0 0 28 24" width="26" height="22" fill="none" stroke="#1D6CE0" stroke-width="1.8" stroke-linejoin="round"><polygon points="14,6 26,12 14,18 2,12" fill="#EFF6FF"/><line x1="8" y1="9" x2="20" y2="15"/><line x1="20" y1="9" x2="8" y2="15"/></svg>',
    overhang: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#1D6CE0" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h18v4H3z" fill="#EFF6FF"/><path d="M13 14v6M6 14v3"/></svg>',
    stairs: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#0F172A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19h4v-4h4v-4h4V7h4"/><path d="M6 7v5m0 0l-2-2m2 2l2-2" stroke="#1D6CE0" stroke-width="1.8"/></svg>'
  };

  function renderTab1(container, state, geom, handlers) {
    var cards = state.cards || {};
    var forms = window.DLC_HOUSES || [];
    var curForm = forms.find(function (h) { return h.id === state.house.formId; }) || forms;

    var isFlat = state.roof && state.roof.type === 'flat';
    var roofName = isFlat ? 'Плоская' : 'Скатная';
    var roofIcon = isFlat ? SVG.roofFlat : SVG.roofPitched;
    var upperTitle = state.upper.type === 'mansard' ? 'Мансарда' : '2 этаж';
    var anLeftTitle = cards.annexLeft ? (geom.annexLeft.name || state.annexLeft.name || 'Пристрой 1') : 'Пристрой 1';
    var anRightTitle = cards.annexRight ? (geom.annexRight.name || state.annexRight.name || 'Пристрой 2') : 'Пристрой 2';

    var upperShowArea = geom.upperCoreArea !== undefined ? geom.upperCoreArea : geom.upperArea;
    var upperFormLine = cards.upper ? (geom.upperFormName || 'Квадратный') : '';
    var upperMetrics = cards.upper
      ? (state.upper.type === 'mansard'
          ? (upperShowArea + ' м² · P ' + geom.upperPerim + ' м')
          : (upperShowArea + ' м² · h ' + state.upper.height + ' м · P ' + geom.upperPerim + ' м'))
      : '+ Добавить';

    var hasOverhang = geom.overhangArea > 0;
    var overCls = hasOverhang ? 'active' : 'empty';
    var overTypeNames = { balcony: 'Балкон', loggia: 'Лоджия', canopy: 'Навес / Консоль' };
    var overType = (state.upper && state.upper.overType) || 'canopy';
    var isOverHeatedNow = overType === 'canopy' ? true : !!(state.upper && state.upper.overHeated);
    var overTitle = hasOverhang ? (overTypeNames[overType] || 'Консоль / Балкон') : 'Консоль / Балкон';
    var overSub = hasOverhang
      ? (geom.overhangArea + ' м²' + (isOverHeatedNow ? ' · отапл.' : ''))
      : 'нет консоли';

    var annexTotalArea = (geom.annexLeft.enabled ? geom.annexLeft.area : 0) + (geom.annexRight.enabled ? geom.annexRight.area : 0);
    var socleOutArea = (geom.socleJoint && geom.socleJoint.socleOutArea) || 0;

    // Отмостка / Терраса 1 (под Пристроем 1 или от выступающего подвала)
    var hasSocOut1 = geom.annexLeft.enabled || socleOutArea > 0;
    var socOut1Sub = geom.annexLeft.enabled
      ? (geom.annexLeft.area + ' м² (под пристроем)')
      : (socleOutArea > 0 ? ('выступ подвала ' + socleOutArea + ' м²') : 'нет выступа');

    // Отмостка / Терраса 2 (под Пристроем 2 или от выступающего подвала без 1-го пристроя)
    var hasSocOut2 = geom.annexRight.enabled || (!geom.annexLeft.enabled && socleOutArea > 0);
    var socOut2Sub = geom.annexRight.enabled
      ? (geom.annexRight.area + ' м² (под пристроем)')
      : ((!geom.annexLeft.enabled && socleOutArea > 0) ? ('выступ подвала ' + socleOutArea + ' м²') : 'нет выступа');

    var anLeftSub = geom.annexLeft.enabled
      ? ('h ' + geom.annexLeft.height + ' м · P ' + geom.annexLeft.outerPerim + ' м' + (geom.annexLeft.heated ? ' · отапл.' : ''))
      : '+ Добавить';
    var anRightSub = geom.annexRight.enabled
      ? ('h ' + geom.annexRight.height + ' м · P ' + geom.annexRight.outerPerim + ' м' + (geom.annexRight.heated ? ' · отапл.' : ''))
      : '+ Добавить';

    container.innerHTML =
      '<div class="doll-grid">' +
        /* Ряд 1: Крыша */
        '<button type="button" class="doll-slot slot-roof mandatory-blue active" data-slot="roof">' +
          '<span class="slot-ico">' + roofIcon + '</span>' +
          '<div class="slot-info"><b>Крыша (' + roofName + ')</b><small>Площадь кровли: ' + geom.roofArea + ' м²</small></div>' +
        '</button>' +

        /* Ряд 2: Балкон | 2 этаж | Окна + Двери */
        '<button type="button" class="doll-slot slot-overhang ' + overCls + '" data-slot="overhang">' +
          '<span class="slot-ico">' + (hasOverhang ? SVG.overhang : '➕') + '</span>' +
          '<b>' + overTitle + '</b>' +
          '<small>' + overSub + '</small>' +
        '</button>' +

        buildOptionalSlot('upper', '🏢', upperTitle, cards.upper, upperFormLine, upperMetrics, 'slot-upper') +

        '<div class="dual-openings-slot">' +
          buildHalfSlot('windows', SVG.window, 'Остекление', cards.windows,
            cards.windows ? (geom.windowsArea + ' м²') : '+ Добавить') +
          buildHalfSlot('doors', '🚪', 'Двери', cards.doors,
            cards.doors ? (geom.doorsCount + ' шт (' + geom.doorsArea + ' м²)') : '+ Добавить') +
        '</div>' +

        /* Ряд 3: 1 Пристрой | 1 этаж | 2 Пристрой */
        buildOptionalSlot('annexLeft', '🏚️', anLeftTitle, cards.annexLeft, '', anLeftSub, 'slot-annex-left') +

        '<button type="button" class="doll-slot slot-core mandatory-blue active" data-slot="core">' +
          '<span class="slot-ico big">🏠</span>' +
          '<b>1 этаж</b>' +
          '<span style="font-size:11px;font-weight:600;color:var(--text-main);line-height:1.1">' + (curForm ? curForm.name : 'Квадратный') + '</span>' +
          '<small>h ' + geom.height1 + ' м · P ' + geom.perim1 + ' м</small>' +
        '</button>' +

        buildOptionalSlot('annexRight', '🌿', anRightTitle, cards.annexRight, '', anRightSub, 'slot-annex-right') +

        /* Ряд 4: Отмостка/Терраса 1 | Пол | Отмостка/Терраса 2 */
        '<button type="button" class="doll-slot slot-socle-out-1 ' + (hasSocOut1 ? 'active' : 'empty') + '" data-slot="socleOut">' +
          '<b>Отмостка / Терраса 1</b>' +
          '<small>' + socOut1Sub + '</small>' +
        '</button>' +

        '<button type="button" class="doll-slot slot-floor mandatory-blue active" data-slot="floor">' +
          '<span class="slot-ico">' + SVG.floor + '</span>' +
          '<b>Пол</b>' +
          '<small>' + (geom.hasSocle ? 'Над подвалом' : 'По грунту') + ' · ' + geom.floorArea + ' м²</small>' +
        '</button>' +

        '<button type="button" class="doll-slot slot-socle-out-2 ' + (hasSocOut2 ? 'active' : 'empty') + '" data-slot="socleOut2">' +
          '<b>Отмостка / Терраса 2</b>' +
          '<small>' + socOut2Sub + '</small>' +
        '</button>' +

        /* Ряд 5: Подвал на всю ширину */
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

  function buildHalfSlot(slotKey, icon, title, isEnabled, subText) {
    var delBtn = isEnabled
      ? '<span class="card-del-x" data-remove-slot="' + slotKey + '" title="Убрать">✕</span>'
      : '';
    return (
      '<button type="button" class="doll-slot half-slot ' + (isEnabled ? 'active' : 'empty') + '" data-slot="' + slotKey + '">' +
        delBtn +
        '<span class="slot-ico" style="font-size:15px">' + (isEnabled ? icon : '➕') + '</span>' +
        '<div class="half-txt"><b>' + title + '</b><small>' + subText + '</small></div>' +
      '</button>'
    );
  }

  return { renderTab1: renderTab1 };
})();
