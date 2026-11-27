window.RenderEmitters = (function () {
  'use strict';

  function renderTab4Emitters(container, state, report, handlers) {
    var city = report.city;
    var tOut = city.t5;
    var bal = window.WarmEngine.calcEmittersBalance(state, tOut);
    var geom = report.modes.cold.data.env.geometry;
    var cards = state.cards || {};

    var getStyle = function (cov, dem) {
      if (dem <= 0) return window.RenderUI.getBalanceStyle(1.0);
      return window.RenderUI.getBalanceStyle(cov / dem);
    };

    var buildZoneSlot = function (zKey, icon, title, isEnabled, extraClass) {
      if (!isEnabled) {
        return '<button type="button" disabled class="doll-slot empty ' + (extraClass || '') + '" style="opacity:0.42;cursor:default">' +
          '<span class="slot-ico">—</span><b>' + title + '</b><small>не отапл.</small></button>';
      }
      var cov = bal.byZone[zKey] || 0;
      var dem = bal.demands[zKey] || 0;
      var st = getStyle(cov, dem);
      return '<button type="button" class="doll-slot active ' + (extraClass || '') + '" style="' + st + '" data-em-zone="' + zKey + '">' +
        '<span class="slot-ico">' + icon + '</span><b>' + title + '</b>' +
        '<small style="color:var(--text-main)">' + cov + ' / ' + dem + ' кВт</small></button>';
    };

    var upperTitle = state.upper.type === 'mansard' ? 'Мансарда' : '2 этаж';
    var anLeftTitle = cards.annexLeft ? (geom.annexLeft.name || state.annexLeft.name || 'Пристрой 1') : 'Пристрой 1';
    var anRightTitle = cards.annexRight ? (geom.annexRight.name || state.annexRight.name || 'Пристрой 2') : 'Пристрой 2';

    var anLeftHeated = !!(cards.annexLeft && geom.annexLeft.enabled && geom.annexLeft.heated);
    var anRightHeated = !!(cards.annexRight && geom.annexRight.enabled && geom.annexRight.heated);
    var socleHeated = !!(cards.socle && geom.socleHeated);

    var roofSvg = '<svg viewBox="0 0 32 24" width="28" height="22" fill="none" stroke="#1D6CE0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 16L16 5l14 11" /><path d="M6 13.5L16 5.5l10 8V19H6v-5.5z" fill="#EFF6FF" stroke="none"/><path d="M5 19h22" stroke-width="1.8"/><circle cx="16" cy="13.5" r="2.2" fill="#FF7A00" stroke="#1D6CE0" stroke-width="1.4"/></svg>';

    var slotsHtml =
      '<button type="button" disabled class="doll-slot slot-roof empty" style="opacity:0.45;cursor:default">' +
        '<span class="slot-ico">' + roofSvg + '</span><div class="slot-info"><b>Крыша / Кровля</b><small>в составе верхнего этажа</small></div>' +
      '</button>' +

      '<button type="button" disabled class="doll-slot slot-overhang empty" style="opacity:0.42;cursor:default"><span class="slot-ico">—</span><b>Консоль / Балкон</b><small>в 2 этаже</small></button>' +
      buildZoneSlot('upper', '🏢', upperTitle, !!cards.upper, 'slot-upper') +
      '<div class="dual-openings-slot">' +
        '<button type="button" disabled class="doll-slot half-slot empty" style="opacity:0.42;cursor:default"><span class="slot-ico" style="font-size:14px">🪟</span><div class="half-txt"><b>Остекление</b><small>в этажах</small></div></button>' +
        '<button type="button" disabled class="doll-slot half-slot empty" style="opacity:0.42;cursor:default"><span class="slot-ico" style="font-size:14px">🚪</span><div class="half-txt"><b>Двери</b><small>в 1 этаже</small></div></button>' +
      '</div>' +

      buildZoneSlot('annexLeft', '🏚️', anLeftTitle, anLeftHeated, 'slot-annex-left') +

      '<button type="button" class="doll-slot slot-core active" style="' + getStyle(bal.byZone.core, bal.demands.core) + '" data-em-zone="core">' +
        '<span class="slot-ico big">🏠</span>' +
        '<b>1 этаж</b>' +
        '<small style="color:var(--text-main)">' + bal.byZone.core + ' / ' + bal.demands.core + ' кВт</small>' +
      '</button>' +

      buildZoneSlot('annexRight', '🌿', anRightTitle, anRightHeated, 'slot-annex-right') +

      '<button type="button" disabled class="doll-slot slot-socle-out-1 empty" style="opacity:0.42;cursor:default"><b>Отмостка / Терраса 1</b><small>в пристрое 1</small></button>' +
      '<button type="button" disabled class="doll-slot slot-floor empty" style="opacity:0.45;cursor:default"><span class="slot-ico">⬛</span><b>Пол</b><small>в 1 этаже</small></button>' +
      '<button type="button" disabled class="doll-slot slot-socle-out-2 empty" style="opacity:0.42;cursor:default"><b>Отмостка / Терраса 2</b><small>в пристрое 2</small></button>' +

      buildZoneSlot('socle', '🪜', 'Подвал', socleHeated, 'slot-basement');

    var totalDem = Math.max(0.1, bal.totalDemandKw);
    var pFloor = Math.round((bal.byType.floor / totalDem) * 100);
    var pRad = Math.round((bal.byType.rad / totalDem) * 100);
    var pInfloor = Math.round((bal.byType.infloor / totalDem) * 100);
    var pCeil = Math.round((bal.byType.ceiling / totalDem) * 100);

    container.innerHTML =
      '<div class="doll-grid">' + slotsHtml + '</div>' +
      '<div class="card loss-bars-card enlarged-bars">' +
        '<div class="loss-bars-head unified-head">' +
          '<div class="loss-head-left">' +
            '<strong>Приборы</strong>' +
            '<span class="loss-top-total">' + bal.totalCoveredKw + ' / ' + bal.totalDemandKw + ' кВт</span>' +
          '</div>' +
          '<button type="button" class="city-pill-fixed" data-action="cycle-schedule">🌡️ ' + bal.schedule.name + ' ▾</button>' +
        '</div>' +
        buildBarRow('Тёплые полы', bal.byType.floor, pFloor, '#1D6CE0') +
        buildBarRow('Радиаторы', bal.byType.rad, pRad, '#FF7A00') +
        buildBarRow('Внутрипольные конвекторы', bal.byType.infloor, pInfloor, '#16A34A') +
        buildBarRow('Потолочные конвекторы', bal.byType.ceiling, pCeil, '#7C3AED') +
      '</div>';

    container.querySelectorAll('[data-em-zone]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var z = btn.getAttribute('data-em-zone');
        if (z && handlers && handlers.onZoneClick) handlers.onZoneClick(z);
      });
    });

    var schedBtn = container.querySelector('[data-action="cycle-schedule"]');
    if (schedBtn && handlers && handlers.onCycleSchedule) {
      schedBtn.addEventListener('click', handlers.onCycleSchedule);
    }
  }

  function buildBarRow(label, kw, pct, color) {
    return '<div class="loss-row">' +
      '<div class="loss-row-top">' +
        '<span class="loss-dot-label"><i style="background:' + color + '"></i>' + label + '</span>' +
        '<span><strong>' + kw + ' кВт</strong> (' + pct + '%)</span>' +
      '</div>' +
      '<div class="loss-track"><div class="loss-fill" style="width:' + Math.min(100, Math.max(pct > 0 ? 3 : 0, pct)) + '%;background:' + color + '"></div></div>' +
    '</div>';
  }

  return { renderTab4Emitters: renderTab4Emitters };
})();
