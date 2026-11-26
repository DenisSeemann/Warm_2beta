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
      rows.push({
        name: 'Перекрытие: Консоль / Балкон',
        pie: formatPie(state.pie.overhang, state.pie.floorId, customMats),
        area: geom.overhangArea + ' м²',
        rVal: r.overhang || r.floor
      });
    }

    var annexAreaSum = (geom.annexLeft && geom.annexLeft.enabled ? geom.annexLeft.area : 0) +
      (geom.annexRight && geom.annexRight.enabled ? geom.annexRight.area : 0);
    var socOutArea = (geom.socleJoint && geom.socleJoint.socleOutArea) || 0;
    if (annexAreaSum > 0 || socOutArea > 0) {
      rows.push({
        name: 'Отмостка / Терраса (основание пристроев и выступа подвала)',
        pie: formatPie(state.pie.socleOut, state.pie.floorId, customMats),
        area: Math.max(annexAreaSum, socOutArea) + ' м²',
        rVal: r.socleOut || r.floor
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

    var constTableHtml = constRows.map(function (row) {
      return '<tr><td><b>' + row.name + '</b><br><small style="color:var(--text-muted)">' + row.pie + '</small></td>' +
        '<td class="num">' + row.area + '</td><td class="num"><b>' + row.rVal + '</b></td></tr>';
    }).join('');

    container.innerHTML =
      '<div class="card report-hero-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">' +
          '<div>' +
            '<div style="font-size:11px;font-weight:700;color:var(--primary);text-transform:uppercase;letter-spacing:.4px">Сводный инженерный расчёт</div>' +
            '<h3 style="font-size:16px;font-weight:800;margin-top:2px">' + (state.projectName || 'Новый дом') + '</h3>' +
            '<div style="font-size:12px;color:var(--text-muted);margin-top:2px">📍 ' + report.city.name + ' (t₅=' + report.city.t5 + '° · ГСОП ' + season.gsop + ') · S<sub>отапл</sub> = ' + geom.totalHeatedArea + ' м²</div>' +
          '</div>' +
          '<div style="display:flex;gap:6px;flex-shrink:0">' +
            '<button type="button" class="btn btn-outline btn-sm" id="btn-rep-save">💾 Сохранить</button>' +
            '<button type="button" class="btn btn-primary btn-sm" id="btn-rep-pdf">🖨️ PDF</button>' +
          '</div>' +
        '</div>' +

        '<div class="report-kpi-grid">' +
          '<div class="report-kpi-box"><small>Рекомендуемый котёл</small><strong>' + mCold.recKw + ' кВт</strong><span>запас +15% (СП 402)</span></div>' +
          '<div class="report-kpi-box"><small>Потери оболочки</small><strong>' + coldData.env.envelopeKw + ' кВт</strong><span>' + season.specificWm2 + ' Вт/м² (t₅=' + report.city.t5 + '°)</span></div>' +
          '<div class="report-kpi-box"><small>Расход за сезон</small><strong>' + season.seasonKwh.toLocaleString('ru-RU') + '</strong><span>кВт·ч за ' + season.days + ' сут.</span></div>' +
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
          '<div class="summary-calc-title" style="margin-bottom:0">3. Оценка затрат на отопительный сезон</div>' +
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

    container.querySelector('#btn-rep-save').onclick = function () {
      if (handlers && handlers.onSaveProject) handlers.onSaveProject();
    };
    container.querySelector('#btn-rep-tariffs').onclick = function () {
      if (handlers && handlers.onEditTariffs) handlers.onEditTariffs(curSym, season.tariffs);
    };
    container.querySelector('#btn-rep-pdf').onclick = function () {
      printOfficialPdf(state, report, season, constRows, curSym);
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

  function printOfficialPdf(state, report, season, constRows, curSym) {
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

    var html = '<!DOCTYPE html><html lang="ru"><head><meta charset="UTF-8"><title>Расчётный лист — ' + (state.projectName || 'Объект') + '</title>' +
      '<style>' +
        'body{font-family:Arial,sans-serif;color:#0F172A;margin:0;padding:14mm 15mm;font-size:11.5px;line-height:1.45}' +
        'h1{font-size:16px;margin:0 0 4px;text-transform:uppercase} h2{font-size:13px;margin:14px 0 6px;border-bottom:1.5px solid #1D6CE0;padding-bottom:3px;color:#0F4C81}' +
        '.meta{color:#475569;font-size:11px;margin-bottom:10px}' +
        '.kpi{display:flex;gap:10px;margin:10px 0} .kpi div{flex:1;border:1px solid #CBD5E1;border-radius:6px;padding:8px}' +
        'table{width:100%;border-collapse:collapse;margin-top:6px} th,td{border:1px solid #CBD5E1;padding:6px 8px;text-align:left}' +
        'th{background:#F1F5F9;font-weight:700} .sign{margin-top:18px;display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#334155}' +
        '.qr-foot{display:flex;align-items:center;gap:8px} .qr-foot img{width:54px;height:54px;border:1px solid #CBD5E1;border-radius:4px}' +
        '.page2{page-break-before:always;break-before:page;padding-top:4mm}' +
        '.f-box{background:#F8FAFC;border:1px solid #CBD5E1;border-radius:6px;padding:8px 10px;margin:8px 0}' +
        '.formula{font-family:"Courier New",Consolas,monospace;background:#FFFFFF;border:1px solid #94A3B8;border-radius:4px;padding:4px 8px;font-weight:700;margin:4px 0;font-size:11px}' +
        '@media print{@page{size:A4 portrait;margin:11mm 13mm} body{padding:0}}' +
      '</style></head><body>' +
      '<h1>Инженерный расчёт теплопотерь и мощности котельной</h1>' +
      '<div class="meta">Объект: <b>' + (state.projectName || 'Новый дом') + '</b> · Регион: <b>' + report.city.name + '</b> (t₅ = ' + report.city.t5 + ' °C, t<sub>ср</sub> = ' + report.city.tAvg + ' °C, ГСОП = ' + season.gsop + ') · Дата: ' + dateStr + '</div>' +
      '<div class="kpi">' +
        '<div>Отапливаемая площадь / объём<br><b style="font-size:14px">' + geom.totalHeatedArea + ' м²</b> / ' + geom.totalHeatedVolume + ' м³</div>' +
        '<div>Теплопотери оболочки (t₅)<br><b style="font-size:14px">' + coldData.env.envelopeKw + ' кВт</b> (' + season.specificWm2 + ' Вт/м²)</div>' +
        '<div>Рекомендуемая мощность котла<br><b style="font-size:14px;color:#1D6CE0">' + mCold.recKw + ' кВт</b> (+15% СП 402)</div>' +
      '</div>' +
      '<h2>1. Сводная ведомость ограждающих конструкций (СП 50.13330.2012)</h2>' +
      '<table><thead><tr><th>Конструкция и состав слоёв</th><th style="text-align:right">Площадь</th><th style="text-align:right">R, м²·°С/Вт</th></tr></thead><tbody>' + constHtml + '</tbody></table>' +
      '<h2>2. Тепловой баланс по расчётным режимам (t<sub>вн</sub> = ' + report.targetIn + ' °C)</h2>' +
      '<table><thead><tr><th>Режим</th><th style="text-align:right">t<sub>нар</sub></th><th style="text-align:right">Оболочка</th><th style="text-align:right">Потребители</th><th style="text-align:right">Всего, кВт</th></tr></thead><tbody>' +
        '<tr><td>' + mMid.label + '</td><td style="text-align:right">' + mMid.temp + '°</td><td style="text-align:right">' + mMid.data.env.envelopeKw + '</td><td style="text-align:right">' + +(mMid.data.ventLossKw + mMid.data.consumersTotalKw).toFixed(2) + '</td><td style="text-align:right"><b>' + mMid.data.totalDemandKw + '</b></td></tr>' +
        '<tr><td>' + mAvg.label + '</td><td style="text-align:right">' + mAvg.temp + '°</td><td style="text-align:right">' + mAvg.data.env.envelopeKw + '</td><td style="text-align:right">' + +(mAvg.data.ventLossKw + mAvg.data.consumersTotalKw).toFixed(2) + '</td><td style="text-align:right"><b>' + mAvg.data.totalDemandKw + '</b></td></tr>' +
        '<tr style="background:#F8FAFC"><td><b>' + mCold.label + '</b></td><td style="text-align:right"><b>' + mCold.temp + '°</b></td><td style="text-align:right"><b>' + coldData.env.envelopeKw + '</b></td><td style="text-align:right"><b>' + +(coldData.ventLossKw + coldData.consumersTotalKw).toFixed(2) + '</b></td><td style="text-align:right"><b>' + mCold.data.totalDemandKw + '</b></td></tr>' +
      '</tbody></table>' +
      '<h2>3. Годовой расход энергоносителей (отопительный период ' + season.days + ' сут.)</h2>' +
      '<table><thead><tr><th>Топливо / Источник</th><th style="text-align:right">Расход за сезон</th><th style="text-align:right">Ориентировочная стоимость</th></tr></thead><tbody>' +
        season.fuels.map(function (f) {
          return '<tr><td>' + f.name + '</td><td style="text-align:right">' + f.qty + '</td><td style="text-align:right"><b>' + f.cost.toLocaleString('ru-RU') + ' ' + curSym + '</b></td></tr>';
        }).join('') +
      '</tbody></table>' +
      '<div class="sign">' +
        '<div class="qr-foot"><img src="' + qrSrc + '" alt="QR"><span>Лист 1 из 2 · ПО «ТеплоРасчёт Beta 2.0»<br><small style="color:#64748B">https://denisseemann.github.io/Warm_2beta/</small></span></div>' +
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
          'Учтена конфигурация стен в плане (коэффициент углов 1-го эт. k = ' + (geom.cornerMult || 1.0) + (geom.upperType !== 'none' ? ', 2-го эт. k = ' + (geom.upperCornerMult || 1.0) : '') + ') и буферные зоны пристроев/подвала.</div>' +
        '<div class="f-box"><b>3. Теплопотери полов по грунту по 4 зонам (СП 50.13330, Прил. Е):</b>' +
          '<div class="formula">Q_гр = ΔT · (A₁/(R_пол+2.1) + A₂/(R_пол+4.3) + A₃/(R_пол+8.6) + A₄/(R_пол+14.2))</div>' +
          'Распределение площади по зонам шириной 2 м от наружного периметра: I = ' + geom.groundZones.z1 + ' м², II = ' + geom.groundZones.z2 + ' м², III = ' + geom.groundZones.z3 + ' м², IV = ' + geom.groundZones.z4 + ' м².</div>' +
        '<div class="f-box"><b>4. Расход тепла на вентиляцию и инфильтрацию (СП 60.13330.2020):</b>' +
          '<div class="formula">Q_вент = 0.34 · L_прит · (1 − η_рек) · ΔT + 0.34 · L_инф · ΔT = ' + Math.round(ventCold.ventLossKw * 1000) + ' Вт (' + ventCold.ventLossKw + ' кВт)</div>' +
          'Принято: приток L_прит = <b>' + ventCold.flowM3h + ' м³/ч</b>, система: <b>' + recLabel + '</b>, инфильтрация через неплотности окон и дверей L_инф = <b>' + ventCold.infFlowM3h + ' м³/ч</b>.</div>' +
        '<div class="f-box"><b>5. Выбор теплогенератора и сезонный расход энергии (СП 402.1325800.2018):</b>' +
          '<div class="formula">P_котла ≥ 1.15 · (Q_тр + Q_вент + Q_доп) = 1.15 · ' + mCold.data.totalDemandKw + ' = ' + mCold.recKw + ' кВт</div>' +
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
