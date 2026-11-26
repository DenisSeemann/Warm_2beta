(function () {
  'use strict';

  var STORAGE_KEY = 'warm_v2_current_state';
  var PROJECTS_KEY = 'warm_v2_saved_projects';
  
  function getDefaultState() {
    var defaultCity = (window.DLC_CITIES && window.DLC_CITIES[0]) ? window.DLC_CITIES[0] : { id: 'ekb', t5: -32 };
    return {
      projectName: 'Новый дом',
      activeTab: '1',
      cards: {
        upper: false,
        windows: false,
        doors: false,
        socle: false,
        annexLeft: false,
        annexRight: false
      },
      house: {
        formId: 'square', area: 100, height: 2.8, manualPerimeter: 0,
        windowsMode: 'area', windowsArea: 18, winCount: 8, winW: 1.4, winH: 1.5, doorsCount: 1
      },
      roof: { type: 'pitched' },
      upper: { type: 'floor2', formId: 'square', area: 100, height: 2.7, manualPerimeter: 0 },
      socle: { heated: false, area: 100 },
      floorEnv: { typeId: '', customMult: 0.60 },
      annexLeft: { enabled: false, typeId: 'garage', customMult: 1.35, name: 'Гараж', heated: false, area: 24, sharedWallArea: 12 },
      annexRight: { enabled: false, typeId: 'veranda', customMult: 1.65, name: 'Веранда', heated: false, area: 18, sharedWallArea: 9 },
      pie: {
        wall1: ['foam_300', '', ''],
        upperWall: ['foam_300', '', ''],
        socle: ['beton_200', 'eps_50', ''],
        annexLeft: ['foam_300', '', ''],
        annexRight: ['foam_300', '', ''],
        roof: ['rcov_metal', 'rc_rafter_200', 'ri_wool_150'],
        floor: ['fc_slab_200', 'fi_eps_50', ''],
        overhang: ['fc_slab_200', 'fi_eps_100', ''],
        socleOut: ['fc_slab_200', 'fi_eps_100', ''],
        windowId: 'win_1cam', doorId: 'door_metal'
      },
      customMaterials: [],
      boiler: {
        cityId: defaultCity.id, outdoorTemp: defaultCity.t5, targetIndoorTemp: 23,
        addedCards: {},
        activeSources: {},
        consumerValues: { vent_base: 60, gvs_boiler: 150, banya: 0, pool: 0 },
        customSources: [], customConsumers: []
      }
    };
  }

  function mergeStateWithDefaults(parsed) {
    var def = getDefaultState();
    if (!parsed || typeof parsed !== 'object') return def;
    var mergedPie = Object.assign({}, def.pie, parsed.pie || {});
    if (!Array.isArray(mergedPie.roof)) mergedPie.roof = def.pie.roof.slice();
    if (!Array.isArray(mergedPie.floor)) mergedPie.floor = def.pie.floor.slice();
    if (!Array.isArray(mergedPie.overhang)) mergedPie.overhang = def.pie.overhang.slice();
    if (!Array.isArray(mergedPie.socleOut)) mergedPie.socleOut = def.pie.socleOut.slice();

    return Object.assign({}, def, parsed, {
      cards: Object.assign({}, def.cards, parsed.cards || {}),
      house: Object.assign({}, def.house, parsed.house || {}),
      roof: Object.assign({}, def.roof, parsed.roof || {}),
      upper: Object.assign({}, def.upper, parsed.upper || {}),
      socle: Object.assign({}, def.socle, parsed.socle || {}),
      floorEnv: Object.assign({}, def.floorEnv, parsed.floorEnv || {}),
      annexLeft: Object.assign({}, def.annexLeft, parsed.annexLeft || {}),
      annexRight: Object.assign({}, def.annexRight, parsed.annexRight || {}),
      pie: mergedPie,
      boiler: Object.assign({}, def.boiler, parsed.boiler || {})
    });
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultState();
      return mergeStateWithDefaults(JSON.parse(raw));
    } catch (e) { return getDefaultState(); }
  }

  var state = loadState();
 
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function switchTab(tabId) {
    state.activeTab = String(tabId);
    saveState();
    document.querySelectorAll('.tab-view').forEach(function (v) {
      var isAct = v.id === 'tab-' + state.activeTab;
      v.classList.toggle('active', isAct);
      if (isAct) {
        var titleEl = document.getElementById('header-screen-title');
        if (titleEl) titleEl.textContent = v.getAttribute('data-title') || '';
      }
    });
    document.querySelectorAll('.nav-item').forEach(function (n) {
      n.classList.toggle('active', n.getAttribute('data-tab') === state.activeTab);
    });
    renderActiveTab();
  }

  function openModal(title, html, onMount, hideCloseBtn) {
    var backdrop = document.getElementById('modal-backdrop');
    document.getElementById('modal-title').textContent = title;
    var oldK = document.getElementById('modal-k-btn');
    if (oldK) oldK.remove();
    var cls = document.getElementById('modal-close');
    if (cls) cls.style.display = hideCloseBtn ? 'none' : '';
    var bodyEl = document.getElementById('modal-body');
    bodyEl.innerHTML = html;
    backdrop.classList.remove('hidden');
    if (typeof onMount === 'function') onMount(bodyEl);
  }

  function closeModal() {
    document.getElementById('modal-backdrop').classList.add('hidden');
    var oldK = document.getElementById('modal-k-btn');
    if (oldK) oldK.remove();
    var cls = document.getElementById('modal-close');
    if (cls) cls.style.display = '';
  }
 
  function openSocleJointModal(onReturn) {
    var geom = window.WarmEngine.calcGeometry(state);
    var sj = geom.socleJoint;
    var annexes = window.WarmEngine.getAnnexPool(state);
    var s = state.socle;
    var maxContact = Math.min(geom.area1, geom.socleArea);

    var annexOpts = annexes.map(function (a) {
      return '<option value="' + a.id + '" ' + (sj.annexId === a.id ? 'selected' : '') + '>' + a.name + ' (' + a.area + ' м² · ' + (a.heated ? 'отапл.' : 'холод.') + ')</option>';
    }).join('') + '<option value="none" ' + (sj.annexId === 'none' ? 'selected' : '') + '>Не учитывать пристрой</option>';

    var annexSplitHtml = annexes.length ? (
      '<div style="border-top:1px solid var(--border);padding-top:8px;display:flex;flex-direction:column;gap:8px">' +
        '<div class="form-group"><label class="form-label">Контакт выступа подвала с пристроем</label>' +
          '<select id="sj-sel-annex" class="form-select">' + annexOpts + '</select></div>' +
        '<div id="sj-annex-part-wrap" class="form-group" style="display:' + (sj.annexId !== 'none' ? 'flex' : 'none') + '">' +
          '<label class="form-label">Дельта выступа: Улица ↔ Пристрой (под пристроем 0–<span id="sj-max-a">' + sj.maxAnnexPart + '</span> м²)</label>' +
          '<div style="display:flex;gap:8px;align-items:center">' +
            '<input type="range" id="sj-rng-apart" min="0" max="' + sj.maxAnnexPart + '" step="1" value="' + sj.annexArea + '">' +
            '<input type="number" id="sj-inp-apart" min="0" max="' + sj.maxAnnexPart + '" step="0.5" class="form-input" style="width:78px;height:34px" value="' + sj.annexArea + '">' +
          '</div>' +
          '<small style="color:var(--text-muted)">Под пристроем: <b id="sj-lbl-apart">' + sj.annexArea + ' м²</b> · На улицу: <b id="sj-lbl-street">' + sj.streetArea + ' м²</b></small>' +
        '</div>' +
      '</div>'
    ) : '';

    openModal('Стык: 1 этаж ↔ Подвал',
      '<div style="font-size:12.5px;line-height:1.55;background:var(--bg-soft);padding:8px 10px;border-radius:10px;border:1px solid var(--border)">' +
        '1. Примыкание (1 эт. над подвалом): <b id="sj-lbl-contact">' + sj.contactArea + ' м²</b><br>' +
        '2. Нависание 1-го этажа (по грунту, k=0.60): <b id="sj-lbl-ground">' + sj.floorGroundArea + ' м²</b><br>' +
        '3. Выступ подвала наружу: <b id="sj-lbl-out">' + sj.socleOutArea + ' м²</b>' +
      '</div>' +

      '<div class="form-group">' +
        '<label class="form-label">Площадь примыкания 1-го этажа и подвала (0–' + maxContact + ' м²)</label>' +
        '<div style="display:flex;gap:8px;align-items:center">' +
          '<input type="range" id="sj-rng-contact" min="0" max="' + maxContact + '" step="1" value="' + sj.contactArea + '">' +
          '<input type="number" id="sj-inp-contact" min="0" max="' + maxContact + '" step="0.5" class="form-input" style="width:78px;height:34px" value="' + sj.contactArea + '">' +
        '</div>' +
      '</div>' +

      annexSplitHtml +

      '<div class="form-group">' +
        '<label class="form-label">Коэффициент перекрытия над подвалом (k, по умолч. ' + (s.heated ? '0.00' : '0.65') + ')</label>' +
        '<input type="number" step="0.05" min="0" max="1.5" id="sj-inp-fmult" class="form-input" value="' + sj.floorSocleMult + '">' +
      '</div>' +

      '<div style="display:' + (s.heated ? 'flex' : 'none') + ';flex-direction:column;gap:4px">' +
        '<div class="form-group"><label class="form-label">Коэффициент выступа отапливаемого подвала на улицу (k)</label>' +
          '<input type="number" step="0.05" min="0" max="1.5" id="sj-inp-smult" class="form-input" value="' + sj.streetMult + '"></div>' +
      '</div>' +

      '<button type="button" id="sj-save" class="btn btn-primary btn-block">Применить</button>',
      function (b) {
        var rngC = b.querySelector('#sj-rng-contact');
        var inpC = b.querySelector('#sj-inp-contact');
        var lblC = b.querySelector('#sj-lbl-contact');
        var lblG = b.querySelector('#sj-lbl-ground');
        var lblO = b.querySelector('#sj-lbl-out');
        var selA = b.querySelector('#sj-sel-annex');
        var aWrap = b.querySelector('#sj-annex-part-wrap');
        var rngA = b.querySelector('#sj-rng-apart');
        var inpA = b.querySelector('#sj-inp-apart');
        var lblAp = b.querySelector('#sj-lbl-apart');
        var lblSt = b.querySelector('#sj-lbl-street');
        var spMax = b.querySelector('#sj-max-a');

        var recalcAnnexLimits = function (outVal) {
          if (!selA || !aWrap || !rngA || !inpA) return;
          var found = annexes.find(function (x) { return x.id === selA.value; });
          aWrap.style.display = found ? 'flex' : 'none';
          if (!found) return;
          var maxP = Math.min(outVal, found.area);
          rngA.max = maxP; inpA.max = maxP;
          if (spMax) spMax.textContent = maxP;
          var curA = Math.max(0, Math.min(maxP, Number(inpA.value) || 0));
          rngA.value = curA; inpA.value = curA;
          if (lblAp) lblAp.textContent = curA + ' м²';
          if (lblSt) lblSt.textContent = +(outVal - curA).toFixed(1) + ' м²';
        };

        var syncContact = function (val) {
          var c = Math.max(0, Math.min(maxContact, Number(val) || 0));
          rngC.value = c; inpC.value = c;
          var gVal = +(geom.area1 - c).toFixed(1);
          var oVal = +(geom.socleArea - c).toFixed(1);
          lblC.textContent = c + ' м²';
          lblG.textContent = gVal + ' м²';
          lblO.textContent = oVal + ' м²';
          recalcAnnexLimits(oVal);
        };

        rngC.oninput = function () { syncContact(rngC.value); };
        inpC.oninput = function () { syncContact(inpC.value); };

        if (selA) {
          selA.onchange = function () {
            var oVal = +(geom.socleArea - (Number(inpC.value) || 0)).toFixed(1);
            var found = annexes.find(function (x) { return x.id === selA.value; });
            if (found && inpA) inpA.value = Math.min(oVal, found.area);
            recalcAnnexLimits(oVal);
          };
        }
        if (rngA && inpA) {
          var syncA = function (val) {
            var oVal = +(geom.socleArea - (Number(inpC.value) || 0)).toFixed(1);
            var maxP = Number(inpA.max) || 0;
            var aVal = Math.max(0, Math.min(maxP, Number(val) || 0));
            rngA.value = aVal; inpA.value = aVal;
            if (lblAp) lblAp.textContent = aVal + ' м²';
            if (lblSt) lblSt.textContent = +(oVal - aVal).toFixed(1) + ' м²';
          };
          rngA.oninput = function () { syncA(rngA.value); };
          inpA.oninput = function () { syncA(inpA.value); };
        }

        b.querySelector('#sj-save').onclick = function () {
          s.contactArea = Math.max(0, Math.min(maxContact, Number(inpC.value) || 0));
          s.floorMult = Math.max(0, Number(b.querySelector('#sj-inp-fmult').value) || 0);
          s.outAnnexId = selA ? selA.value : 'none';
          s.outAnnexArea = inpA ? (Number(inpA.value) || 0) : 0;
          s.outStreetMult = Math.max(0, Number(b.querySelector('#sj-inp-smult').value) || 0);
          saveState(); renderActiveTab();
          if (typeof onReturn === 'function') onReturn(); else closeModal();
        };
      }
    );
  }

  function openUpperJointModal(onReturn) {
    var geom = window.WarmEngine.calcGeometry(state);
    var uj = geom.upperJoint;
    var annexes = window.WarmEngine.getAnnexPool(state);
    var u = state.upper;
    var maxContact = Math.min(geom.area1, geom.upperArea);

    var annexOpts = '<option value="none" ' + (uj.annexId === 'none' ? 'selected' : '') + '>Без пристроя (вся консоль над улицей)</option>' +
      annexes.map(function (a) {
        return '<option value="' + a.id + '" ' + (uj.annexId === a.id ? 'selected' : '') + '>Над: ' + a.name + ' (k=' + (a.heated ? '0.25' : '0.70') + ')</option>';
      }).join('');

    openModal('Стык: 2 этаж ↔ 1 этаж',
      '<div style="font-size:12.5px;line-height:1.55;background:var(--bg-soft);padding:8px 10px;border-radius:10px;border:1px solid var(--border)">' +
        '1. Примыкание (2 эт. над 1-м, k=0): <b id="uj-lbl-contact">' + uj.contactArea + ' м²</b><br>' +
        '2. Выступ 1-го этажа (в доп. кровлю): <b id="uj-lbl-roof1">' + uj.exposedRoof1 + ' м²</b><br>' +
        '3. Нависание 2-го этажа (консоль): <b id="uj-lbl-over">' + uj.overhangArea + ' м²</b>' +
      '</div>' +

      '<div class="form-group">' +
        '<label class="form-label">Площадь примыкания 2-го этажа к 1-му (0–' + maxContact + ' м²)</label>' +
        '<div style="display:flex;gap:8px;align-items:center">' +
          '<input type="range" id="uj-rng-contact" min="0" max="' + maxContact + '" step="1" value="' + uj.contactArea + '">' +
          '<input type="number" id="uj-inp-contact" min="0" max="' + maxContact + '" step="0.5" class="form-input" style="width:78px;height:34px" value="' + uj.contactArea + '">' +
        '</div>' +
      '</div>' +

      (annexes.length
        ? '<div class="form-group"><label class="form-label">Контакт нависания 2-го этажа с пристроем</label>' +
            '<select id="uj-sel-annex" class="form-select">' + annexOpts + '</select></div>' +
          '<div id="uj-annex-part-wrap" class="form-group" style="display:' + (uj.annexId !== 'none' ? 'flex' : 'none') + '">' +
            '<label class="form-label">Из консоли (<span id="uj-over-for-a">' + uj.overhangArea + '</span> м²) над пристроем (макс. <span id="uj-max-a">' + uj.maxAnnexPart + '</span> м²)</label>' +
            '<div style="display:flex;gap:8px;align-items:center">' +
              '<input type="range" id="uj-rng-apart" min="0" max="' + uj.maxAnnexPart + '" step="1" value="' + uj.annexArea + '">' +
              '<input type="number" id="uj-inp-apart" min="0" max="' + uj.maxAnnexPart + '" step="0.5" class="form-input" style="width:78px;height:34px" value="' + uj.annexArea + '">' +
            '</div>' +
            '<small style="color:var(--text-muted)">Остаток консоли над улицей: <b id="uj-lbl-street">' + uj.streetArea + ' м²</b></small>' +
          '</div>'
        : '') +

      '<div class="form-group"><label class="form-label">Коэффициент консоли над улицей (k, по умолч. 1.00)</label>' +
        '<input type="number" step="0.05" min="0" max="1.5" id="uj-inp-smult" class="form-input" value="' + uj.streetMult + '"></div>' +

      '<button type="button" id="uj-save" class="btn btn-primary btn-block">Применить</button>',
      function (b) {
        var rngC = b.querySelector('#uj-rng-contact');
        var inpC = b.querySelector('#uj-inp-contact');
        var lblC = b.querySelector('#uj-lbl-contact');
        var lblR1 = b.querySelector('#uj-lbl-roof1');
        var lblOv = b.querySelector('#uj-lbl-over');
        var selA = b.querySelector('#uj-sel-annex');
        var aWrap = b.querySelector('#uj-annex-part-wrap');
        var rngA = b.querySelector('#uj-rng-apart');
        var inpA = b.querySelector('#uj-inp-apart');
        var lblSt = b.querySelector('#uj-lbl-street');
        var spOver = b.querySelector('#uj-over-for-a');
        var spMax = b.querySelector('#uj-max-a');

        var recalcAnnexLimits = function (ovVal) {
          if (!selA || !aWrap || !rngA || !inpA) return;
          var found = annexes.find(function (x) { return x.id === selA.value; });
          aWrap.style.display = found ? 'flex' : 'none';
          if (!found) return;
          var maxP = Math.min(ovVal, found.area);
          rngA.max = maxP; inpA.max = maxP;
          if (spOver) spOver.textContent = ovVal;
          if (spMax) spMax.textContent = maxP;
          var curA = Math.max(0, Math.min(maxP, Number(inpA.value) || 0));
          rngA.value = curA; inpA.value = curA;
          if (lblSt) lblSt.textContent = +(ovVal - curA).toFixed(1) + ' м²';
        };

        var syncContact = function (val) {
          var c = Math.max(0, Math.min(maxContact, Number(val) || 0));
          rngC.value = c; inpC.value = c;
          var r1Val = +(geom.area1 - c).toFixed(1);
          var ovVal = +(geom.upperArea - c).toFixed(1);
          lblC.textContent = c + ' м²';
          lblR1.textContent = r1Val + ' м²';
          lblOv.textContent = ovVal + ' м²';
          recalcAnnexLimits(ovVal);
        };

        rngC.oninput = function () { syncContact(rngC.value); };
        inpC.oninput = function () { syncContact(inpC.value); };

        if (selA) {
          selA.onchange = function () {
            var ovVal = +(geom.upperArea - (Number(inpC.value) || 0)).toFixed(1);
            var found = annexes.find(function (x) { return x.id === selA.value; });
            if (found && inpA) inpA.value = Math.min(ovVal, found.area);
            recalcAnnexLimits(ovVal);
          };
        }
        if (rngA && inpA) {
          var syncA = function (val) {
            var ovVal = +(geom.upperArea - (Number(inpC.value) || 0)).toFixed(1);
            var maxP = Number(inpA.max) || 0;
            var aVal = Math.max(0, Math.min(maxP, Number(val) || 0));
            rngA.value = aVal; inpA.value = aVal;
            if (lblSt) lblSt.textContent = +(ovVal - aVal).toFixed(1) + ' м²';
          };
          rngA.oninput = function () { syncA(rngA.value); };
          inpA.oninput = function () { syncA(inpA.value); };
        }

        b.querySelector('#uj-save').onclick = function () {
          u.contactArea = Math.max(0, Math.min(maxContact, Number(inpC.value) || 0));
          u.overAnnexId = selA ? selA.value : 'none';
          u.overAnnexArea = inpA ? (Number(inpA.value) || 0) : 0;
          u.overStreetMult = Math.max(0, Number(b.querySelector('#uj-inp-smult').value) || 0);
          saveState(); renderActiveTab();
          if (typeof onReturn === 'function') onReturn(); else closeModal();
        };
      }
    );
  }
  
  function openSocleKModal(onReturn) {
    var geom = window.WarmEngine.calcGeometry(state);
    var sj = geom.socleJoint;
    var s = state.socle;

    openModal('Коэффициенты: Подвал и перекрытие',
      '<div style="font-size:12.5px;line-height:1.5;background:var(--bg-soft);padding:8px 10px;border-radius:10px;border:1px solid var(--border)">' +
        'Примыкание 1-го этажа и подвала: <b>' + sj.contactArea + ' м²</b><br>' +
        'Выступ подвала наружу: <b>' + sj.socleOutArea + ' м²</b>' +
        (sj.annexId !== 'none' ? (' (под пристроем: <b>' + sj.annexArea + ' м²</b>, на улицу: <b>' + sj.streetArea + ' м²</b>)') : '') +
      '</div>' +

      '<div class="form-group">' +
        '<label class="form-label">Коэффициент перекрытия между 1-м этажом и подвалом (k, база: ' + (s.heated ? '0.00' : '0.65') + ')</label>' +
        '<input type="number" step="0.05" min="0" max="1.5" id="sk-inp-fmult" class="form-input" value="' + sj.floorSocleMult + '">' +
      '</div>' +

      (s.heated
        ? '<div class="form-group"><label class="form-label">Коэффициент выступа отапливаемого подвала на улицу (k, база: 1.00)</label>' +
            '<input type="number" step="0.05" min="0" max="1.5" id="sk-inp-smult" class="form-input" value="' + sj.streetMult + '"></div>'
        : '') +

      '<button type="button" id="sk-save" class="btn btn-primary btn-block">Применить коэффициенты</button>',
      function (b) {
        b.querySelector('#sk-save').onclick = function () {
          s.floorMult = Math.max(0, Number(b.querySelector('#sk-inp-fmult').value) || 0);
          var smEl = b.querySelector('#sk-inp-smult');
          if (smEl) s.outStreetMult = Math.max(0, Number(smEl.value) || 0);
          saveState(); renderActiveTab();
          if (typeof onReturn === 'function') onReturn(); else closeModal();
        };
      }
    );
  }

  function openUpperKModal(onReturn) {
    var geom = window.WarmEngine.calcGeometry(state);
    var uj = geom.upperJoint;
    var u = state.upper;

    openModal('Коэффициенты: Консоль 2-го этажа',
      '<div style="font-size:12.5px;line-height:1.5;background:var(--bg-soft);padding:8px 10px;border-radius:10px;border:1px solid var(--border)">' +
        'Общая площадь нависания 2-го этажа: <b>' + uj.overhangArea + ' м²</b><br>' +
        (uj.annexId !== 'none'
          ? ('Над пристроем («' + uj.annexName + '»): <b>' + uj.annexArea + ' м²</b> (k = ' + uj.annexMult + ')<br>Над улицей: <b>' + uj.streetArea + ' м²</b>')
          : ('Вся консоль над улицей: <b>' + uj.streetArea + ' м²</b>')) +
      '</div>' +

      '<div class="form-group">' +
        '<label class="form-label">Коэффициент консоли над улицей (k, по умолч. 1.00)</label>' +
        '<input type="number" step="0.05" min="0" max="1.5" id="uk-inp-smult" class="form-input" value="' + uj.streetMult + '">' +
      '</div>' +

      '<button type="button" id="uk-save" class="btn btn-primary btn-block">Применить коэффициент</button>',
      function (b) {
        b.querySelector('#uk-save').onclick = function () {
          u.overStreetMult = Math.max(0, Number(b.querySelector('#uk-inp-smult').value) || 0);
          saveState(); renderActiveTab();
          if (typeof onReturn === 'function') onReturn(); else closeModal();
        };
      }
    );
  }

  function openHelpModal() {
    var guides = {
      '1': {
        title: 'Справка: 1. Конфигуратор дома',
        html:
          '<div style="font-size:13px;line-height:1.5;display:flex;flex-direction:column;gap:8px">' +
            '<div><b>Назначение:</b> сборка геометрии здания и расчёт площадей ограждающих конструкций.</div>' +
            '<div><b>Интерфейс:</b><br>• <b>Синие карточки</b> (Крыша, Форма дома, Пол) — обязательные элементы.<br>• <b>Серые слоты (+ Добавить)</b> — 2-й этаж/мансарда, остекление, двери, подвал и пристрои (с выбором типа: гараж, веранда, теплица). Удаляются крестиком <b>✕</b>.</div>' +
            '<div><b>Данные:</b> авторасчёт периметра по форме дома, площадей стен нетто (за вычетом проёмов), кровли и отапливаемой площади.</div>' +
          '</div>'
      },
      '2': {
        title: 'Справка: 2. Утепление и Теплоконтур',
        html:
          '<div style="font-size:13px;line-height:1.5;display:flex;flex-direction:column;gap:8px">' +
            '<div><b>Назначение:</b> настройка материалов стен, перекрытий, остекления и проверка тепловой защиты по <b>СП 50.13330</b>.</div>' +
            '<div><b>Интерфейс:</b><br>• <b>Тепловизор карточек:</b> зелёный цвет — сопротивление <b>R</b> выше нормы для выбранного города; оранжевый/красный — ниже нормы.<br>• Для теплицы и зимнего сада выбирается отдельный тип остекления / поликарбоната.</div>' +
            '<div><b>Данные:</b> сопротивление теплопередаче <b>R (м²·°С/Вт)</b>, общие теплопотери оболочки (кВт) в холодную пятидневку и разбивка потерь по 4 контурам.</div>' +
          '</div>'
      },
      '3': {
        title: 'Справка: 3. Симулятор котельной',
        html:
          '<div style="font-size:13px;line-height:1.5;display:flex;flex-direction:column;gap:8px">' +
            '<div><b>Назначение:</b> подбор котлов и проверка теплового баланса дома при любой уличной температуре.</div>' +
            '<div><b>Интерфейс:</b><br>• <b>Слева (Потребители):</b> вентиляция, ГВС, баня, бассейн — регулируются слайдерами.<br>• <b>Справа (Источники):</b> газовые, электрические, твердотопливные котлы и геоконтур.<br>• <b>Нижние шкалы:</b> уличный градусник можно крутить пальцем; правый показывает температуру в доме и зону модуляции.</div>' +
            '<div><b>Данные:</b> затраты на нагрев приточного воздуха (<b>СП 60.13330</b>), загрузка котельной в % и равновесная температура в доме при дефиците мощности.</div>' +
          '</div>'
      },
      '4': {
        title: 'Справка: 4. Расчётный лист и PDF',
        html:
          '<div style="font-size:13px;line-height:1.5;display:flex;flex-direction:column;gap:8px">' +
            '<div><b>Назначение:</b> сводный инженерный отчёт, оценка затрат на отопление и выгрузка в PDF.</div>' +
            '<div><b>Интерфейс:</b><br>• <b>💾 Сохранить:</b> сохраняет проект в память устройства.<br>• <b>🖨️ PDF:</b> формирует официальный 2-страничный документ А4 с формулами, ссылками на СП и подписями.<br>• <b>✏️ Тарифы:</b> настройка стоимости энергоносителей.</div>' +
            '<div><b>Данные:</b> расчёт по 3 режимам, рекомендуемый котёл с запасом +15% (<b>СП 402.1325800</b>), удельные теплопотери (Вт/м²) и сезонный расход топлива.</div>' +
          '</div>'
      }
    };
    var cur = guides[state.activeTab] || guides['1'];
    openModal(cur.title, cur.html + '<button type="button" id="help-ok" class="btn btn-primary btn-block">Понятно</button>', function (b) {
      b.querySelector('#help-ok').onclick = closeModal;
    }, true);
  }
  
  function openSlotModal(slot) {
    var geom = window.WarmEngine.calcGeometry(state);
    var forms = window.DLC_HOUSES || [];

    if (slot === 'core') {
      var formOpts = forms.map(function (f) {
        return '<option value="' + f.id + '" ' + (state.house.formId === f.id ? 'selected' : '') + '>' + f.name + ' (' + f.desc + ')</option>';
      }).join('');
      var initPerim = state.house.manualPerimeter > 0 ? state.house.manualPerimeter : geom.perim1;

      openModal('Карточка: 1-й этаж',
        '<div class="form-group"><label class="form-label">Конфигурация (форма) 1-го этажа</label><select id="inp-form" class="form-select">' + formOpts + '</select></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
          '<div class="form-group"><label class="form-label">Площадь (м²)</label><input type="number" id="inp-area" class="form-input" value="' + state.house.area + '"></div>' +
          '<div class="form-group"><label class="form-label">Высота стен (м)</label><input type="number" step="0.1" id="inp-h" class="form-input" value="' + state.house.height + '"></div>' +
        '</div>' +
        '<div class="form-group"><label class="form-label">Периметр наружных стен (м) <small id="perim-mode-lbl" style="color:var(--primary)">' + (state.house.manualPerimeter > 0 ? '· задан вручную' : '· авторасчёт') + '</small></label>' +
          '<input type="number" step="0.1" id="inp-perim" class="form-input" value="' + initPerim + '"></div>' +
        '<button type="button" id="save-core" class="btn btn-primary btn-block">Сохранить</button>',
        function (b) {
          var formEl = b.querySelector('#inp-form');
          var areaEl = b.querySelector('#inp-area');
          var perimEl = b.querySelector('#inp-perim');
          var modeLbl = b.querySelector('#perim-mode-lbl');
          var isManual = state.house.manualPerimeter > 0;

          var recalcAutoPerim = function () {
            if (isManual) return;
            var fObj = forms.find(function (x) { return x.id === formEl.value; }) || { perimMult: 4.0 };
            var aVal = Math.max(15, Number(areaEl.value) || 100);
            perimEl.value = +(Math.sqrt(aVal) * (fObj.perimMult || 4.0)).toFixed(1);
          };

          formEl.onchange = function () { isManual = false; modeLbl.textContent = '· авторасчёт'; recalcAutoPerim(); };
          areaEl.oninput = function () { if (!isManual) recalcAutoPerim(); };
          perimEl.oninput = function () { isManual = true; modeLbl.textContent = '· задан вручную'; };

          b.querySelector('#save-core').onclick = function () {
            state.house.formId = formEl.value;
            state.house.area = Math.max(15, Number(areaEl.value) || 100);
            state.house.height = Math.max(2, Number(b.querySelector('#inp-h').value) || 2.8);
            var fObj = forms.find(function (x) { return x.id === formEl.value; }) || { perimMult: 4.0 };
            var autoP = +(Math.sqrt(state.house.area) * (fObj.perimMult || 4.0)).toFixed(1);
            var enteredP = Number(perimEl.value) || 0;
            state.house.manualPerimeter = (enteredP > 0 && Math.abs(enteredP - autoP) > 0.15) ? enteredP : 0;
            saveState(); closeModal(); renderActiveTab();
          };
        }
      );
        } else if (slot === 'roof') {
      openModal('Карточка: Крыша',
        '<div class="form-group"><label class="form-label">Тип крыши</label>' +
          '<select id="inp-rtype" class="form-select">' +
            '<option value="pitched" ' + (state.roof.type !== 'flat' ? 'selected' : '') + '>Скатная крыша (холодный чердак / мансарда)</option>' +
            '<option value="flat" ' + (state.roof.type === 'flat' ? 'selected' : '') + '>Плоская кровля (битумная / мембранная)</option>' +
          '</select></div>' +
        '<div style="font-size:12.5px;color:var(--text-muted)">Расчётная площадь кровли: <b>' + geom.roofArea + ' м²</b></div>' +
        '<button type="button" id="save-roof" class="btn btn-primary btn-block">Сохранить</button>',
        function (b) {
          b.querySelector('#save-roof').onclick = function () {
            var newType = b.querySelector('#inp-rtype').value;
            state.roof.type = newType;
            if (newType === 'flat') {
              state.pie.roof = ['rcov_bitumen', 'rc_slab_200', 'ri_eps_150'];
            } else if (Array.isArray(state.pie.roof) && state.pie.roof[0] === 'rcov_bitumen') {
              state.pie.roof = ['rcov_metal', 'rc_rafter_200', 'ri_wool_150'];
            }
            saveState(); closeModal(); renderActiveTab();
          };
        }
      );

    } else if (slot === 'floor') {
      openModal('Карточка: Пол',
        '<div style="font-size:13px">Площадь пола 1-го этажа: <b>' + geom.floorArea + ' м²</b><br>' +
        'Основание: <b>' + (state.cards.socle ? ('Над подвалом ' + geom.socleJoint.contactArea + ' м² + по грунту ' + geom.socleJoint.floorGroundArea + ' м²') : 'По грунту') + '</b><br>' +
        '<small style="color:var(--text-muted)">Конструктив и пирог утепления пола настраиваются во 2-й вкладке «Теплоконтур».</small></div>' +
        '<button type="button" id="ok-floor" class="btn btn-primary btn-block">Понятно</button>',
        function (b) { b.querySelector('#ok-floor').onclick = closeModal; }, true
      );
    } else if (slot === 'overhang') {
      if (!state.cards.upper || geom.overhangArea <= 0) {
        openModal('Карточка: Перекрытие (консоль)',
          '<div style="font-size:13px;line-height:1.5">Эта карточка автоматически активируется, когда <b>2-й этаж / Мансарда</b> выступает за контур 1-го этажа (площадь 2-го этажа больше 1-го или задан сдвиг в стыке).<br><br>' +
          '<span style="color:var(--text-muted)">После появления консоли на 2-й вкладке «Теплоконтур» откроется индивидуальный 3-слойный пирог утепления этого перекрытия.</span></div>' +
          '<button type="button" id="ok-over" class="btn btn-primary btn-block">Понятно</button>',
          function (b) { b.querySelector('#ok-over').onclick = closeModal; }, true
        );
      } else {
        openUpperJointModal();
      }
	  
	      } else if (slot === 'socleOut') {
      var annexAreaSum = (geom.annexLeft.enabled ? geom.annexLeft.area : 0) + (geom.annexRight.enabled ? geom.annexRight.area : 0);
      var socOutArea = geom.socleJoint ? geom.socleJoint.socleOutArea : 0;
      if (annexAreaSum <= 0 && socOutArea <= 0) {
        openModal('Карточка: Отмостка / Терраса',
          '<div style="font-size:13px;line-height:1.5">Эта карточка автоматически активируется, когда добавлен <b>Пристрой</b> или <b>Подвал</b> выступает за контур 1-го этажа.<br><br>' +
          '<span style="color:var(--text-muted)">Во 2-й вкладке «Теплоконтур» здесь настраивается 3-слойный пирог основания пола пристройки и перекрытия выступающего подвала.</span></div>' +
          '<button type="button" id="ok-socout" class="btn btn-primary btn-block">Понятно</button>',
          function (b) { b.querySelector('#ok-socout').onclick = closeModal; }, true
        );
      } else if (socOutArea > 0) {
        openSocleJointModal();
      } else {
        openModal('Карточка: Отмостка / Терраса',
          '<div style="font-size:13px;line-height:1.5">Площадь основания пристроев: <b>' + annexAreaSum + ' м²</b>.<br><br>' +
          '<span style="color:var(--text-muted)">Пирог утепления этого перекрытия настраивается во 2-й вкладке «Теплоконтур» и напрямую влияет на теплопотери пристройки и мощность её радиатора.</span></div>' +
          '<button type="button" id="ok-socout" class="btn btn-primary btn-block">Понятно</button>',
          function (b) { b.querySelector('#ok-socout').onclick = closeModal; }, true
        );
      }
     } else if (slot === 'upper') {
      var curUpFormId = state.upper.formId || state.house.formId || 'square';
      var upFormOpts = forms.map(function (f) {
        return '<option value="' + f.id + '" ' + (curUpFormId === f.id ? 'selected' : '') + '>' + f.name + ' (' + f.desc + ')</option>';
      }).join('');
      var isMans = state.upper.type === 'mansard';

      openModal('Карточка: 2-й этаж / Мансарда',
        '<div class="form-group"><label class="form-label">Тип надстройки</label>' +
          '<select id="inp-utype" class="form-select">' +
            '<option value="floor2" ' + (!isMans ? 'selected' : '') + '>Полноценный 2-й этаж</option>' +
            '<option value="mansard" ' + (isMans ? 'selected' : '') + '>Жилая мансарда</option>' +
          '</select></div>' +
        '<div class="form-group"><label class="form-label">Конфигурация (форма) 2-го этажа</label>' +
          '<select id="inp-uform" class="form-select">' + upFormOpts + '</select></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
          '<div class="form-group"><label class="form-label">Площадь (м²)</label><input type="number" id="inp-uarea" class="form-input" value="' + (state.upper.area || state.house.area) + '"></div>' +
          '<div id="uh-wrap" class="form-group" style="display:' + (isMans ? 'none' : 'flex') + '"><label class="form-label">Высота стен (м)</label><input type="number" step="0.1" id="inp-uh" class="form-input" value="' + (state.upper.height || 2.7) + '"></div>' +
        '</div>' +
        (state.cards.upper ? '<button type="button" id="btn-u-joint" class="btn btn-outline btn-block">📐 Стык с 1-м этажом и пристроем (примыкание: ' + geom.upperJoint.contactArea + ' м²)</button>' : '') +
        '<button type="button" id="save-up" class="btn btn-primary btn-block">Сохранить карточку</button>',
        function (b) {
          var uTypeEl = b.querySelector('#inp-utype');
          var uhWrap = b.querySelector('#uh-wrap');
          uTypeEl.onchange = function () { uhWrap.style.display = uTypeEl.value === 'mansard' ? 'none' : 'flex'; };

          var jBtn = b.querySelector('#btn-u-joint');
          if (jBtn) jBtn.onclick = function () { openUpperJointModal(function () { openSlotModal('upper'); }); };

          b.querySelector('#save-up').onclick = function () {
            state.cards.upper = true;
            state.upper.type = uTypeEl.value;
            state.upper.formId = b.querySelector('#inp-uform').value;
            state.upper.area = Math.max(10, Number(b.querySelector('#inp-uarea').value) || state.house.area);
            state.upper.height = Math.max(1.0, Number(b.querySelector('#inp-uh').value) || 2.7);
            saveState(); closeModal(); renderActiveTab();
          };
        }
      );
    } else if (slot === 'windows') {
      openModal('Карточка: Остекление',
        '<div class="form-group"><label class="form-label">Общая площадь остекления (м²)</label>' +
          '<input type="number" step="0.5" id="inp-warea" class="form-input" value="' + state.house.windowsArea + '"></div>' +
        '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">' +
          '<div class="form-group"><label class="form-label">Кол-во</label><input type="number" id="inp-wc" class="form-input" value="' + state.house.winCount + '"></div>' +
          '<div class="form-group"><label class="form-label">Шир.(м)</label><input type="number" step="0.1" id="inp-ww" class="form-input" value="' + state.house.winW + '"></div>' +
          '<div class="form-group"><label class="form-label">Выс.(м)</label><input type="number" step="0.1" id="inp-wh" class="form-input" value="' + state.house.winH + '"></div>' +
        '</div>' +
        '<button type="button" id="save-w1" class="btn btn-primary btn-block">Сохранить по площади</button>' +
        '<button type="button" id="save-w2" class="btn btn-outline btn-block">Рассчитать по шт. × Ш × В</button>',
        function (b) {
          b.querySelector('#save-w1').onclick = function () {
            state.cards.windows = true; state.house.windowsMode = 'area';
            state.house.windowsArea = Math.max(0.5, Number(b.querySelector('#inp-warea').value) || 18);
            saveState(); closeModal(); renderActiveTab();
          };
          b.querySelector('#save-w2').onclick = function () {
            state.cards.windows = true; state.house.windowsMode = 'count';
            state.house.winCount = Math.max(1, Number(b.querySelector('#inp-wc').value) || 8);
            state.house.winW = Math.max(0.2, Number(b.querySelector('#inp-ww').value) || 1.4);
            state.house.winH = Math.max(0.2, Number(b.querySelector('#inp-wh').value) || 1.5);
            saveState(); closeModal(); renderActiveTab();
          };
        }
      );
    } else if (slot === 'doors') {
      openModal('Карточка: Двери',
        '<div class="form-group"><label class="form-label">Количество глухих наружных дверей (шт)</label>' +
          '<input type="number" id="inp-dc" class="form-input" value="' + state.house.doorsCount + '" min="1" max="10"></div>' +
        '<button type="button" id="save-d" class="btn btn-primary btn-block">Сохранить карточку</button>',
        function (b) {
          b.querySelector('#save-d').onclick = function () {
            state.cards.doors = true; state.house.doorsCount = Math.max(1, Number(b.querySelector('#inp-dc').value) || 1);
            saveState(); closeModal(); renderActiveTab();
          };
        }
      );
    } else if (slot === 'socle') {
      openModal('Карточка: Подвал / Цоколь',
        '<div class="form-group"><label class="form-label">Режим подвала</label>' +
          '<select id="inp-sh" class="form-select"><option value="0" ' + (!state.socle.heated ? 'selected' : '') + '>Неотапливаемый</option><option value="1" ' + (state.socle.heated ? 'selected' : '') + '>Отапливаемый</option></select></div>' +
        '<div class="form-group"><label class="form-label">Площадь подвала (м²)</label><input type="number" id="inp-sa" class="form-input" value="' + (state.socle.area || state.house.area) + '"></div>' +
        (state.cards.socle ? '<button type="button" id="btn-s-joint" class="btn btn-outline btn-block">📐 Стык с 1-м этажом и пристроем (примыкание: ' + geom.socleJoint.contactArea + ' м²)</button>' : '') +
        '<button type="button" id="save-s" class="btn btn-primary btn-block">Сохранить карточку</button>',
        function (b) {
          var jBtn = b.querySelector('#btn-s-joint');
          if (jBtn) jBtn.onclick = function () { openSocleJointModal(function () { openSlotModal('socle'); }); };

          b.querySelector('#save-s').onclick = function () {
            state.cards.socle = true; state.socle.heated = b.querySelector('#inp-sh').value === '1';
            state.socle.area = Math.max(10, Number(b.querySelector('#inp-sa').value) || state.house.area);
            saveState(); closeModal(); renderActiveTab();
          };
        }
      );
    } else if (slot === 'annexLeft' || slot === 'annexRight') {
      var isLeft = slot === 'annexLeft';
      var obj = isLeft ? state.annexLeft : state.annexRight;
      var aTypes = window.DLC_ANNEX_TYPES || [];
      var curTypeId = obj.typeId || 'garage';
      var typeOpts = aTypes.map(function (t) {
        return '<option value="' + t.id + '" ' + (curTypeId === t.id ? 'selected' : '') + '>' + t.name + ' (k=' + t.mult + ')</option>';
      }).join('');

      openModal('Карточка: ' + (isLeft ? 'Пристрой 1' : 'Пристрой 2'),
        '<div class="form-group"><label class="form-label">Тип пристройки (поправка на ворота / остекление)</label>' +
          '<select id="inp-atype" class="form-select">' + typeOpts + '</select></div>' +
        '<div id="custom-mult-wrap" class="form-group" style="display:' + (curTypeId === 'custom' ? 'flex' : 'none') + '">' +
          '<label class="form-label">Поправочный коэффициент теплопотерь (k)</label>' +
          '<input type="number" step="0.05" min="0.5" max="5" id="inp-amult" class="form-input" value="' + (obj.customMult || 1.2) + '"></div>' +
        '<div class="form-group"><label class="form-label">Название на карточке</label>' +
          '<input type="text" id="inp-aname" class="form-input" value="' + (obj.name || 'Гараж') + '"></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
          '<div class="form-group"><label class="form-label">Площадь (м²)</label><input type="number" id="inp-aarea" class="form-input" value="' + (obj.area || 24) + '"></div>' +
          '<div class="form-group"><label class="form-label">Общая стена с домом (м²)</label><input type="number" id="inp-ashared" class="form-input" value="' + (obj.sharedWallArea || 12) + '"></div>' +
        '</div>' +
        '<div class="form-group"><label class="form-label">Режим отопления</label>' +
          '<select id="inp-aheat" class="form-select">' +
            '<option value="1" ' + (obj.heated ? 'selected' : '') + '>Отапливаемый пристрой</option>' +
            '<option value="0" ' + (!obj.heated ? 'selected' : '') + '>Неотапливаемый (буферная зона)</option>' +
          '</select></div>' +
        '<button type="button" id="save-annex" class="btn btn-primary btn-block">Сохранить карточку</button>',
        function (b) {
          var typeEl = b.querySelector('#inp-atype');
          var nameEl = b.querySelector('#inp-aname');
          var multWrap = b.querySelector('#custom-mult-wrap');
          typeEl.onchange = function () {
            var found = aTypes.find(function (x) { return x.id === typeEl.value; });
            multWrap.style.display = typeEl.value === 'custom' ? 'flex' : 'none';
            if (found && typeEl.value !== 'custom') nameEl.value = found.name.split(' (')[0];
          };
          b.querySelector('#save-annex').onclick = function () {
            state.cards[slot] = true; obj.enabled = true; obj.typeId = typeEl.value;
            obj.customMult = Math.max(0.5, Number(b.querySelector('#inp-amult').value) || 1.2);
            obj.name = nameEl.value.trim() || 'Пристрой';
            obj.area = Math.max(4, Number(b.querySelector('#inp-aarea').value) || 24);
            obj.sharedWallArea = Math.max(0, Number(b.querySelector('#inp-ashared').value) || 12);
            obj.heated = b.querySelector('#inp-aheat').value === '1';
            saveState(); closeModal(); renderActiveTab();
          };
        }
      );
    }
  }

  function openTab2ZoneModal(zone) {
      var pieZones = {
      wall1: 'Пирог стен 1-го этажа',
      upper: 'Пирог стен 2-го этажа',
      socle: 'Пирог стен подвала',
      annexLeft: 'Пирог пристроя 1',
      annexRight: 'Пирог пристроя 2',
      roof: 'Пирог крыши / мансарды',
      floor: 'Пирог пола 1-го этажа',
      overhang: 'Пирог: Консоль / Балкон',
      socleOut: 'Пирог: Отмостка / Терраса'
    };


    if (pieZones[zone]) {
      if (zone === 'upper' && state.upper.type === 'mansard') { openTab2ZoneModal('roof'); return; }
      if (zone === 'annexLeft' || zone === 'annexRight') {
        var anObj = zone === 'annexLeft' ? state.annexLeft : state.annexRight;
        var meta = window.WarmEngine.getAnnexTypeMeta(anObj);
        if (meta.useWindowR) {
          var curWinId = anObj.windowId || state.pie.windowId;
          var winList = (window.DLC_MATERIALS.windows || []).concat(
            (state.customMaterials || []).filter(function (m) { return m.targetField === 'windowId'; })
          );
          var winHtml =
            '<div style="font-size:12px;color:var(--text-muted);margin-bottom:4px">Остекление стен и кровли пристроя (коэфф. k = ' + meta.mult + '):</div>' +
            '<div style="display:flex;flex-direction:column;gap:7px">' +
            winList.map(function (item) {
              var sel = curWinId === item.id ? 'style="border-color:var(--primary);background:var(--primary-light)"' : '';
              return '<button type="button" class="iso-badge-btn" ' + sel + ' data-pick-anwin="' + item.id + '">' +
                '<span class="b-txt"><b>' + item.name + '</b><small>R = ' + item.r + ' м²·°С/Вт</small></span></button>';
            }).join('') +
            '<button type="button" class="btn btn-outline btn-block" id="btn-add-anwin">+ Добавить свой вариант</button></div>';

          openModal(anObj.name || 'Остекление зимнего сада', winHtml, function (b) {
            b.querySelectorAll('[data-pick-anwin]').forEach(function (btn) {
              btn.onclick = function () { anObj.windowId = btn.getAttribute('data-pick-anwin'); saveState(); closeModal(); renderActiveTab(); };
            });
            b.querySelector('#btn-add-anwin').onclick = function () { openAddMaterialModal('windowId', function () { openTab2ZoneModal(zone); }); };
          });
          return;
        }
      }
      var pieKey = zone === 'upper' ? 'upperWall' : zone;
      renderPieEditor(pieKey, pieZones[zone]);
      return;
    }

    var map = {
      windows: { title: 'Выбор остекления', list: (window.DLC_MATERIALS.windows || []), field: 'windowId' },
      doors: { title: 'Входные двери', list: (window.DLC_MATERIALS.doors || []), field: 'doorId' }
    };
    var cfg = map[zone];
    if (!cfg) return;
    var fullList = cfg.list.concat((state.customMaterials || []).filter(function (m) { return m.targetField === cfg.field; }));
    var html = '<div style="display:flex;flex-direction:column;gap:7px">' + fullList.map(function (item) {
      var sel = state.pie[cfg.field] === item.id ? 'style="border-color:var(--primary);background:var(--primary-light)"' : '';
      return '<button type="button" class="iso-badge-btn" ' + sel + ' data-pick-mat="' + item.id + '"><span class="b-txt"><b>' + item.name + '</b><small>R = ' + item.r + ' м²·°С/Вт</small></span></button>';
    }).join('') + '<button type="button" class="btn btn-outline btn-block" id="btn-add-smat">+ Добавить свой вариант</button></div>';

    openModal(cfg.title, html, function (b) {
      b.querySelectorAll('[data-pick-mat]').forEach(function (btn) {
        btn.onclick = function () { state.pie[cfg.field] = btn.getAttribute('data-pick-mat'); saveState(); closeModal(); renderActiveTab(); };
      });
      b.querySelector('#btn-add-smat').onclick = function () { openAddMaterialModal(cfg.field, function () { openTab2ZoneModal(zone); }); };
    });
  }

  function renderPieEditor(pieKey, title) {
    if (!Array.isArray(state.pie[pieKey])) {
      state.pie[pieKey] = pieKey === 'roof'
        ? (state.roof && state.roof.type === 'flat' ? ['rcov_bitumen', 'rc_slab_200', 'ri_eps_150'] : ['rcov_metal', 'rc_rafter_200', 'ri_wool_150'])
        : ['fc_slab_200', 'fi_eps_50', ''];
    }
    var layers = state.pie[pieKey];
    var db = window.DLC_MATERIALS;
    var customAll = state.customMaterials || [];

    var slotsHtml = '';
    for (var idx = 0; idx < 3; idx++) {
      var curId = layers[idx] || '';
      var pool = [];
      var layerLabel = '';

      if (pieKey === 'roof') {
        if (idx === 0) {
          layerLabel = 'Слой 1 (покрытие крыши)';
          pool = (db.roofCover || []).concat(customAll.filter(function (m) { return m.type === 'cover'; }));
        } else if (idx === 1) {
          layerLabel = 'Слой 2 (система)';
          pool = (db.roofCore || []).concat(customAll.filter(function (m) { return m.type === 'core'; }));
        } else {
          layerLabel = 'Слой 3 (утеплитель)';
          pool = (db.roofInsul || []).concat(customAll.filter(function (m) { return m.type === 'insul'; }));
        }
      } else {
        var isFloorLike = (pieKey === 'floor' || pieKey === 'overhang' || pieKey === 'socleOut');
        var corePool = isFloorLike ? (db.floorCore || []) : (db.wallCore || []);
        var insulPool = isFloorLike ? (db.floorInsul || []) : (db.insulation || []);
        var cores = corePool.concat(customAll.filter(function (m) { return m.type === 'core'; }));
        var insuls = insulPool.concat(customAll.filter(function (m) { return m.type === 'insul'; }));
        layerLabel = 'Слой ' + (idx + 1) + (idx === 0 ? ' (основание)' : ' (утеплитель)');
        pool = idx === 0 ? cores : insuls.concat(cores);
      }

      var opts = '<option value="">— Пустой слой —</option>' + pool.map(function (m) {
        var ico = m.type === 'cover' ? '🛡️ ' : (m.type === 'core' ? '🧱 ' : '🟨 ');
        return '<option value="' + m.id + '" ' + (curId === m.id ? 'selected' : '') + '>' + ico + m.name + ' (R=' + m.r + ')</option>';
      }).join('');

      var canClear = pieKey === 'roof' ? !!curId : (idx > 0 && !!curId);
      slotsHtml += '<div class="form-group"><label class="form-label">' + layerLabel + '</label>' +
        '<div style="display:flex;gap:6px"><select class="form-select" data-layer-idx="' + idx + '">' + opts + '</select>' +
        (canClear ? '<button type="button" class="btn btn-danger" data-clear-layer="' + idx + '">✕</button>' : '') + '</div></div>';
    }

    openModal(title, window.RenderUI.buildPieVisualizerHtml(layers, customAll) + slotsHtml +
      '<button type="button" class="btn btn-outline btn-block" id="btn-new-wmat">+ Новый материал</button>' +
      '<button type="button" class="btn btn-primary btn-block" id="btn-done-pie">Готово</button>',
      function (b) {
        b.querySelectorAll('[data-layer-idx]').forEach(function (s) {
          s.onchange = function () { state.pie[pieKey][Number(s.getAttribute('data-layer-idx'))] = s.value; saveState(); renderPieEditor(pieKey, title); renderActiveTab(); };
        });
        b.querySelectorAll('[data-clear-layer]').forEach(function (btn) {
          btn.onclick = function () { state.pie[pieKey][Number(btn.getAttribute('data-clear-layer'))] = ''; saveState(); renderPieEditor(pieKey, title); renderActiveTab(); };
        });
        b.querySelector('#btn-new-wmat').onclick = function () { openAddMaterialModal(null, function () { renderPieEditor(pieKey, title); }); };
        b.querySelector('#btn-done-pie').onclick = closeModal;

        if (pieKey === 'overhang' || pieKey === 'socle' || (pieKey === 'roof' && state.cards.upper && state.upper.type === 'mansard')) {
          var hdr = document.querySelector('.modal-header');
          var clsBtn = document.getElementById('modal-close');
          if (hdr && clsBtn && !document.getElementById('modal-k-btn')) {
            var kBtn = document.createElement('button');
            kBtn.type = 'button'; kBtn.id = 'modal-k-btn'; kBtn.className = 'modal-k-btn';
            kBtn.textContent = 'k';
            kBtn.title = pieKey === 'socle' ? 'Коэффициенты перекрытия подвала' : 'Коэффициенты консоли 2-го этажа';
            kBtn.onclick = function () {
              if (pieKey === 'socle') {
                openSocleKModal(function () { renderPieEditor(pieKey, title); });
              } else {
                openUpperKModal(function () { renderPieEditor(pieKey, title); });
              }
            };
            hdr.insertBefore(kBtn, clsBtn);
          }
        }
      }
    );
  }

  function openVentilationModal() {  
    if (!state.boiler.vent) {
      state.boiler.vent = { mode: 'volume', recType: 'natural', people: 3, airRate: 0.35, manualFlow: 120, infiltration: true };
    }
    var vObj = state.boiler.vent;
    var tOut = Number(state.boiler.outdoorTemp) || -20;
    var targetIn = Number(state.boiler.targetIndoorTemp) || 23;
    var dT = Math.max(0, targetIn - tOut);
    var g = window.WarmEngine.calcGeometry(state);
    var vent = window.WarmEngine.calcVentilation(state, g, dT);

    var mode = vent.mode;
    var peopleVal = Math.max(1, Math.min(12, Number(vObj.people) || 3));
    var rateVal = Math.max(0.1, Math.min(1.5, Number(vObj.airRate) || 0.35));
    var manVal = vent.flowM3h;

    var sliderCfg = mode === 'people'
      ? { min: 1, max: 12, step: 1, val: peopleVal, label: peopleVal + ' чел. (×60 м³/ч)' }
      : (mode === 'volume'
          ? { min: 0.1, max: 1.5, step: 0.05, val: rateVal, label: rateVal + ' об/ч (от ' + vent.volume + ' м³)' }
          : { min: 0, max: 600, step: 10, val: manVal, label: manVal + ' м³/ч (вручную)' });

    var tabStyle = function (act) {
      return act
        ? 'flex:1;padding:6px;font-size:12px;font-weight:700;border:1px solid var(--primary);background:var(--primary);color:#fff;border-radius:8px;cursor:pointer'
        : 'flex:1;padding:6px;font-size:12px;font-weight:600;border:1px solid var(--border);background:var(--bg-soft);color:var(--text-main);border-radius:8px;cursor:pointer';
    };

    openModal('Вентиляция и инфильтрация',
      '<div class="pie-r-summary">Теплопотери вентиляции (при ΔT=' + dT + '°): <strong>' + vent.ventLossKw + ' кВт</strong></div>' +
      '<div class="form-group"><label class="form-label">Система вентиляции и рекуперация</label>' +
        '<select id="vm-rec" class="form-select">' +
          '<option value="natural" ' + (vent.recType === 'natural' ? 'selected' : '') + '>Естественная / приточные клапаны (КПД 0%)</option>' +
          '<option value="plate" ' + (vent.recType === 'plate' ? 'selected' : '') + '>ПВУ пластинчатый рекуператор (КПД 65%)</option>' +
          '<option value="rotary" ' + (vent.recType === 'rotary' ? 'selected' : '') + '>ПВУ роторный / энтальпийный (КПД 80%)</option>' +
        '</select></div>' +
      '<div class="form-group"><label class="form-label">Способ расчёта расхода (отапл. объём: ' + vent.volume + ' м³)</label>' +
        '<div style="display:flex;gap:6px">' +
          '<button type="button" data-vm-mode="volume" style="' + tabStyle(mode === 'volume') + '">По объёму</button>' +
          '<button type="button" data-vm-mode="people" style="' + tabStyle(mode === 'people') + '">По людям</button>' +
          '<button type="button" data-vm-mode="manual" style="' + tabStyle(mode === 'manual') + '">м³/ч</button>' +
        '</div></div>' +
      '<div class="form-group">' +
        '<div style="display:flex;justify-content:space-between"><label class="form-label">Расход притока</label><b style="font-size:12.5px">' + sliderCfg.label + '</b></div>' +
        '<input type="range" id="vm-rng" min="' + sliderCfg.min + '" max="' + sliderCfg.max + '" step="' + sliderCfg.step + '" value="' + sliderCfg.val + '">' +
      '</div>' +
      '<label style="display:flex;align-items:center;gap:8px;font-size:12.5px;cursor:pointer">' +
        '<input type="checkbox" id="vm-inf" ' + (vent.useInfiltration ? 'checked' : '') + '>' +
        '<span>Учитывать инфильтрацию окон и дверей (' + vent.infFlowM3h + ' м³/ч по СП 50)</span>' +
      '</label>' +
      '<button type="button" id="vm-ok" class="btn btn-primary btn-block">Готово</button>',
      function (b) {
        b.querySelector('#vm-rec').onchange = function (e) { vObj.recType = e.target.value; saveState(); renderActiveTab(); openVentilationModal(); };
        b.querySelectorAll('[data-vm-mode]').forEach(function (btn) {
          btn.onclick = function () { vObj.mode = btn.getAttribute('data-vm-mode'); saveState(); renderActiveTab(); openVentilationModal(); };
        });
        b.querySelector('#vm-rng').oninput = function (e) {
          var val = Number(e.target.value) || 0;
          if (vObj.mode === 'people') vObj.people = val;
          else if (vObj.mode === 'volume') vObj.airRate = val;
          else vObj.manualFlow = val;
          saveState(); renderActiveTab(); openVentilationModal();
        };
        b.querySelector('#vm-inf').onchange = function (e) { vObj.infiltration = e.target.checked; saveState(); renderActiveTab(); openVentilationModal(); };
        b.querySelector('#vm-ok').onclick = closeModal;
      }
    );
  }
 
  function openAnnexRadiatorModal(annexKey) {
    var radId = annexKey === 'annexLeft' ? 'rad_annexLeft' : 'rad_annexRight';
    var aSt = state[annexKey];
    if (!aSt || !aSt.enabled || aSt.heated) return;

    var tOut = Number(state.boiler.outdoorTemp) || -20;
    var targetIn = Number(state.boiler.targetIndoorTemp) || 23;
    var curTemp = Number(state.boiler.consumerValues[radId]);
    if (isNaN(curTemp)) curTemp = 8;

    var env = window.WarmEngine.calcHeatLossAtTemp(state, targetIn, tOut);
    var r = env.rValues;
    var rWallVal = annexKey === 'annexLeft' ? r.annexLeft : r.annexRight;
    var info = window.WarmEngine.getAnnexRadiatorInfo(state, annexKey, targetIn, tOut);
    var aName = aSt.name || (annexKey === 'annexLeft' ? 'Пристрой 1' : 'Пристрой 2');

    openModal('Радиатор: ' + aName,
      '<div class="pie-r-summary">Теплосъём радиатора (при t<sub>нар</sub>=' + tOut + '°): <strong id="rad-kw-lbl">' + info.kw + ' кВт</strong></div>' +
      '<div style="font-size:12px;line-height:1.5;color:var(--text-muted);background:var(--bg-soft);padding:8px 10px;border-radius:10px;border:1px solid var(--border)">' +
        'Утепление пристройки (<b>' + aSt.area + ' м²</b>):<br>' +
        '• Стены: <b>R = ' + rWallVal + '</b> · Крыша: <b>R = ' + r.roof + '</b> · Отмостка/Терраса: <b>R = ' + (r.socleOut || r.floor) + '</b><br>' +
        '• Теплоприток от дома через общую стену: <b id="rad-house-lbl">' + Math.round(info.heatFromHouseW) + ' Вт</b>' +
      '</div>' +
      '<div class="form-group">' +
        '<div style="display:flex;justify-content:space-between">' +
          '<label class="form-label">Расчётная температура в пристройке</label>' +
          '<b id="rad-temp-lbl" style="font-size:13px;color:var(--primary)">' + (curTemp <= 0 ? 'Выкл (0 °C)' : ('+' + curTemp + ' °C')) + '</b>' +
        '</div>' +
        '<input type="range" id="rad-rng" min="0" max="22" step="1" value="' + curTemp + '">' +
        '<div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--text-muted)"><span>0° (Выкл)</span><span>+5° (Антизамерз.)</span><span>+15°</span><span>+22°</span></div>' +
      '</div>' +
      '<button type="button" id="rad-ok" class="btn btn-primary btn-block">Готово</button>',
      function (b) {
        var rng = b.querySelector('#rad-rng');
        var tLbl = b.querySelector('#rad-temp-lbl');
        var kwLbl = b.querySelector('#rad-kw-lbl');
        var hLbl = b.querySelector('#rad-house-lbl');

        rng.oninput = function () {
          var v = Number(rng.value) || 0;
          state.boiler.consumerValues[radId] = v;
          var updated = window.WarmEngine.getAnnexRadiatorInfo(state, annexKey, targetIn, tOut);
          tLbl.textContent = v <= 0 ? 'Выкл (0 °C)' : ('+' + v + ' °C');
          kwLbl.textContent = updated.kw + ' кВт';
          hLbl.textContent = Math.round(updated.heatFromHouseW) + ' Вт';
          saveState();
          renderActiveTab();
        };
        b.querySelector('#rad-ok').onclick = closeModal;
      }
    );
  }

  function openAddBoilerModal(mode) {
    var isSrc = mode === 'src';
    var db = window.DLC_BOILERS || { sources: [], consumers: [] };
    var added = state.boiler.addedCards || {};
    var items = isSrc
      ? (db.sources || []).filter(function (x) { return !added[x.id]; })
      : (db.consumers || []).filter(function (x) { return x.id !== 'vent_base' && !added[x.id]; });

    var annexRads = [];
    if (!isSrc) {
      ['annexLeft', 'annexRight'].forEach(function (aKey) {
        var radId = 'rad_' + aKey;
        var aSt = state[aKey];
        if (state.cards && state.cards[aKey] && aSt && aSt.enabled && !aSt.heated && !added[radId]) {
          annexRads.push({
            id: radId,
            annexKey: aKey,
            name: 'Радиатор: ' + (aSt.name || (aKey === 'annexLeft' ? 'Пристрой 1' : 'Пристрой 2')),
            area: aSt.area || 20
          });
        }
      });
    }

    var radsHtml = annexRads.map(function (rItem) {
      return '<button type="button" class="iso-badge-btn consumer-border" data-add-rad="' + rItem.annexKey + '">' +
        window.RenderBoiler.getEquipSvg('radiator') +
        '<span class="b-txt"><b>' + rItem.name + '</b><small style="color:#EA580C">Догрев пристройки (' + rItem.area + ' м²)</small></span>' +
      '</button>';
    }).join('');

    var dlcHtml = '<div style="display:flex;flex-direction:column;gap:6px;max-height:42dvh;overflow-y:auto">' +
      radsHtml +
      items.map(function (it) {
        return '<button type="button" class="iso-badge-btn ' + (isSrc ? 'source-border' : 'consumer-border') + '" data-add-dlc="' + it.id + '">' +
          window.RenderBoiler.getEquipSvg(it.iconType || (isSrc ? 'gas' : 'boiler_gvs')) +
          '<span class="b-txt"><b>' + it.name + '</b><small style="color:' + (isSrc ? '#16A34A' : '#EA580C') + '">' + (isSrc ? ('+' + it.powerKw + ' кВт') : it.unit) + '</small></span>' +
        '</button>';
      }).join('') + '</div>';

    var customForm = isSrc
      ? '<div class="form-group"><label class="form-label">Название котла</label><input type="text" id="bs-n" class="form-input" placeholder="Напр: Пеллетный 25 кВт"></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
          '<div class="form-group"><label class="form-label">Иконка</label><select id="bs-ico" class="form-select"><option value="gas">Газовый котёл</option><option value="electric">Электрический</option><option value="solid">Твердотопливный</option><option value="geo">Геоконтур</option></select></div>' +
          '<div class="form-group"><label class="form-label">Мощность (кВт)</label><input type="number" id="bs-k" class="form-input" value="20"></div>' +
        '</div><button type="button" id="bs-ok" class="btn btn-primary btn-block">Добавить свой источник</button>'
      : '<div class="form-group"><label class="form-label">Название потребителя</label><input type="text" id="bc-n" class="form-input" placeholder="Напр: Теплица"></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
          '<div class="form-group"><label class="form-label">Иконка</label><select id="bc-ico" class="form-select"><option value="boiler_gvs">Бойлер</option><option value="banya">Баня</option><option value="pool">Бассейн</option><option value="snowmelt">Снеготаяние</option><option value="vent">Вентиляция</option></select></div>' +
          '<div class="form-group"><label class="form-label">кВт на 1 ед.</label><input type="number" step="0.01" id="bc-k" class="form-input" value="0.15"></div>' +
        '</div><button type="button" id="bc-ok" class="btn btn-primary btn-block">Добавить своего потребителя</button>';

    var hasAnyList = items.length > 0 || annexRads.length > 0;

    openModal(isSrc ? 'Добавить источник тепла' : 'Добавить потребителя',
      (hasAnyList ? '<div class="form-label">Из справочника и контуров дома:</div>' + dlcHtml : '') +
      '<div style="border-top:1px solid var(--border);padding-top:8px;display:flex;flex-direction:column;gap:8px">' + customForm + '</div>',
      function (b) {
        b.querySelectorAll('[data-add-rad]').forEach(function (btn) {
          btn.onclick = function () {
            var aKey = btn.getAttribute('data-add-rad');
            var radId = 'rad_' + aKey;
            if (!state.boiler.addedCards) state.boiler.addedCards = {};
            state.boiler.addedCards[radId] = true;
            state.boiler.consumerValues[radId] = 8;
            saveState();
            renderActiveTab();
            openAnnexRadiatorModal(aKey);
          };
        });
        b.querySelectorAll('[data-add-dlc]').forEach(function (btn) {
          btn.onclick = function () {
            var id = btn.getAttribute('data-add-dlc');
            if (!state.boiler.addedCards) state.boiler.addedCards = {};
            state.boiler.addedCards[id] = true;
            if (isSrc) { state.boiler.activeSources[id] = true; }
            else {
              var found = (db.consumers || []).find(function (x) { return x.id === id; });
              state.boiler.consumerValues[id] = (found && found.defaultValue) ? found.defaultValue : 50;
            }
            saveState(); closeModal(); renderActiveTab();
          };
        });
        var okSrc = b.querySelector('#bs-ok');
        if (okSrc) okSrc.onclick = function () {
          var n = b.querySelector('#bs-n').value.trim(); if (!n) return;
          var id = 'cs_' + Date.now();
          state.boiler.customSources.push({ id: id, name: n, iconType: b.querySelector('#bs-ico').value, powerKw: Number(b.querySelector('#bs-k').value) || 15, minModulation: 0.3, efficiency: 0.92 });
          state.boiler.activeSources[id] = true; saveState(); closeModal(); renderActiveTab();
        };
        var okCons = b.querySelector('#bc-ok');
        if (okCons) okCons.onclick = function () {
          var n = b.querySelector('#bc-n').value.trim(); if (!n) return;
          var id = 'cc_' + Date.now();
          state.boiler.customConsumers.push({ id: id, name: n, iconType: b.querySelector('#bc-ico').value, unit: 'ед.', min: 0, max: 150, step: 5, defaultValue: 10, kwPerUnit: Math.max(0.01, Number(b.querySelector('#bc-k').value) || 0.1) });
          state.boiler.consumerValues[id] = 10; saveState(); closeModal(); renderActiveTab();
        };
      }
    );
  }

  function openAddMaterialModal(targetField, onBack) {
    var isPie = !targetField;
    openModal('Новый материал',
      '<div class="form-group"><label class="form-label">Название</label><input type="text" id="nm-name" class="form-input" placeholder="Напр: Арболит 300 мм / Фальц"></div>' +
      (isPie
        ? '<div class="form-group"><label class="form-label">Тип слоя</label><select id="nm-type" class="form-select">' +
            '<option value="core">🧱 Каркас / основание</option>' +
            '<option value="insul">🟨 Утеплитель</option>' +
            '<option value="cover">🛡️ Покрытие крыши</option>' +
          '</select></div>'
        : '') +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
        '<div class="form-group"><label class="form-label">Толщина (мм)</label><input type="number" id="nm-thick" class="form-input" value="100"></div>' +
        '<div class="form-group"><label class="form-label">Сопротивление R</label><input type="number" step="0.01" id="nm-r" class="form-input" value="2.50"></div>' +
      '</div><button type="button" id="nm-save" class="btn btn-primary btn-block">Сохранить</button>',
      function (b) {
        var typeEl = b.querySelector('#nm-type');
        var thickEl = b.querySelector('#nm-thick');
        var rEl = b.querySelector('#nm-r');
        if (typeEl) {
          typeEl.onchange = function () {
            if (typeEl.value === 'cover') {
              thickEl.value = 10;
              rEl.value = 0.05;
            } else if (typeEl.value === 'insul') {
              thickEl.value = 100;
              rEl.value = 2.50;
            } else {
              thickEl.value = 200;
              rEl.value = 1.25;
            }
          };
        }
        b.querySelector('#nm-save').onclick = function () {
          var name = b.querySelector('#nm-name').value.trim();
          if (!name) return;
          var matType = isPie ? typeEl.value : 'simple';
          var minR = matType === 'cover' ? 0.01 : 0.05;
          state.customMaterials.push({
            id: 'cust_' + Date.now(),
            name: name,
            type: matType,
            targetField: targetField || '',
            thickness: Math.max(1, Number(thickEl.value) || 100),
            r: Math.max(minR, Number(rEl.value) || minR)
          });
          saveState();
          if (onBack) onBack();
        };
      }
    );
  }

  function openCityModal() {
    var cities = window.DLC_CITIES || [];
    openModal('Выбор региона', '<input type="text" id="c-q" class="form-input" placeholder="Поиск..."><div id="c-l" style="display:flex;flex-direction:column;gap:6px;max-height:50dvh;overflow-y:auto"></div>', function (b) {
      var list = b.querySelector('#c-l');
      var draw = function (q) {
        list.innerHTML = '';
        cities.filter(function (c) { return c.name.toLowerCase().indexOf((q || '').toLowerCase()) !== -1; }).forEach(function (c) {
          var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'iso-badge-btn';
          btn.innerHTML = '<span class="b-txt"><b>' + c.name + '</b><small>Межсез. ' + c.tMid + '° · Зима ' + c.tAvg + '° · Мороз ' + c.t5 + '°</small></span>';
          btn.onclick = function () { state.boiler.cityId = c.id; state.boiler.outdoorTemp = c.t5; saveState(); closeModal(); renderActiveTab(); };
          list.appendChild(btn);
        });
      };
      b.querySelector('#c-q').oninput = function (e) { draw(e.target.value); }; draw('');
    });
  }

  function openProjectsModal() {
    var saved = [];
    try { saved = JSON.parse(localStorage.getItem(PROJECTS_KEY) || '[]'); } catch (e) {}
    var listHtml = saved.length ? saved.map(function (p, i) {
      return '<div class="pie-slot-card"><div><b>' + p.name + '</b><br><small>' + p.date + '</small></div>' +
        '<div style="display:flex;gap:6px"><button type="button" class="btn btn-primary btn-sm" data-lp="' + i + '">Открыть</button><button type="button" class="btn btn-danger btn-sm" data-dp="' + i + '">✕</button></div></div>';
    }).join('') : '<div style="font-size:13px;color:var(--text-muted)">Нет сохранённых объектов</div>';

    var appUrl = 'https://denisseemann.github.io/Warm_2beta/';

    openModal('Сохранение и объекты',
      '<div class="form-group"><label class="form-label">Название объекта</label><input type="text" id="p-name" class="form-input" value="' + state.projectName + '"></div>' +
      '<button type="button" id="p-save" class="btn btn-primary btn-block">💾 Сохранить в память устройства</button>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
        '<button type="button" id="p-export" class="btn btn-outline btn-sm">📤 Экспорт JSON</button>' +
        '<button type="button" id="p-import-btn" class="btn btn-outline btn-sm">📥 Импорт JSON</button>' +
        '<input type="file" id="p-import-file" accept=".json,application/json" style="display:none">' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:6px;max-height:26dvh;overflow-y:auto">' + listHtml + '</div>' +
      '<div style="display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:12px;border:1px solid var(--border);background:var(--bg-soft)">' +
        '<img src="qr.png" alt="QR" style="width:62px;height:62px;border-radius:8px;border:1px solid var(--border);background:#fff;flex-shrink:0">' +
        '<div style="min-width:0;flex:1;display:flex;flex-direction:column;gap:4px">' +
          '<b style="font-size:12px">Открыть на смартфоне</b>' +
          '<small style="font-size:10.5px;color:var(--text-muted);word-break:break-all">' + appUrl + '</small>' +
          '<button type="button" id="p-copy-url" class="btn btn-outline btn-sm" style="align-self:flex-start;padding:4px 8px;font-size:11px">📋 Копировать ссылку</button>' +
        '</div>' +
      '</div>' +
      '<button type="button" id="p-reset" class="btn btn-danger btn-block">Сбросить на базовый дом</button>',
      function (b) {
        var copyBtn = b.querySelector('#p-copy-url');
        if (copyBtn) {
          copyBtn.onclick = function () {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(appUrl).then(function () {
                copyBtn.textContent = '✓ Скопировано';
              });
            }
          };
        }

        b.querySelector('#p-save').onclick = function () {
          state.projectName = b.querySelector('#p-name').value.trim() || 'Объект';
          saveState();
          saved.unshift({ name: state.projectName, date: new Date().toLocaleDateString('ru-RU'), data: JSON.parse(JSON.stringify(state)) });
          localStorage.setItem(PROJECTS_KEY, JSON.stringify(saved.slice(0, 15)));
          openProjectsModal();
        };

        b.querySelector('#p-export').onclick = function () {
          state.projectName = b.querySelector('#p-name').value.trim() || 'Объект';
          saveState();
          var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          var safeName = state.projectName.replace(/[^a-zA-Zа-яА-Я0-9_-]+/g, '_');
          a.href = url;
          a.download = 'TeploRaschet_' + safeName + '.json';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        };

        var fileInp = b.querySelector('#p-import-file');
        b.querySelector('#p-import-btn').onclick = function () { fileInp.click(); };
        fileInp.onchange = function (e) {
          var file = e.target.files && e.target.files[0];
          if (!file) return;
          var reader = new FileReader();
          reader.onload = function (ev) {
            try {
              var parsed = JSON.parse(ev.target.result);
              state = mergeStateWithDefaults(parsed);
              saveState();
              closeModal();
              switchTab(state.activeTab || '1');
            } catch (err) {
              alert('Ошибка чтения файла JSON. Проверьте формат файла.');
            }
          };
          reader.readAsText(file);
        };

        b.querySelectorAll('[data-lp]').forEach(function (btn) {
          btn.onclick = function () {
            state = mergeStateWithDefaults(saved[Number(btn.getAttribute('data-lp'))].data);
            saveState(); closeModal(); switchTab('1');
          };
        });
        b.querySelectorAll('[data-dp]').forEach(function (btn) {
          btn.onclick = function () {
            saved.splice(Number(btn.getAttribute('data-dp')), 1);
            localStorage.setItem(PROJECTS_KEY, JSON.stringify(saved));
            openProjectsModal();
          };
        });
        b.querySelector('#p-reset').onclick = function () {
          state = getDefaultState(); saveState(); closeModal(); switchTab('1');
        };
      }
    );
  }

  function renderActiveTab() {
    var report = window.WarmEngine.calcFullReport(state);
    var geom = report.modes.cold.data.env.geometry;
        if (state.activeTab === '1') {
      window.RenderHouse.renderTab1(document.getElementById('tab-1'), state, geom, {
        onSlotClick: openSlotModal,
        onSlotRemove: function (slot) {
          state.cards[slot] = false;
          if (slot === 'annexLeft' || slot === 'annexRight') {
            state[slot].enabled = false;
            if (state.boiler && state.boiler.addedCards) {
              delete state.boiler.addedCards['rad_' + slot];
            }
          }
          saveState(); renderActiveTab();
        }
      });

    } else if (state.activeTab === '2') {
      window.RenderUI.renderTab2(document.getElementById('tab-2'), state, report, { onZoneClick: openTab2ZoneModal, onSelectCity: openCityModal });
      } else if (state.activeTab === '3') {
      window.RenderBoiler.renderTab3(document.getElementById('tab-3'), state, report, {
        onAddItem: function (mode) { openAddBoilerModal(mode); },
        onToggleSource: function (id, isOn) {
          state.boiler.activeSources[id] = !!isOn;
          saveState(); renderActiveTab();
        },
        onConsumerSlide: function (id, val) {
          state.boiler.consumerValues[id] = val;
          saveState(); renderActiveTab();
        },
        onOutdoorTempChange: function (t) {
          state.boiler.outdoorTemp = Number(t);
          saveState(); renderActiveTab();
        },
        onSelectCity: function () { openCityModal(); },
        onSetTargetTemp: function () {
          openModal('Желаемая температура в доме',
            '<div class="form-group"><label class="form-label">Температура (°C)</label><input type="number" id="s-tin" class="form-input" value="' + state.boiler.targetIndoorTemp + '"></div>' +
            '<button type="button" id="sv-tin" class="btn btn-primary btn-block">Применить</button>',
            function (b) {
              b.querySelector('#sv-tin').onclick = function () {
                state.boiler.targetIndoorTemp = Number(b.querySelector('#s-tin').value) || 23;
                saveState(); closeModal(); renderActiveTab();
              };
            }
          );
        },
        onOpenVentilation: function () { openVentilationModal(); },
        onOpenAnnexRadiator: function (aKey) { openAnnexRadiatorModal(aKey); },
        onDeleteCard: function (id) {
          state.boiler.activeSources[id] = false;
          delete state.boiler.consumerValues[id];
          if (state.boiler.addedCards) delete state.boiler.addedCards[id];
          state.boiler.customSources = (state.boiler.customSources || []).filter(function (x) { return x.id !== id; });
          state.boiler.customConsumers = (state.boiler.customConsumers || []).filter(function (x) { return x.id !== id; });
          saveState(); renderActiveTab();
        }
      });

       } else if (state.activeTab === '4') {
      window.RenderReport.renderTab4(document.getElementById('tab-4'), state, report, {
        onSaveProject: openProjectsModal,
        onEditTariffs: function (curSym, tariffs) {
          var currencies = ['₽', '₸', 'Br', '€', '$'];
          var curOpts = currencies.map(function (c) {
            return '<option value="' + c + '" ' + (curSym === c ? 'selected' : '') + '>' + c + '</option>';
          }).join('');
          openModal('Валюта и тарифы на энергоносители',
            '<div class="form-group"><label class="form-label">Валюта расчёта</label><select id="tf-cur" class="form-select">' + curOpts + '</select></div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
              '<div class="form-group"><label class="form-label">Газ (за м³)</label><input type="number" step="0.01" id="tf-gas" class="form-input" value="' + tariffs.gas + '"></div>' +
              '<div class="form-group"><label class="form-label">Электричество (за кВт·ч)</label><input type="number" step="0.01" id="tf-elec" class="form-input" value="' + tariffs.elec + '"></div>' +
              '<div class="form-group"><label class="form-label">Пеллеты (за т)</label><input type="number" step="1" id="tf-pel" class="form-input" value="' + tariffs.pellets + '"></div>' +
              '<div class="form-group"><label class="form-label">Дрова (за м³)</label><input type="number" step="1" id="tf-wood" class="form-input" value="' + tariffs.wood + '"></div>' +
            '</div><button type="button" id="tf-save" class="btn btn-primary btn-block">Применить тарифы</button>',
            function (b) {
              b.querySelector('#tf-save').onclick = function () {
                state.currency = b.querySelector('#tf-cur').value || '₽';
                state.tariffs = {
                  gas: Math.max(0, Number(b.querySelector('#tf-gas').value) || 0),
                  elec: Math.max(0, Number(b.querySelector('#tf-elec').value) || 0),
                  pellets: Math.max(0, Number(b.querySelector('#tf-pel').value) || 0),
                  wood: Math.max(0, Number(b.querySelector('#tf-wood').value) || 0)
                };
                saveState(); closeModal(); renderActiveTab();
              };
            }
          );
        }
      });
    }

  }

  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.nav-item').forEach(function (b) { b.onclick = function () { switchTab(b.getAttribute('data-tab')); }; });
    document.getElementById('modal-close').onclick = closeModal;
    document.getElementById('modal-backdrop').onclick = function (e) { if (e.target.id === 'modal-backdrop') closeModal(); };
    var headerEl = document.querySelector('.app-header');
    if (headerEl && !document.getElementById('btn-help')) {
      var helpBtn = document.createElement('button');
      helpBtn.type = 'button'; helpBtn.id = 'btn-help'; helpBtn.className = 'header-info-btn';
      helpBtn.textContent = 'i'; helpBtn.title = 'Справка по вкладке'; helpBtn.onclick = openHelpModal;
      headerEl.appendChild(helpBtn);
    }
    switchTab(state.activeTab || '1');
  });

  (function initAppIcon() {
    try {
      var c = document.createElement('canvas'); c.width = 512; c.height = 512;
      var ctx = c.getContext('2d');
      var g = ctx.createLinearGradient(0, 0, 512, 512);
      g.addColorStop(0, '#1D6CE0'); g.addColorStop(1, '#0F4C81');
      ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(0, 0, 512, 512, 110); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath();
      ctx.moveTo(256, 110); ctx.lineTo(410, 235); ctx.lineTo(375, 235); ctx.lineTo(375, 390);
      ctx.lineTo(137, 390); ctx.lineTo(137, 235); ctx.lineTo(102, 235); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FF7A00'; ctx.beginPath(); ctx.arc(256, 295, 42, 0, Math.PI * 2); ctx.fill();
      var pngUrl = c.toDataURL('image/png');
      ['icon', 'apple-touch-icon'].forEach(function (rel) {
        var link = document.createElement('link'); link.rel = rel; link.href = pngUrl; document.head.appendChild(link);
      });
    } catch (e) {}
  })();
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }

})();
