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

## Универсальное расписание — этап A (ожидает CI и iPhone)
Новая модель schedule_events + schedule_participants; одноразовая добавочная миграция workouts без удаления старых таблиц. Главная и календарь читают новую модель. Создание, редактирование, ручные статусы, день/неделя, переходы по неделям, предупреждение о пересечении. События через полночь пока нужно разделить. Старый API workouts оставлен для совместимости, не использовать для новых событий. Тесты Node 24: правила и SQLite-миграция. Wix react-native-calendars (MIT) — кандидат для отдельного PR с npm-generated lockfile, проверкой Expo 58, месяцем и временной сеткой; здесь не устанавливаем. Автозавершение, блоки, уведомления, повторы и резервное копирование ещё не реализованы.


## Импорт — первый этап (ожидает CI и устройство)
Настройки → Импорт данных: вставка CSV/TSV, список клиентов, обычные события, недельная сетка с заголовком ДЕНЬ / ВРЕМЯ (по структуре реального ежедневника). Предварительный просмотр, исправление строк, исключение, проверка дублей, атомарная запись SQLite с повторной проверкой. Нет личных данных в тестах. Время и длительность из ячейки имеют приоритет; для SMART 30, вводной 60, прочие неизвестные длительности уточняются. Имена участников сопоставляются только с однозначной активной карточкой; сначала импортировать клиентов. Импорт не удаляет и не изменяет существующие записи. Нет выбора файла, прямого XLSX/ICS, универсальной подгонки столбцов, экспорта и резервной копии. Новые категории: своя тренировка, учёба, дежурство, режим. Проверить на iPhone и не объединять до зелёного CI.


## Управление архивом и удалением (ожидает CI и iPhone)
Календарь этапа A прошёл ручную приёмку по отчёту пользователя. Добавлены вкладки активных и архивных клиентов, восстановление и окончательное удаление с подтверждением. Удаление убирает карточку, старые workouts, блоки и персональные/сплит-события без оставшихся участников. Сплит с одним оставшимся участником преобразуется в персональный, остальные события сохраняются. Названия и свободные заметки не очищаются автоматически. Добавлен SQLite-тест удаления. Проверить пустой архив, восстановление, удаление тестового клиента и сохранение участников сплита на iPhone.


## Текстовый импорт тренировок и изоляция черновиков (ожидает CI и устройство)
Исправлен общий source у трёх режимов импорта: каждый имеет независимый черновик, переключение сбрасывает только предварительный просмотр. Импорт заметки доступен из настроек и дневника в Прогрессе. Датированные блоки одного клиента, явная привязка к карточке, сохранение исходных строк, числовая интерпретация трёх чисел только по подтверждению пользователя, два числа остаются текстом. Отдельные таблицы journal_sessions/journal_exercises, транзакция и проверка повторного импорта по исходному содержимому, история доступна в дневнике. Удаление клиента удаляет его историю. Синтетические тесты. Не реализованы произвольные форматы всех заметок, правка отдельных строк в истории, аналитика, системное меню «Поделиться» (потребует собственного iOS build), файловый импорт и веб-версия. Не добавлены реальные данные в репозиторий.


## Вход в импорт: два источника
По уточнению пользователя заменён верхний экран на «Из текста» / «Из таблицы». Табличный экран умеет загрузить CSV выбранного листа по допустимой HTTPS-ссылке Google Sheets без токенов/учётных данных, автоматически классифицировать знакомые форматы, затем показать прежний preview. Закрытые таблицы требуют отдельной Google OAuth-интеграции; не предлагать открывать доступ к клиентским данным. Ручное копирование ячеек сохранено. Текстовый маршрут пока распознаёт датированные тренировки одного клиента, не произвольные смешанные заметки. Share Extension — третий системный вход, не ещё одна вкладка; требуется native build, App Group и проверка передачи копии текста/файла. Прямой импорт по ссылке и обе ветки интерфейса требуют CI и теста устройства.


## Контекстная помощь, обучение и предпочтения уведомлений (ожидает CI и устройство)
PR 8 объединён после CI. Добавлены вопросительные знаки на текущих экранах, короткие FAQ, отдельная страница Помощь и интерактивный тур по пяти реальным областям интерфейса через measureInWindow. Пропуск/завершение сохраняются в AsyncStorage, повтор из настроек. Проверить точность подсветки на iPhone, малых экранах, смене ориентации и после навигации. Уведомления: экран предпочтений категорий, общего переключателя, баннеров в приложении, звука, значка; значения сохраняются локально и валидируются при загрузке. Системные настройки открываются через Linking.openSettings (в Expo Go — настройки оболочки). Отправка и планирование локальных уведомлений, push, подтверждение доставки на часы и синхронизация ещё не реализованы: интерфейс явно об этом сообщает. Для закрытых таблиц FAQ рекомендует вставку ячеек, а не изменение приватности; OAuth и Share Extension не реализованы. Новых зависимостей нет.


## Интеграционный пакет: desktop-first (ожидает CI)
Аудит истории и PR 7/9. В PR 9 перенесены web middleware/WASM, очередь БД, браузерные диалоги на актуальных маршрутах, desktop-навигация, корневой redirect, исправление ref тура, команды desktop и CI браузерный runtime smoke (создание клиента и reload), артефакт npm-манифестов, месяц и конечные повторы до 12, удаление события, исправление FAQ и устаревшего ТЗ. Нативная доставка уведомлений, учёт блоков и автоматическое завершение/списание, полный дневник и аналитика, резервное копирование, закрытый импорт и системная Share Extension остаются незавершёнными. Не просить ручной тест до прохождения обоих CI jobs и завершения согласованного пакета. Web зависимости генерируются npm; не считать релизным lockfile до отдельной фиксации.


## Готовые OSS-компоненты в том же интеграционном PR
Подключены Wix Calendar/Timeline и Papa Parse, русская локаль/цвета, редактирование события из сетки. Версии закреплены в package.json, web-зависимости соответствуют манифесту ранее выполненного Expo install. Временный npm lock generation в CI, до объединения требуется зафиксировать сгенерированный lockfile и проверить типы, web/ios сборку и браузерный runtime. Аудит кандидатов Ischys, Free Exercise DB, SheetJS, Chart Kit, Expo Notifications/Sharing в OSS_COMPONENTS.md; остальные ещё не установлены. Не считать полностью реализованными блоки, автоматизацию, уведомления, полный дневник, аналитику и резервные копии.


## Desktop runtime и lockfile
CI 45614555721: verify success; web export success; runtime failure crossOriginIsolated=false. Вместо предположения о middleware Metro используется локальный сервер статического Expo export с COOP/COEP, одинаковый для CI и npm run desktop. Зафиксирован lockfile из полной дельты npm CI, временная генерация в workflow удалена. Повторный CI требуется; запуск браузера ещё не подтверждён. Никаких ручных тестов до завершения общего пакета.


## Дневник и числовая история в том же PR
Ручное создание тренировки, добавление/удаление строк упражнений, редактирование и удаление тренировки с подтверждением; существующие импортированные исходные записи сохраняются, числовые поля валидируются. Прогресс показывает реальные счётчики и максимальную записанную нагрузку по упражнению и дню, только подтверждённые записи. Не интерпретировать нагрузку автоматически как кг или рекорд (противовес, разные единицы). Ischys/каталог упражнений/полноценная библиотека графиков пока не внедрены, шаблоны/разные подходы/единицы отдельно. Тесты journalEntry добавлены. Ожидает общего CI.


## Блоки и автоматизация — интеграционный PR
Добавлены не финансовые training_blocks, block_debits (уникальная пара event/client), schedule_block_rules; прежние subscriptions сохранены без переноса. Создание блока, исходный расход, срок, остаток, закрытие; UI из Подопечных. По умолчанию персональные/сплиты учитываются, группы/онлайн включаются отдельно, вводные/SMART/личные задачи не списываются. Один на участника; отмена, неявка, перенос и удаление возвращают списание; нет заднего списания событий начавшихся до создания блока. Для нескольких блоков выбирается ближайший срок окончания. Завершение и сверка при загрузке расписания, каждую минуту пока открыт календарь/главная/блоки, при изменениях и импорте. Не гарантирует выполнение при закрытом приложении. Старые финансовые поля не используются. Тесты SQLite. Требуются CI и общая приёмка. Закрытый блок не принимает новые списания, удаление/редактирование блока пока отсутствуют.


## Резервные копии (PR 9)
CI предыдущего коммита e93d702 прошёл verify и web-preview. Добавлен версионированный локальный JSON (включая журнал списаний и legacy-таблицы), проверка типов/связей, preview счётчиков, атомарная замена БД с foreign_key_check и тестом rollback, refresh ClientsProvider. Web — скачивание и выбор файла; native — системная отправка текста и вставка вручную (файловый picker не подключён). Явное подтверждение замены, инструкция сохранить текущую копию отдельно. Не объединяет данные, не синхронизирует, копия не шифруется, пользовательские предпочтения/разрешения не включены. Без новых зависимостей. Ожидает CI.


## Каталог упражнений (PR 9)
Локализованная подборка 36 упражнений на основе проверенных идентификаторов Free Exercise DB, закреплённая ревизия, Unlicense сохранена. Поиск по русским названиям, синонимам и группам, выбор в ручном дневнике. Свои названия по-прежнему доступны. Не включены 800+ записей, инструкции и изображения; не интегрирован полный Ischys. Тесты поиска, без новых зависимостей. Ожидает CI.


## Ручная приёмка PR 9 (ожидает CI и устройство)
SafeAreaProvider внутри полноэкранного Modal редактора календаря; новая карточка при импорте заметки с подтверждением и транзакцией; три числа распознаются по умолчанию, неоднозначные два числа сохраняются текстом. Закрепление в SQLite с обратной совместимостью резервных копий, свайпы с подтверждением удаления, брендовая шапка, каталог через дневник. Тип routine скрыт для новых событий, старые данные сохранены. Различены отказ HTTP/страница входа, сеть и неизвестная структура Google Sheets. OAuth и CORS остаются ограничениями. Мобильная копия — файл через iOS Share URL и Android SAF, выбор файла; старый текстовый путь сохранён. expo-file-system уже был в lockfile, добавлен как прямая зависимость без изменения версии. Проверить на физическом iPhone, прежде всего реальный выбор и сохранение файла, safe area, свайпы и импорт. Реальных клиентских данных в тестах нет.


## Настольная приёмка
Исправлены строковые условные JSX-ветки в Прогрессе, браузерный smoke проверяет консоль на text-node ошибки, переход в Прогресс, выбор клиента и дневник. Добавлена отдельная настольная сетка недели/месяца с событиями внутри дня, добавлением и переходом к дню; день листается по одному дню. Быстрый переход к дате 1900–2199; ограничение только для быстрого ввода. Боковая панель в цветах темы, ограничение ширины главной, клиентов, прогресса и редактора. Настольный интерфейс всё ещё требует ручной приёмки всех функций. Синхронизация — отдельный архитектурный этап: существующие локальные базы, авторизация тренера, изоляция данных по аккаунту, защищённый API, очередь изменений с версиями/конфликтами/удалениями, миграция существующих данных только с подтверждением. Не добавлять фиктивный вход или загружать реальные данные до выбора хостинга и модели безопасности. Автоматическая синхронизация и сервер не реализованы.

## Device feedback — client-first journal and forms (PR 12)
Client format online/offline is editable, new manual and note-import clients require a selection, old clients and generic CSV imports remain unspecified. Additive SQLite and server migrations; backup v1 accepts old rows and validates format. Journal and progress list/search/filter by client; direct link from client row; scoped edit/import, mismatched note name rejected, no mixed history. Exercise suggestions as you type, original Bulgarian variants. Shared FormScroll applied to all text-entry screens, keyboard avoidance added where absent, field/section error anchors in client, journal, event and block editors. Actual iOS keyboard tests and authenticated browser runtime still pending. Browser smoke updated. Sync not enabled; different devices remain independent; PC report not yet reproduced.


## Unified device/workflow update (pending CI and acceptance)
PR 15 reproduced the reported PC failure in the synthetic authenticated Linux browser run: [Trainote SQLite] stage sqlite open, isolated true, sqlite3_open_v2; unconfigured browser mode opens the short legacy file. Expo SQLite 58.0.18 VFS.js specifies mxPathname=64; account file names plus directory and SQLite journal reserve exceed the safe length. A version-guarded postinstall patch raises only AccessHandlePoolVFS.mxPathname to 256 (metadata path field 512) without renaming/deleting existing files. This is a hypothesis with a targeted fix, not a confirmed successful recovery until authenticated CI passes. Review on dependency upgrade; no app data modification by the patch. Pool capacity and browser storage contention are distinct risks. Browser lease prevents competing tabs. Windows and Linux authenticated synthetic tests, no live Supabase credentials. Includes previous keyboard, swipe and import modal fixes. New repeat-workout action copies a same-client session into a new draft dated today; numeric raw lines are regenerated, ambiguous text retained; original record unchanged. Progress switches between best load, sum of load×reps, and reps by exercise/day; do not mix equipment or units. New automated tests and import diagnostics. Server sync PR 14 not deployed; durable client upload and true multi-device sync not implemented. No release until full CI and device acceptance; no reset/clear of browser storage.


## 01.12.2026 — December pilot release audit
PR #17 is the combined mobile candidate, not master. At inspection the last three workflow runs (quality, dependency compatibility, SQL isolation) at 427119f had no executed steps; log downloads returned 404. Cause not verified. Do not treat as test-code failures or green checks. Found two existing auth test files excluded from the hard-coded verify command. Discover all tests recursively, fail if none, and invoke Node directly; add regressions for pre-aborted and mid-flight cancelled auth requests. Mobile dependency workflow now also watches dependency/config changes. No dependencies added, no production data, no master merge. CI pending. For a one-trainer local iPhone pilot: require green CI and actual signed standalone install, cold launch/offline, daily journal, calendar and block debits/reversals, encrypted backup/export and restore with synthetic records; agree on backup/retention before real records. Existing unsigned QA artifact is synthetic-only, not a production or pilot release. Full sync, live account/deletion, public store distribution remain separate gates. Do not enter real client data into QA.


## 01.12.2026 — CI correction and phone update continuity
79b1f75: SQL isolation, mobile dependency compatibility and Windows authenticated smoke passed. Full verify 5/6; Expo Doctor rejected obsolete expo.splash (SDK 58). Browser smoke expected an automatically shared template, contrary to Dasha's explicit personal-template requirement. Remove rejected legacy field without adding dependencies; preserve branded icon, startup UI and splash asset, native OS launch branding deferred until supported splash plugin is installed and tested. Update browser scenario to assert personal-template isolation, explicitly copy via dedicated screen and verify copied structure excludes private weights/comments. Do not weaken privacy to satisfy old test. Existing 6578b80 and current QA scripts both use com.trainote.qa and trainote-local-acceptance.db; actual installed signing identity must match, export and verify backup before in-place update. QA remains synthetic-only until physical acceptance and deliberate pilot decision. No master changes. CI pending.


## 01.12.2026 — critical build dependency security update
2c8776b: 191/191 tests, Expo Doctor 20/20, full verify 6/6, browser smoke and both auth platforms, mobile compatibility and SQL isolation succeeded. Final npm audit identified new critical Windows cross-spawn advisory GHSA-ghv9-86vm-4v8m (7.0.6). Disposable read-only CI branch ran npm update cross-spawn --package-lock-only --ignore-scripts; npm resolved 7.1.2 with exactly one changed lock entry. The diagnostic guard expected 7.1.0 and intentionally stopped before audit, so patch not yet verified. Apply npm-generated entry only, no Expo downgrade, no audit suppression. Moderate minimatch advisory GHSA-g3hv-75wg-m249 remains; a forced upgrade would break Expo compatibility, assess separately before public release. Prior native QA 79b1f75 succeeded; new build and physical acceptance still required. Test owner phone first, trainer's separate iPhone 14 Pro/Pro Max gets clean workspace only after pilot approval. No real data in QA, no merge.


## Physical feedback — 02.12.2026 (9a3e445)
On owner's iPhone after latest IPA: block save/list displays SQLite error code 5 database is locked, sometimes alongside an existing block. No client names or screenshots committed. Native normal connection was unqueued while many schedule/block/analytics calls start exclusive transactions, including write-on-read reconciliation. Likely contention; exact interleaving not captured. Apply shared FIFO to native and web app connections, hold across full transaction and pass raw transaction handle; preserve native exclusive semantics, do not retry mutations, reset database or change schema. Block screen separates save result from list refresh error, prevents immediate repeat submission, marks stale list, offers retry and does not present unknown data as empty. Add queue regressions. CI and repeat on physical phone pending. QA only; no real records until verified.


## 02.12.2026 — client progress redesign
Replace raw exercise count and alphabetic chip list with 7-day achievements, comparison with previous 7 days, all-history record baseline, ranked exercise tracks and native line chart by fixed reps or fixed load. Exclude first observation, future records, ambiguous entries, unspecified units and machine divisions from achievements; do not aggregate weights across exercises or claim muscle growth. Records are unique exercise/unit tracks, not sets. User can choose exercise and comparison reference. Trainer operational analytics unchanged. No schema or package changes; weekly push notifications, persisted trainer-selected priority exercises, muscle-group summaries and physical chart acceptance remain open. Tests pending. No new IPA before verification.


## 02.12.2026 — trainer feedback: swipeable progress cards
Supersede exercise picker and achievement dashboard with horizontal paginated charts, explicit previous/next controls, same-reference best results in equal adjacent windows, signed percentage and neutral/positive/negative states. No gamification or claim of muscle growth. Decline prompt offers possible context, not diagnosis. First observations, incomparable records, unspecified units and machine divisions do not create trends. All-history view uses labelled 30-day comparison; training count remains secondary. No packages/schema changes. Native swipe/layout and real device verification pending. Weekly notifications and muscle-group aggregation not implemented. Existing separate operational analytics untouched.


## 02.12.2026 — calendar-first import
Trainer reported missing general schedule entry and incomplete Google workbook import. Add direct calendar route, calendar scope rejects roster-only sheet, whole workbook download and explicit per-sheet review; retain sheets after individual commit. Limit streaming response bytes before parsing with expo/fetch, keep existing workbook limits, private docs use local XLSX, no OAuth or public sharing requirement. Recognize exact active client names and explicit pairs for unknown category, preserve ambiguous rows for review; default inferred personal/split 60, intro 55. Support preamble above standard header. Actual trainer workbook not available; multi-week grid, custom layouts and merged cells require sample-based verification. No live data or cloud changes. CI pending.

Calendar import follow-up: combined preview of all dated-event sheets, source sheet + row IDs, explicit skipped sheet reasons and max 5000 events per combined review. Weekly grids require a separate explicit Monday per sheet. Default recognized personal training 60 minutes. Tests pending.


## 02.12.2026 — opt-in seven-day pilot diagnostics
iOS local acceptance only, disabled by default, trainer explicitly consents in Settings. Fixed allowlisted screen paths (no parameters), foreground/background and selected operation outcomes for calendar, journal, blocks and import. No client names/IDs, text, file contents, input, screenshots, IP/device IDs, or automatic transmission. Separate AsyncStorage key, serialized writes, maximum 2000 events, seven days collection, retained locally until explicit export/deletion, manual JSON export before signing expires. No claim of exhaustive taps, crash stacks, background capture, or guaranteed final events on forced termination. Actual workspaces and commercial analytics unaffected; no real client data in QA. Tests and physical export/consent verification pending.


## 04.12.2026 — prepare presentation boundaries, no cosmetic changes
Owner authorized code preparation but requires explicit approval before any cosmetic changes. Keep Home and Progress JSX, labels, styles, layout and navigation byte-for-byte unchanged. Extract pure workday model (totals, category breakdown, next scheduled event) and progress model (existing records/trends/period, direction counts). Add isolated candidate regularity model using explicit activity evidence and planned dates; rest days neutral, no automatic calendar completion as attendance evidence, today pending. Not wired to UI; product definition, evidence source and visual mockup require approval. Fix known lint failures in pilot diagnostics (clock state updated outside render and path ref updated in effect). No dependencies, DB schema, backup format, signature, published build or installed data changed. Added pure model tests. CI pending. Further visual work requires owner approval.


## 04.12.2026 — achievement computation foundation (no UI)
Add deterministic, versioned candidate achievement rules, ordinary versus global. Compare earlier training dates only, preserve first unlock date and significant dated records, recalculate from journal after edits/deletes. Fixed catalog IDs for absolute kg milestones, convert lb, never infer machine/unspecified units. Ordinary candidate thresholds +5% comparable weight, +2 reps same load, -10% assistance; global candidate +25% against first day's best at same reps, bench 100 kg and deadlift 200 kg. These are product proposals, not average population norms; catalog and thresholds require owner approval. Rarity uses unique active clients with eligible evidence, reports earned/eligible/total and null for no observations; no cross-trainer aggregation. Separate read-only data adapter; no new DB tables, no visual change, no server or new dependencies. Full-history reads intended for small pilot; page/aggregate before large cohorts. No physical acceptance yet. CI pending.
