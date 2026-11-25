/**
 * Mock Data for Stage 1 Prototype
 */

export interface Client {
  id: string;
  name: string;
  avatar?: string;
  phone: string;
  goal: string;
  notes: string;
  status: 'active' | 'inactive' | 'archived';
  blockInfo?: {
    total: number;
    used: number;
    remaining: number;
    expiryDate: string;
    isDebt?: boolean;
    debtAmount?: number;
  };
  lastWorkout?: string;
  nextWorkout?: string;
}

export interface Workout {
  id: string;
  clientId: string;
  clientName: string;
  type: 'individual' | 'split' | 'online';
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  duration: number; // minutes
  status: 'scheduled' | 'completed' | 'cancelled' | 'transferred';
  exercisesCount?: number;
  location?: string;
  isPaid?: boolean;
}

export interface Notification {
  id: string;
  type: 'expiry' | 'debt' | 'reminder';
  title: string;
  message: string;
  date: string;
  isRead: boolean;
  clientId?: string;
}

export const MOCK_CLIENTS: Client[] = [
  {
    id: '1',
    name: 'Александр Иванов',
    phone: '+7 999 123-45-67',
    goal: 'Набор мышечной массы, работа над силовой выносливостью',
    notes: 'Травма правого плеча в 2022 году. Осторожно с жимом лежа над головой.',
    status: 'active',
    blockInfo: {
      total: 10,
      used: 8,
      remaining: 2,
      expiryDate: '2026-12-05',
    },
    lastWorkout: '2026-11-23',
    nextWorkout: '2026-11-25 15:00',
  },
  {
    id: '2',
    name: 'Елена Смирнова',
    phone: '+7 999 234-56-78',
    goal: 'Снижение жирового компонента, осанка',
    notes: 'Предпочитает функциональный тренинг и петли TRX.',
    status: 'active',
    blockInfo: {
      total: 12,
      used: 12,
      remaining: 0,
      expiryDate: '2026-11-24',
      isDebt: true,
      debtAmount: 2500,
    },
    lastWorkout: '2026-11-24',
    nextWorkout: '2026-11-26 10:00',
  },
  {
    id: '3',
    name: 'Михаил Петров',
    phone: '+7 999 345-67-89',
    goal: 'Подготовка к полумарафону, укрепление корей',
    notes: 'Тренируется 3 раза в неделю, следит за ПАФ.',
    status: 'active',
    blockInfo: {
      total: 8,
      used: 3,
      remaining: 5,
      expiryDate: '2026-12-15',
    },
    lastWorkout: '2026-11-22',
    nextWorkout: '2026-11-25 18:30',
  },
  {
    id: '4',
    name: 'Анна Ковалева',
    phone: '+7 999 456-78-90',
    goal: 'Оздоровительный фитнес, гибкость',
    notes: 'Онлайн-сопровождение. Проверка дневника по воскресеньям.',
    status: 'active',
    blockInfo: {
      total: 1,
      used: 0,
      remaining: 1,
      expiryDate: '2026-12-01',
    },
    lastWorkout: '2026-11-20',
  },
  {
    id: '5',
    name: 'Дмитрий Соколов',
    phone: '+7 999 567-89-01',
    goal: 'Пауэрлифтинг, рост показателей в приседе и тяге',
    notes: 'Занимается в сплите с Александром по пятницам.',
    status: 'active',
    blockInfo: {
      total: 10,
      used: 9,
      remaining: 1,
      expiryDate: '2026-11-28',
    },
    lastWorkout: '2026-11-21',
  },
];

export const MOCK_WORKOUTS: Workout[] = [
  {
    id: 'w1',
    clientId: '1',
    clientName: 'Александр Иванов',
    type: 'individual',
    date: '2026-11-25',
    time: '15:00',
    duration: 60,
    status: 'scheduled',
    exercisesCount: 6,
    location: 'Зал 1',
    isPaid: true,
  },
  {
    id: 'w2',
    clientId: '3',
    clientName: 'Михаил Петров',
    type: 'individual',
    date: '2026-11-25',
    time: '18:30',
    duration: 60,
    status: 'scheduled',
    exercisesCount: 5,
    location: 'Зал 2',
    isPaid: true,
  },
  {
    id: 'w3',
    clientId: '2',
    clientName: 'Елена Смирнова',
    type: 'individual',
    date: '2026-11-26',
    time: '10:00',
    duration: 60,
    status: 'scheduled',
    exercisesCount: 7,
    location: 'Зал 1',
    isPaid: false,
  },
  {
    id: 'w4',
    clientId: '1',
    clientName: 'Александр и Дмитрий',
    type: 'split',
    date: '2026-11-27',
    time: '16:00',
    duration: 75,
    status: 'scheduled',
    exercisesCount: 6,
    location: 'Силовая зона',
    isPaid: true,
  },
];

export const MOCK_NOTIFICATIONS: Notification[] = [
  {
    id: 'n1',
    type: 'expiry',
    title: 'Заканчивается блок',
    message: 'У Александра Иванова осталось 2 тренировки в блоке.',
    date: '2026-11-25',
    isRead: false,
    clientId: '1',
  },
  {
    id: 'n2',
    type: 'debt',
    title: 'Задолженность по оплате',
    message: 'Елена Смирнова проведена тренировка без остатка в блоке (2 500 ₽).',
    date: '2026-11-24',
    isRead: false,
    clientId: '2',
  },
  {
    id: 'n3',
    type: 'expiry',
    title: 'Срок блока истекает',
    message: 'Блок Дмитрия Соколова истекает 28 ноября.',
    date: '2026-11-24',
    isRead: true,
    clientId: '5',
  },
];