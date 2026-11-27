window.DLC_EMITTERS = (function () {
  'use strict';

  var SCHEDULES = [
    { id: '75_65', name: '75/65°C', desc: 'Высокотемп. (радиаторы)', tSupply: 75, tReturn: 65, radMult: 1.00, floorMult: 1.00 },
    { id: '55_45', name: '55/45°C', desc: 'Низкотемп. (конденс. / ТН)', tSupply: 55, tReturn: 45, radMult: 0.52, floorMult: 1.00 },
    { id: '40_30', name: '40/30°C', desc: 'Тёплый пол (прямой)', tSupply: 40, tReturn: 30, radMult: 0.24, floorMult: 0.85 }
  ];

  // baseW — номинальная мощность 1 единицы (м², секции, пог.м, шт) при графике 75/65/20°C
  var ITEMS = [
    { id: 'ufh_tile', type: 'floor', name: 'Тёплый пол (плитка / керамогранит)', unit: 'м²', baseW: 80, maxByArea: true, step: 2, defQty: 20, maxQty: 200 },
    { id: 'ufh_lam',  type: 'floor', name: 'Тёплый пол (ламинат / кварцвинил)', unit: 'м²', baseW: 60, maxByArea: true, step: 2, defQty: 20, maxQty: 200 },
    { id: 'rad_bi500', type: 'rad', name: 'Радиатор биметалл / алюм. 500 мм', unit: 'секц.', baseW: 165, step: 2, defQty: 10, maxQty: 120 },
    { id: 'rad_panel22', type: 'rad', name: 'Стальной панельный тип 22 (500×1000)', unit: 'шт.', baseW: 1550, step: 1, defQty: 2, maxQty: 30 },
    { id: 'conv_floor_nat', type: 'infloor', name: 'Внутрипольный конвектор (естеств.)', unit: 'пог.м', baseW: 450, step: 0.5, defQty: 2, maxQty: 30 },
    { id: 'conv_floor_fan', type: 'infloor', name: 'Внутрипольный конвектор (с вентил.)', unit: 'пог.м', baseW: 1150, step: 0.5, defQty: 2, maxQty: 30 },
    { id: 'conv_ceil_water', type: 'ceiling', name: 'Потолочный водяной конвектор / панель', unit: 'пог.м', baseW: 520, step: 1, defQty: 3, maxQty: 40 },
    { id: 'conv_ceil_ir', type: 'ceiling', name: 'Потолочный инфракрасный обогреватель', unit: 'шт.', baseW: 1000, step: 1, defQty: 2, maxQty: 20 }
  ];

  return { SCHEDULES: SCHEDULES, ITEMS: ITEMS };
})();
