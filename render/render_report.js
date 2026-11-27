window.RenderReport = (function () {
  'use strict';

  var DEFAULT_TARIFFS = { gas: 7.50, elec: 5.50, pellets: 14500, wood: 2600 };

  function getTariffs(state) {
    var t = (state && state.tariffs) || {};
    return {
      gas: typeof t.gas === 'number' ? t.gas : DEFAULT_TARIFFS.gas,
      elec: typeof t.elec === 'number' ? t.elec : DEFAULT_TARIFFS.elec,
      pellets: typeof t.pellets === 'number' ? t.pellets : DEFAULT_TARIFFS.pellets,
      wood: typeof t.wood === 'number' ? t.wood : DEFAULT_TARIFFS.wood
    };
  }

  function formatPie(layers, fallbackId, customMats) {
    if (Array.isArray(layers)) {
      var names = layers.map(function (id) {
        var m = id ? window.WarmEngine.getMaterialById(id, customMats) : null;
        return m ? m.name : '';
      }).filter(Boolean);
      if (names.length) return names.join(' + ');
    }
    if (fallbackId) {
      var single = window.WarmEngine.getMaterialById(fallbackId, customMats);
      if (single) return single.name;
    }
    return 'Базовая конструкция';
  }

  function buildConstructionsList(state, geom, r) {
    var customMats = state.customMaterials || [];
    var rows = [
      {
        name: 'Стены 1-го этажа (' + geom.formName + ', k=' + (geom.cornerMult || 1.0) + ')',
        pie: formatPie(state.pie.wall1, null, customMats),
        area: geom.netWall1 + ' м²',
        rVal: r.wall1
      }
    ];
    if (geom.upperType === 'floor2') {
      rows.push({
        name: 'Стены 2-го этажа (' + (geom.upperFormName || geom.formName) + ', k=' + (geom.upperCornerMult || 1.0) + ')',
        pie: formatPie(state.pie.upperWall, null, customMats),
        area: geom.upperWallArea + ' м²',
        rVal: r.upperWall
      });
    }
    rows.push({
      name: 'Крыша / Кровля (' + (state.roof && state.roof.type === 'flat' ? 'плоская' : 'скатная') + ')',
      pie: formatPie(state.pie.roof, state.pie.roofId, customMats),
      area: geom.roofArea + ' м²',
      rVal: r.roof
    });

    var gz = geom.groundZones || { z1: 0, z2: 0, z3: 0, z4: 0 };
    var zoneParts = [];
    if (gz.z1 > 0) zoneParts.push('I: ' + gz.z1 + ' м²');
    if (gz.z2 > 0) zoneParts.push('II: ' + gz.z2 + ' м²');
    if (gz.z3 > 0) zoneParts.push('III: ' + gz.z3 + ' м²');
    if (gz.z4 > 0) zoneParts.push('IV: ' + gz.z4 + ' м²');
    var zonesNote = zoneParts.length ? (' · Зоны грунта СП 50: ' + zoneParts.join(', ')) : '';

    rows.push({
      name: 'Пол 1-го этажа',
      pie: formatPie(state.pie.floor, state.pie.floorId, customMats) + zonesNote,
      area: geom.floorArea + ' м²',
      rVal: r.floor
    });

    if (geom.overhangArea > 0) {
      var overType = (state.upper && state.upper.overType) || 'canopy';
      var overHeated = overType === 'canopy' ? true : !!(state.upper && state.upper.overHeated);
      var overNames = { balcony: 'Балкон', loggia: 'Лоджия', canopy: 'Навес / Консоль' };
      var overLabel = (overNames[overType] || 'Консоль') + ' (' + (overHeated ? 'отапл.' : 'буфер') + ')';
      var overPie = formatPie(state.pie.overhang, state.pie.floorId, customMats);
      var overRShow = r.overhang || r.floor;

      if (overType === 'balcony') {
        overPie += ' · Остекление: ' + formatPie(null, (state.upper && state.upper.overWindowId) || state.pie.windowId, customMats);
        overRShow = (r.overhang || r.floor) + ' / ' + (r.overWin || r.window);
      } else if (overType === 'loggia') {
        overRShow = (r.overhang || r.floor) + ' / ' + (r.loggia || r.upperWall);
      }

      rows.push({
        name: overLabel,
        pie: overPie,
        area: geom.overhangArea + ' м²',
        rVal: overRShow
      });
    }

    var socOutArea = (geom.socleJoint && geom.socleJoint.socleOutArea) || 0;
    var hasSocOut1 = (geom.annexLeft && geom.annexLeft.enabled) || socOutArea > 0;
    var hasSocOut2 = (geom.annexRight && geom.annexRight.enabled) || (!geom.annexLeft.enabled && socOutArea > 0);

    if (hasSocOut1) {
      var out1Area = (geom.annexLeft && geom.annexLeft.enabled) ? geom.annexLeft.area : socOutArea;
      var out1Note = (geom.annexLeft && geom.annexLeft.enabled)
        ? ('основание: ' + geom.annexLeft.name)
        : 'выступ подвала';
      rows.push({
        name: 'Отмостка / Терраса 1 (' + out1Note + ')',
        pie: formatPie(state.pie.socleOut, state.pie.floorId, customMats),
        area: out1Area + ' м²',
        rVal: r.socleOut || r.floor
      });
    }

    if (hasSocOut2) {
      var out2Area = (geom.annexRight && geom.annexRight.enabled) ? geom.annexRight.area : socOutArea;
      var out2Note = (geom.annexRight && geom.annexRight.enabled)
        ? ('основание: ' + geom.annexRight.name)
        : 'выступ подвала';
      rows.push({
        name: 'Отмостка / Терраса 2 (' + out2Note + ')',
        pie: formatPie(state.pie.socleOut2 || state.pie.socleOut, state.pie.floorId, customMats),
        area: out2Area + ' м²',
        rVal: r.socleOut2 || r.socleOut || r.floor
      });
    }

    if (geom.hasSocle) {
      rows.push({
        name: 'Подвал / Цоколь (' + (geom.socleHeated ? 'отапл.' : 'холод.') + ')',
        pie: formatPie(state.pie.socle, null, customMats),
        area: geom.socleArea + ' м²',
        rVal: r.socle
      });
    }
    if (geom.annexLeft && geom.annexLeft.enabled) {
      var pieL = geom.annexLeft.useWindowR
        ? formatPie(null, (state.annexLeft && state.annexLeft.windowId) || state.pie.windowId, customMats)
        : formatPie(state.pie.annexLeft, null, customMats);
      rows.push({
        name: geom.annexLeft.name + ' (' + (geom.annexLeft.heated ? 'отапл.' : 'буфер') + ', k=' + geom.annexLeft.mult + ')',
        pie: pieL,
        area: geom.annexLeft.area + ' м²',
        rVal: r.annexLeft
      });
    }
    if (geom.annexRight && geom.annexRight.enabled) {
      var pieR = geom.annexRight.useWindowR
        ? formatPie(null, (state.annexRight && state.annexRight.windowId) || state.pie.windowId, customMats)
        : formatPie(state.pie.annexRight, null, customMats);
      rows.push({
        name: geom.annexRight.name + ' (' + (geom.annexRight.heated ? 'отапл.' : 'буфер') + ', k=' + geom.annexRight.mult + ')',
        pie: pieR,
        area: geom.annexRight.area + ' м²',
        rVal: r.annexRight
      });
    }
    if (geom.windowsArea > 0) {
      rows.push({
        name: 'Остекление',
        pie: formatPie(null, state.pie.windowId, customMats),
        area: geom.windowsArea + ' м²',
        rVal: r.window
      });
    }
    if (geom.doorsCount > 0) {
      rows.push({
        name: 'Двери наружные (' + geom.doorsCount + ' шт)',
        pie: formatPie(null, state.pie.doorId, customMats),
        area: geom.doorsArea + ' м²',
        rVal: r.door
      });
    }
    return rows;
  }

  function buildEmittersReport(state, report) {
    var tOut = report.city.t5;
    var bal = window.WarmEngine.calcEmittersBalance(state, tOut);
    var geom = report.modes.cold.data.env.geometry;
    var cards = state.cards || {};
    var dlc = window.DLC_EMITTERS || { ITEMS: [] };
    var emZones = (state.emitters && state.emitters.zones) || {};
    var sched = bal.schedule;

    var candidates = [
      { key: 'core', title: '1-й этаж', active: true },
      { key: 'upper', title: state.upper.type === 'mansard' ? 'Мансарда' : '2-й этаж', active: !!cards.upper },
      { key: 'socle', title: 'Подвал (отапл.)', active: !!(cards.socle && geom.socleHeated) },
      { key: 'annexLeft', title: (geom.annexLeft.name || state.annexLeft.name || 'Пристрой 1'), active: !!(cards.annexLeft && geom.annexLeft.enabled && geom.annexLeft.heated) },
      { key: 'annexRight', title: (geom.annexRight.name || state.annexRight.name || 'Пристрой 2'), active: !!(cards.annexRight && geom.annexRight.enabled && geom.annexRight.heated) }
    ];

    var rows = [];
    for (var i = 0; i < candidates.length; i++) {
      var z = candidates[i];
      if (!z.active) continue;
      var slots = emZones[z.key] || [];
      var descParts = [];

      for (var j = 0; j < slots.length; j++) {
        var sl = slots[j];
        if (!sl || !sl.itemId || !(sl.qty > 0)) continue;
        var item = dlc.ITEMS.find(function (x) { return x.id === sl.itemId; });
        if (!item) continue;
        var mult = item.type === 'floor' ? sched.floorMult : (item.id === 'conv_ceil_ir' ? 1.0 : sched.radMult);
        var kw = +((item.baseW * sl.qty * mult) / 1000).toFixed(2);
        descParts.push(item.name + ' — ' + sl.qty + ' ' + item.unit + ' (+' + kw + ' кВт)');
      }

      rows.push({
        zoneTitle: z.title,
        desc: descParts.length ? descParts.join('; ') : 'Приборы не выбраны',
        demandKw: bal.demands[z.key] || 0,
        coveredKw: bal.byZone[z.key] || 0
      });
    }

    return {
      schedule: sched,
      rows: rows,
      totalDemandKw: bal.totalDemandKw,
      totalCoveredKw: bal.totalCoveredKw
    };
  }
 
  function calcSeasonalMetrics(state, report) {
    var city = report.city;
    var tariffs = getTariffs(state);
    var tIn = report.targetIn || 23;
    var tAvg = typeof city.tAvg === 'number' ? city.tAvg : -5;
    var autoDays = Math.max(120, Math.min(280, Math.round(176 - tAvg * 4.5)));
    var days = city.days || autoDays;
    var avgData = report.modes.avg.data;
    var coldData = report.modes.cold.data;
    var geom = coldData.env.geometry;

    var gsop = Math.max(1500, Math.round((tIn - tAvg) * days));
    var seasonKwh = Math.round(avgData.totalDemandKw * 24 * days * 0.72);
    var specificWm2 = geom.totalHeatedArea > 0
      ? Math.round((coldData.env.envelopeW / geom.totalHeatedArea))
      : 0;

    var gasM3 = Math.round(seasonKwh / (9.3 * 0.92));
    var pelletsKg = Math.round(seasonKwh / (4.8 * 0.85));
    var woodM3 = +(seasonKwh / (1900 * 0.75)).toFixed(1);

    return {
      gsop: gsop,
      days: days,
      seasonKwh: seasonKwh,
      specificWm2: specificWm2,
      tariffs: tariffs,
      fuels: [
        { name: 'Природный газ (КПД 92%)', qty: gasM3.toLocaleString('ru-RU') + ' м³', cost: Math.round(gasM3 * tariffs.gas) },
        { name: 'Электрокотёл (КПД 99%)', qty: seasonKwh.toLocaleString('ru-RU') + ' кВт·ч', cost: Math.round(seasonKwh * tariffs.elec) },
        { name: 'Пеллеты (КПД 85%)', qty: (pelletsKg / 1000).toFixed(2) + ' т', cost: Math.round((pelletsKg / 1000) * tariffs.pellets) },
        { name: 'Дрова берёзовые (КПД 75%)', qty: woodM3 + ' м³', cost: Math.round(woodM3 * tariffs.wood) }
      ]
    };
  }

  function openQrFullscreen() {
    var qrSrc = new URL('qr.png', window.location.href).href;
    var appUrl = 'https://denisseemann.github.io/Warm_2beta/';
    var existing = document.getElementById('qr-fullscreen-overlay');
    if (existing) existing.remove();

    var overlay = document.createElement('div');
    overlay.id = 'qr-fullscreen-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,0.92);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center;color:#FFFFFF;cursor:pointer';
    overlay.innerHTML =
      '<div style="background:#FFFFFF;padding:18px;border-radius:24px;box-shadow:0 20px 50px rgba(0,0,0,0.45);max-width:86vw;max-height:70vh;display:flex;align-items:center;justify-content:center">' +
        '<img src="' + qrSrc + '" alt="QR-код калькулятора" style="width:min(74vw,360px);height:min(74vw,360px);object-fit:contain;display:block">' +
      '</div>' +
      '<div style="margin-top:16px;font-size:17px;font-weight:800">ПО «ТеплоХод» · WarmMove</div>' +
      '<div style="margin-top:4px;font-size:12.5px;color:#CBD5E1">Наведите камеру телефона или перейдите по ссылке:</div>' +
      '<a href="' + appUrl + '" target="_blank" rel="noopener" id="qr-direct-link" style="margin-top:8px;padding:7px 14px;border-radius:10px;background:rgba(29,108,224,0.28);border:1px solid #60A5FA;color:#93C5FD;font-size:12.5px;font-weight:700;text-decoration:none;word-break:break-all">' + appUrl + '</a>' +
      '<button type="button" style="margin-top:16px;padding:10px 24px;border-radius:12px;border:1px solid rgba(255,255,255,0.3);background:rgba(255,255,255,0.12);color:#FFFFFF;font-size:13px;font-weight:700;cursor:pointer">✕ Закрыть</button>';

    var linkEl = overlay.querySelector('#qr-direct-link');
    if (linkEl) {
      linkEl.addEventListener('click', function (e) {
        e.stopPropagation();
      });
    }

    overlay.addEventListener('click', function () {
      overlay.remove();
    });
    document.body.appendChild(overlay);
  }

  function renderTab4(container, state, report, handlers) {
    var mMid = report.modes.mid;
    var mAvg = report.modes.avg;
    var mCold = report.modes.cold;
    var coldData = mCold.data;
    var geom = coldData.env.geometry;
    var r = coldData.env.rValues;
    var season = calcSeasonalMetrics(state, report);
    var curSym = state.currency || '₽';
    var constRows = buildConstructionsList(state, geom, r);
    var emRep = buildEmittersReport(state, report);
    var qrSrc = new URL('qr.png', window.location.href).href;

    var constTableHtml = constRows.map(function (row) {
      return '<tr><td><b>' + row.name + '</b><br><small style="color:var(--text-muted)">' + row.pie + '</small></td>' +
        '<td class="num">' + row.area + '</td><td class="num"><b>' + row.rVal + '</b></td></tr>';
    }).join('');

    var emTableHtml = emRep.rows.map(function (er) {
      var okColor = er.coveredKw >= er.demandKw * 0.95 ? '#16A34A' : '#1D6CE0';
      return '<tr><td><b>' + er.zoneTitle + '</b><br><small style="color:var(--text-muted)">' + er.desc + '</small></td>' +
        '<td class="num">' + er.demandKw + ' кВт</td>' +
        '<td class="num"><b style="color:' + okColor + '">' + er.coveredKw + ' кВт</b></td></tr>';
    }).join('');

    container.innerHTML =
      '<div class="card report-hero-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">' +
          '<div style="min-width:0;flex:1">' +
            '<div style="font-size:11px;font-weight:700;color:var(--primary);text-transform:uppercase;letter-spacing:.4px">Сводный инженерный расчёт</div>' +
            '<h3 style="font-size:16px;font-weight:800;margin-top:2px">' + (state.projectName || 'Новый дом') + '</h3>' +
            '<div style="font-size:12px;color:var(--text-muted);margin-top:2px">📍 ' + report.city.name + ' (t₅=' + report.city.t5 + '° · ГСОП ' + season.gsop + ') · S<sub>отапл</sub> = ' + geom.totalHeatedArea + ' м²</div>' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:6px;flex-shrink:0">' +
            '<button type="button" class="btn btn-outline btn-sm" id="btn-rep-qr" title="Развернуть QR-код и ссылку" style="padding:4px 6px;display:inline-flex;align-items:center;justify-content:center">' +
              '<img src="' + qrSrc + '" alt="QR" style="width:20px;height:20px;display:block;border-radius:3px">' +
            '</button>' +
            '<button type="button" class="btn btn-outline btn-sm" id="btn-rep-save" title="Сохранить / Открыть объект" style="padding:5px 9px;font-size:15px">💾</button>' +
            '<button type="button" class="btn btn-primary btn-sm" id="btn-rep-pdf">🖨️ PDF</button>' +
          '</div>' +
        '</div>' +

        '<div class="report-kpi-grid">' +
          '<div class="report-kpi-box"><small>Рекомендуемый котёл</small><strong>' + mCold.recKw + ' кВт</strong><span>запас +15% (СП 402)</span></div>' +
          '<div class="report-kpi-box"><small>Потери оболочки</small><strong>' + coldData.env.envelopeKw + ' кВт</strong><span>' + season.specificWm2 + ' Вт/м² (t₅=' + report.city.t5 + '°)</span></div>' +
          '<div class="report-kpi-box"><small>Мощность приборов</small><strong>' + emRep.totalCoveredKw + ' кВт</strong><span>из ' + emRep.totalDemandKw + ' кВт (' + emRep.schedule.name + ')</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="card" style="padding:12px">' +
        '<div class="summary-calc-title">1. Тепловой баланс по 3 климатическим режимам</div>' +
        '<table class="report-table">' +
          '<thead><tr><th>Режим</th><th class="num">t<sub>нар</sub></th><th class="num">Оболочка</th><th class="num">Потребители</th><th class="num">Итого</th></tr></thead>' +
          '<tbody>' +
            buildModeRow(mMid) +
            buildModeRow(mAvg) +
            buildModeRow(mCold, true) +
          '</tbody>' +
        '</table>' +
      '</div>' +

      '<div class="card" style="padding:12px">' +
        '<div class="summary-calc-title">2. Ограждающие конструкции и состав пирогов (СП 50.13330)</div>' +
        '<table class="report-table">' +
          '<thead><tr><th>Конструкция и материалы</th><th class="num">Площадь</th><th class="num">R, м²°С/Вт</th></tr></thead>' +
          '<tbody>' + constTableHtml + '</tbody>' +
        '</table>' +
      '</div>' +
      '<div class="card" style="padding:12px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
          '<div class="summary-calc-title" style="margin-bottom:0">3. Отопительные приборы по зонам</div>' +
          '<span style="font-size:11px;font-weight:700;color:var(--primary)">График ' + emRep.schedule.name + '</span>' +
        '</div>' +
        '<table class="report-table">' +
          '<thead><tr><th>Зона и приборы</th><th class="num">Потери</th><th class="num">Приборы</th></tr></thead>' +
          '<tbody>' +
            emTableHtml +
            '<tr style="font-weight:700;background:#F8FAFC"><td>Итого по дому</td><td class="num">' + emRep.totalDemandKw + ' кВт</td><td class="num"><b>' + emRep.totalCoveredKw + ' кВт</b></td></tr>' +
          '</tbody>' +
        '</table>' +
      '</div>' +

      '<div class="card" style="padding:12px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
          '<div class="summary-calc-title" style="margin-bottom:0">4. Оценка затрат на отопительный сезон</div>' +
          '<button type="button" class="btn btn-outline btn-sm" id="btn-rep-tariffs">✏️ Тарифы (' + curSym + ')</button>' +
        '</div>' +
        '<table class="report-table">' +
          '<thead><tr><th>Вид топлива</th><th class="num">Расход</th><th class="num">За сезон</th></tr></thead>' +
          '<tbody>' +
            season.fuels.map(function (f) {
              return '<tr><td>' + f.name + '</td><td class="num">' + f.qty + '</td><td class="num"><b>' + f.cost.toLocaleString('ru-RU') + ' ' + curSym + '</b></td></tr>';
            }).join('') +
          '</tbody>' +
        '</table>' +
      '</div>';

    container.querySelector('#btn-rep-qr').onclick = function () {
      openQrFullscreen();
    };
    container.querySelector('#btn-rep-save').onclick = function () {
      if (handlers && handlers.onSaveProject) handlers.onSaveProject();
    };
    container.querySelector('#btn-rep-tariffs').onclick = function () {
      if (handlers && handlers.onEditTariffs) handlers.onEditTariffs(curSym, season.tariffs);
    };
    container.querySelector('#btn-rep-pdf').onclick = function () {
      printOfficialPdf(state, report, season, constRows, emRep, curSym);
    };
  }

  function buildModeRow(m, isBold) {
    var d = m.data;
    var w = isBold ? 'font-weight:700;background:#F8FAFC' : '';
    var auxKw = +(d.ventLossKw + d.consumersTotalKw).toFixed(2);
    return '<tr style="' + w + '">' +
      '<td>' + m.label + '</td>' +
      '<td class="num">' + m.temp + '°</td>' +
      '<td class="num">' + d.env.envelopeKw + ' кВт</td>' +
      '<td class="num">' + auxKw + ' кВт</td>' +
      '<td class="num"><b>' + d.totalDemandKw + ' кВт</b></td>' +
    '</tr>';
  }

  function printOfficialPdf(state, report, season, constRows, emRep, curSym) {
    var mMid = report.modes.mid;
    var mAvg = report.modes.avg;
    var mCold = report.modes.cold;
    var coldData = mCold.data;
    var geom = coldData.env.geometry;
    var dateStr = new Date().toLocaleDateString('ru-RU');
    var dTCold = Math.max(0, report.targetIn - report.city.t5);
    var ventCold = window.WarmEngine.calcVentilation(state, geom, dTCold);
    var recLabel = ventCold.recType === 'rotary' ? 'роторный (КПД 80%)' : (ventCold.recType === 'plate' ? 'пластинчатый (КПД 65%)' : 'естественная (КПД 0%)');
    var qrSrc = new URL('qr.png', window.location.href).href;

    var constHtml = constRows.map(function (row) {
      return '<tr><td><b>' + row.name + '</b><br><span style="color:#475569;font-size:10px">' + row.pie + '</span></td>' +
        '<td style="text-align:right">' + row.area + '</td><td style="text-align:right"><b>' + row.rVal + '</b></td></tr>';
    }).join('');

    var emPdfHtml = emRep.rows.map(function (er) {
      return '<tr><td><b>' + er.zoneTitle + '</b><br><span style="color:#475569;font-size:10px">' + er.desc + '</span></td>' +
        '<td style="text-align:right">' + er.demandKw + ' кВт</td>' +
        '<td style="text-align:right"><b>' + er.coveredKw + ' кВт</b></td></tr>';
    }).join('');

    var html = '<!DOCTYPE html><html lang="ru"><head><meta charset="UTF-8"><title>Расчётный лист — ' + (state.projectName || 'Объект') + '</title>' +
      '<style>' +
        'body{font-family:Arial,sans-serif;color:#0F172A;margin:0;padding:12mm 14mm;font-size:11px;line-height:1.4}' +
        'h1{font-size:15px;margin:0 0 4px;text-transform:uppercase} h2{font-size:12.5px;margin:11px 0 5px;border-bottom:1.5px solid #1D6CE0;padding-bottom:2px;color:#0F4C81}' +
        '.meta{color:#475569;font-size:10.5px;margin-bottom:8px}' +
        '.kpi{display:flex;gap:8px;margin:8px 0} .kpi div{flex:1;border:1px solid #CBD5E1;border-radius:6px;padding:7px}' +
        'table{width:100%;border-collapse:collapse;margin-top:4px} th,td{border:1px solid #CBD5E1;padding:5px 7px;text-align:left}' +
        'th{background:#F1F5F9;font-weight:700} .sign{margin-top:14px;display:flex;justify-content:space-between;align-items:center;font-size:10.5px;color:#334155}' +
        '.qr-foot{display:flex;align-items:center;gap:10px} .qr-foot img{width:76px;height:76px;border:1px solid #CBD5E1;border-radius:6px}' +
        '.page2{page-break-before:always;break-before:page;padding-top:4mm}' +
        '.f-box{background:#F8FAFC;border:1px solid #CBD5E1;border-radius:6px;padding:8px 10px;margin:8px 0}' +
        '.formula{font-family:"Courier New",Consolas,monospace;background:#FFFFFF;border:1px solid #94A3B8;border-radius:4px;padding:4px 8px;font-weight:700;margin:4px 0;font-size:11px}' +
        '@media print{@page{size:A4 portrait;margin:10mm 12mm} body{padding:0}}' +
      '</style></head><body>' +
      '<h1>Инженерный расчёт теплопотерь, котельной и отопительных приборов</h1>' +
      '<div class="meta">Объект: <b>' + (state.projectName || 'Новый дом') + '</b> · Регион: <b>' + report.city.name + '</b> (t₅ = ' + report.city.t5 + ' °C, t<sub>ср</sub> = ' + report.city.tAvg + ' °C, ГСОП = ' + season.gsop + ') · Дата: ' + dateStr + '</div>' +
      '<div class="kpi">' +
        '<div>Отапливаемая площадь / объём<br><b style="font-size:13.5px">' + geom.totalHeatedArea + ' м²</b> / ' + geom.totalHeatedVolume + ' м³</div>' +
        '<div>Теплопотери оболочки (t₅)<br><b style="font-size:13.5px">' + coldData.env.envelopeKw + ' кВт</b> (' + season.specificWm2 + ' Вт/м²)</div>' +
        '<div>Рекомендуемый котёл / Приборы<br><b style="font-size:13.5px;color:#1D6CE0">' + mCold.recKw + ' кВт</b> / ' + emRep.totalCoveredKw + ' кВт</div>' +
      '</div>' +
      '<h2>1. Сводная ведомость ограждающих конструкций (СП 50.13330.2012)</h2>' +
      '<table><thead><tr><th>Конструкция и состав слоёв</th><th style="text-align:right">Площадь</th><th style="text-align:right">R, м²·°С/Вт</th></tr></thead><tbody>' + constHtml + '</tbody></table>' +
      '<h2>2. Тепловой баланс по расчётным режимам (t<sub>вн</sub> = ' + report.targetIn + ' °C)</h2>' +
      '<table><thead><tr><th>Режим</th><th style="text-align:right">t<sub>нар</sub></th><th style="text-align:right">Оболочка</th><th style="text-align:right">Потребители</th><th style="text-align:right">Всего, кВт</th></tr></thead><tbody>' +
        '<tr><td>' + mMid.label + '</td><td style="text-align:right">' + mMid.temp + '°</td><td style="text-align:right">' + mMid.data.env.envelopeKw + '</td><td style="text-align:right">' + +(mMid.data.ventLossKw + mMid.data.consumersTotalKw).toFixed(2) + '</td><td style="text-align:right"><b>' + mMid.data.totalDemandKw + '</b></td></tr>' +
        '<tr><td>' + mAvg.label + '</td><td style="text-align:right">' + mAvg.temp + '°</td><td style="text-align:right">' + mAvg.data.env.envelopeKw + '</td><td style="text-align:right">' + +(mAvg.data.ventLossKw + mAvg.data.consumersTotalKw).toFixed(2) + '</td><td style="text-align:right"><b>' + mAvg.data.totalDemandKw + '</b></td></tr>' +
        '<tr style="background:#F8FAFC"><td><b>' + mCold.label + '</b></td><td style="text-align:right"><b>' + mCold.temp + '°</b></td><td style="text-align:right"><b>' + coldData.env.envelopeKw + '</b></td><td style="text-align:right"><b>' + +(coldData.ventLossKw + coldData.consumersTotalKw).toFixed(2) + '</b></td><td style="text-align:right"><b>' + mCold.data.totalDemandKw + '</b></td></tr>' +
      '</tbody></table>' +
      '<h2>3. Спецификация отопительных приборов (график теплоносителя ' + emRep.schedule.name + ')</h2>' +
      '<table><thead><tr><th>Отапливаемая зона и приборы</th><th style="text-align:right">Потери зоны</th><th style="text-align:right">Мощность приборов</th></tr></thead><tbody>' +
        emPdfHtml +
        '<tr style="background:#F8FAFC"><td><b>Итого по всем отапливаемым зонам</b></td><td style="text-align:right"><b>' + emRep.totalDemandKw + ' кВт</b></td><td style="text-align:right"><b>' + emRep.totalCoveredKw + ' кВт</b></td></tr>' +
      '</tbody></table>' +
      '<h2>4. Годовой расход энергоносителей (отопительный период ' + season.days + ' сут.)</h2>' +
      '<table><thead><tr><th>Топливо / Источник</th><th style="text-align:right">Расход за сезон</th><th style="text-align:right">Ориентировочная стоимость</th></tr></thead><tbody>' +
        season.fuels.map(function (f) {
          return '<tr><td>' + f.name + '</td><td style="text-align:right">' + f.qty + '</td><td style="text-align:right"><b>' + f.cost.toLocaleString('ru-RU') + ' ' + curSym + '</b></td></tr>';
        }).join('') +
      '</tbody></table>' +
            '<div class="sign">' +
        '<div class="qr-foot"><img src="' + qrSrc + '" alt="QR"><span>Лист 1 из 2 · ПО «ТеплоХод» <br><small style="color:#64748B">https://github.io</small></span></div>' +
        '<span>Подпись инженера: _______________</span>' +
      '</div>' +
      '<div class="page2">' +
        '<h1>Приложение: Методика и расчётные формулы (СП 50 / СП 60 / СП 402)</h1>' +
        '<div class="meta">Объект: <b>' + (state.projectName || 'Новый дом') + '</b> · Расчётный перепад температур холодной пятидневки: ΔT = ' + report.targetIn + ' − (' + report.city.t5 + ') = <b>' + dTCold + ' °C</b></div>' +
        '<div class="f-box"><b>1. Сопротивление теплопередаче ограждающих конструкций (СП 50.13330.2012, п. 5.1):</b>' +
          '<div class="formula">R₀ = R_si + Σ(δᵢ / λᵢ) + R_se = 0.115 + ΣRᵢ + 0.043 [м²·°С/Вт]</div>' +
          'Где R_si = 0.115 — сопротивление теплоотдаче внутренней поверхности, R_se = 0.043 — наружной поверхности.</div>' +
        '<div class="f-box"><b>2. Трансмиссионные теплопотери через ограждения:</b>' +
          '<div class="formula">Q_тр = (A / R₀) · (t_вн − t_нар) · n · k_угл [Вт]</div>' +
          'Учтена конфигурация стен в плане (коэффициент углов 1-го эт. k = ' + (geom.cornerMult || 1.0) + (geom.upperType !== 'none' ? ', 2-го эт. k = ' + (geom.upperCornerMult || 1.0) : '') + ') и буферные зоны пристроев/подвала/консоли.</div>' +
        '<div class="f-box"><b>3. Теплопотери полов по грунту по 4 зонам (СП 50.13330, Прил. Е):</b>' +
          '<div class="formula">Q_гр = ΔT · (A₁/(R_пол+2.1) + A₂/(R_пол+4.3) + A₃/(R_пол+8.6) + A₄/(R_пол+14.2))</div>' +
          'Распределение площади по зонам шириной 2 м от наружного периметра: I = ' + geom.groundZones.z1 + ' м², II = ' + geom.groundZones.z2 + ' м², III = ' + geom.groundZones.z3 + ' м², IV = ' + geom.groundZones.z4 + ' м².</div>' +
        '<div class="f-box"><b>4. Расход тепла на вентиляцию и инфильтрацию (СП 60.13330.2020):</b>' +
          '<div class="formula">Q_вент = 0.34 · L_прит · (1 − η_рек) · ΔT + 0.34 · L_инф · ΔT = ' + Math.round(ventCold.ventLossKw * 1000) + ' Вт (' + ventCold.ventLossKw + ' кВт)</div>' +
          'Принято: приток L_прит = <b>' + ventCold.flowM3h + ' м³/ч</b>, система: <b>' + recLabel + '</b>, инфильтрация через неплотности окон и дверей L_инф = <b>' + ventCold.infFlowM3h + ' м³/ч</b>.</div>' +
        '<div class="f-box"><b>5. Теплоотдача отопительных приборов и подбор котла (СП 402.1325800.2018):</b>' +
          '<div class="formula">Q_приб = Q_ном · k_темп (' + emRep.schedule.name + ') = ' + emRep.totalCoveredKw + ' кВт · P_котла ≥ 1.15 · ' + mCold.data.totalDemandKw + ' = ' + mCold.recKw + ' кВт</div>' +
          'Годовая потребность в тепловой энергии за отопительный период (' + season.days + ' сут. при t_ср = ' + report.city.tAvg + ' °C): <b>' + season.seasonKwh.toLocaleString('ru-RU') + ' кВт·ч</b>.</div>' +
        '<div class="sign"><span>Лист 2 из 2 · Методическое приложение к расчёту</span><span>Дата: ' + dateStr + '</span></div>' +
      '</div>' +
      '<script>window.onload=function(){window.print();};</script></body></html>';

    var win = window.open('', '_blank');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
    }
  }

  return { renderTab4: renderTab4 };
})();
