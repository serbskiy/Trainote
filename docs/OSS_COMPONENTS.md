# Готовые решения для Trainote
Проверено 25.11.2026. Применять модульно, сохранять лицензии и проверять совместимость на Expo SDK 58, iOS и web; не копировать чужой продукт целиком.
## Подключены в интеграционной ветке (CI ещё требуется)
- Wix React Native Calendars 1.1314.0, MIT: https://github.com/wix/react-native-calendars — CalendarMonth и DailyTimeline, локаль ru, тема Trainote, события SQLite и переход в редактор. Пересечения рассчитывает библиотека. Для узкой панели desktop предусмотрена горизонтальная прокрутка; необходимо проверить реальную ширину и жесты.
- Papa Parse 5.7.1, MIT: https://github.com/mholt/PapaParse — разбор CSV/TSV, кавычек, переносов; существующие проверки структуры, дубликатов, предварительный просмотр и бизнес-правила оставлены.
- React Native Web / Expo Metro Runtime: версии из npm Expo-совместимого манифеста, созданного в предыдущем CI.
## Выбраны для следующей интеграции, не установлены
- Ischys (MIT): https://github.com/ischys-app/Ischys — донор механики записи подходов, упражнений, шаблонов и истории; текущий продукт для одного спортсмена, адаптировать к нескольким клиентам. Проверить лицензии конкретных файлов, не переносить нативные модули и схемы напрямую.
- Free Exercise DB (Unlicense): https://github.com/yuhonas/free-exercise-db — локальный каталог, русские названия/синонимы, проверка источников и прав на изображения отдельно.
- React Native Chart Kit (MIT): https://github.com/chart-kit/react-native-chart-kit — графики реальных числовых рядов, проверить совместимость react-native-svg и web.
- SheetJS CE (Apache-2.0): https://git.sheetjs.com/SheetJS/sheetjs — XLSX; актуальный официальный дистрибутив, не старый npm xlsx.
- Expo Notifications: https://docs.expo.dev/versions/v58.0.0/sdk/notifications/ — планирование локальных уведомлений на iOS/Android; web требует отдельного механизма. Проверить устройство и часы.
- Expo Sharing: https://docs.expo.dev/versions/v58.0.0/sdk/sharing/ — приём внешних данных; проверить нативную конфигурацию и dev build.
- ical.js: https://github.com/kewisch/ical.js — ICS и повторы, нужна проверка версий/лицензии перед подключением.
Никакие реальные записи клиентов не отправляются сторонним сервисам для разбора.


## Free Exercise DB — first integration
36 source exercise IDs verified against pinned revision f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5; original names localized and Russian aliases/groups authored for Trainote. License retained in docs/licenses/free-exercise-db.txt. Offline picker, search and free entry; no image or instruction reuse. Full catalogue, detailed metadata and media remain future work.
