window.RenderUI = (function () {
  'use strict';

  var SVG = {
    roof: '<svg viewBox="0 0 32 24" width="28" height="22" fill="none" stroke="#1D6CE0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 16L16 5l14 11" /><path d="M6 13.5L16 5.5l10 8V19H6v-5.5z" fill="#EFF6FF" stroke="none"/><path d="M5 19h22" stroke-width="1.8"/><circle cx="16" cy="13.5" r="2.2" fill="#FF7A00" stroke="#1D6CE0" stroke-width="1.4"/></svg>',
    window: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#1D6CE0" stroke-width="1.9"><rect x="3" y="3" width="18" height="18" rx="2.5" fill="#EFF6FF"/><line x1="12" y1="3" x2="12" y2="21"/><line x1="12" y1="11" x2="21" y2="11"/></svg>',
    floor: '<svg viewBox="0 0 28 24" width="26" height="22" fill="none" stroke="#1D6CE0" stroke-width="1.8" stroke-linejoin="round"><polygon points="14,6 26,12 14,18 2,12" fill="#EFF6FF"/><line x1="8" y1="9" x2="20" y2="15"/><line x1="20" y1="9" x2="8" y2="15"/></svg>',
    overhang: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#1D6CE0" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10h18v4H3z" fill="#EFF6FF"/><path d="M13 14v6M6 14v3"/></svg>',
    stairs: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#0F172A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19h4v-4h4v-4h4V7h4"/><path d="M6 7v5m0 0l-2-2m2 2l2-2" stroke="#1D6CE0" stroke-width="1.8"/></svg>'
  };

  function getNormsMap(city) {
    var tAvg = city && typeof city.tAvg === 'number' ? city.tAvg : -5;
    var gsop = Math.max(2500, Math.min(9000, Math.round((20 - tAvg) * 215)));
    var k = (gsop - 2000) / 6000;
    return {
      wall: +(2.1 + k * 1.8).toFixed(2),
      roof: +(3.2 + k * 2.6).toFixed(2),
      floor: +(2.8 + k * 2.2).toFixed(2),
      window: +(0.42 + k * 0.28).toFixed(2),
      door: +(0.65 + k * 0.45).toFixed(2)
    };
  }

  function getThermalStyle(kind, rVal, city) {
    var reqMap = getNormsMap(city);
    var req = reqMap[kind] || 2.5;
    var ratio = rVal / Math.max(0.05, req);
    var bgTop, bgBot, border;

    if (ratio >= 1) {
      var g = Math.min(1, (ratio - 1) / 0.45);
      var l1 = Math.round(97 - g * 9);
      var l2 = Math.round(93 - g * 13);
      var lb = Math.round(58 - g * 18);
      bgTop = 'hsl(142, 76%, ' + l1 + '%)';
      bgBot = 'hsl(142, 72%, ' + l2 + '%)';
      border = 'hsl(142, 74%, ' + lb + '%)';
    } else {
      var bad = Math.min(1, (1 - ratio) / 0.55);
      var hue = Math.round(34 - bad * 34);
      var l1 = Math.round(97 - bad * 6);
      var l2 = Math.round(93 - bad * 9);
      var lb = Math.round(62 - bad * 14);
      bgTop = 'hsl(' + hue + ', 92%, ' + l1 + '%)';
      bgBot = 'hsl(' + hue + ', 88%, ' + l2 + '%)';
      border = 'hsl(' + hue + ', 82%, ' + lb + '%)';
    }

    return 'border:2px solid ' + border + ' !important;background:linear-gradient(180deg,' + bgTop + ' 0%,' + bgBot + ' 100%) !important;';
  }
 
  function getBalanceStyle(ratio) {
    var bgTop, bgBot, border;
    if (ratio < 0.95) {
      // Синий (холодно / дефицит) -> Голубой при приближении к норме
      var cold = Math.min(1, (0.95 - ratio) / 0.65);
      var hue = Math.round(195 + cold * 25); // 195 (голубой) -> 220 (синий)
      var l1 = Math.round(97 - cold * 6);
      var l2 = Math.round(93 - cold * 9);
      var lb = Math.round(62 - cold * 14);
      bgTop = 'hsl(' + hue + ', 90%, ' + l1 + '%)';
      bgBot = 'hsl(' + hue + ', 85%, ' + l2 + '%)';
      border = 'hsl(' + hue + ', 80%, ' + lb + '%)';
    } else if (ratio <= 1.25) {
      // Зелёный (оптимальная норма 95% - 125%)
      bgTop = 'hsl(142, 76%, 94%)';
      bgBot = 'hsl(142, 72%, 88%)';
      border = 'hsl(142, 74%, 46%)';
    } else {
      // Красный (избыток / перетоп / перерасход)
      var hot = Math.min(1, (ratio - 1.25) / 0.55);
      var hueH = Math.round(28 - hot * 28); // 28 (оранжево-красный) -> 0 (красный)
      var l1h = Math.round(96 - hot * 6);
      var l2h = Math.round(92 - hot * 9);
      var lbh = Math.round(60 - hot * 14);
      bgTop = 'hsl(' + hueH + ', 92%, ' + l1h + '%)';
      bgBot = 'hsl(' + hueH + ', 88%, ' + l2h + '%)';
      border = 'hsl(' + hueH + ', 82%, ' + lbh + '%)';
    }
    return 'border:2px solid ' + border + ' !important;background:linear-gradient(180deg,' + bgTop + ' 0%,' + bgBot + ' 100%) !important;';
  }

  function getThermalStyle(kind, rVal, city) {
    var reqMap = getNormsMap(city);
    var req = reqMap[kind] || 2.5;
    return getBalanceStyle(rVal / Math.max(0.05, req));
  }

  function renderTab2(container, state, report, handlers) {
    var coldData = report.modes.cold.data;
    var env = coldData.env;
    var r = env.rValues;
    var city = report.city;
    var cards = state.cards || {};
    var totalW = Math.max(1, env.envelopeW);

    var pWalls = Math.round((env.wallsW / totalW) * 100);
    var pOpenings = Math.round((env.openingsW / totalW) * 100);
    var pRoof = Math.round((env.roofW / totalW) * 100);
    var pFloor = Math.max(0, 100 - pWalls - pOpenings - pRoof);

    var stRoof = getThermalStyle('roof', r.roof, city);
    var stWall = getThermalStyle('wall', r.wall1, city);
    var stFloor = getThermalStyle('floor', r.floor, city);
    var stSocOut = getThermalStyle('floor', r.socleOut || r.floor, city);
    var stSocOut2 = getThermalStyle('floor', r.socleOut2 || r.socleOut || r.floor, city);
    var stWin = getThermalStyle('window', r.window, city);
    var stDoor = getThermalStyle('door', r.door, city);
    var upKind = state.upper.type === 'mansard' ? 'roof' : 'wall';
    var upperR = state.upper.type === 'mansard' ? r.roof : r.upperWall;
    var stUp = getThermalStyle(upKind, upperR, city);
    var stSoc = getThermalStyle('wall', r.socle, city);
    var anLKind = (env.geometry.annexLeft && env.geometry.annexLeft.useWindowR) ? 'window' : 'wall';
    var anRKind = (env.geometry.annexRight && env.geometry.annexRight.useWindowR) ? 'window' : 'wall';
    var stAnL = getThermalStyle(anLKind, r.annexLeft, city);
    var stAnR = getThermalStyle(anRKind, r.annexRight, city);

    var overType = (state.upper && state.upper.overType) || 'canopy';
    var overTypeNames = { balcony: 'Балкон', loggia: 'Лоджия', canopy: 'Навес / Консоль' };
    var overTitle = overTypeNames[overType] || 'Консоль / Балкон';
    var rOverFloor = r.overhang || r.floor;
    var overSubHtml = '';
    if (overType === 'balcony') {
      overSubHtml =
        '<small>R пол = ' + rOverFloor + '</small>' +
        '<span style="font-size:9.5px;color:var(--text-muted);line-height:1.1">R остекл. = ' + (r.overWin || r.window) + '</span>';
    } else if (overType === 'loggia') {
      overSubHtml =
        '<small>R пол = ' + rOverFloor + '</small>' +
        '<span style="font-size:9.5px;color:var(--text-muted);line-height:1.1">R стен = ' + (r.loggia || r.upperWall) + '</span>';
    } else {
      overSubHtml = '<small>R пол = ' + rOverFloor + '</small>';
    }
    var stOver = getThermalStyle('floor', rOverFloor, city);

    var upperTitle = state.upper.type === 'mansard' ? 'Мансарда' : '2 этаж';
    var anLeftTitle = cards.annexLeft ? (env.geometry.annexLeft.name || state.annexLeft.name || 'Пристрой 1') : 'Пристрой 1';
    var anRightTitle = cards.annexRight ? (env.geometry.annexRight.name || state.annexRight.name || 'Пристрой 2') : 'Пристрой 2';
    var hasOverhang = env.geometry.overhangArea > 0;
    var socOutArea = (env.geometry.socleJoint && env.geometry.socleJoint.socleOutArea) || 0;
    var hasSocOut1 = env.geometry.annexLeft.enabled || socOutArea > 0;
    var hasSocOut2 = env.geometry.annexRight.enabled || (!env.geometry.annexLeft.enabled && socOutArea > 0);

    var overSlotHtml = hasOverhang
      ? '<button type="button" class="doll-slot slot-overhang active" style="' + stOver + '" data-zone="overhang"><span class="slot-ico">' + SVG.overhang + '</span><b>' + overTitle + '</b>' + overSubHtml + '</button>'
      : '<button type="button" disabled class="doll-slot slot-overhang empty" style="opacity:0.42;cursor:default"><span class="slot-ico">—</span><b>Консоль / Балкон</b><small>нет консоли</small></button>';

    var winHalfHtml = cards.windows
      ? '<button type="button" class="doll-slot half-slot active" style="' + stWin + '" data-zone="windows"><span class="slot-ico" style="font-size:15px">' + SVG.window + '</span><div class="half-txt"><b>Остекление</b><small>R = ' + r.window + '</small></div></button>'
      : '<button type="button" disabled class="doll-slot half-slot empty" style="opacity:0.42;cursor:default"><span class="slot-ico" style="font-size:14px">—</span><div class="half-txt"><b>Остекление</b><small>не добавлено</small></div></button>';

    var doorHalfHtml = cards.doors
      ? '<button type="button" class="doll-slot half-slot active" style="' + stDoor + '" data-zone="doors"><span class="slot-ico" style="font-size:15px">🚪</span><div class="half-txt"><b>Двери</b><small>R = ' + r.door + '</small></div></button>'
      : '<button type="button" disabled class="doll-slot half-slot empty" style="opacity:0.42;cursor:default"><span class="slot-ico" style="font-size:14px">—</span><div class="half-txt"><b>Двери</b><small>не добавлено</small></div></button>';

    var socOut1Html = hasSocOut1
      ? '<button type="button" class="doll-slot slot-socle-out-1 active" style="' + stSocOut + '" data-zone="socleOut"><b>Отмостка / Терраса 1</b><small>R = ' + (r.socleOut || r.floor) + '</small></button>'
      : '<button type="button" disabled class="doll-slot slot-socle-out-1 empty" style="opacity:0.42;cursor:default"><b>Отмостка / Терраса 1</b><small>нет выступа</small></button>';

    var socOut2Html = hasSocOut2
      ? '<button type="button" class="doll-slot slot-socle-out-2 active" style="' + stSocOut2 + '" data-zone="socleOut2"><b>Отмостка / Терраса 2</b><small>R = ' + (r.socleOut2 || r.socleOut || r.floor) + '</small></button>'
      : '<button type="button" disabled class="doll-slot slot-socle-out-2 empty" style="opacity:0.42;cursor:default"><b>Отмостка / Терраса 2</b><small>нет выступа</small></button>';

    var slotsHtml =
      '<button type="button" class="doll-slot slot-roof active" style="' + stRoof + '" data-zone="roof">' +
        '<span class="slot-ico">' + SVG.roof + '</span>' +
        '<div class="slot-info"><b>Крыша / Кровля</b><small>R = ' + r.roof + '</small></div>' +
      '</button>' +

      overSlotHtml +
      buildInsulSlot('upper', '🏢', upperTitle, cards.upper, 'R = ' + upperR, stUp, 'slot-upper') +
      '<div class="dual-openings-slot">' + winHalfHtml + doorHalfHtml + '</div>' +

      buildInsulSlot('annexLeft', '🏚️', anLeftTitle, cards.annexLeft, 'R = ' + r.annexLeft, stAnL, 'slot-annex-left') +

      '<button type="button" class="doll-slot slot-core active" style="' + stWall + '" data-zone="wall1">' +
        '<span class="slot-ico big">🏠</span>' +
        '<b>Термоизоляция стен</b>' +
        '<small>R = ' + r.wall1 + '</small>' +
      '</button>' +

      buildInsulSlot('annexRight', '🌿', anRightTitle, cards.annexRight, 'R = ' + r.annexRight, stAnR, 'slot-annex-right') +

      socOut1Html +
      '<button type="button" class="doll-slot slot-floor active" style="' + stFloor + '" data-zone="floor">' +
        '<span class="slot-ico">' + SVG.floor + '</span>' +
        '<b>Пол</b>' +
        '<small>R = ' + r.floor + '</small>' +
      '</button>' +
      socOut2Html +

      buildInsulSlot('socle', SVG.stairs, 'Подвал', cards.socle, 'R = ' + r.socle, stSoc, 'slot-basement');

    container.innerHTML =
      '<div class="doll-grid">' + slotsHtml + '</div>' +
      '<div class="card loss-bars-card enlarged-bars">' +
        '<div class="loss-bars-head unified-head">' +
                    '<div class="loss-head-left">' +
            '<strong style="line-height:1.15">Теплопотери отапливаемого контура</strong>' +
            '<span class="loss-top-total">' + env.envelopeKw + ' кВт</span>' +
          '</div>' +

          '<button type="button" class="city-pill-fixed" data-action="select-city">📍 ' + city.t5 + '° (' + city.name + ') ▾</button>' +
        '</div>' +
        buildLossRow('Стены (R=' + r.wall1 + ')', env.wallsW, pWalls, '#1D6CE0') +
        buildLossRow('Остекление и двери (R=' + r.window + ')', env.openingsW, pOpenings, '#FF7A00') +
        buildLossRow('Крыша / мансарда (R=' + r.roof + ')', env.roofW, pRoof, '#16A34A') +
        buildLossRow('Пол и перекрытия (R=' + r.floor + ')', env.floorW, pFloor, '#7C3AED') +
      '</div>';

    container.querySelectorAll('[data-zone]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var z = btn.getAttribute('data-zone');
        if (z && handlers && handlers.onZoneClick) handlers.onZoneClick(z);
      });
    });

    var cityBtn = container.querySelector('[data-action="select-city"]');
    if (cityBtn && handlers && handlers.onSelectCity) {
      cityBtn.addEventListener('click', handlers.onSelectCity);
    }
  }

  function buildInsulSlot(zoneKey, icon, title, isEnabled, subText, thermalStyle, extraClass, emptyText) {
    if (!isEnabled) {
      return '<button type="button" disabled class="doll-slot empty ' + (extraClass || '') + '" style="opacity:0.42;cursor:default">' +
        '<span class="slot-ico">—</span><b>' + title + '</b><small>' + (emptyText || 'не добавлено') + '</small></button>';
    }
    return '<button type="button" class="doll-slot active ' + (extraClass || '') + '" style="' + thermalStyle + '" data-zone="' + zoneKey + '">' +
      '<span class="slot-ico">' + icon + '</span><b>' + title + '</b>' +
      '<small>' + subText + '</small></button>';
  }

  function buildLossRow(label, watts, pct, color) {
    return '<div class="loss-row">' +
      '<div class="loss-row-top">' +
        '<span class="loss-dot-label"><i style="background:' + color + '"></i>' + label + '</span>' +
        '<span><strong>' + watts.toLocaleString('ru-RU') + ' Вт</strong> (' + pct + '%)</span>' +
      '</div>' +
      '<div class="loss-track"><div class="loss-fill" style="width:' + Math.min(100, Math.max(2, pct)) + '%;background:' + color + '"></div></div>' +
    '</div>';
  }

  function buildPieVisualizerHtml(layers, customMaterials) {
    var rTotal = window.WarmEngine.calcPieR(layers, customMaterials);
    var hasAny = !!(layers[0] || layers[1] || layers[2]);
    return '<div class="pie-r-summary">Итоговое сопротивление: <strong>R = ' + rTotal + ' м²·°С/Вт</strong>' + (hasAny ? '' : ' (база)') + '</div>';
  }

  return { renderTab2: renderTab2, buildPieVisualizerHtml: buildPieVisualizerHtml, getNormsMap: getNormsMap, getBalanceStyle: getBalanceStyle};
})();
