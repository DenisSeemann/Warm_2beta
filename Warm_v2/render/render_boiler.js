window.RenderBoiler = (function () {
  'use strict';

  function fmtTemp(t) {
    var n = Number(t) || 0;
    return (n > 0 ? '+' + n : String(n)) + '°C';
  }

  function getEquipSvg(type) {
    var icons = {
      gas: '<svg viewBox="0 0 28 28" width="24" height="24" fill="none"><rect x="5" y="2" width="18" height="24" rx="3" fill="#EFF6FF" stroke="#1D6CE0" stroke-width="1.8"/><path d="M14 8c2 2.4 3 4.2 3 6a3 3 0 0 1-6 0c0-1.8 1-3.6 3-6z" fill="#FF7A00"/><rect x="9" y="20" width="10" height="3" rx="1" fill="#1D6CE0"/></svg>',
      gas_dual: '<svg viewBox="0 0 28 28" width="24" height="24" fill="none"><rect x="4" y="2" width="20" height="24" rx="3" fill="#EFF6FF" stroke="#1D6CE0" stroke-width="1.8"/><path d="M10.5 8.5c1.5 1.8 2.2 3.2 2.2 4.5a2.2 2.2 0 0 1-4.4 0c0-1.3.7-2.7 2.2-4.5z" fill="#FF7A00"/><path d="M18 9.5c1.3 1.8 2 3 2 4.1a2 2 0 0 1-4 0c0-1.1.7-2.3 2-4.1z" fill="#0284C7"/><rect x="8" y="20" width="12" height="3" rx="1" fill="#1D6CE0"/></svg>',
      electric: '<svg viewBox="0 0 28 28" width="24" height="24" fill="none"><circle cx="14" cy="14" r="12" fill="#FEF9C3"/><path d="M15.5 4L7 15.5h6.5L12 24l9-11.5h-6.5L15.5 4z" fill="#EAB308" stroke="#CA8A04" stroke-width="1.2" stroke-linejoin="round"/></svg>',
      solid: '<svg viewBox="0 0 28 28" width="24" height="24" fill="none"><rect x="19" y="3" width="3.5" height="9" rx="1" fill="#64748B"/><path d="M3 13l11-7 11 7v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V13z" fill="#FEF3C7" stroke="#B45309" stroke-width="1.7"/><rect x="10" y="16" width="8" height="8" rx="1" fill="#EA580C"/></svg>',
      geo: '<svg viewBox="0 0 28 28" width="24" height="24" fill="none"><line x1="2" y1="8" x2="26" y2="8" stroke="#16A34A" stroke-width="2.2" stroke-linecap="round"/><rect x="10" y="8" width="8" height="17" rx="3" fill="#DCFCE7" stroke="#15803D" stroke-width="1.5"/><path d="M12.5 5v17a1.5 1.5 0 0 0 3 0V5" stroke="#0284C7" stroke-width="1.8" stroke-linecap="round"/></svg>',
      boiler_gvs: '<svg viewBox="0 0 28 28" width="24" height="24" fill="none"><rect x="7" y="3" width="14" height="22" rx="6" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.8"/><path d="M10 10h8l-8 4h8l-8 4h8" stroke="#EF4444" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      banya: '<svg viewBox="0 0 28 28" width="24" height="24" fill="none"><path d="M11 4c0 1.5 1.5 1.5 1.5 3M16 3c0 1.5 1.5 1.5 1.5 3" stroke="#94A3B8" stroke-width="1.6" stroke-linecap="round"/><path d="M4 14l10-6 10 6v10H4V14z" fill="#FFEDD5" stroke="#C2410C" stroke-width="1.7" stroke-linejoin="round"/><rect x="11" y="17" width="6" height="7" fill="#9A3412"/></svg>',
      pool: '<svg viewBox="0 0 28 28" width="24" height="24" fill="none"><rect x="3" y="7" width="22" height="15" rx="4" fill="#BAE6FD" stroke="#0284C7" stroke-width="1.8"/><path d="M6 13c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 4 0M6 17c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 4 0" stroke="#0369A1" stroke-width="1.6" stroke-linecap="round"/></svg>',
      vent: '<svg viewBox="0 0 28 28" width="24" height="24" fill="none"><circle cx="14" cy="14" r="10" fill="#F1F5F9" stroke="#475569" stroke-width="1.7"/><path d="M14 14c-1-4 2-6 4-4s0 5-4 4zm0 0c4-1 6 2 4 4s-5 0-4-4zm0 0c1 4-2 6-4 4s0-5 4-4zm0 0c-4 1-6-2-4-4s5 0 4 4z" fill="#3B82F6"/></svg>',
      snowmelt: '<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="#0284C7" stroke-width="1.7" stroke-linecap="round"><rect x="3" y="3" width="22" height="22" rx="5" fill="#F0F9FF"/><path d="M14 6v10M10 8.5l8 5M18 8.5l-8 5"/><path d="M7 20.5c2.5-1.5 4.5 1.5 7 0s4.5 1.5 7 0" stroke="#EA580C" stroke-width="1.8"/></svg>',
      radiator: '<svg viewBox="0 0 28 28" width="24" height="24" fill="none"><rect x="4" y="7" width="4" height="15" rx="1.5" fill="#FFF7ED" stroke="#EA580C" stroke-width="1.6"/><rect x="10" y="7" width="4" height="15" rx="1.5" fill="#FFF7ED" stroke="#EA580C" stroke-width="1.6"/><rect x="16" y="7" width="4" height="15" rx="1.5" fill="#FFF7ED" stroke="#EA580C" stroke-width="1.6"/><rect x="22" y="7" width="3" height="15" rx="1.5" fill="#FFF7ED" stroke="#EA580C" stroke-width="1.6"/><path d="M2 10h24M2 19h24" stroke="#9A3412" stroke-width="1.4" stroke-linecap="round"/></svg>'
    };
    return icons[type] || icons.gas;
  }
  
  function renderTab3(container, state, report, handlers) {
    var city = (report && report.city) || { name: 'Екатеринбург', t5: -32, tAvg: -6.0, tMid: 5 };
    var tOut = Number(state.boiler.outdoorTemp);
    if (isNaN(tOut)) tOut = city.t5;
    var targetIn = Number(state.boiler.targetIndoorTemp) || 23;
    var balance = window.WarmEngine.calcBoilerBalance(state, tOut);
    var dT = Math.max(0, targetIn - tOut);
    var g = balance.env.geometry;

    var vent = window.WarmEngine.calcVentilation(state, g, dT);
    var recShort = vent.recType === 'rotary' ? 'ПВУ 80%' : (vent.recType === 'plate' ? 'ПВУ 65%' : 'Естеств.');
    var ventActive = vent.flowM3h > 0 || vent.useInfiltration;

    var ventCardHtml =
      '<div class="equip-card consumer ' + (ventActive ? 'active' : '') + '" data-open-vent="1" style="cursor:pointer">' +
        '<div class="equip-top">' +
          getEquipSvg('vent') +
          '<div class="equip-meta">' +
            '<b>Вентиляция (' + recShort + ')</b>' +
            '<span class="equip-val">' + vent.flowM3h + ' м³/ч' + (vent.useInfiltration ? ' + инф.' : '') + '</span>' +
          '</div>' +
          '<span class="equip-kw">' + (vent.ventLossKw > 0 ? '-' + vent.ventLossKw : '0') + ' кВт</span>' +
        '</div>' +
        '<div style="font-size:10.5px;color:var(--primary);font-weight:700;text-align:right">⚙️ Настроить рекуперацию ▾</div>' +
      '</div>';

    var addedCards = state.boiler.addedCards || {};
    var radCardsHtml = ['annexLeft', 'annexRight'].map(function (aKey) {
      var radId = 'rad_' + aKey;
      var aSt = state[aKey];
      var isEligible = !!(state.cards && state.cards[aKey] && aSt && aSt.enabled && !aSt.heated);
      if (!isEligible || !addedCards[radId]) return '';

      var info = window.WarmEngine.getAnnexRadiatorInfo(state, aKey, targetIn, tOut);
      var aName = aSt.name || (aKey === 'annexLeft' ? 'Пристрой 1' : 'Пристрой 2');
      var tVal = info.targetTemp;
      var isAct = tVal > 0;

      return (
        '<div class="equip-card consumer ' + (isAct ? 'active' : '') + '" data-open-rad="' + aKey + '" style="cursor:pointer">' +
          '<button type="button" class="card-del-x" data-del-boiler="' + radId + '" title="Убрать">✕</button>' +
          '<div class="equip-top">' +
            getEquipSvg('radiator') +
            '<div class="equip-meta">' +
              '<b>Радиатор: ' + aName + '</b>' +
              '<span class="equip-val">' + (tVal <= 0 ? 'Выкл (0 °C)' : ('Цель +' + tVal + ' °C')) + '</span>' +
            '</div>' +
            '<span class="equip-kw">' + (info.kw > 0 ? '-' + info.kw : '0') + ' кВт</span>' +
          '</div>' +
          '<div style="font-size:10.5px;color:var(--primary);font-weight:700;text-align:right">🌡️ Задать температуру ▾</div>' +
        '</div>'
      );
    }).join('');

    // Радиатор на неотапливаемую лоджию / балкон
    var overType = (state.upper && state.upper.overType) || 'canopy';
    var overHeated = !!(state.upper && state.upper.overHeated);
    var isOvEligible = !!(state.cards && state.cards.upper && g.overhangArea > 0 && !overHeated && (overType === 'loggia' || overType === 'balcony'));
    if (isOvEligible && addedCards['rad_overhang']) {
      var ovInfo = window.WarmEngine.getOverhangRadiatorInfo(state, targetIn, tOut);
      var ovName = overType === 'balcony' ? 'Балкон' : 'Лоджия';
      var ovT = ovInfo.targetTemp;
      radCardsHtml +=
        '<div class="equip-card consumer ' + (ovT > 0 ? 'active' : '') + '" data-open-ovrad="1" style="cursor:pointer">' +
          '<button type="button" class="card-del-x" data-del-boiler="rad_overhang" title="Убрать">✕</button>' +
          '<div class="equip-top">' +
            getEquipSvg('radiator') +
            '<div class="equip-meta">' +
              '<b>Радиатор: ' + ovName + '</b>' +
              '<span class="equip-val">' + (ovT <= 0 ? 'Выкл (0 °C)' : ('Цель +' + ovT + ' °C')) + '</span>' +
            '</div>' +
            '<span class="equip-kw">' + (ovInfo.kw > 0 ? '-' + ovInfo.kw : '0') + ' кВт</span>' +
          '</div>' +
          '<div style="font-size:10.5px;color:var(--primary);font-weight:700;text-align:right">🌡️ Задать температуру ▾</div>' +
        '</div>';
    }

    var allCons = (window.DLC_BOILERS.consumers || []).concat(state.boiler.customConsumers || []);
    var visibleCons = allCons.filter(function (c) {
      if (c.id === 'vent_base') return false;
      return !!addedCards[c.id] || String(c.id).indexOf('cc_') === 0;
    });

    var consHtml = visibleCons.map(function (c) {
      var val = Number(state.boiler.consumerValues[c.id]);
      if (isNaN(val)) val = c.defaultValue || 0;
      var kw = typeof c.calcKw === 'function' ? c.calcKw(val, dT) : +(val * (c.kwPerUnit || 0)).toFixed(2);
      var isActive = val > 0;
      return (
        '<div class="equip-card consumer ' + (isActive ? 'active' : '') + '" data-cons-card="' + c.id + '">' +
          '<button type="button" class="card-del-x" data-del-boiler="' + c.id + '" title="Убрать">✕</button>' +
          '<div class="equip-top">' +
            getEquipSvg(c.iconType || 'boiler_gvs') +
            '<div class="equip-meta"><b>' + c.name + '</b><span class="equip-val" data-cons-val="' + c.id + '">' + (val === 0 ? 'Выкл' : (val + ' ' + c.unit)) + '</span></div>' +
            '<span class="equip-kw" data-cons-kw="' + c.id + '">' + (kw > 0 ? '-' + kw : '0') + ' кВт</span>' +
          '</div>' +
          '<input type="range" class="cons-slider" data-consumer-slider="' + c.id + '" min="' + c.min + '" max="' + c.max + '" step="' + c.step + '" value="' + val + '">' +
        '</div>'
      );
    }).join('');

    var allSrc = (window.DLC_BOILERS.sources || []).concat(state.boiler.customSources || []);
    var visibleSrc = allSrc.filter(function (s) {
      return !!addedCards[s.id] || String(s.id).indexOf('cs_') === 0;
    });
    var srcValues = state.boiler.sourceValues || {};

    var srcHtml = visibleSrc.map(function (s) {
      var isOn = !!state.boiler.activeSources[s.id];
      var isDual = !!s.isDual || s.iconType === 'gas_dual';
      var pMax = Number(s.powerKw) || 0;
      var valvePct = isDual ? Math.max(0, Math.min(100, Number(srcValues[s.id]) || 0)) : 0;
      var heatKw = isDual ? +(pMax * (1 - valvePct / 100)).toFixed(1) : pMax;
      var gvsKw = isDual ? +(pMax - heatKw).toFixed(1) : 0;
      var lMin = isDual ? +((gvsKw * 60) / (4.187 * 30)).toFixed(1) : 0;

      var dualBlock = '';
      if (isDual) {
        dualBlock =
          '<div class="dual-valve-wrap" style="display:flex;flex-direction:column;gap:4px;padding-top:4px;border-top:1px dashed #CBD5E1">' +
            '<div style="display:flex;justify-content:space-between;font-size:10px;font-weight:700">' +
              '<span style="color:#16A34A" data-dual-heat="' + s.id + '">🔥 Отопл: ' + heatKw + ' кВт</span>' +
              '<span style="color:#0284C7" data-dual-gvs="' + s.id + '">🚿 ГВС: ' + gvsKw + ' кВт (' + lMin + ' л/м)</span>' +
            '</div>' +
            '<input type="range" class="cons-slider" data-dual-slider="' + s.id + '" min="0" max="100" step="10" value="' + valvePct + '" ' + (!isOn ? 'disabled' : '') + '>' +
            '<div style="display:flex;justify-content:space-between;font-size:9px;color:var(--text-muted)"><span>100% Дом</span><span>Клапан 3-ход.</span><span>100% ГВС</span></div>' +
          '</div>';
      }

      return (
        '<div class="equip-card source ' + (isOn ? 'active' : '') + '">' +
          '<button type="button" class="card-del-x" data-del-boiler="' + s.id + '" title="Убрать">✕</button>' +
          '<div class="equip-top">' +
            getEquipSvg(s.iconType || 'gas') +
            '<div class="equip-meta"><b>' + s.name + '</b><span class="equip-kw pos" data-src-kw="' + s.id + '">+' + (isDual ? heatKw : pMax) + ' кВт</span></div>' +
            '<label class="toggle-switch"><input type="checkbox" data-toggle-source="' + s.id + '" ' + (isOn ? 'checked' : '') + '><span class="toggle-slider"></span></label>' +
          '</div>' +
          dualBlock +
        '</div>'
      );
    }).join('');

    container.innerHTML =
      '<div class="boiler-columns">' +
        '<div class="boiler-col consumers-col">' +
          '<div class="col-title">Потребители</div>' +
          ventCardHtml +
          radCardsHtml +
          consHtml +
          '<button type="button" class="add-equip-btn" data-action="add-consumer">+ Потребитель</button>' +
        '</div>' +
        '<div class="boiler-col sources-col">' +
          '<div class="col-title">Источники</div>' +
          srcHtml +
          '<button type="button" class="add-equip-btn source" data-action="add-source">+ Котёл</button>' +
        '</div>' +
      '</div>' +
      buildThermometersHtml(tOut, city, balance);

    bindBoilerEvents(container, state, handlers);
  }

  function buildThermometersHtml(tOut, city, balance) {
    var outNorm = Math.max(0, Math.min(1, (tOut - (-45)) / 65));
    var outAngle = -125 + outNorm * 250;
    var inTemp = balance.actualIndoorTemp;
    var inNorm = Math.max(0, Math.min(1, (inTemp - (-35)) / 70));
    var inAngle = -125 + inNorm * 250;

    var modMinNorm = Math.max(0, Math.min(1, (balance.modMinTemp - (-35)) / 70));
    var modMaxNorm = Math.max(0, Math.min(1, (balance.modMaxTemp - (-35)) / 70));
    var modArcPath = describeArc(75, 70, 56, -125 + modMinNorm * 250, -125 + modMaxNorm * 250);

    var statusText = 'Комфорт · ' + balance.loadPercent + '%';
    var statusColor = '#16A34A';
    if (balance.status === 'deficit') { statusText = 'Дефицит -' + balance.deficitKw + ' кВт'; statusColor = '#DC2626'; }
    else if (balance.status === 'no_source') { statusText = 'Нет активного котла'; statusColor = '#DC2626'; }
    else if (balance.status === 'cycling') { statusText = 'Тактование (' + balance.loadPercent + '%)'; statusColor = '#D97706'; }

    var outPolar = polarToCartesian(75, 70, 56, outAngle);
    var inPolar = polarToCartesian(75, 70, 56, inAngle);

    return (
      '<div class="thermo-grid">' +
        '<div class="card thermo-card">' +
          '<div class="thermo-head"><span>🌡️ На улице</span></div>' +
          '<div class="dial-wrap" id="outdoor-dial">' +
            '<svg viewBox="0 0 150 124" class="dial-svg">' +
              '<defs><linearGradient id="outGrad" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#2563EB"/><stop offset="65%" stop-color="#38BDF8"/><stop offset="100%" stop-color="#F59E0B"/></linearGradient></defs>' +
              '<path d="' + describeArc(75, 70, 56, -125, 125) + '" fill="none" stroke="#E2E8F0" stroke-width="11" stroke-linecap="round"/>' +
              '<path id="out-arc" d="' + describeArc(75, 70, 56, -125, outAngle) + '" fill="none" stroke="url(#outGrad)" stroke-width="11" stroke-linecap="round"/>' +
              '<circle id="out-knob" cx="' + outPolar.x.toFixed(1) + '" cy="' + outPolar.y.toFixed(1) + '" r="8.5" fill="#FFFFFF" stroke="#1D6CE0" stroke-width="3.5"/>' +
              '<text id="out-val-txt" x="75" y="75" text-anchor="middle" font-size="25" font-weight="800" fill="#182230">' + fmtTemp(tOut) + '</text>' +
              '<text x="75" y="93" text-anchor="middle" font-size="9.5" fill="#5E6E82">потяните шкалу</text>' +
            '</svg>' +
          '</div>' +
          '<div class="preset-btns">' +
            '<button type="button" class="preset-chip ' + (tOut === city.tMid ? 'active' : '') + '" data-preset-temp="' + city.tMid + '"><b>' + (city.tMid > 0 ? '+' + city.tMid : city.tMid) + '°</b><small>Межсез.</small></button>' +
            '<button type="button" class="preset-chip ' + (tOut === city.tAvg ? 'active' : '') + '" data-preset-temp="' + city.tAvg + '"><b>' + city.tAvg + '°</b><small>Зима</small></button>' +
            '<button type="button" class="preset-chip ' + (tOut === city.t5 ? 'active' : '') + '" data-preset-temp="' + city.t5 + '"><b>' + city.t5 + '°</b><small>Мороз</small></button>' +
          '</div>' +
          '<button type="button" class="city-select-btn" data-action="select-city"><span>📍 ' + city.name + '</span><span>▾</span></button>' +
        '</div>' +
        '<div class="card thermo-card">' +
          '<div class="thermo-head"><span>🏠 В доме</span><button type="button" class="mini-target-btn" data-action="set-target-temp">Цель +' + balance.targetIndoorTemp + '°</button></div>' +
          '<div class="dial-wrap">' +
            '<svg viewBox="0 0 150 124" class="dial-svg">' +
              '<path d="' + describeArc(75, 70, 56, -125, 125) + '" fill="none" stroke="#E2E8F0" stroke-width="11" stroke-linecap="round"/>' +
              (balance.maxSourceKw > 0 ? '<path d="' + modArcPath + '" fill="none" stroke="#22C55E" stroke-opacity="0.38" stroke-width="13" stroke-linecap="round"/>' : '') +
              '<circle cx="' + inPolar.x.toFixed(1) + '" cy="' + inPolar.y.toFixed(1) + '" r="7.5" fill="' + statusColor + '" stroke="#FFFFFF" stroke-width="2.5"/>' +
              '<text x="75" y="75" text-anchor="middle" font-size="25" font-weight="800" fill="' + statusColor + '">' + fmtTemp(inTemp) + '</text>' +
              '<text x="75" y="93" text-anchor="middle" font-size="9.5" font-weight="700" fill="' + statusColor + '">' + statusText + '</text>' +
            '</svg>' +
          '</div>' +
          '<div class="mod-info-box"><small>Модуляция: ' + fmtTemp(balance.modMinTemp) + '…' + fmtTemp(balance.modMaxTemp) + '</small><b>Теплопотери: ' + balance.totalDemandKw + ' кВт</b><small style="color:#16A34A;font-weight:700">Мощность котлов: ' + balance.maxSourceKw + ' кВт</small></div>' +
        '</div>' +
      '</div>'
    );
  }

  function polarToCartesian(cx, cy, r, deg) {
    var rad = (deg - 90) * Math.PI / 180.0;
    return { x: cx + (r * Math.cos(rad)), y: cy + (r * Math.sin(rad)) };
  }

  function describeArc(cx, cy, r, startAngle, endAngle) {
    if (Math.abs(endAngle - startAngle) < 0.5) endAngle = startAngle + 0.5;
    var start = polarToCartesian(cx, cy, r, endAngle);
    var end = polarToCartesian(cx, cy, r, startAngle);
    var largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
    return ['M', start.x.toFixed(1), start.y.toFixed(1), 'A', r, r, 0, largeArcFlag, 0, end.x.toFixed(1), end.y.toFixed(1)].join(' ');
  }
  
  function bindBoilerEvents(container, state, handlers) {
    if (!handlers) return;
    
	var ovRadCard = container.querySelector('[data-open-ovrad]');
    if (ovRadCard && handlers.onOpenOverhangRadiator) {
      ovRadCard.addEventListener('click', function (e) {
        if (e.target.closest('.card-del-x')) return;
        handlers.onOpenOverhangRadiator();
      });
    }

    var ventCard = container.querySelector('[data-open-vent]');
    if (ventCard && handlers.onOpenVentilation) {
      ventCard.addEventListener('click', handlers.onOpenVentilation);
    }

    container.querySelectorAll('[data-open-rad]').forEach(function (card) {
      card.addEventListener('click', function (e) {
        if (e.target.closest('.card-del-x')) return;
        var aKey = card.getAttribute('data-open-rad');
        if (aKey && handlers.onOpenAnnexRadiator) handlers.onOpenAnnexRadiator(aKey);
      });
    });

    var addConsBtn = container.querySelector('[data-action="add-consumer"]');
    if (addConsBtn && handlers.onAddItem) addConsBtn.addEventListener('click', function () { handlers.onAddItem('cons'); });

    var addSrcBtn = container.querySelector('[data-action="add-source"]');
    if (addSrcBtn && handlers.onAddItem) addSrcBtn.addEventListener('click', function () { handlers.onAddItem('src'); });

    container.querySelectorAll('[data-toggle-source]').forEach(function (el) {
      el.addEventListener('change', function () {
        if (handlers.onToggleSource) handlers.onToggleSource(el.getAttribute('data-toggle-source'), el.checked);
      });
    });

    container.querySelectorAll('.equip-card.source').forEach(function (card) {
      card.addEventListener('click', function (e) {
        if (e.target.closest('.card-del-x') || e.target.closest('.toggle-switch') || e.target.closest('.dual-valve-wrap')) return;
        var chk = card.querySelector('[data-toggle-source]');
        if (chk && handlers.onToggleSource) {
          handlers.onToggleSource(chk.getAttribute('data-toggle-source'), !chk.checked);
        }
      });
    });

    container.querySelectorAll('[data-dual-slider]').forEach(function (sl) {
      var id = sl.getAttribute('data-dual-slider');
      var allSrc = (window.DLC_BOILERS.sources || []).concat(state.boiler.customSources || []);
      var item = allSrc.find(function (x) { return x.id === id; }) || { powerKw: 24 };

      sl.addEventListener('input', function () {
        var pct = Number(sl.value) || 0;
        if (!state.boiler.sourceValues) state.boiler.sourceValues = {};
        state.boiler.sourceValues[id] = pct;

        var pMax = Number(item.powerKw) || 0;
        var heatKw = +(pMax * (1 - pct / 100)).toFixed(1);
        var gvsKw = +(pMax - heatKw).toFixed(1);
        var lMin = +((gvsKw * 60) / (4.187 * 30)).toFixed(1);

        var hEl = container.querySelector('[data-dual-heat="' + id + '"]');
        var gEl = container.querySelector('[data-dual-gvs="' + id + '"]');
        var topKwEl = container.querySelector('[data-src-kw="' + id + '"]');
        if (hEl) hEl.textContent = '🔥 Отопл: ' + heatKw + ' кВт';
        if (gEl) gEl.textContent = '🚿 ГВС: ' + gvsKw + ' кВт (' + lMin + ' л/м)';
        if (topKwEl) topKwEl.textContent = '+' + heatKw + ' кВт';

        var tOutNow = Number(state.boiler.outdoorTemp) || -20;
        var bal = window.WarmEngine.calcBoilerBalance(state, tOutNow);
        var modSmalls = container.querySelectorAll('.mod-info-box small');
        if (modSmalls.length > 1) {
          modSmalls.textContent = 'Мощность котлов: ' + bal.maxSourceKw + ' кВт';
        }
      });

      sl.addEventListener('change', function () {
        if (handlers.onSourceValveSlide) handlers.onSourceValveSlide(id, Number(sl.value) || 0);
      });
    });

    container.querySelectorAll('[data-del-boiler]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (handlers.onDeleteCard) handlers.onDeleteCard(btn.getAttribute('data-del-boiler'));
      });
    });

    container.querySelectorAll('[data-consumer-slider]').forEach(function (sl) {
      var id = sl.getAttribute('data-consumer-slider');
      var allCons = (window.DLC_BOILERS.consumers || []).concat(state.boiler.customConsumers || []);
      var item = allCons.find(function (x) { return x.id === id; }) || { unit: '', kwPerUnit: 0 };

      sl.addEventListener('input', function () {
        var v = Number(sl.value);
        state.boiler.consumerValues[id] = v;
        var tOutNow = Number(state.boiler.outdoorTemp) || -20;
        var dTNow = Math.max(0, (Number(state.boiler.targetIndoorTemp) || 23) - tOutNow);
        var kwNow = typeof item.calcKw === 'function' ? item.calcKw(v, dTNow) : +(v * (item.kwPerUnit || 0)).toFixed(2);

        var valEl = container.querySelector('[data-cons-val="' + id + '"]');
        var kwEl = container.querySelector('[data-cons-kw="' + id + '"]');
        var cardEl = container.querySelector('[data-cons-card="' + id + '"]');
        if (valEl) valEl.textContent = v === 0 ? 'Выкл' : (v + ' ' + item.unit);
        if (kwEl) kwEl.textContent = (kwNow > 0 ? '-' + kwNow : '0') + ' кВт';
        if (cardEl) cardEl.classList.toggle('active', v > 0);

        var bal = window.WarmEngine.calcBoilerBalance(state, tOutNow);
        var modBox = container.querySelector('.mod-info-box b');
        if (modBox) modBox.textContent = 'Теплопотери: ' + bal.totalDemandKw + ' кВт';
      });

      sl.addEventListener('change', function () {
        if (handlers.onConsumerSlide) handlers.onConsumerSlide(id, Number(sl.value));
      });
    });

    container.querySelectorAll('[data-preset-temp]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (handlers.onOutdoorTempChange) handlers.onOutdoorTempChange(Number(btn.getAttribute('data-preset-temp')));
      });
    });

    var cityBtn = container.querySelector('[data-action="select-city"]');
    if (cityBtn && handlers.onSelectCity) cityBtn.addEventListener('click', handlers.onSelectCity);

    var targetBtn = container.querySelector('[data-action="set-target-temp"]');
    if (targetBtn && handlers.onSetTargetTemp) targetBtn.addEventListener('click', handlers.onSetTargetTemp);

    var dial = container.querySelector('#outdoor-dial');
    if (dial && handlers.onOutdoorTempChange) {
      var dragging = false;
      var curTemp = Number(state.boiler.outdoorTemp) || -20;
      var arcEl = dial.querySelector('#out-arc');
      var knobEl = dial.querySelector('#out-knob');
      var txtEl = dial.querySelector('#out-val-txt');

      var previewTemp = function (clientX, clientY) {
        var rect = dial.getBoundingClientRect();
        var angle = Math.atan2(clientY - (rect.top + rect.height * 0.56), clientX - (rect.left + rect.width / 2)) * (180 / Math.PI) + 90;
        if (angle > 180) angle -= 360;
        angle = Math.max(-125, Math.min(125, angle));
        curTemp = Math.round(-45 + ((angle + 125) / 250) * 65);
        var norm = (curTemp - (-45)) / 65;
        var snapAngle = -125 + norm * 250;
        var pt = polarToCartesian(75, 70, 56, snapAngle);
        if (arcEl) arcEl.setAttribute('d', describeArc(75, 70, 56, -125, snapAngle));
        if (knobEl) { knobEl.setAttribute('cx', pt.x.toFixed(1)); knobEl.setAttribute('cy', pt.y.toFixed(1)); }
        if (txtEl) txtEl.textContent = fmtTemp(curTemp);
      };

      dial.addEventListener('pointerdown', function (e) {
        dragging = true;
        dial.setPointerCapture(e.pointerId);
        previewTemp(e.clientX, e.clientY);
      });
      dial.addEventListener('pointermove', function (e) {
        if (dragging) previewTemp(e.clientX, e.clientY);
      });
      var finishDrag = function () {
        if (!dragging) return;
        dragging = false;
        handlers.onOutdoorTempChange(curTemp);
      };
      dial.addEventListener('pointerup', finishDrag);
      dial.addEventListener('pointercancel', finishDrag);
    }
  }

  return { renderTab3: renderTab3, getEquipSvg: getEquipSvg };
})();
