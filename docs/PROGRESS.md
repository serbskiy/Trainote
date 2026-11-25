# Прогресс разработки Trainote

## Этап 1: Базовый прототип ✅ ЗАВЕРШЁН
**Статус:** Завершён

### Выполнено
- [x] Проверка окружения (Node.js, npm, Git, Expo CLI)
- [x] Создание папки проекта Trainote
- [x] Инициализация Expo-проекта с TypeScript (blank-typescript template)
- [x] Установка зависимостей: expo-router, react-native-safe-area-context, react-native-screens, @expo/vector-icons
- [x] Настройка app.json (scheme, icons, splash, plugins)
- [x] Структура проекта: app/(tabs)/, src/components/, src/theme/, src/hooks/, src/utils/
- [x] Дизайн-система: colors (light/dark), typography (System, iOS scale), spacing (4px grid)
- [x] UI-компоненты: Card, Button, Text, Input, Badge, Avatar, Notification
- [x] Хук useTheme с ThemeProvider и поддержкой light/dark
- [x] Мок-данные: 5 клиентов, 4 тренировки, 3 уведомления
- [x] 4 основных экрана с демонстрационными данными:
  - Today — расписание на сегодня с карточками тренировок
  - Calendar — заглушка
  - Clients — список подопечных с аватарами
  - Analytics — заглушка
- [x] Нижняя навигация (Tabs) с иконками MaterialCommunityIcons
- [x] Иконки: icon.png, splash.png, adaptive-icon.png, favicon.png
- [x] Документация: CLAUDE.md, SPECIFICATION.md, ARCHITECTURE.md, PROGRESS.md, CHANGELOG.md, BUGS.md

### Ограничения этапа 1
- Нет SQLite / постоянного хранения данных
- Нет серверной части
- Нет сложной бизнес-логики (оплаты, списания, аналитика)
- Даты в мок-данных статические (жестко заданы строки)
- Навигация внутри экранов не реализована
- Тёмная тема работает, но нет переключателя в UI
- Нет реальных уведомлений (только мок)

---

## Этап 2: SQLite, CRUD, Настройки, Темы ✅ ЗАВЕРШЁН (после iPhone тестирования)
**Статус:** Завершён

### Выполнено
- [x] Интеграция SQLite (expo-sqlite) для локального хранения
- [x] Слой БД (`src/db/`): schema.ts, database.ts с таблицами clients, workouts, subscriptions, notifications
- [x] CRUD операции для клиентов:
  - `useClients()` хук с `addClient`, `editClient`, `archiveClient`, `deleteClient`, `getClients`
  - Автоматический сидинг демо-данных при первом запуске
- [x] Модалка добавления/редактирования клиента:
  - Поля: Имя*, Телефон*, Email, Цель, Заметки, Цвет аватара (10 вариантов)
  - Валидация обязательных полей
  - KeyboardAvoidingView для iOS/Android
- [x] Интерактивность на экране "Подопечные":
  - Кнопка "+ Добавить" → открывает модалку создания
  - Тап на карточку → открывает модалку редактирования
  - Кнопка "Архив" → архивирует клиента (soft delete)
- [x] Экран настроек (новая вкладка в таб-баре):
  - Переключатель темы: Светлая / Тёмная / Системная
  - Информация о версии и платформе
- [x] Переключение темы с персистентностью:
  - `useTheme` теперь поддерживает 3 режима: `'light' | 'dark' | 'system'`
  - Выбор сохраняется в `@react-native-async-storage/async-storage`
  - При системном режиме слушается `useColorScheme`
  - Тема применяется ко всем экранам сразу
- [x] Исправлен Safe Area на ВСЕХ экранах:
  - Используется `SafeAreaView` из `react-native-safe-area-context` с `edges={['top', 'bottom']}`
  - Убраны ручные `insets.top/insets.bottom` и `useSafeAreaInsets`
  - Заголовки имеют обычный `paddingTop: spacing.md` (16px)
  - Контент не перекрывается строкой состояния / Dynamic Island / Home Indicator
- [x] Аудит интерактивных элементов — убраны все TODO заглушки
- [x] TypeScript: `npx tsc --noEmit` — **0 ошибок**
- [x] ESLint: `npx eslint` — **0 ошибок**, только warnings в заглушках

---

## Этап 3+ (Планируется)
- [ ] Полноценный тренировочный дневник (экран "Сегодня" на SQLite workouts)
- [ ] Календарь с выбором даты и списком тренировок
- [ ] Детальные экраны клиента и тренировки
- [ ] Аналитика с графиками
- [ ] Настройки расширенные (экспорт/импорт, бэкап БД)
- [ ] Списание абонементов (subscriptions)
- [ ] Реальные уведомления (expo-notifications)
- [ ] Сплит-тренировки
- [ ] Онлайн-сопровождение