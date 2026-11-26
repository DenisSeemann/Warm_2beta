window.DLC_HOUSES = [
  {
    id: 'square',
    name: 'Квадратный',
    desc: 'Компактный (4 угла · k=1.00)',
    perimMult: 4.0,
    cornerMult: 1.00,
    defaultArea: 100,
    defaultHeight: 2.8,
    calcPerimeter: function (area) { return +(4.0 * Math.sqrt(Math.max(10, area))).toFixed(1); }
  },
  {
    id: 'rect',
    name: 'Прямоугольный (1:1.5)',
    desc: 'Классический (4 угла · k=1.02)',
    perimMult: 4.08,
    cornerMult: 1.02,
    defaultArea: 120,
    defaultHeight: 2.8,
    calcPerimeter: function (area) { return +(4.08 * Math.sqrt(Math.max(10, area))).toFixed(1); }
  },
  {
    id: 'rect_long',
    name: 'Вытянутый (1:2)',
    desc: 'Узкий участок (4 угла · k=1.03)',
    perimMult: 4.24,
    cornerMult: 1.03,
    defaultArea: 120,
    defaultHeight: 2.8,
    calcPerimeter: function (area) { return +(4.24 * Math.sqrt(Math.max(10, area))).toFixed(1); }
  },
  {
    id: 'erker',
    name: 'С эркером',
    desc: 'С выступом (6–8 углов · k=1.04)',
    perimMult: 4.35,
    cornerMult: 1.04,
    defaultArea: 130,
    defaultHeight: 2.8,
    calcPerimeter: function (area) { return +(4.35 * Math.sqrt(Math.max(10, area))).toFixed(1); }
  },
  {
    id: 'l_shape',
    name: 'L-образный',
    desc: 'Угловой контур (6 углов · k=1.05)',
    perimMult: 4.62,
    cornerMult: 1.05,
    defaultArea: 140,
    defaultHeight: 2.8,
    calcPerimeter: function (area) { return +(4.62 * Math.sqrt(Math.max(10, area))).toFixed(1); }
  },
  {
    id: 't_shape',
    name: 'Т-образный',
    desc: 'Три крыла (8 углов · k=1.06)',
    perimMult: 4.95,
    cornerMult: 1.06,
    defaultArea: 150,
    defaultHeight: 2.8,
    calcPerimeter: function (area) { return +(4.95 * Math.sqrt(Math.max(10, area))).toFixed(1); }
  },
  {
    id: 'u_shape',
    name: 'П-образный',
    desc: 'Внутренний дворик (8 углов · k=1.08)',
    perimMult: 5.10,
    cornerMult: 1.08,
    defaultArea: 160,
    defaultHeight: 2.8,
    calcPerimeter: function (area) { return +(5.10 * Math.sqrt(Math.max(10, area))).toFixed(1); }
  },
  {
    id: 'cross_shape',
    name: 'Крестообразный',
    desc: 'Четыре крыла (12 углов · k=1.10)',
    perimMult: 5.35,
    cornerMult: 1.10,
    defaultArea: 160,
    defaultHeight: 2.8,
    calcPerimeter: function (area) { return +(5.35 * Math.sqrt(Math.max(10, area))).toFixed(1); }
  },
  {
    id: 'poly_complex',
    name: 'Сложный многоугольный',
    desc: 'Индивидуальный контур (k=1.12)',
    perimMult: 5.50,
    cornerMult: 1.12,
    defaultArea: 180,
    defaultHeight: 2.8,
    calcPerimeter: function (area) { return +(5.50 * Math.sqrt(Math.max(10, area))).toFixed(1); }
  }
];

window.DLC_ANNEX_TYPES = [
  { id: 'living', name: 'Жилой пристрой / комната', mult: 1.0, useWindowR: false, desc: 'Стандартный пирог стен' },
  { id: 'garage', name: 'Отапливаемый гараж (с воротами)', mult: 1.35, useWindowR: false, desc: 'Учёт секционных ворот (+35%)' },
  { id: 'veranda', name: 'Утеплённая веранда', mult: 1.65, useWindowR: false, desc: 'Большая площадь окон (+65%)' },
  { id: 'greenhouse', name: 'Теплица / Зимний сад', mult: 1.15, useWindowR: true, desc: 'Стены и кровля = остекление' },
  { id: 'custom', name: 'Свой вариант (задать коэфф.)', mult: 1.2, useWindowR: false, desc: 'Ручной поправочный коэффициент' }
];
window.DLC_FLOOR_ENV_TYPES = [
  { id: 'ground', name: 'Пол по грунту', mult: 0.60, scope: 'floor', desc: 'Базовый расчёт по зонам грунта (n=0.60)' },
  { id: 'unheated_socle', name: 'Неотапливаемый цоколь / подвал', mult: 0.65, scope: 'floor', desc: 'Буферное подполье (n=0.65)' },
  { id: 'heated_socle', name: 'Отапливаемый цоколь / подвал', mult: 0.20, scope: 'floor', desc: 'Снизу тёплый цоколь (n=0.20)' },
  { id: 'street', name: 'Открытая консоль (улица снизу)', mult: 1.00, scope: 'overhang', desc: 'Полный уличный перепад (n=1.00)' },
  { id: 'heated_annex', name: 'Над отапливаемым пристроем', mult: 0.25, scope: 'overhang', desc: 'Снизу отапливаемый гараж/веранда (n=0.25)' },
  { id: 'unheated_annex', name: 'Над неотапливаемым пристроем', mult: 0.70, scope: 'overhang', desc: 'Снизу холодный гараж/веранда (n=0.70)' },
  { id: 'custom', name: 'Свой коэффициент (задать вручную)', mult: 0.50, scope: 'all', desc: 'Ручной коэффициент n' }
];
