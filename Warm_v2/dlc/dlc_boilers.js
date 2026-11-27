window.DLC_BOILERS = {
  sources: [
    { id: 'gas_dual_24', 
	  name: 'Газовый 2-контурный 24 кВт',
	  iconType: 'gas_dual', isDual: true,
	  powerKw: 24,
	  minModulation: 0.30,
	  efficiency: 0.92 
	},
    { id: 'gas_dual_30',
      name: 'Газовый 2-контурный 30 кВт',
	  iconType: 'gas_dual',
	  isDual: true, powerKw: 30,
	  minModulation: 0.30,
	  efficiency: 0.92 
	},
    {
      id: 'gas_24',
      name: 'Газовый котёл 24 кВт',
      iconType: 'gas',
      powerKw: 24,
      minModulation: 0.30,
      efficiency: 0.92,
      defaultActive: true
    },
    {
      id: 'gas_14',
      name: 'Газовый котёл 14 кВт',
      iconType: 'gas',
      powerKw: 14,
      minModulation: 0.35,
      efficiency: 0.92,
      defaultActive: false
    },
    {
      id: 'gas_32',
      name: 'Газовый котёл 32 кВт',
      iconType: 'gas',
      powerKw: 32,
      minModulation: 0.28,
      efficiency: 0.93,
      defaultActive: false
    },
    {
      id: 'elec_12',
      name: 'Электрический котёл 12 кВт',
      iconType: 'electric',
      powerKw: 12,
      minModulation: 0.16,
      efficiency: 0.99,
      defaultActive: false
    },
    {
      id: 'solid_20',
      name: 'Твердотопливный (котельная) 20 кВт',
      iconType: 'solid',
      powerKw: 20,
      minModulation: 0.50,
      efficiency: 0.80,
      defaultActive: false
    },
    {
      id: 'heatpump_12',
      name: 'Геоконтур (скважина) 12 кВт',
      iconType: 'geo',
      powerKw: 12,
      minModulation: 0.25,
      efficiency: 1.00,
      defaultActive: false
    }
  ],

  consumers: [
      {
      id: 'snowmelt',
      name: 'Снеготаяние (площадки)',
      iconType: 'snowmelt',
      unit: 'м²',
      min: 0,
      max: 150,
      step: 5,
      defaultValue: 30,
      kwPerUnit: 0.28,
      calcKw: function (area, dT) {
        if (area <= 0) return 0;
        return +(area * 0.28).toFixed(2);
      }
    },

    {
      id: 'vent_base',
      name: 'Вентиляция (воздухообмен)',
      iconType: 'vent',
      unit: 'м³/ч',
      min: 0,
      max: 400,
      step: 5,
      defaultValue: 60,
      calcKw: function (val, dT) {
        if (val <= 0 || dT <= 0) return 0;
        return +(val * 0.34 * dT / 1000).toFixed(2);
      }
    },
    {
      id: 'gvs_boiler',
      name: 'Бойлер ГВС косвенный',
      iconType: 'boiler_gvs',
      unit: 'л',
      min: 0,
      max: 300,
      step: 5,
      defaultValue: 150,
      calcKw: function (val) {
        if (val <= 0) return 0;
        return +(val * 0.015).toFixed(2);
      }
    },
    {
      id: 'banya',
      name: 'Баня / Сауна',
      iconType: 'banya',
      unit: 'м²',
      min: 0,
      max: 100,
      step: 5,
      defaultValue: 0,
      calcKw: function (val) {
        if (val <= 0) return 0;
        return +(val * 0.12).toFixed(2);
      }
    },
    {
      id: 'pool',
      name: 'Бассейн (подогрев)',
      iconType: 'pool',
      unit: 'м³',
      min: 0,
      max: 100,
      step: 5,
      defaultValue: 0,
      calcKw: function (val) {
        if (val <= 0) return 0;
        return +(val * 0.25).toFixed(2);
      }
    }
  ]
};
