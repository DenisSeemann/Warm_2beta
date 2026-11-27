window.WarmEngine = (function () {
  'use strict';

  var R_SI = 0.115;
  var R_SE = 0.043;

  function getMaterialById(id, customMaterials) {
    if (!id) return null;
    var db = window.DLC_MATERIALS || {};
    var pools = [
      db.wallCore || [],
      db.insulation || [],
      db.floorCore || [],
      db.floorInsul || [],
      db.roofCover || [],
      db.roofCore || [],
      db.roofInsul || [],
      db.windows || [],
      db.doors || [],
      db.roofs || [],
      db.floors || [],
      customMaterials || []
    ];

    for (var i = 0; i < pools.length; i++) {
      for (var j = 0; j < pools[i].length; j++) {
        if (pools[i][j].id === id) return pools[i][j];
      }
    }
    return null;
  }

  function calcPieR(layers, customMaterials) {
    var rSum = R_SI + R_SE;
    if (!Array.isArray(layers)) return +rSum.toFixed(2);
    for (var i = 0; i < layers.length; i++) {
      var mat = getMaterialById(layers[i], customMaterials);
      if (!mat) continue;
      if (typeof mat.r === 'number' && mat.r > 0) {
        rSum += mat.r;
      } else if (mat.thickness > 0 && mat.lambda > 0) {
        rSum += (mat.thickness / 1000) / mat.lambda;
      }
    }
    return +Math.max(0.2, rSum).toFixed(2);
  }

  function calcSingleR(id, fallbackR, customMaterials) {
    var mat = getMaterialById(id, customMaterials);
    if (mat && typeof mat.r === 'number' && mat.r > 0) return mat.r;
    return fallbackR;
  }

  function getAnnexTypeMeta(annexObj) {
    var types = window.DLC_ANNEX_TYPES || [];
    var tId = (annexObj && annexObj.typeId) || 'garage';
    var found = types.find(function (x) { return x.id === tId; }) || types[0] || {
      id: 'living', name: 'Жилой пристрой', mult: 1.0, useWindowR: false
    };
    var mult = tId === 'custom'
      ? Math.max(0.5, Number(annexObj.customMult) || 1.2)
      : (Number(found.mult) || 1.0);
    return {
      typeId: tId,
      typeName: (tId === 'custom' && annexObj.name) ? annexObj.name : found.name,
      mult: mult,
      useWindowR: !!found.useWindowR
    };
  }

  function calcAnnexGeo(annex) {
    if (!annex || !annex.enabled) {
      return { enabled: false, heated: false, area: 0, height: 2.6, outerPerim: 0, outerWall: 0, sharedWall: 0, name: '', mult: 1.0, useWindowR: false };
    }
    var meta = getAnnexTypeMeta(annex);
    var area = Math.max(4, Number(annex.area) || 20);
    var height = Math.max(1.8, Number(annex.height) || 2.6);
    var sharedWall = Math.max(0, Number(annex.sharedWallArea) || 0);
    var autoPerim = +(3 * Math.sqrt(area)).toFixed(1);
    var outerPerim = (Number(annex.manualPerimeter) > 0) ? Number(annex.manualPerimeter) : autoPerim;
    var outerWall = +Math.max(2, outerPerim * height).toFixed(1);
    return {
      enabled: true,
      heated: !!annex.heated,
      area: area,
      height: height,
      outerPerim: outerPerim,
      outerWall: outerWall,
      sharedWall: sharedWall,
      name: annex.name || 'Пристрой',
      typeId: meta.id,
      mult: meta.mult,
      useWindowR: meta.useWindowR
    };
  }

  function getAnnexPool(state) {
    var cards = state.cards || {};
    var res = [];
    if (cards.annexLeft && state.annexLeft && state.annexLeft.enabled) {
      res.push({
        id: 'annexLeft',
        name: state.annexLeft.name || 'Пристрой 1',
        area: Math.max(4, Number(state.annexLeft.area) || 20),
        heated: !!state.annexLeft.heated
      });
    }
    if (cards.annexRight && state.annexRight && state.annexRight.enabled) {
      res.push({
        id: 'annexRight',
        name: state.annexRight.name || 'Пристрой 2',
        area: Math.max(4, Number(state.annexRight.area) || 20),
        heated: !!state.annexRight.heated
      });
    }
    return res;
  }
  
  function calcSocleJoint(state, area1, socleArea) {
    var hasSocle = !!(state.cards && state.cards.socle);
    if (!hasSocle) {
      return {
        hasSocle: false, contactArea: 0, floorGroundArea: area1, socleOutArea: 0,
        annexId: 'none', annexName: '', maxAnnexPart: 0, annexArea: 0, streetArea: 0,
        annexMult: 0, streetMult: 1.0, floorSocleMult: 0.60
      };
    }
    var s = state.socle || {};
    var maxContact = Math.min(area1, socleArea);
    var contactArea = typeof s.contactArea === 'number'
      ? Math.max(0, Math.min(maxContact, s.contactArea))
      : maxContact;
    var floorGroundArea = +(area1 - contactArea).toFixed(1);
    var socleOutArea = +(socleArea - contactArea).toFixed(1);

    var annexes = getAnnexPool(state);
    var autoAnnex = annexes.length > 0 ? annexes[0] : null;
    var selId = s.outAnnexId !== undefined ? s.outAnnexId : (autoAnnex ? autoAnnex.id : 'none');
    var selAnnex = annexes.find(function (a) { return a.id === selId; }) || null;

    var maxAnnexPart = selAnnex ? Math.min(socleOutArea, selAnnex.area) : 0;
    var annexArea = selAnnex
      ? (typeof s.outAnnexArea === 'number' ? Math.max(0, Math.min(maxAnnexPart, s.outAnnexArea)) : maxAnnexPart)
      : 0;
    var streetArea = +(socleOutArea - annexArea).toFixed(1);

    var annexMult = selAnnex ? (selAnnex.heated ? 0.0 : 0.70) : 0;
    var streetMult = typeof s.outStreetMult === 'number' ? Math.max(0, s.outStreetMult) : 1.0;
    var floorSocleMult = typeof s.floorMult === 'number' ? Math.max(0, s.floorMult) : (s.heated ? 0.0 : 0.65);

    return {
      hasSocle: true,
      contactArea: contactArea,
      floorGroundArea: floorGroundArea,
      socleOutArea: socleOutArea,
      annexId: selAnnex ? selAnnex.id : 'none',
      annexName: selAnnex ? selAnnex.name : '',
      maxAnnexPart: maxAnnexPart,
      annexArea: annexArea,
      streetArea: streetArea,
      annexMult: annexMult,
      streetMult: streetMult,
      floorSocleMult: floorSocleMult
    };
  }

  function calcUpperJoint(state, area1, upperArea) {
    var hasUpper = !!(state.cards && state.cards.upper);
    if (!hasUpper) {
      return {
        hasUpper: false, contactArea: 0, exposedRoof1: 0, overhangArea: 0,
        annexId: 'none', annexName: '', maxAnnexPart: 0, annexArea: 0, streetArea: 0,
        annexMult: 0.25, streetMult: 1.0
      };
    }
    var u = state.upper || {};
    var maxContact = Math.min(area1, upperArea);
    var contactArea = typeof u.contactArea === 'number'
      ? Math.max(0, Math.min(maxContact, u.contactArea))
      : maxContact;
    var exposedRoof1 = +(area1 - contactArea).toFixed(1);
    var overhangArea = +(upperArea - contactArea).toFixed(1);

    var annexes = getAnnexPool(state);
    var autoAnnex = annexes.length > 0 ? annexes[0] : null;
    var selId = u.overAnnexId !== undefined ? u.overAnnexId : (autoAnnex ? autoAnnex.id : 'none');
    var selAnnex = annexes.find(function (a) { return a.id === selId; }) || null;

    var maxAnnexPart = selAnnex ? Math.min(overhangArea, selAnnex.area) : 0;
    var annexArea = selAnnex
      ? (typeof u.overAnnexArea === 'number' ? Math.max(0, Math.min(maxAnnexPart, u.overAnnexArea)) : maxAnnexPart)
      : 0;
    var streetArea = +(overhangArea - annexArea).toFixed(1);

    var annexMult = selAnnex ? (selAnnex.heated ? 0.25 : 0.70) : 0;
    var streetMult = typeof u.overStreetMult === 'number' ? Math.max(0, u.overStreetMult) : 1.0;

    return {
      hasUpper: true,
      contactArea: contactArea,
      exposedRoof1: exposedRoof1,
      overhangArea: overhangArea,
      annexId: selAnnex ? selAnnex.id : 'none',
      annexName: selAnnex ? selAnnex.name : '',
      maxAnnexPart: maxAnnexPart,
      annexArea: annexArea,
      streetArea: streetArea,
      annexMult: annexMult,
      streetMult: streetMult
    };
  }

  function calcGroundFloorZones(groundArea, perim) {
    var rem = Math.max(0, Number(groundArea) || 0);
    var p = Math.max(0, Number(perim) || 0);
    if (rem <= 0) return { z1: 0, z2: 0, z3: 0, z4: 0 };

    var z1 = +Math.min(rem, 2 * p).toFixed(1);
    rem = +(rem - z1).toFixed(1);

    var z2 = +Math.min(rem, 2 * Math.max(0, p - 16)).toFixed(1);
    rem = +(rem - z2).toFixed(1);

    var z3 = +Math.min(rem, 2 * Math.max(0, p - 32)).toFixed(1);
    var z4 = +Math.max(0, rem - z3).toFixed(1);

    return { z1: z1, z2: z2, z3: z3, z4: z4 };
  }

  function calcGroundFloorLoss(zones, rFloor, dT) {
    return dT * (
      (zones.z1 / (rFloor + 2.1)) +
      (zones.z2 / (rFloor + 4.3)) +
      (zones.z3 / (rFloor + 8.6)) +
      (zones.z4 / (rFloor + 14.2))
    );
  }
 
  function calcGeometry(state) {
    var houses = window.DLC_HOUSES || [];
    var houseForm = houses.find(function (h) { return h.id === state.house.formId; }) || houses;

    var area1 = Math.max(15, Number(state.house.area) || 100);
    var height1 = Math.max(2.0, Number(state.house.height) || 2.8);
    var perim1 = state.house.manualPerimeter > 0
      ? Number(state.house.manualPerimeter)
      : (houseForm ? houseForm.calcPerimeter(area1) : +(4 * Math.sqrt(area1)).toFixed(1));

    var cards = state.cards || {};

    var windowsArea = 0;
    if (cards.windows) {
      windowsArea = state.house.windowsMode === 'count'
        ? (Number(state.house.winCount) || 0) * (Number(state.house.winW) || 1.4) * (Number(state.house.winH) || 1.5)
        : (Number(state.house.windowsArea) || 0);
      windowsArea = Math.max(0, +windowsArea.toFixed(1));
    }

    var doorsCount = cards.doors ? Math.max(0, Number(state.house.doorsCount) || 1) : 0;
    var doorsArea = +(doorsCount * 2.1).toFixed(1);

    var aLeft = calcAnnexGeo(cards.annexLeft ? state.annexLeft : null);
    var aRight = calcAnnexGeo(cards.annexRight ? state.annexRight : null);

    var upperType = cards.upper ? (state.upper.type || 'floor2') : 'none';
    var upperForm = upperType !== 'none'
      ? (houses.find(function (h) { return h.id === state.upper.formId; }) || houseForm)
      : houseForm;
    var upperArea = upperType !== 'none' ? Math.max(10, Number(state.upper.area) || area1) : 0;

    var uJoint = calcUpperJoint(state, area1, upperArea);
    var overhangArea = uJoint.overhangArea;
    var overType = (state.upper && state.upper.overType) || 'canopy';
    var overHeated = overType === 'canopy' ? true : !!(state.upper && state.upper.overHeated);

    var upperCoreArea = upperType !== 'none'
      ? Math.max(0, +(upperArea - overhangArea).toFixed(1))
      : 0;

    var upperNetArea = upperType !== 'none'
      ? +(upperCoreArea + (overHeated ? overhangArea : 0)).toFixed(1)
      : 0;

    var upperHeight = upperType === 'floor2'
      ? Math.max(2.0, Number(state.upper.height) || 2.7)
      : (upperType === 'mansard' ? 1.5 : 0);

    // Если Навес/Консоль — это единый тёплый 2-й этаж (считаем периметр и стены на всю площадь upperArea без вычета перегородки)
    var areaForUpperWalls = (overType === 'canopy') ? upperArea : upperCoreArea;
    var upperPerim = upperType !== 'none'
      ? (state.upper.manualPerimeter > 0 ? Number(state.upper.manualPerimeter) : (upperForm ? upperForm.calcPerimeter(areaForUpperWalls > 0 ? areaForUpperWalls : upperArea) : +(4 * Math.sqrt(upperArea)).toFixed(1)))
      : 0;

    var overhangSharedWall = 0;
    var overhangOuterWall = 0;
    if (upperType !== 'none' && overhangArea > 0 && overType !== 'canopy') {
      var h2Eff = upperType === 'mansard' ? 2.2 : upperHeight;
      var sharedLen = Math.min(upperPerim * 0.65, +(Math.sqrt(overhangArea) * 1.4).toFixed(1));
      var autoShared = +(sharedLen * h2Eff).toFixed(1);
      var manualShared = Number(state.upper && state.upper.overSharedWallArea);
      overhangSharedWall = (manualShared > 0) ? manualShared : autoShared;

      var effSharedLen = Math.max(0.5, overhangSharedWall / Math.max(1.5, h2Eff));
      var depthLen = overhangArea / effSharedLen;
      overhangOuterWall = +Math.max(2, (effSharedLen + 2 * depthLen) * h2Eff).toFixed(1);
    }

    var grossWall1 = perim1 * height1;
    var availWall1 = Math.max(5, grossWall1 - doorsArea - aLeft.sharedWall - aRight.sharedWall);
    var grossWall2 = (upperType !== 'none' && areaForUpperWalls > 0)
      ? Math.max(2, (upperPerim * upperHeight) - overhangSharedWall)
      : 0;

    var winOn1 = windowsArea;
    var winOn2 = 0;
    if (upperType !== 'none' && windowsArea > 0 && (availWall1 + grossWall2) > 0) {
      var share1 = availWall1 / (availWall1 + grossWall2);
      winOn1 = +(windowsArea * share1).toFixed(1);
      winOn2 = +(windowsArea - winOn1).toFixed(1);
    }

    var netWall1 = Math.max(4, availWall1 - winOn1);
    var upperWallArea = (upperType !== 'none' && areaForUpperWalls > 0) ? +Math.max(2, grossWall2 - winOn2).toFixed(1) : 0;

    var roofBaseArea = upperType !== 'none'
      ? +(area1 + (overType === 'balcony' ? 0 : uJoint.overhangArea)).toFixed(1)
      : area1;
    var roofSlope = (state.roof && state.roof.type === 'flat') ? 1.0 : 1.18;
    if (upperType === 'mansard') roofSlope = 1.28;
    var roofArea = +(roofBaseArea * roofSlope).toFixed(1);

    var hasSocle = !!cards.socle;
    var socleHeated = hasSocle && !!state.socle.heated;
    var socleArea = hasSocle ? Math.max(10, Number(state.socle.area) || area1) : 0;
    var socleWallArea = hasSocle ? +(perim1 * 1.2).toFixed(1) : 0;
    var floorArea = +area1.toFixed(1);
    var sJoint = calcSocleJoint(state, floorArea, socleArea);
    var groundZones = calcGroundFloorZones(sJoint.floorGroundArea, perim1);

    var totalHeated = area1 +
      upperNetArea +
      (socleHeated ? socleArea : 0) +
      (aLeft.heated ? aLeft.area : 0) +
      (aRight.heated ? aRight.area : 0);
    var upperAvgH = upperType === 'floor2' ? upperHeight : (upperType === 'mansard' ? 2.2 : 0);
    var socleH = socleHeated ? 2.4 : 0;
      var annexH1 = aLeft.height || 2.6;
    var annexH2 = aRight.height || 2.6;
    var totalHeatedVolume = +(
      area1 * height1 +
      upperNetArea * upperAvgH +
      (socleHeated ? socleArea * socleH : 0) +
      (aLeft.heated ? aLeft.area * annexH1 : 0) +
      (aRight.heated ? aRight.area * annexH2 : 0)
    ).toFixed(0);


    return {
      formName: houseForm ? houseForm.name : 'Квадратный',
      cornerMult: houseForm ? (Number(houseForm.cornerMult) || 1.0) : 1.0,
      upperFormName: upperForm ? upperForm.name : 'Квадратный',
      upperCornerMult: upperForm ? (Number(upperForm.cornerMult) || 1.0) : 1.0,
      area1: area1, height1: height1, perim1: perim1, netWall1: +netWall1.toFixed(1),
      windowsArea: windowsArea, doorsCount: doorsCount, doorsArea: doorsArea,
      upperType: upperType, upperArea: upperArea, upperCoreArea: upperCoreArea, upperNetArea: upperNetArea, upperPerim: upperPerim,
      upperWallArea: upperWallArea, overhangArea: overhangArea,
      overhangSharedWall: overhangSharedWall, overhangOuterWall: overhangOuterWall,
      upperJoint: uJoint,
      roofArea: roofArea, hasSocle: hasSocle, socleHeated: socleHeated,
      socleArea: socleArea, socleWallArea: socleWallArea, floorArea: floorArea,
      socleJoint: sJoint, groundZones: groundZones,
      annexLeft: aLeft, annexRight: aRight,
      totalHeatedVolume: totalHeatedVolume,
      totalHeatedArea: +totalHeated.toFixed(1)
    };
  }

  function getAnnexRadiatorInfo(state, annexKey, tIn, tOut) {
    var radId = annexKey === 'annexLeft' ? 'rad_annexLeft' : 'rad_annexRight';
    var cards = state.boiler && state.boiler.addedCards ? state.boiler.addedCards : {};
    var annexState = state[annexKey];
    var isEnabled = !!(state.cards && state.cards[annexKey] && annexState && annexState.enabled && !annexState.heated);
    var isAdded = !!cards[radId];

    if (!isEnabled || !isAdded) {
      return { active: false, radId: radId, targetTemp: 0, kw: 0, heatFromHouseW: 0 };
    }

    var targetTemp = Number(state.boiler.consumerValues && state.boiler.consumerValues[radId]);
    if (isNaN(targetTemp)) targetTemp = 0;

    if (targetTemp <= 0) {
      return { active: false, radId: radId, targetTemp: 0, kw: 0, heatFromHouseW: 0 };
    }

    var customMats = state.customMaterials || [];
    var aGeo = calcAnnexGeo(annexState);
    var rWall1 = calcPieR(state.pie.wall1, customMats);
    var rWin = calcSingleR(state.pie.windowId, 0.32, customMats);
    var rRoof = Array.isArray(state.pie.roof) ? calcPieR(state.pie.roof, customMats) : calcSingleR(state.pie.roofId, 2.55, customMats);
    var rFloor = Array.isArray(state.pie.floor) ? calcPieR(state.pie.floor, customMats) : calcSingleR(state.pie.floorId, 0.40, customMats);
    var rSocleOut = Array.isArray(state.pie.socleOut) ? calcPieR(state.pie.socleOut, customMats) : rFloor;
    var rAnnexRaw = calcPieR(state.pie[annexKey], customMats);
    var rAnnex = aGeo.useWindowR ? calcSingleR(annexState.windowId, rWin, customMats) : rAnnexRaw;

    var rWallEff = aGeo.useWindowR ? rWin : rAnnex;
    var rRoofEff = aGeo.useWindowR ? rWin : rRoof;

    var dTAnnex = Math.max(0, targetTemp - tOut);
    var grossLossW = ((aGeo.outerWall / rWallEff) + (aGeo.area / rRoofEff) + (aGeo.area / rSocleOut)) * dTAnnex * (aGeo.mult || 1.0);
    var dTHouseToAnnex = Math.max(0, tIn - targetTemp);
    var heatFromHouseW = (aGeo.sharedWall / rWall1) * dTHouseToAnnex;
    var netRadW = Math.max(0, grossLossW - heatFromHouseW);

    return {
      active: true,
      radId: radId,
      targetTemp: targetTemp,
      kw: +(netRadW / 1000).toFixed(2),
      heatFromHouseW: heatFromHouseW
    };
  }

  function getOverhangRadiatorInfo(state, tIn, tOut) {
    var radId = 'rad_overhang';
    var cards = state.boiler && state.boiler.addedCards ? state.boiler.addedCards : {};
    var g = calcGeometry(state);
    var overType = (state.upper && state.upper.overType) || 'canopy';
    var overHeated = !!(state.upper && state.upper.overHeated);

    var isEligible = !!(state.cards && state.cards.upper && g.overhangArea > 0 && !overHeated && (overType === 'loggia' || overType === 'balcony'));
    var isAdded = !!cards[radId];

    if (!isEligible || !isAdded) {
      return { active: false, radId: radId, targetTemp: 0, kw: 0, heatFromHouseW: 0 };
    }

    var targetTemp = Number(state.boiler.consumerValues && state.boiler.consumerValues[radId]);
    if (isNaN(targetTemp)) targetTemp = 0;

    if (targetTemp <= 0) {
      return { active: false, radId: radId, targetTemp: 0, kw: 0, heatFromHouseW: 0 };
    }

    var customMats = state.customMaterials || [];
    var rUpperWall = calcPieR(state.pie.upperWall, customMats);
    var rWin = calcSingleR(state.pie.windowId, 0.32, customMats);
    var rFloor = Array.isArray(state.pie.floor) ? calcPieR(state.pie.floor, customMats) : calcSingleR(state.pie.floorId, 0.40, customMats);
    var rOverhang = Array.isArray(state.pie.overhang) ? calcPieR(state.pie.overhang, customMats) : rFloor;
    var rOverWin = calcSingleR(state.upper && state.upper.overWindowId, rWin, customMats);
    var rLoggia = +(rUpperWall * 0.65).toFixed(2);

    var uj = g.upperJoint;
    var sharedW2 = g.overhangSharedWall || 0;
    var outerW2 = g.overhangOuterWall || 0;

    var dTOver = Math.max(0, targetTemp - tOut);
    var floorLossW = (((uj.annexArea * uj.annexMult) + (uj.streetArea * uj.streetMult)) / rOverhang) * dTOver;
    var wallLossW = overType === 'balcony'
      ? (((outerW2 + uj.overhangArea) / rOverWin) * dTOver)
      : ((outerW2 / Math.max(0.1, rLoggia)) * dTOver);

    var grossLossW = floorLossW + wallLossW;
    var dTHouseToOver = Math.max(0, tIn - targetTemp);
    var heatFromHouseW = (sharedW2 / rUpperWall) * dTHouseToOver;
    var netRadW = Math.max(0, grossLossW - heatFromHouseW);

    return {
      active: true,
      radId: radId,
      targetTemp: targetTemp,
      kw: +(netRadW / 1000).toFixed(2),
      heatFromHouseW: heatFromHouseW
    };
  }

  function calcAnnexLoss(aGeo, rWall1, rAnnex, rRoof, rSocleOut, rWin, dT, radInfo) {
    if (!aGeo || !aGeo.enabled) return 0;
    if (aGeo.heated) {
      var rWallEff = aGeo.useWindowR ? rWin : rAnnex;
      var rRoofEff = aGeo.useWindowR ? rWin : rRoof;
      var baseLoss = ((aGeo.outerWall / rWallEff) + (aGeo.area / rRoofEff) + (aGeo.area / rSocleOut)) * dT;
      return baseLoss * (aGeo.mult || 1.0);
    }
    if (radInfo && radInfo.active) {
      return radInfo.heatFromHouseW;
    }
    return (aGeo.sharedWall / rWall1) * dT * 0.5;
  }

  function calcHeatLossAtTemp(state, tIn, tOut) {
    var g = calcGeometry(state);
    var dT = Math.max(0, tIn - tOut);
    var customMats = state.customMaterials || [];

    var rWall1 = calcPieR(state.pie.wall1, customMats);
    var rUpperWall = calcPieR(state.pie.upperWall, customMats);
    var rSocle = calcPieR(state.pie.socle, customMats);
    var rAnnexLRaw = calcPieR(state.pie.annexLeft, customMats);
    var rAnnexRRaw = calcPieR(state.pie.annexRight, customMats);

    var rWin = calcSingleR(state.pie.windowId, 0.32, customMats);
    var rDoor = calcSingleR(state.pie.doorId, 0.45, customMats);

    var rRoof = Array.isArray(state.pie.roof)
      ? calcPieR(state.pie.roof, customMats)
      : calcSingleR(state.pie.roofId, 2.55, customMats);

    var rFloor = Array.isArray(state.pie.floor)
      ? calcPieR(state.pie.floor, customMats)
      : calcSingleR(state.pie.floorId, 0.40, customMats);

    var rOverhang = Array.isArray(state.pie.overhang)
      ? calcPieR(state.pie.overhang, customMats)
      : rFloor;

    var rSocleOut1 = Array.isArray(state.pie.socleOut)
      ? calcPieR(state.pie.socleOut, customMats)
      : rFloor;
    var rSocleOut2 = Array.isArray(state.pie.socleOut2)
      ? calcPieR(state.pie.socleOut2, customMats)
      : rSocleOut1;
    var rSocleOutAvg = +((rSocleOut1 + rSocleOut2) / 2).toFixed(2);

    var rAnnexL = g.annexLeft.useWindowR
      ? calcSingleR(state.annexLeft && state.annexLeft.windowId, rWin, customMats)
      : rAnnexLRaw;
    var rAnnexR = g.annexRight.useWindowR
      ? calcSingleR(state.annexRight && state.annexRight.windowId, rWin, customMats)
      : rAnnexRRaw;

    var radL = getAnnexRadiatorInfo(state, 'annexLeft', tIn, tOut);
    var radR = getAnnexRadiatorInfo(state, 'annexRight', tIn, tOut);
    var radOver = getOverhangRadiatorInfo(state, tIn, tOut);

    var qWall1 = (g.netWall1 / rWall1) * dT * (g.cornerMult || 1.0);
    var qUpperWall = g.upperType !== 'none' ? (g.upperWallArea / rUpperWall) * dT * (g.upperCornerMult || 1.0) : 0;
    var qAnnexL = calcAnnexLoss(g.annexLeft, rWall1, rAnnexL, rRoof, rSocleOut1, rWin, dT, radL);
    var qAnnexR = calcAnnexLoss(g.annexRight, rWall1, rAnnexR, rRoof, rSocleOut2, rWin, dT, radR);

    var isAnnexLGlass = !!(g.annexLeft.enabled && g.annexLeft.heated && g.annexLeft.useWindowR);
    var isAnnexRGlass = !!(g.annexRight.enabled && g.annexRight.heated && g.annexRight.useWindowR);

    var uj = g.upperJoint;
    var sj = g.socleJoint;

    var overType = (state.upper && state.upper.overType) || 'canopy';
    var overHeated = overType === 'canopy' ? true : !!(state.upper && state.upper.overHeated);
    var rOverWin = calcSingleR(state.upper && state.upper.overWindowId, rWin, customMats);
    var rLoggia = +(rUpperWall * 0.65).toFixed(2);
    var overGlassW = 0;
    var overWallW = 0;
    var overhangW = 0;

    if (uj.hasUpper && uj.overhangArea > 0) {
      var sharedW2 = g.overhangSharedWall || 0;
      var outerW2 = g.overhangOuterWall || 0;
      var baseFloorOverW = (((uj.annexArea * uj.annexMult) + (uj.streetArea * uj.streetMult)) / rOverhang) * dT;

      if (overType === 'canopy') {
        overhangW = baseFloorOverW;
      } else if (overHeated) {
        overhangW = baseFloorOverW;
        if (overType === 'balcony') {
          overGlassW = ((outerW2 + uj.overhangArea) / rOverWin) * dT;
        } else if (overType === 'loggia') {
          overWallW = (outerW2 / Math.max(0.1, rLoggia)) * dT;
        }
      } else if (radOver && radOver.active) {
        overWallW = radOver.heatFromHouseW;
      } else if (sharedW2 > 0) {
        var rOuterBuffer = overType === 'balcony' ? rOverWin : Math.max(0.1, rLoggia);
        var areaOuterBuffer = overType === 'balcony' ? (outerW2 + uj.overhangArea) : outerW2;
        var rSharedEff = rUpperWall + rOuterBuffer * (sharedW2 / Math.max(0.5, areaOuterBuffer));
        overWallW = (sharedW2 / rSharedEff) * dT;
      }
    }

    var wallsW = Math.round(
      qWall1 + qUpperWall + overWallW +
      (isAnnexLGlass ? 0 : qAnnexL) +
      (isAnnexRGlass ? 0 : qAnnexR)
    );

    var windowsW = Math.round(
      ((g.windowsArea / rWin) * dT) + overGlassW +
      (isAnnexLGlass ? qAnnexL : 0) +
      (isAnnexRGlass ? qAnnexR : 0)
    );
    var doorsW = Math.round((g.doorsArea / rDoor) * dT);
    var openingsW = windowsW + doorsW;
    var roofW = Math.round((g.roofArea / rRoof) * dT);

    var floorPartW = 0;
    if (sj.hasSocle) {
      var groundW = calcGroundFloorLoss(g.groundZones, rFloor, dT);
      var overSocleW = (sj.contactArea / rFloor) * dT * sj.floorSocleMult;
      var socleWallW = g.socleHeated ? (g.socleWallArea / rSocle) * dT : 0;
      var rSocleRoof = Math.max(rSocleOutAvg, rRoof);
      var socleOutW = g.socleHeated
        ? (((sj.annexArea * sj.annexMult) + (sj.streetArea * sj.streetMult)) / rSocleRoof) * dT
        : 0;
      floorPartW = groundW + overSocleW + socleWallW + socleOutW;
    } else {
      floorPartW = calcGroundFloorLoss(g.groundZones, rFloor, dT);
    }

    var floorW = Math.round(overhangW + floorPartW);

    var envelopeW = wallsW + openingsW + roofW + floorW;
    var hEnvelope = dT > 0 ? (envelopeW / dT) : 0;

    return {
      geometry: g,
      rValues: {
        wall1: rWall1, upperWall: rUpperWall, socle: rSocle,
        annexLeft: rAnnexL, annexRight: rAnnexR,
        window: rWin, door: rDoor, roof: rRoof, floor: rFloor,
        overhang: rOverhang, socleOut: rSocleOut1, socleOut2: rSocleOut2, overWin: rOverWin, loggia: rLoggia
      },
      wallsW: wallsW, openingsW: openingsW, windowsW: windowsW, doorsW: doorsW,
      roofW: roofW, floorW: floorW, envelopeW: envelopeW,
      envelopeKw: +(envelopeW / 1000).toFixed(2),
      hEnvelope: hEnvelope
    };
  }

  function calcVentilation(state, g, dT) {
    var b = state.boiler || {};
    var v = b.vent || {};
    var mode = v.mode || 'volume';
    var recType = v.recType || 'natural';
    var recEff = recType === 'rotary' ? 0.80 : (recType === 'plate' ? 0.65 : 0);
    var useInfiltration = v.infiltration !== false;

    var vol = Math.max(40, g.totalHeatedVolume || (g.totalHeatedArea * 2.7));
    var flowM3h = 0;

    if (mode === 'people') {
      var people = Math.max(1, Math.min(15, Number(v.people) || 3));
      flowM3h = people * 60;
    } else if (mode === 'volume') {
      var rate = Math.max(0.1, Math.min(2.0, Number(v.airRate) || 0.35));
      flowM3h = Math.round(vol * rate);
    } else {
      var legacyVal = Number(b.consumerValues && b.consumerValues.vent_base);
      flowM3h = Number(v.manualFlow);
      if (isNaN(flowM3h)) flowM3h = !isNaN(legacyVal) ? legacyVal : 120;
      flowM3h = Math.max(0, flowM3h);
    }

    var hSupply = flowM3h * 0.34 * (1 - recEff);
    var infArea = (g.windowsArea || 0) + (g.doorsArea || 0);
    var infFlowM3h = useInfiltration ? Math.round(infArea * 2.5 + g.totalHeatedArea * 0.15) : 0;
    var hInf = infFlowM3h * 0.34;

    var hTotalVent = hSupply + hInf;
    var ventLossKw = +((hTotalVent * dT) / 1000).toFixed(2);

    return {
      mode: mode,
      recType: recType,
      recEff: recEff,
      useInfiltration: useInfiltration,
      volume: vol,
      flowM3h: flowM3h,
      infFlowM3h: infFlowM3h,
      hVent: hTotalVent,
      ventLossKw: ventLossKw
    };
  }

  function calcBoilerBalance(state, tOut) {
    var targetIn = Number(state.boiler.targetIndoorTemp) || 23;
    var env = calcHeatLossAtTemp(state, targetIn, tOut);
    var dT = Math.max(0, targetIn - tOut);

    var vent = calcVentilation(state, env.geometry, dT);
    var hVent = vent.hVent;
    var ventLossKw = vent.ventLossKw;

    var houseHeatLossKw = +(env.envelopeKw + ventLossKw).toFixed(2);
    var hTotalHouse = Math.max(1, env.hEnvelope + hVent);

    var addedCards = state.boiler.addedCards || {};
    var consumersList = (window.DLC_BOILERS ? window.DLC_BOILERS.consumers : []).concat(state.boiler.customConsumers || []);
    var otherConsumersKw = 0;

    for (var i = 0; i < consumersList.length; i++) {
      var c = consumersList[i];
      if (c.id === 'vent_base') continue;
      var isConsAdded = !!addedCards[c.id] || String(c.id).indexOf('cc_') === 0;
      if (!isConsAdded) continue;
      var val = Number(state.boiler.consumerValues[c.id]);
      if (isNaN(val)) val = c.defaultValue || 0;
      var kw = typeof c.calcKw === 'function' ? c.calcKw(val, dT) : (c.kwPerUnit ? +(val * c.kwPerUnit).toFixed(2) : 0);
      otherConsumersKw += kw;
    }

    var radL = getAnnexRadiatorInfo(state, 'annexLeft', targetIn, tOut);
    var radR = getAnnexRadiatorInfo(state, 'annexRight', targetIn, tOut);
    var radOver = getOverhangRadiatorInfo(state, targetIn, tOut);
    otherConsumersKw += (radL.kw + radR.kw + radOver.kw);
    otherConsumersKw = +otherConsumersKw.toFixed(2);

    var totalHeatLossKw = +(houseHeatLossKw + otherConsumersKw).toFixed(2);

    var sourcesList = (window.DLC_BOILERS ? window.DLC_BOILERS.sources : []).concat(state.boiler.customSources || []);
    var srcValues = state.boiler.sourceValues || {};
    var maxSourceKw = 0;
    var minSingleBoilerKw = Infinity;
    var totalDualGvsKw = 0;
    var activeSources = [];

    for (var j = 0; j < sourcesList.length; j++) {
      var s = sourcesList[j];
      var isAdded = !!addedCards[s.id] || String(s.id).indexOf('cs_') === 0;
      if (isAdded && state.boiler.activeSources[s.id]) {
        var pMax = Number(s.powerKw) || 0;
        var isDual = !!s.isDual || s.iconType === 'gas_dual';
        var valvePct = isDual ? Math.max(0, Math.min(100, Number(srcValues[s.id]) || 0)) : 0;
        var heatKw = isDual ? +(pMax * (1 - valvePct / 100)).toFixed(2) : pMax;
        var gvsKw = isDual ? +(pMax - heatKw).toFixed(2) : 0;
        var sMinKw = pMax * (Number(s.minModulation) || 0.3);

        maxSourceKw += heatKw;
        if (sMinKw < minSingleBoilerKw) minSingleBoilerKw = sMinKw;
        totalDualGvsKw += gvsKw;
        activeSources.push(s);
      }
    }

    var minSourceKw = activeSources.length > 0 ? minSingleBoilerKw : 0;
    maxSourceKw = +maxSourceKw.toFixed(2);
    minSourceKw = +minSourceKw.toFixed(2);
    totalDualGvsKw = +totalDualGvsKw.toFixed(2);

    var actualIndoorTemp = targetIn;
    var deficitKw = 0;
    var status = 'ok';

    if (maxSourceKw <= 0 && totalDualGvsKw <= 0) {
      status = 'no_source';
      actualIndoorTemp = tOut;
      deficitKw = totalHeatLossKw;
    } else if (totalHeatLossKw > maxSourceKw) {
      status = 'deficit';
      deficitKw = +(totalHeatLossKw - maxSourceKw).toFixed(2);
      var availableForHouseW = Math.max(0, (maxSourceKw - otherConsumersKw) * 1000);
      actualIndoorTemp = +(tOut + (availableForHouseW / hTotalHouse)).toFixed(1);
      actualIndoorTemp = Math.max(tOut, Math.min(targetIn, actualIndoorTemp));
    } else if (totalHeatLossKw > 0 && totalHeatLossKw < minSourceKw) {
      status = 'cycling';
    }

    // Реальные физические границы модуляции на правом термометре
    var modMinTemp = 10;
    var modMaxTemp = 10;
    if (maxSourceKw > 0) {
      var minAvailHouseW = Math.max(0, (minSourceKw - otherConsumersKw) * 1000);
      var maxAvailHouseW = Math.max(0, (maxSourceKw - otherConsumersKw) * 1000);
      modMinTemp = Math.max(-35, Math.min(35, Math.round(tOut + (minAvailHouseW / hTotalHouse))));
      modMaxTemp = Math.max(modMinTemp + 1, Math.min(35, Math.round(tOut + (maxAvailHouseW / hTotalHouse))));
    }

    var loadPercent = maxSourceKw > 0 ? Math.round((totalHeatLossKw / maxSourceKw) * 100) : (totalDualGvsKw > 0 ? 100 : 0);

    return {
      env: env,
      ventLossKw: ventLossKw,
      houseHeatLossKw: houseHeatLossKw,
      consumersTotalKw: otherConsumersKw,
      totalDemandKw: totalHeatLossKw,
      maxSourceKw: maxSourceKw,
      minSourceKw: minSourceKw,
      totalDualGvsKw: totalDualGvsKw,
      activeSources: activeSources,
      actualIndoorTemp: actualIndoorTemp,
      targetIndoorTemp: targetIn,
      deficitKw: deficitKw,
      reserveKw: +(maxSourceKw - totalHeatLossKw).toFixed(2),
      loadPercent: loadPercent,
      status: status,
      modMinTemp: modMinTemp,
      modMaxTemp: modMaxTemp
    };
  }

  function calcFullReport(state) {
    var cities = window.DLC_CITIES || [];
    var city = cities.find(function (c) { return c.id === state.boiler.cityId; }) || cities || {
      id: 'ekb', name: 'Екатеринбург', t5: -32, tAvg: -6.0, tMid: 5
    };
    var tIn = Number(state.boiler.targetIndoorTemp) || 23;
    var mid = calcBoilerBalance(state, city.tMid);
    var avg = calcBoilerBalance(state, city.tAvg);
    var cold = calcBoilerBalance(state, city.t5);

    return {
      city: city,
      targetIn: tIn,
      modes: {
        mid: { label: 'Межсезонье', temp: city.tMid, data: mid, recKw: +(mid.totalDemandKw * 1.15).toFixed(1) },
        avg: { label: 'Зима (средняя)', temp: city.tAvg, data: avg, recKw: +(avg.totalDemandKw * 1.15).toFixed(1) },
        cold: { label: 'Холодная пятидневка', temp: city.t5, data: cold, recKw: +(cold.totalDemandKw * 1.15).toFixed(1) }
      }
    };
  }
 
  function calcZoneHeatDemands(state, tIn, tOut) {
    var env = calcHeatLossAtTemp(state, tIn, tOut);
    var g = env.geometry;
    var r = env.rValues;
    var dT = Math.max(0, tIn - tOut);
    var vent = calcVentilation(state, g, dT);

    // Доли окон на 1 и 2 этажах (повторяем пропорцию из calcGeometry)
    var doorsArea = g.doorsArea || 0;
    var grossWall1 = g.perim1 * g.height1;
    var availWall1 = Math.max(5, grossWall1 - doorsArea - g.annexLeft.sharedWall - g.annexRight.sharedWall);
    var upperH = g.upperType === 'floor2' ? (Math.max(2.0, Number(state.upper.height) || 2.7)) : (g.upperType === 'mansard' ? 1.5 : 0);
    var grossWall2 = g.upperType !== 'none' ? (g.upperPerim * upperH) : 0;

    var win1 = g.windowsArea;
    var win2 = 0;
    if (g.upperType !== 'none' && g.windowsArea > 0 && (availWall1 + grossWall2) > 0) {
      var share1 = availWall1 / (availWall1 + grossWall2);
      win1 = g.windowsArea * share1;
      win2 = g.windowsArea - win1;
    }

    // Вентиляция делится пропорционально отапливаемой площади зон
    var totalArea = Math.max(1, g.totalHeatedArea);
    var ventPerM2 = vent.ventLossKw / totalArea;

    // 1. Первый этаж
    var w1Wall = ((g.netWall1 / r.wall1) * dT * (g.cornerMult || 1.0)) / 1000;
    var w1Open = ((win1 / r.window) + (doorsArea / r.door)) * dT / 1000;
    var w1Roof = g.upperType === 'none' ? (env.roofW / 1000) : (((g.upperJoint.exposedRoof1 || 0) / r.roof) * dT / 1000);
    var w1Floor = (env.floorW - (g.socleHeated ? ((g.socleWallArea / r.socle) * dT) : 0)) / 1000;
    var zone1Kw = +(w1Wall + w1Open + w1Roof + Math.max(0, w1Floor) + ventPerM2 * g.area1).toFixed(2);

    // 2. Второй этаж / Мансарда
    var zoneUpperKw = 0;
    if (g.upperType !== 'none') {
      var w2Wall = ((g.upperWallArea / r.upperWall) * dT * (g.upperCornerMult || 1.0)) / 1000;
      var w2Open = (win2 / r.window) * dT / 1000;
      var w2Roof = Math.max(0, (env.roofW / 1000) - w1Roof);
      zoneUpperKw = +(w2Wall + w2Open + w2Roof + ventPerM2 * g.upperArea).toFixed(2);
    }

    // 3. Отапливаемый подвал
    var zoneSocleKw = 0;
    if (g.socleHeated) {
      var wsWall = ((g.socleWallArea / r.socle) * dT) / 1000;
      zoneSocleKw = +(wsWall + ventPerM2 * g.socleArea).toFixed(2);
    }

    // 4. Отапливаемые пристрои (общая крыша и пол с домом)
    var calcHeatedAnnexKw = function (aGeo, rWall) {
      if (!aGeo || !aGeo.enabled || !aGeo.heated) return 0;
      var rW = aGeo.useWindowR ? r.window : rWall;
      var rR = aGeo.useWindowR ? r.window : r.roof;
      var lossW = ((aGeo.outerWall / rW) + (aGeo.area / rR) + (aGeo.area / (r.socleOut || r.floor))) * dT * (aGeo.mult || 1.0);
      return +((lossW / 1000) + ventPerM2 * aGeo.area).toFixed(2);
    };

    var zoneAnnexLKw = calcHeatedAnnexKw(g.annexLeft, r.annexLeft);
    var zoneAnnexRKw = calcHeatedAnnexKw(g.annexRight, r.annexRight);

    return {
      core: zone1Kw,
      upper: zoneUpperKw,
      socle: zoneSocleKw,
      annexLeft: zoneAnnexLKw,
      annexRight: zoneAnnexRKw,
      totalKw: +(zone1Kw + zoneUpperKw + zoneSocleKw + zoneAnnexLKw + zoneAnnexRKw).toFixed(2)
    };
  }

  function calcEmittersBalance(state, tOut) {
    var tIn = Number(state.boiler && state.boiler.targetIndoorTemp) || 23;
    var demands = calcZoneHeatDemands(state, tIn, tOut);
    var emState = state.emitters || { scheduleId: '75_65', zones: {} };
    var dlc = window.DLC_EMITTERS || { SCHEDULES: [], ITEMS: [] };
    var sched = dlc.SCHEDULES.find(function (s) { return s.id === emState.scheduleId; }) || dlc.SCHEDULES[0] || { id: '75_65', name: '75/65°C', radMult: 1, floorMult: 1 };

    var byType = { floor: 0, rad: 0, infloor: 0, ceiling: 0 };
    var byZone = { core: 0, upper: 0, socle: 0, annexLeft: 0, annexRight: 0 };

    ['core', 'upper', 'socle', 'annexLeft', 'annexRight'].forEach(function (zKey) {
      var slots = (emState.zones && emState.zones[zKey]) || [];
      var zSum = 0;
      for (var i = 0; i < slots.length; i++) {
        var sl = slots[i];
        if (!sl || !sl.itemId || !(sl.qty > 0)) continue;
        var item = dlc.ITEMS.find(function (x) { return x.id === sl.itemId; });
        if (!item) continue;
        var mult = item.type === 'floor' ? sched.floorMult : (item.id === 'conv_ceil_ir' ? 1.0 : sched.radMult);
        var kw = (item.baseW * sl.qty * mult) / 1000;
        zSum += kw;
        if (byType[item.type] !== undefined) byType[item.type] += kw;
      }
      byZone[zKey] = +zSum.toFixed(2);
    });

    var totalCoveredKw = +(byZone.core + byZone.upper + byZone.socle + byZone.annexLeft + byZone.annexRight).toFixed(2);

    return {
      schedule: sched,
      demands: demands,
      byZone: byZone,
      byType: {
        floor: +byType.floor.toFixed(2),
        rad: +byType.rad.toFixed(2),
        infloor: +byType.infloor.toFixed(2),
        ceiling: +byType.ceiling.toFixed(2)
      },
      totalDemandKw: demands.totalKw,
      totalCoveredKw: totalCoveredKw
    };
  }

  return {
    getMaterialById: getMaterialById, calcPieR: calcPieR, calcSingleR: calcSingleR,
    getAnnexTypeMeta: getAnnexTypeMeta, getAnnexPool: getAnnexPool,
    getAnnexRadiatorInfo: getAnnexRadiatorInfo,
    calcSocleJoint: calcSocleJoint, calcUpperJoint: calcUpperJoint,
    calcGeometry: calcGeometry, calcHeatLossAtTemp: calcHeatLossAtTemp,
    calcBoilerBalance: calcBoilerBalance, calcFullReport: calcFullReport, calcVentilation: calcVentilation,
	calcEmittersBalance: calcEmittersBalance, calcZoneHeatDemands: calcZoneHeatDemands, getOverhangRadiatorInfo: getOverhangRadiatorInfo
  };
})();
