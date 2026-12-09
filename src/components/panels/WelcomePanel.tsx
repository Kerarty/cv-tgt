'use client';

import s from './welcome.module.css';
import type { Project } from '@/data/projects';
import { CONTACTS, REQUIREMENTS } from '@/data/projects';

const covered = REQUIREMENTS.filter((r) => r.state === 'covered').length;

/**
 * The first screen. It has one job: a stranger who opens this page has to
 * understand in ten seconds what they are looking at, who made it, and why it
 * is not another PDF.
 */
export function WelcomePanel({
  project,
  onOpen,
  onProject,
}: {
  project: Project;
  onOpen: (p: 'diff' | 'gate' | 'fit') => void;
  onProject: (id: string) => void;
}) {
  return (
    <article className={s.doc}>
      <div className={s.md}>
        <h2 className={s.h1}>
          <span className={s.hash} aria-hidden="true">
            #
          </span>{' '}
          Рабочая среда, а не резюме
        </h2>

        <p className={s.lead}>
          {CONTACTS.name}. Собираю продукты с ИИ-ассистентами и отвечаю за результат: читаю
          чужой код до того, как его править, ставлю задачи агентам и проверяю то, что они
          вернули. Эта страница — не описание, а <b>четыре проекта в работе</b>: открой любой,
          посмотри дифф, прогони гейт.
        </p>

        <div className={s.notice}>
          <span className={s.noticeMark} aria-hidden="true">
            !
          </span>
          <div>
            <p className={s.noticeTitle}>Ни одного придуманного числа</p>
            <p className={s.noticeBody}>
              Каждый факт здесь снят с репозитория или собранного файла: 194 теста — это вывод
              поиска по исходникам, 684,8 КБ — размер файла, «7 из 9» — замер из чужого
              харнесса. Где проверить нечем, написано прямо, что пробел.
            </p>
          </div>
        </div>

        <h3 className={s.h2}>
          <span className={s.hash} aria-hidden="true">
            ##
          </span>{' '}
          Что здесь можно сделать
        </h3>

        <ol className={s.steps}>
          <li>
            <button type="button" className={s.step} onClick={() => onOpen('diff')}>
              <span className={s.stepNo}>01</span>
              <span className={s.stepBody}>
                <b>Прочитать дифф</b>
                <span className={s.stepHint}>
                  Настоящая правка из истории проекта, не макет. Кнопки принимают и отклоняют.
                </span>
              </span>
              <span className={s.stepGo} aria-hidden="true">
                →
              </span>
            </button>
          </li>
          <li>
            <button type="button" className={s.step} onClick={() => onOpen('gate')}>
              <span className={s.stepNo}>02</span>
              <span className={s.stepBody}>
                <b>Сломать гейт</b>
                <span className={s.stepHint}>
                  Выключи проверку — увидишь, что именно она держала. Это главное, что я делаю
                  с ИИ-кодом.
                </span>
              </span>
              <span className={s.stepGo} aria-hidden="true">
                →
              </span>
            </button>
          </li>
          <li>
            <button type="button" className={s.step} onClick={() => onOpen('fit')}>
              <span className={s.stepNo}>03</span>
              <span className={s.stepBody}>
                <b>Сверить с вакансией</b>
                <span className={s.stepHint}>
                  {covered} требований ТГТ закрыты артефактом, остальные честно помечены: часть
                  и пробел.
                </span>
              </span>
              <span className={s.stepGo} aria-hidden="true">
                →
              </span>
            </button>
          </li>
        </ol>

        <h3 className={s.h2}>
          <span className={s.hash} aria-hidden="true">
            ##
          </span>{' '}
          Проекты
        </h3>

        <table className={s.table}>
          <caption className="sr-only">Четыре проекта в работе</caption>
          <thead>
            <tr>
              <th scope="col">Проект</th>
              <th scope="col">Что это</th>
              <th scope="col">Чем подтверждено</th>
            </tr>
          </thead>
          <tbody>
            {[
              {
                id: 'playble',
                name: 'playble-ads',
                what: 'SDK для playable-рекламы, 3 артефакта сборки',
                proof: '194 теста · гейт на каждом пуше',
              },
              {
                id: 'harness',
                name: 'харнесс procura',
                what: 'Разбор чужого процесса для ИИ-агентов',
                proof: '5 проблем со ссылками file:line',
              },
              {
                id: 'salon',
                name: 'SALON',
                what: 'Клиент-серверный учёт на Java',
                proof: 'TCP-сервер · JDBC · JUnit 5',
              },
              {
                id: 'night',
                name: 'ночная смена',
                what: 'Учебный кейс дежурства на хранилище',
                proof: '1 237 дублей на 45 000 остатков',
              },
            ].map((r) => (
              <tr key={r.id}>
                <td>
                  <button
                    type="button"
                    className={s.rowLink}
                    onClick={() => onProject(r.id)}
                  >
                    {r.name}
                  </button>
                </td>
                <td>{r.what}</td>
                <td className={s.proof}>{r.proof}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3 className={s.h2}>
          <span className={s.hash} aria-hidden="true">
            ##
          </span>{' '}
          Как я работаю с ИИ
        </h3>

        <ul className={s.bullets}>
          <li>
            <b>Задача ставится до кода.</b> Промпт — это требование, а не просьба: что должно
            измениться, какой тест докажет, что изменилось.
          </li>
          <li>
            <b>Результат проверяет машина, а не отчёт агента.</b> «Готово» без зелёного гейта
            ничего не значит. В разобранном харнессе гейт печатал ошибку и возвращал 0 — то есть
            разрешал влить всё.
          </li>
          <li>
            <b>Слабый ревьюер хуже отсутствия ревью.</b> Замер из чужого проекта: ревьюер на
            младшей модели пропустил 7 из 9 заложенных дефектов и создал ложную уверенность.
          </li>
          <li>
            <b>Структурная причина важнее частного случая.</b> В игре доска упиралась в тупик не
            иногда, а всегда — потому что слияние съедает два блока и рождает один. Починка
            сделала инвариант явным.
          </li>
        </ul>

        <p className={s.next}>
          Открыт проект <b>{project.name}</b>.{' '}
          <button type="button" className={s.inline} onClick={() => onOpen('diff')}>
            Смотреть дифф
          </button>
        </p>
      </div>
    </article>
  );
}
