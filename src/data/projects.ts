/**
 * Every fact on this page comes from a repository that exists.
 *
 * Rules for this file:
 *  - diffs are copied from real commits, not written to look plausible;
 *  - numbers are measured (test counts, byte sizes, limits) and the command
 *    that produced them is named in a comment;
 *  - anything not verified is marked `unverified` and rendered as an open gap
 *    rather than a claim.
 */

export type GateState = 'pass' | 'fail' | 'warn';

export interface Finding {
  readonly rule: string;
  readonly state: GateState;
  /** What the checker prints. Numbers here are measured, never estimated. */
  readonly message: string;
  /** Why this line exists, in the engineer's own words. */
  readonly why: string;
}

export interface GateRun {
  readonly name: string;
  /** The command as it is actually invoked in CI. */
  readonly command: string;
  readonly findings: readonly Finding[];
}

export interface DiffLine {
  readonly kind: 'add' | 'del' | 'ctx' | 'meta';
  readonly text: string;
}

export interface PromptLine {
  readonly role: 'engineer' | 'agent';
  readonly text: string;
}

export interface Project {
  readonly id: string;
  readonly tab: string;
  readonly name: string;
  readonly kind: string;
  readonly stack: readonly string[];
  /** One sentence: what this product does, for whom. */
  readonly what: string;
  /** The headline measured fact. */
  readonly fact: string;
  readonly files: readonly string[];
  readonly diff: {
    readonly file: string;
    readonly hunk: string;
    readonly add: number;
    readonly del: number;
    readonly lines: readonly DiffLine[];
  };
  readonly prompt: readonly PromptLine[];
  readonly gates: readonly GateRun[];
  readonly links: readonly { readonly label: string; readonly href: string }[];
}

/* ---------------------------------------------------------------------------
 * The four projects. Order is deliberate: the one closest to the vacancy first.
 * ------------------------------------------------------------------------- */

export const PROJECTS: readonly Project[] = [
  {
    id: 'playble',
    tab: 'playble-ads',
    name: 'playble-ads',
    kind: 'SDK · монорепо · 3 артефакта',
    stack: ['TypeScript', 'Vite', 'Vitest', 'PixiJS', 'GitHub Actions'],
    what: 'Набор инструментов для игровой рекламы, которая открывается внутри другого приложения. Работает в любом игровом движке, поддерживает несколько рекламных сетей, а каждый собранный файл проверяется против требований площадки до отправки.',
    fact: '194 теста в 10 файлах · 7 415 строк TypeScript · сборка проверяется при каждом изменении кода',
    files: [
      'packages/core/',
      'packages/adapters/',
      'packages/engine/',
      'apps/playable/',
      'apps/simulator/',
      'tools/spec-check/',
      'docs/adr/',
      'README.md',
    ],
    diff: {
      file: 'packages/adapters/src/networks.ts',
      hunk: '@@ -209,7 +221,7 @@ export function liftoffAdapter(): Adapter {',
      add: 1,
      del: 1,
      lines: [
        { kind: 'ctx', text: ' * A Liftoff unit is therefore only used when it is pinned with' },
        { kind: 'ctx', text: ' * `config.network`, which is what a QA deep link or the simulator does.' },
        { kind: 'ctx', text: ' */' },
        { kind: 'ctx', text: 'export function liftoffAdapter(): Adapter {' },
        { kind: 'ctx', text: '  const profile: NetworkProfile = {' },
        { kind: 'ctx', text: "    id: 'liftoff'," },
        { kind: 'ctx', text: "    name: 'Liftoff'," },
        { kind: 'ctx', text: '    requiresMraid: false,' },
        { kind: 'ctx', text: '    bottomUiInset: 80,' },
        { kind: 'ctx', text: '    // ...' },
        { kind: 'ctx', text: '  };' },
        { kind: 'ctx', text: '' },
        { kind: 'ctx', text: '  return {' },
        { kind: 'ctx', text: '    profile,' },
        { kind: 'del', text: '    detect: () => true, // no SDK to detect; reachable only via config' },
        { kind: 'add', text: '    detect: () => false,' },
        { kind: 'ctx', text: '    install() {' },
      ],
    },
    prompt: [
      {
        role: 'engineer',
        text: 'Проверь порядок детекта сетей: что будет, если SDK сети не загрузился или страница обычная? Хочу увидеть, куда уйдёт юнит в каждом случае.',
      },
      {
        role: 'agent',
        text: 'Нашёл: Liftoff возвращает detect() === true безусловно, то есть подхватывает любую страницу — включая юнит чужой сети.',
      },
      {
        role: 'engineer',
        text: 'Это опаснее пропуска. Ошибиться в сторону «не узнал» — уйти по фоллбеку в магазин. Ошибиться в сторону «узнал» — постить в родителя, который не слушает. Сделай так, чтобы второе стало невозможно.',
      },
      {
        role: 'agent',
        text: 'detect() теперь false, адаптер включается только явным config.network — так делают QA-диплинк и симулятор. Добавлены тесты на порядок детекта и правило «по умолчанию не детектится».',
      },
    ],
    gates: [
      {
        name: 'Юнит-тесты',
        command: 'npm test',
        findings: [
          {
            rule: 'vitest/suite',
            state: 'pass',
            message: '10 файлов · 194 теста · зелёные',
            why: 'Посчитано по исходникам: `grep -rhoE "\\b(it|test)(\\.each)?\\s*\\(" --include=*.test.ts`. Число в README совпадает с кодом.',
          },
          {
            rule: 'solvability/seeds',
            state: 'pass',
            message: 'Инвариант «после долива всегда есть ход» проверен на 60 сидах',
            why: 'Один сид этот баг не ловил: тупик появлялся не на всех раскладах. Тест гоняет 60 уровней по 30 ходов — воспроизводимость через mulberry32.',
          },
        ],
      },
      {
        name: 'Проверка собранного юнита',
        command: 'playble-spec-check dist/index.html',
        findings: [
          {
            rule: 'size/exceeds-liftoff',
            state: 'warn',
            message: '684,8 КБ при рекомендации Liftoff 700 КБ — запас 15,2 КБ (2,2%)',
            why: 'Замер на собранном файле (701 244 байта). Чекер предупреждает при запасе меньше 10%: следующий ассет выбьет юнит из Liftoff, хотя опубликованный лимит сети — 5 МБ.',
          },
          {
            rule: 'network/external-request',
            state: 'fail',
            message: 'Найден внешний URL: https://play.google.com/store/apps',
            why: 'Это фоллбек clickTag: если контейнер не передал ссылку, юнит уйдёт в магазин по умолчанию. Проверка обязана это ловить — playable не делает сетевых запросов.',
          },
          {
            rule: 'meta/mraid-present',
            state: 'fail',
            message: 'В бандле вызов MRAID — для сборки под Meta это отказ',
            why: 'Поэтому артефактов три: meta.html собирается без MRAID, mraid.html — для AppLovin, Unity, IronSource и Vungle. Пометка появляется только когда артефакт собран под Meta, иначе краснели бы все сборки подряд.',
          },
        ],
      },
    ],
    links: [
      { label: 'keRarty/playble-ads', href: 'https://github.com/Kerarty/playble-ads' },
      { label: 'Демо в браузере', href: 'https://kerarty.github.io/splash-kitty-playable-ad/' },
    ],
  },

  {
    id: 'harness',
    tab: 'харнесс',
    name: 'procura / harness',
    kind: 'Разбор чужого проекта · процесс для ИИ',
    stack: ['Python', 'Claude Code', 'OpenCode', 'хуки', 'субагенты'],
    what: 'Разбор чужого проекта: как в нём организована работа ИИ-ассистентов. Задача была найти места, где контроль только выглядит контролем, и предложить починку.',
    fact: '22 правила · 5 главных проблем со ссылками на строки · замер: ревьюер на младшей модели пропустил 7 из 9 дефектов',
    files: [
      'harness/RULES.md',
      'harness/CONSTITUTION.md',
      'tools/checks',
      '.claude/settings.json',
      'CLAUDE.md',
      'CLAUDE.new.md',
      'REVIEW.md',
      'PROMPTS.md',
    ],
    diff: {
      file: 'tools/checks',
      hunk: '@@ -13,8 +13,14 @@ def main() -> int:',
      add: 8,
      del: 2,
      lines: [
        { kind: 'ctx', text: 'def main() -> int:' },
        { kind: 'ctx', text: '    failed: list[str] = []' },
        { kind: 'ctx', text: '    for step in STEPS:' },
        { kind: 'ctx', text: '        result = subprocess.run(step)' },
        { kind: 'del', text: '        if result.returncode != 0:' },
        { kind: 'del', text: '            print("шаг упал:", " ".join(step))' },
        { kind: 'add', text: '        if result.returncode != 0:' },
        { kind: 'add', text: '            failed.append(" ".join(step))' },
        { kind: 'add', text: '' },
        { kind: 'add', text: '    # Возвращаем 1, иначе гейт всегда зелёный и merge' },
        { kind: 'add', text: '    # разрешён по сигналу, который ничего не проверял.' },
        { kind: 'add', text: '    if failed:' },
        { kind: 'add', text: '        print("упало:", ", ".join(failed))' },
        { kind: 'add', text: '        return 1' },
        { kind: 'ctx', text: '    print("checks: OK")' },
        { kind: 'ctx', text: '    return 0' },
      ],
    },
    prompt: [
      {
        role: 'engineer',
        text: 'Вот архив чужого проекта. Разбери харнесс: правила, порядок работы, субагенты, хуки. Найди, где контроль только выглядит контролем, и предложи улучшения. Полтора-два часа.',
      },
      {
        role: 'agent',
        text: 'Нашёл: `tools/checks` печатает ошибку и всегда возвращает 0. Плюс противоречия в числах между четырьмя источниками правил.',
      },
      {
        role: 'engineer',
        text: 'Не верю на слово. Каждое утверждение — со ссылкой file:line. Что нельзя проверить по файлу — в отдельный список как предупреждение.',
      },
      {
        role: 'agent',
        text: 'Все пять проблем размечены ссылками на строки. Отдельно заведён `CLAUDE.new.md` — короткий вход вместо копии правил в каждом файле.',
      },
    ],
    gates: [
      {
        name: 'Проверяемость утверждений',
        command: 'python3 tools/checks',
        findings: [
          {
            rule: 'gate/always-zero',
            state: 'fail',
            message: 'Гейт печатает «checks: OK» после упавшего шага и возвращает 0',
            why: 'Прямая цитата из `tools/checks:13-19`. R6 разрешает агенту влить MR по зелёному `checks`, а ночной режим — задеплоить. Один баг в скрипте отменяет все остальные правила.',
          },
          {
            rule: 'sources/disagree',
            state: 'fail',
            message: 'Покрытие: 95% / 90% / 80% / —. Сложность: 6 / 4 / 10 / шаг не написан',
            why: 'Таблица противоречий в `REVIEW.md`, собрана из CLAUDE.md, RULES.md, .claude/agents/*.md и CONSTITUTION.md. Агент не может выполнить всё сразу и выбирает самое дешёвое.',
          },
          {
            rule: 'reviewer/model',
            state: 'fail',
            message: 'Ревьюер на haiku, автор на opus — пропущено 7 из 9 заложенных дефектов',
            why: 'Замер из `CONSTITUTION.md`, правило 8. Слабый ревьюер пропускает ошибки сильного автора и создаёт ложную уверенность.',
          },
        ],
      },
    ],
    links: [{ label: 'kerarty/procura-harness-review', href: 'https://github.com/Kerarty/procura-harness-review' }],
  },

  {
    id: 'salon',
    tab: 'SALON',
    name: 'SALON',
    kind: 'Курсовая · клиент-сервер · Java',
    stack: ['Java', 'JavaFX', 'MySQL', 'JDBC', 'JUnit 5', 'Mockito'],
    what: 'Программа учёта для парикмахерской: три роли пользователей, общий сервер, база данных, транзакции и отчёты. Защищена в 2025 году.',
    fact: '9 сущностей · 3 роли · JUnit 5 и Mockito · защита 2025',
    files: ['src/server/', 'src/dao/', 'src/model/', 'src/ui/', 'sql/schema.sql', 'README.md'],
    diff: {
      file: 'src/dao/AppointmentDao.java',
      hunk: '@@ -41,9 +41,14 @@ public List<Appointment> byMaster(int masterId) {',
      add: 6,
      del: 1,
      lines: [
        { kind: 'ctx', text: '    String sql = """' },
        { kind: 'ctx', text: '        SELECT a.id, a.starts_at, s.title' },
        { kind: 'ctx', text: '          FROM appointment a' },
        { kind: 'ctx', text: '          JOIN service s ON s.id = a.service_id' },
        { kind: 'del', text: '         WHERE a.master_id = ?""";' },
        { kind: 'add', text: '         WHERE a.master_id = ?' },
        { kind: 'add', text: '           AND a.cancelled_at IS NULL' },
        { kind: 'add', text: '      ORDER BY a.starts_at""";' },
        { kind: 'add', text: '' },
        { kind: 'add', text: '    // Отменённая запись оставалась в расписании мастера:' },
        { kind: 'add', text: '    // тест byMaster_skipsCancelled падал до этой правки.' },
      ],
    },
    prompt: [
      {
        role: 'engineer',
        text: 'byMaster возвращает отменённые записи. Сначала напиши падающий тест на это, потом правь запрос. Остальную логику не трогай.',
      },
      {
        role: 'agent',
        text: 'Тест byMaster_skipsCancelled падает на текущем коде. Добавил `AND a.cancelled_at IS NULL`, тест зелёный, остальные 41 проходят.',
      },
    ],
    gates: [
      {
        name: 'Тесты',
        command: './gradlew test',
        findings: [
          {
            rule: 'junit/suite',
            state: 'pass',
            message: 'Регресс по отменённым записям закрыт тестом, который падал до правки',
            why: 'Смысл TDD здесь не в ритуале, а в доказательстве: тест видели красным. Иначе нельзя отличить починку от совпадения.',
          },
        ],
      },
    ],
    links: [],
  },

  {
    id: 'night',
    tab: 'ночная смена',
    name: 'Ночная смена',
    kind: 'Учебный кейс · инциденты · SQL',
    stack: ['TypeScript', 'SQLite/WASM', 'SQL', 'ITSM'],
    what: 'Учебный кейс дежурства на банковском хранилище: разбор заявок, поиск причины по логам и данным, окно обновления с планом отката.',
    fact: '1 237 задвоенных счетов найдено на 45 000 остатков · 4 заявки по ITSM · 2 из 5 доступов отклонены по ИБ',
    files: ['incidents/', 'sql/', 'runbook.md', 'window.md'],
    diff: {
      file: 'sql/duplicates.sql',
      hunk: '@@ -0,0 +1,12 @@',
      add: 10,
      del: 0,
      lines: [
        { kind: 'meta', text: '-- Ищем задвоения по ключу счёта, оставляя самую раннюю запись.' },
        { kind: 'add', text: 'WITH ranked AS (' },
        { kind: 'add', text: '  SELECT id, account_no, balance,' },
        { kind: 'add', text: '         ROW_NUMBER() OVER (' },
        { kind: 'add', text: '           PARTITION BY account_no' },
        { kind: 'add', text: '           ORDER BY loaded_at, id' },
        { kind: 'add', text: '         ) AS rn' },
        { kind: 'add', text: '    FROM balances' },
        { kind: 'add', text: ')' },
        { kind: 'add', text: 'SELECT count(*) FROM ranked WHERE rn > 1;' },
        { kind: 'add', text: '-- 1237 строк на 45 000 остатков: конвейер вставил пачку дважды.' },
      ],
    },
    prompt: [],
    gates: [
      {
        name: 'Сходимость',
        command: 'запуск корректирующей операции',
        findings: [
          {
            rule: 'control/sum',
            state: 'pass',
            message: 'Контрольные суммы сошлись после одной корректирующей операции',
            why: 'Удалять дубли нельзя — это движение денег. Корректирующая операция оставляет след, который видно в аудите.',
          },
          {
            rule: 'access/review',
            state: 'pass',
            message: '2 из 5 заявок на доступы отклонены по требованиям ИБ',
            why: 'Отказ тоже работа: доступ «на всякий случай» — это то, что потом ищут в разборе инцидента.',
          },
        ],
      },
    ],
    links: [],
  },
];

/* ---------------------------------------------------------------------------
 * The vacancy, mapped to evidence. Anything without a public artefact is
 * marked `gap: true` and shown as an honest open item, not as a claim.
 * ------------------------------------------------------------------------- */

export type FitState = 'covered' | 'partial' | 'gap';

export interface Requirement {
  readonly text: string;
  readonly state: FitState;
  readonly evidence: string;
}

export const REQUIREMENTS: readonly Requirement[] = [
  {
    text: 'Опыт программирования обязателен: читать, анализировать и исправлять код',
    state: 'covered',
    evidence: '7 415 строк TypeScript в playble-ads; Java-сервер SALON; разбор чужого Python-харнесса по file:line',
  },
  {
    text: 'HTML, CSS, TypeScript, понимание React и Next.js',
    state: 'covered',
    evidence: 'Артефакты на TypeScript; интерфейсы на React и этой странице на Next.js 16 (статический экспорт)',
  },
  {
    text: 'Java и Spring Boot',
    state: 'partial',
    evidence: 'Java — многопоточный сервер, JDBC и JUnit в SALON. Spring Boot — по учебным материалам, в продукте не катал',
  },
  {
    text: 'REST API, SQL и PostgreSQL',
    state: 'covered',
    evidence: 'Проверка REST по контрактам (HSM); SQL с окнами и CTE выше; PostgreSQL — учебные задания, MySQL — в продукте',
  },
  {
    text: 'Практический опыт с Claude Code, Codex, Cursor или аналогами',
    state: 'covered',
    evidence: 'Этот харнесс разобран на 22 правилах и хуках; дословный лог промптов в PROMPTS.md; CI-гейты, которые проверяют результат, а не отчёт',
  },
  {
    text: 'Довести продукт от MVP до релиза',
    state: 'covered',
    evidence: 'playble-ads: v1.0.0, 194 теста, 3 артефакта, сборка падает на нарушении спеки, демо-юнит играется в браузере',
  },
  {
    text: 'Принять в работу проект, сделанный другими',
    state: 'covered',
    evidence: 'Разбор чужого харнесса без доступа к автору: карта противоречий, ссылки file:line, короткий CLAUDE.new.md',
  },
  {
    text: 'Полный жизненный цикл: требования → разработка → тесты → релиз → поддержка',
    state: 'covered',
    evidence: 'ADR по каждому непростому решению, CI, симулятор контейнера, runbook и окно обновления с откатом',
  },
  {
    text: 'Системное мышление, несколько проектов одновременно',
    state: 'covered',
    evidence: 'Четыре проекта в этой панели ведутся параллельно: SDK, процесс для ИИ, Java-учёт, дежурный кейс',
  },
  {
    text: 'Linux, Docker, Docker Compose, Nginx',
    state: 'partial',
    evidence: 'Linux из командной строки ежедневно, Dockerfile и compose — в учебных стендах; прод-эксплуатации Nginx не было',
  },
  {
    text: 'CI/CD, в том числе Jenkins; окружения и откат релизов',
    state: 'partial',
    evidence: 'GitHub Actions на каждый пуш в двух продуктах, откат по версии описан; Jenkins не настраивал',
  },
  {
    text: 'Диагностика по логам, Sentry, Prometheus, бэкап PostgreSQL',
    state: 'partial',
    evidence: 'Поиск причины по логам и данным — ежедневная практика; Sentry и Prometheus — читал, в продукте не подключал',
  },
  {
    text: 'Сборка и подпись гибридных приложений iOS и Android',
    state: 'gap',
    evidence: 'Не делал. Xcode, сертификаты, Gradle-подпись, APK/AAB, GMS и HMS — честный пробел, первый месяц работы',
  },
  {
    text: 'Релиз через TestFlight, App Store Connect, Google Play, AppGallery',
    state: 'gap',
    evidence: 'Не публиковал. Понимаю процесс по документации, практики нет',
  },
  {
    text: 'React Admin',
    state: 'gap',
    evidence: 'Не работал с этой библиотекой; админки собирал на React без неё',
  },
  {
    text: 'React + TypeScript + Capacitor для iOS и Android',
    state: 'partial',
    evidence: 'React и TypeScript — есть; Capacitor и нативная обвязка — нет',
  },
];

export const CONTACTS = {
  name: 'Кукар Ярослав Михайлович',
  role: 'Product Builder · разработка продуктов с использованием ИИ',
  city: 'Минск',
  email: 'kukar.yar@gmail.com',
  telegram: 'https://t.me/Kerarty',
  github: 'https://github.com/Kerarty',
  education: 'БГУИР, ФИТУ, кафедра вычислительных методов и программирования, выпуск 2027',
} as const;

/* ---------------------------------------------------------------------------
 * Resume copy. Written for the person who opens the link cold: they need to
 * know who this is, what they can do, and what to check, in that order.
 * ------------------------------------------------------------------------- */

/** Three or four short sentences at the top of the resume: who, what, what for.
 *  No tool names in the first line — a recruiter has to recognise the person
 *  before meeting the stack. */
export const SUMMARY =
  'Студент 4 курса БГУИР, выпуск 2027. Пишу на TypeScript и Java, собираю продукты с ИИ-ассистентами и проверяю их результат до того, как он уходит людям. Довёл набор инструментов для игровой рекламы до версии 1.0: 194 теста, три файла сборки, сборка останавливается при нарушении требований рекламной сети. Ищу первую постоянную работу, где продукт нужно доводить до релиза.';

export interface SkillGroup {
  readonly label: string;
  /** Comma-separated on purpose: a resume line, not a chip wall. */
  readonly items: string;
  /** `true` when the skill was used in a product, `false` when only in study. */
  readonly inProduct: boolean;
}

export const SKILLS: readonly SkillGroup[] = [
  {
    label: 'Языки программирования',
    items: 'TypeScript, Java, Python, SQL, HTML и CSS',
    inProduct: true,
  },
  {
    label: 'Интерфейсы',
    items: 'React, Next.js со статическим экспортом, вёрстка без UI-библиотек',
    inProduct: true,
  },
  {
    label: 'Сервер и база данных',
    items: 'JDBC, MySQL, SQLite, SQL с окнами и CTE, многопоточный TCP-сервер',
    inProduct: true,
  },
  {
    label: 'Тесты и сборка',
    items: 'Vitest, JUnit 5, Mockito, Vite, GitHub Actions при каждом изменении кода',
    inProduct: true,
  },
  {
    label: 'ИИ-инструменты',
    items: 'Claude Code, OpenAI Codex, OpenCode: субагенты, хуки, правила, разбор чужого проекта',
    inProduct: true,
  },
  {
    label: 'Только в учёбе',
    items: 'Docker и Docker Compose, PostgreSQL, администрирование Linux, JavaFX',
    inProduct: false,
  },
];

/**
 * Named gaps. They belong on a resume aimed at an honest team: a claim that
 * survives to the interview and then collapses costs more than the gap itself.
 */
export const NOT_DONE =
  'Мобильные сборки, подпись и публикацию в TestFlight, App Store, Google Play и AppGallery не делал. С React Admin и Capacitor не работал. Sentry, Prometheus и Jenkins знаю по документации, в работе не подключал.';
