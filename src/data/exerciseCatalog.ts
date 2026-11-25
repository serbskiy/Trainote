// Localized subset of Free Exercise DB, source revision f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5.
// Russian labels, groups and synonyms are Trainote adaptations. See third-party license.
export type CatalogExercise={id:string;name:string;group:string;aliases:string[]};
export const EXERCISES:CatalogExercise[]=[
  // Original Trainote names and aliases.
  {"id":"trainote_incline_barbell_press","name":"Жим штанги на наклонной скамье","group":"Грудь","aliases":["наклонный жим штанги","жим на верх груди"]},
  {"id":"trainote_smith_bench_press","name":"Жим лёжа в Смите","group":"Грудь","aliases":["жим в смите"]},
  {"id":"trainote_pec_deck","name":"Сведение рук в тренажёре «бабочка»","group":"Грудь","aliases":["пек дек","бабочка на грудь"]},
  {"id":"trainote_chest_dips","name":"Отжимания на брусьях на грудь","group":"Грудь","aliases":["грудные брусья"]},
  {"id":"trainote_incline_cable_fly","name":"Сведение рук в кроссовере снизу вверх","group":"Грудь","aliases":["нижний кроссовер","сведения на верх груди"]},
  {"id":"trainote_sumo_deadlift","name":"Становая тяга сумо","group":"Спина","aliases":["сумо"]},
  {"id":"trainote_one_arm_dumbbell_row","name":"Тяга гантели одной рукой","group":"Спина","aliases":["тяга гантели к поясу","тяга гантели в наклоне"]},
  {"id":"trainote_t_bar_row","name":"Тяга Т-грифа","group":"Спина","aliases":["т гриф","т бар","т образная тяга"]},
  {"id":"trainote_chest_supported_row","name":"Тяга с упором грудью","group":"Спина","aliases":["тяга в хаммере","тяга на спину с упором"]},
  {"id":"trainote_neutral_lat_pulldown","name":"Тяга верхнего блока нейтральным хватом","group":"Спина","aliases":["верхняя тяга параллельным хватом","узкая вертикальная тяга"]},
  {"id":"trainote_reverse_lat_pulldown","name":"Тяга верхнего блока обратным хватом","group":"Спина","aliases":["верхний блок обратным хватом"]},
  {"id":"trainote_straight_arm_pulldown","name":"Пуловер на верхнем блоке","group":"Спина","aliases":["тяга прямыми руками","пуловер в кроссовере"]},
  {"id":"trainote_assisted_pullup","name":"Подтягивания в гравитроне","group":"Спина","aliases":["гравитрон на спину","подтягивания с противовесом"]},
  {"id":"trainote_rack_pull","name":"Тяга с плинтов","group":"Спина","aliases":["тяга с блоков","частичная становая тяга"]},
  {"id":"trainote_barbell_overhead_press","name":"Жим штанги стоя","group":"Плечи","aliases":["армейский жим","жим над головой"]},
  {"id":"trainote_machine_shoulder_press","name":"Жим на плечи в тренажёре","group":"Плечи","aliases":["жим на дельты","плечевой хаммер"]},
  {"id":"trainote_cable_lateral_raise","name":"Махи в стороны на нижнем блоке","group":"Плечи","aliases":["махи в кроссовере","отведение руки на блоке"]},
  {"id":"trainote_machine_lateral_raise","name":"Махи в тренажёре на среднюю дельту","group":"Плечи","aliases":["отведения в тренажёре","махи в тренажере"]},
  {"id":"trainote_rear_dumbbell_raise","name":"Махи гантелями в наклоне","group":"Плечи","aliases":["махи на заднюю дельту","разводка в наклоне"]},
  {"id":"trainote_shrug","name":"Шраги с гантелями","group":"Плечи","aliases":["шраги","трапеция"]},
  {"id":"trainote_hack_squat","name":"Гакк-приседания","group":"Ноги и ягодицы","aliases":["гакк","гак машина","гакк тренажер"]},
  {"id":"trainote_smith_squat","name":"Приседания в Смите","group":"Ноги и ягодицы","aliases":["присед в смите"]},
  {"id":"trainote_front_squat","name":"Фронтальные приседания","group":"Ноги и ягодицы","aliases":["присед со штангой на груди","фронтальный присед"]},
  {"id":"trainote_pendulum_squat","name":"Маятниковые приседания","group":"Ноги и ягодицы","aliases":["маятник","пендулярный присед"]},
  {"id":"trainote_reverse_lunge","name":"Выпады назад","group":"Ноги и ягодицы","aliases":["обратные выпады"]},
  {"id":"trainote_step_up","name":"Зашагивания на тумбу","group":"Ноги и ягодицы","aliases":["степ ап","зашагивания"]},
  {"id":"trainote_hip_abduction","name":"Разведение ног в тренажёре","group":"Ноги и ягодицы","aliases":["отведение бедер","разводка ног"]},
  {"id":"trainote_hip_adduction","name":"Сведение ног в тренажёре","group":"Ноги и ягодицы","aliases":["приведение бедер","сведения ног"]},
  {"id":"trainote_cable_kickback","name":"Отведение ноги назад в кроссовере","group":"Ноги и ягодицы","aliases":["мах ногой назад","кикбэк на ягодицы"]},
  {"id":"trainote_machine_hip_thrust","name":"Ягодичный мост в тренажёре","group":"Ноги и ягодицы","aliases":["глют драйв","мост в хаммере"]},
  {"id":"trainote_single_leg_press","name":"Жим ногой в тренажёре","group":"Ноги и ягодицы","aliases":["жим одной ногой"]},
  {"id":"trainote_seated_calf_raise","name":"Подъёмы на носки сидя","group":"Ноги и ягодицы","aliases":["икры сидя","голень сидя"]},
  {"id":"trainote_dumbbell_rdl","name":"Румынская тяга с гантелями","group":"Ноги и ягодицы","aliases":["рдл с гантелями"]},
  {"id":"trainote_ez_bar_curl","name":"Сгибание рук с EZ-грифом","group":"Руки","aliases":["ез гриф на бицепс","подъем изогнутой штанги"]},
  {"id":"trainote_dumbbell_curl","name":"Сгибание рук с гантелями","group":"Руки","aliases":["подъем гантелей на бицепс","супинация"]},
  {"id":"trainote_preacher_curl","name":"Сгибание рук на скамье Скотта","group":"Руки","aliases":["скамья скотта","парта на бицепс"]},
  {"id":"trainote_incline_curl","name":"Сгибание рук на наклонной скамье","group":"Руки","aliases":["бицепс на наклонной"]},
  {"id":"trainote_cable_curl","name":"Сгибание рук на нижнем блоке","group":"Руки","aliases":["бицепс в кроссовере"]},
  {"id":"trainote_french_press","name":"Французский жим лёжа","group":"Руки","aliases":["французский жим","скаллкрашер"]},
  {"id":"trainote_overhead_cable_extension","name":"Разгибание рук из-за головы на блоке","group":"Руки","aliases":["трицепс из за головы","французский жим в кроссовере"]},
  {"id":"trainote_close_grip_bench","name":"Жим штанги узким хватом","group":"Руки","aliases":["узкий жим","жим на трицепс"]},
  {"id":"trainote_hanging_knee_raise","name":"Подъём коленей в висе","group":"Корпус","aliases":["подъем коленей","пресс в висе"]},
  {"id":"trainote_hanging_leg_raise","name":"Подъём прямых ног в висе","group":"Корпус","aliases":["подъем ног в висе"]},
  {"id":"trainote_side_plank","name":"Боковая планка","group":"Корпус","aliases":["сайд планк"]},
  {"id":"trainote_pallof_press","name":"Жим Палоффа","group":"Корпус","aliases":["палоф","анти ротация"]},
  {"id":"trainote_ab_wheel","name":"Ролик для пресса","group":"Корпус","aliases":["колесо для пресса","ролик"]},
  {"id":"trainote_dead_bug","name":"Мёртвый жук","group":"Корпус","aliases":["мертвый жук","dead bug"]},
  {id:'trainote_bulgarian_split_squat',name:'Болгарские выпады',group:'Ноги и ягодицы',aliases:['болгарский сплит присед','болгарские приседания','болгарка','болг']},
  {id:'trainote_bulgarian_deadlift',name:'Болгарская тяга',group:'Ноги и ягодицы',aliases:['болгарская румынская тяга','тяга в разножке','болг']},
  {
    "id": "Barbell_Bench_Press_-_Medium_Grip",
    "name": "Жим штанги лёжа",
    "group": "Грудь",
    "aliases": [
      "жим лежа",
      "горизонтальный жим"
    ]
  },
  {
    "id": "Dumbbell_Bench_Press",
    "name": "Жим гантелей лёжа",
    "group": "Грудь",
    "aliases": [
      "жим гантелей"
    ]
  },
  {
    "id": "Incline_Dumbbell_Press",
    "name": "Жим гантелей на наклонной скамье",
    "group": "Грудь",
    "aliases": [
      "наклонный жим"
    ]
  },
  {
    "id": "Machine_Bench_Press",
    "name": "Жим в тренажёре",
    "group": "Грудь",
    "aliases": [
      "жим хаммер",
      "hammer"
    ]
  },
  {
    "id": "Cable_Crossover",
    "name": "Сведение рук в кроссовере",
    "group": "Грудь",
    "aliases": [
      "кроссовер"
    ]
  },
  {
    "id": "Dumbbell_Flyes",
    "name": "Разведение гантелей лёжа",
    "group": "Грудь",
    "aliases": [
      "разводка"
    ]
  },
  {
    "id": "Pushups",
    "name": "Отжимания от пола",
    "group": "Грудь",
    "aliases": [
      "отжимания"
    ]
  },
  {
    "id": "Barbell_Deadlift",
    "name": "Становая тяга",
    "group": "Спина",
    "aliases": [
      "классическая тяга",
      "deadlift"
    ]
  },
  {
    "id": "Bent_Over_Barbell_Row",
    "name": "Тяга штанги в наклоне",
    "group": "Спина",
    "aliases": [
      "тяга к поясу"
    ]
  },
  {
    "id": "Seated_Cable_Rows",
    "name": "Горизонтальная тяга блока",
    "group": "Спина",
    "aliases": [
      "тяга нижнего блока",
      "гребля"
    ]
  },
  {
    "id": "Wide-Grip_Lat_Pulldown",
    "name": "Тяга верхнего блока широким хватом",
    "group": "Спина",
    "aliases": [
      "вертикальная тяга",
      "верхний блок"
    ]
  },
  {
    "id": "Pullups",
    "name": "Подтягивания",
    "group": "Спина",
    "aliases": [
      "турник"
    ]
  },
  {
    "id": "Band_Assisted_Pull-Up",
    "name": "Подтягивания с резинкой",
    "group": "Спина",
    "aliases": [
      "подтягивания с помощью"
    ]
  },
  {
    "id": "Hyperextensions_Back_Extensions",
    "name": "Гиперэкстензия",
    "group": "Спина",
    "aliases": [
      "гиперэкстензии"
    ]
  },
  {
    "id": "Face_Pull",
    "name": "Тяга каната к лицу",
    "group": "Плечи",
    "aliases": [
      "фейс пул",
      "face pull"
    ]
  },
  {
    "id": "Dumbbell_Shoulder_Press",
    "name": "Жим гантелей на плечи",
    "group": "Плечи",
    "aliases": [
      "армейский жим гантелей"
    ]
  },
  {
    "id": "Side_Lateral_Raise",
    "name": "Махи гантелями в стороны",
    "group": "Плечи",
    "aliases": [
      "средняя дельта",
      "разведения"
    ]
  },
  {
    "id": "Reverse_Machine_Flyes",
    "name": "Обратная бабочка",
    "group": "Плечи",
    "aliases": [
      "задняя дельта",
      "обратные разведения"
    ]
  },
  {
    "id": "Barbell_Squat",
    "name": "Приседания со штангой",
    "group": "Ноги и ягодицы",
    "aliases": [
      "присед",
      "приседания"
    ]
  },
  {
    "id": "Leg_Press",
    "name": "Жим ногами",
    "group": "Ноги и ягодицы",
    "aliases": [
      "платформа",
      "жим платформы"
    ]
  },
  {
    "id": "Romanian_Deadlift",
    "name": "Румынская тяга",
    "group": "Ноги и ягодицы",
    "aliases": [
      "румынка",
      "рдл",
      "rdl"
    ]
  },
  {
    "id": "Barbell_Hip_Thrust",
    "name": "Ягодичный мост со штангой",
    "group": "Ноги и ягодицы",
    "aliases": [
      "мост",
      "hip thrust"
    ]
  },
  {
    "id": "Leg_Extensions",
    "name": "Разгибание ног в тренажёре",
    "group": "Ноги и ягодицы",
    "aliases": [
      "разгибания квадрицепс"
    ]
  },
  {
    "id": "Lying_Leg_Curls",
    "name": "Сгибание ног лёжа",
    "group": "Ноги и ягодицы",
    "aliases": [
      "сгибания бедра"
    ]
  },
  {
    "id": "Seated_Leg_Curl",
    "name": "Сгибание ног сидя",
    "group": "Ноги и ягодицы",
    "aliases": [
      "сгибания"
    ]
  },
  {
    "id": "Dumbbell_Lunges",
    "name": "Выпады с гантелями",
    "group": "Ноги и ягодицы",
    "aliases": [
      "выпады"
    ]
  },
  {
    "id": "Goblet_Squat",
    "name": "Гоблет-присед",
    "group": "Ноги и ягодицы",
    "aliases": [
      "присед с гантелью"
    ]
  },
  {
    "id": "Standing_Calf_Raises",
    "name": "Подъёмы на носки стоя",
    "group": "Ноги и ягодицы",
    "aliases": [
      "икры",
      "голень"
    ]
  },
  {
    "id": "Barbell_Curl",
    "name": "Сгибание рук со штангой",
    "group": "Руки",
    "aliases": [
      "бицепс",
      "подъём штанги на бицепс"
    ]
  },
  {
    "id": "Hammer_Curls",
    "name": "Молотковые сгибания",
    "group": "Руки",
    "aliases": [
      "молотки",
      "хаммер"
    ]
  },
  {
    "id": "Triceps_Pushdown",
    "name": "Разгибание рук на блоке",
    "group": "Руки",
    "aliases": [
      "трицепс",
      "пушдаун"
    ]
  },
  {
    "id": "Triceps_Pushdown_-_Rope_Attachment",
    "name": "Разгибание рук с канатом",
    "group": "Руки",
    "aliases": [
      "трицепс канат"
    ]
  },
  {
    "id": "Dips_-_Triceps_Version",
    "name": "Отжимания на брусьях на трицепс",
    "group": "Руки",
    "aliases": [
      "брусья"
    ]
  },
  {
    "id": "Crunches",
    "name": "Скручивания",
    "group": "Корпус",
    "aliases": [
      "пресс"
    ]
  },
  {
    "id": "Cable_Crunch",
    "name": "Скручивания на блоке",
    "group": "Корпус",
    "aliases": [
      "молитва",
      "пресс"
    ]
  },
  {
    "id": "Plank",
    "name": "Планка",
    "group": "Корпус",
    "aliases": [
      "plank"
    ]
  }
];
