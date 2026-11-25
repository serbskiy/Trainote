# Архитектура Trainote

## Структура проекта
```
Trainote/
├── app/                    # Expo Router маршруты
│   ├── _layout.tsx         # Корневой layout с провайдерами
│   └── (tabs)/             # Группа таб-маршрутов
│       ├── _layout.tsx     # Нижняя навигация
│       ├── today.tsx       # Экран "Сегодня"
│       ├── calendar.tsx    # Экран "Календарь"
│       ├── clients.tsx     # Экран "Подопечные"
│       └── analytics.tsx   # Экран "Аналитика"
├── src/
│   ├── components/         # Переиспользуемые UI-компоненты
│   ├── theme/              # Дизайн-система (colors, typography, spacing)
│   ├── hooks/              # Пользовательские хуки (useTheme)
│   ├── utils/              # Утилиты и мок-данные
│   └── types/              # Глобальные типы TypeScript
├── assets/                 # Иконки, сплешскрин, ассеты
└── docs/                   # Документация
```

## Технологический стек
- **React Native + Expo SDK 58** — фреймворк и среда разработки
- **TypeScript** — строгая типизация
- **Expo Router** — файловая навигация
- **SQLite (expo-sqlite)** — локальное хранение (будущие этапы)
- **@expo/vector-icons** — иконки Material Community Icons

## Дизайн-система (`src/theme/`)
- **colors.ts** — светлая/тёмная тема, акцент `#5A8A8A`, фон `#FBF9F5`
- **typography.ts** — шрифты System, масштаб iOS, веса 400-700
- **spacing.ts** — сетка 4px, радиусы, тени, семантические алиасы

## Компоненты (`src/components/`)
- `Card` — карточка с тенями и padding
- `Button` — варианты: primary, secondary, outline, ghost, danger
- `Text` — варианты: h1-h4, body, label, caption, number
- `Input` — с label, error, иконками
- `Badge` — статусы и счетчики
- `Avatar` — круглые аватары с инициалами
- `Notification` — уведомления с типами

## Хуки (`src/hooks/`)
- `useTheme` — доступ к текущей теме (colors, typography, spacing)

## Навигация
Нижняя вкладка с 4 экранами:
1. **Сегодня** (`calendar-today`) — главное расписание
2. **Календарь** (`calendar-month`) — планирование
3. **Подопечные** (`account-group`) — список клиентов
4. **Аналитика** (`chart-line`) — статистика

## Состояние
На первом этапе — мок-данные в `src/utils/mockData.ts`.
В будущем: SQLite + локальный state management (Zustand/Context).

## Интеграционная актуализация
Старые описания выше исторические. Текущие данные: clients, schedule_events + participants, journal_sessions + exercises, subscriptions (блоки ещё без UI), notifications. Главная и календарь читают schedule_events. SQLite web WASM требует COOP/COEP; webConnection сериализует операции и использует withTransactionAsync. Одно окно/вкладка для экспериментального desktop. Не обещать синхронизацию, Mac/Windows установщик, доставку уведомлений на часы или Share Extension без отдельной реализации. Актуальные требования — SPECIFICATION.md.
