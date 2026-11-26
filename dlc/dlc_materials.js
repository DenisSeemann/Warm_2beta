window.DLC_MATERIALS = {
  wallCore: [
    { id: 'foam_300', name: 'Пеноблок D600 (300 мм)', type: 'core', thickness: 300, lambda: 0.16, r: 1.88 },
    { id: 'gas_375',  name: 'Газобетон D400 (375 мм)', type: 'core', thickness: 375, lambda: 0.11, r: 3.41 },
    { id: 'gas_400',  name: 'Газобетон D400 (400 мм)', type: 'core', thickness: 400, lambda: 0.11, r: 3.64 },
    { id: 'brick_380',name: 'Кирпич полнотелый (380 мм)', type: 'core', thickness: 380, lambda: 0.70, r: 0.54 },
    { id: 'brick_510',name: 'Кирпич керамический (510 мм)', type: 'core', thickness: 510, lambda: 0.56, r: 0.91 },
    { id: 'keram_380',name: 'Керамзитоблок (380 мм)', type: 'core', thickness: 380, lambda: 0.36, r: 1.06 },
    { id: 'wood_200', name: 'Брус / Бревно (200 мм)', type: 'core', thickness: 200, lambda: 0.15, r: 1.33 },
    { id: 'frame_150',name: 'Каркас деревянный (150 мм)', type: 'core', thickness: 150, lambda: 0.042, r: 3.57 },
    { id: 'beton_200',name: 'Железобетон монолит (200 мм)', type: 'core', thickness: 200, lambda: 1.69, r: 0.12 }
  ],
  insulation: [
    { id: 'minvata_50',  name: 'Минвата фасадная (50 мм)', type: 'insul', thickness: 50,  lambda: 0.038, r: 1.32 },
    { id: 'minvata_100', name: 'Минвата фасадная (100 мм)', type: 'insul', thickness: 100, lambda: 0.038, r: 2.63 },
    { id: 'minvata_150', name: 'Минвата фасадная (150 мм)', type: 'insul', thickness: 150, lambda: 0.038, r: 3.95 },
    { id: 'eps_50',      name: 'ЭППС / Пеноплэкс (50 мм)', type: 'insul', thickness: 50,  lambda: 0.032, r: 1.56 },
    { id: 'eps_100',     name: 'ЭППС / Пеноплэкс (100 мм)', type: 'insul', thickness: 100, lambda: 0.032, r: 3.13 },
    { id: 'psb_100',     name: 'Пенопласт ПСБ-С-25 (100 мм)', type: 'insul', thickness: 100, lambda: 0.039, r: 2.56 },
    { id: 'pir_50',      name: 'PIR-плита (50 мм)', type: 'insul', thickness: 50,  lambda: 0.022, r: 2.27 },
    { id: 'brick_face',  name: 'Облицовочный кирпич (120 мм)', type: 'core', thickness: 120, lambda: 0.56, r: 0.21 }
  ],
  windows: [
    { id: 'win_1cam',   name: 'Однокамерный стеклопакет (база)', r: 0.32 },
    { id: 'win_2cam',   name: 'Двухкамерный ПВХ (стандарт)', r: 0.54 },
    { id: 'win_2cam_i', name: 'Двухкамерный с i-стеклом и аргоном', r: 0.72 },
    { id: 'win_3cam',   name: 'Трёхкамерный энергосберегающий', r: 0.88 },
    { id: 'win_alu',    name: 'Алюминиевый тёплый профиль', r: 0.45 },
	{ id: 'win_poly_10', name: 'Сотовый поликарбонат 10 мм (теплица)', r: 0.34 },
    { id: 'win_alu_1', name: 'Холодный алюминий (одинарное стекло)', r: 0.18 },

  ],
  doors: [
    { id: 'door_metal', name: 'Металлическая стандартная (база)', r: 0.45 },
    { id: 'door_warm',  name: 'Утеплённая (минвата / ППУ)', r: 0.95 },
    { id: 'door_therm', name: 'С терморазрывом (премиум)', r: 1.45 },
  ],
  roofs: [
    { id: 'roof_100', name: 'Утепление минватой 100 мм (база)', r: 2.55 },
    { id: 'roof_150', name: 'Утепление минватой 150 мм', r: 3.80 },
    { id: 'roof_200', name: 'Металлочерепица + минвата 200 мм', r: 5.05 },
    { id: 'roof_250', name: 'Утепление минватой 250 мм (энерго)', r: 6.30 },
    { id: 'roof_300', name: 'Утепление 300 мм / ППУ напыление', r: 7.55 }
  ],
  floors: [
    { id: 'floor_0',   name: 'Бетонная стяжка без утепления (база)', r: 0.40 },
    { id: 'floor_50',  name: 'Бетон + ЭППС 50 мм', r: 1.85 },
    { id: 'floor_100', name: 'Бетон + ЭППС 100 мм (под тёплый пол)', r: 3.40 },
    { id: 'floor_150', name: 'УШП / Бетон + ЭППС 150 мм', r: 4.95 },
    { id: 'floor_wood',name: 'Деревянный пол по лагам + вата 150 мм', r: 3.70 }
  ],
    floorCore: [
    { id: 'fc_slab_200', name: 'Ж/б плита / монолит 200 мм', type: 'core', thickness: 200, lambda: 1.69, r: 0.12 },
    { id: 'fc_screed_80', name: 'Бетонная стяжка 80 мм', type: 'core', thickness: 80, lambda: 1.51, r: 0.05 },
    { id: 'fc_wood_200', name: 'Деревянные балки + настил 200 мм', type: 'core', thickness: 200, lambda: 0.18, r: 1.11 },
    { id: 'fc_sip_174', name: 'СИП-панель перекрытия 174 мм', type: 'core', thickness: 174, lambda: 0.044, r: 3.95 },
    { id: 'fc_soil_base', name: 'Без плиты (по грунту / подсыпка)', type: 'core', thickness: 100, lambda: 1.20, r: 0.08 }
  ],
  floorInsul: [
    { id: 'fi_eps_50', name: 'ЭППС (Пеноплэкс) 50 мм', type: 'insul', thickness: 50, lambda: 0.032, r: 1.56 },
    { id: 'fi_eps_100', name: 'ЭППС (Пеноплэкс) 100 мм', type: 'insul', thickness: 100, lambda: 0.032, r: 3.13 },
    { id: 'fi_eps_150', name: 'ЭППС (Пеноплэкс) 150 мм', type: 'insul', thickness: 150, lambda: 0.032, r: 4.69 },
    { id: 'fi_wool_150', name: 'Минвата в перекрытии 150 мм', type: 'insul', thickness: 150, lambda: 0.040, r: 3.75 },
    { id: 'fi_wool_200', name: 'Минвата в перекрытии 200 мм', type: 'insul', thickness: 200, lambda: 0.040, r: 5.00 },
    { id: 'fi_keramzit_200', name: 'Керамзит засыпка 200 мм', type: 'insul', thickness: 200, lambda: 0.14, r: 1.43 }
  ],
    roofCover: [
    { id: 'rcov_bitumen', name: 'Наплавляемая битумная кровля (2 слоя)', type: 'cover', thickness: 10, lambda: 0.17, r: 0.06 },
    { id: 'rcov_pvc', name: 'ПВХ / ЭПДМ мембрана + балласт', type: 'cover', thickness: 5, lambda: 0.16, r: 0.03 },
    { id: 'rcov_metal', name: 'Металлочерепица / профлист', type: 'cover', thickness: 2, lambda: 50.0, r: 0.01 },
    { id: 'rcov_shingles', name: 'Гибкая битумная черепица + ОСП', type: 'cover', thickness: 15, lambda: 0.13, r: 0.12 },
    { id: 'rcov_tile', name: 'Керамическая / ЦПЧ черепица', type: 'cover', thickness: 20, lambda: 0.80, r: 0.03 },
    { id: 'rcov_slate', name: 'Шифер / Ондулин', type: 'cover', thickness: 6, lambda: 0.25, r: 0.02 }
  ],

  roofCore: [
    { id: 'rc_rafter_200', name: 'Стропильная система 200 мм', type: 'core', thickness: 200, lambda: 0.18, r: 0.25 },
    { id: 'rc_slab_200', name: 'Ж/б плита перекрытия (плоская) 200 мм', type: 'core', thickness: 200, lambda: 1.69, r: 0.12 },
    { id: 'rc_wood_deck', name: 'Деревянное чердачное перекрытие', type: 'core', thickness: 150, lambda: 0.18, r: 0.45 },
    { id: 'rc_sip_224', name: 'СИП-панель кровельная 224 мм', type: 'core', thickness: 224, lambda: 0.044, r: 5.09 }
  ],
  roofInsul: [
    { id: 'ri_wool_150', name: 'Минвата кровельная 150 мм', type: 'insul', thickness: 150, lambda: 0.038, r: 3.95 },
    { id: 'ri_wool_200', name: 'Минвата кровельная 200 мм', type: 'insul', thickness: 200, lambda: 0.038, r: 5.26 },
    { id: 'ri_wool_250', name: 'Минвата кровельная 250 мм', type: 'insul', thickness: 250, lambda: 0.038, r: 6.58 },
    { id: 'ri_pir_100', name: 'PIR-плита 100 мм', type: 'insul', thickness: 100, lambda: 0.022, r: 4.55 },
    { id: 'ri_eps_150', name: 'ЭППС (для плоской кровли) 150 мм', type: 'insul', thickness: 150, lambda: 0.032, r: 4.69 },
    { id: 'ri_ecowool_200', name: 'Эковата / засыпка 200 мм', type: 'insul', thickness: 200, lambda: 0.042, r: 4.76 }
  ]

};
