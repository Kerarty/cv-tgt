import type { Metadata } from 'next';
import { PROJECTS, REQUIREMENTS, CONTACTS } from '@/data/projects';
import './print.css';

export const metadata: Metadata = {
  title: 'Кукар Ярослав — Product Builder',
  robots: { index: false, follow: false },
};

const S = REQUIREMENTS.filter((r) => r.state === 'covered');
const P = REQUIREMENTS.filter((r) => r.state === 'partial');
const G = REQUIREMENTS.filter((r) => r.state === 'gap');

export default function PrintPage() {
  return (
    <article className="sheet">
      <header className="head">
        <div>
          <h1>{CONTACTS.name}</h1>
          <p className="role">Product Builder · разработка продуктов с ИИ</p>
          <p className="meta">
            {CONTACTS.city} · <a href={`mailto:${CONTACTS.email}`}>{CONTACTS.email}</a> ·
            t.me/Kerarty · github.com/Kerarty
          </p>
        </div>
      </header>

      <section>
        <h2>Кто и зачем</h2>
        <p>
          Собираю продукты с ИИ-ассистентами и отвечаю за результат: читаю чужой код до того, как
          его править, ставлю задачи агентам и проверяю то, что они вернули. Опыт программирования
          — обязательное требование вакансии — подтверждается не словами, а репозиториями ниже.
        </p>
        <p className="note">
          Ни одного придуманного числа: 194 теста — вывод поиска по исходникам, 684,8 КБ — размер
          собранного файла, «7 из 9» — замер из разобранного чужого харнесса. Где проверить нечем,
          это названо пробелом, а не опытом.
        </p>
      </section>

      <section>
        <h2>Проекты</h2>
        {PROJECTS.map((p) => (
          <div key={p.id} className="proj">
            <h3>
              {p.name} <span className="kind">{p.kind}</span>
            </h3>
            <p>{p.what}</p>
            <p className="fact">
              <b>Чем подтверждено:</b> {p.fact}
            </p>
            <p className="stack">{p.stack.join(' · ')}</p>
            {p.links.length > 0 && (
              <p className="stack">
                {p.links.map((l) => (
                  <span key={l.href}>{l.href} </span>
                ))}
              </p>
            )}
          </div>
        ))}
      </section>

      <section className="pagebreak">
        <h2>Соответствие требованиям ТГТ</h2>
        <div className="cols">
          <div>
            <h4>Закрыто артефактом ({S.length})</h4>
            <ul>
              {S.map((r) => (
                <li key={r.text}>
                  <b>{r.text}</b> — {r.evidence}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4>Частично ({P.length})</h4>
            <ul>
              {P.map((r) => (
                <li key={r.text}>
                  <b>{r.text}</b> — {r.evidence}
                </li>
              ))}
            </ul>
            <h4 className="gapHead">Названные пробелы ({G.length})</h4>
            <ul>
              {G.map((r) => (
                <li key={r.text}>
                  <b>{r.text}</b> — {r.evidence}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section>
        <h2>Как я работаю с ИИ</h2>
        <ul className="rules">
          <li>
            <b>Задача ставится до кода.</b> Промпт — требование, а не просьба: что должно
            измениться и какой тест это докажет.
          </li>
          <li>
            <b>Результат проверяет машина.</b> «Готово» без зелёного гейта ничего не значит. В
            разобранном харнессе гейт печатал ошибку и возвращал 0 — то есть разрешал влить всё.
          </li>
          <li>
            <b>Слабый ревьюер хуже отсутствия ревью.</b> Замер: ревьюер на младшей модели пропустил
            7 из 9 заложенных дефектов.
          </li>
          <li>
            <b>Структурная причина важнее частного случая.</b> Слияние съедает два блока и рождает
            один — значит пары кончаются всегда. Починка сделала инвариант явным и проверяемым.
          </li>
        </ul>
      </section>

      <section>
        <h2>Что это значит на практике</h2>
        <p>
          Пробелы выше — не оговорка на всякий случай, а граница: первый месяц уходит на подпись и
          публикацию мобильных сборок, React Admin и Spring Boot в промышленном проекте. Зато
          приёмку чужого кода, гейты вместо доверия к отчёту агента и доведение продукта до
          релиза я делал руками, и это проверяется по репозиториям.
        </p>
      </section>

      <footer>
        <p>{CONTACTS.name} · {CONTACTS.education}</p>
        <p className="src">
          Интерактивная версия с диффами, гейтами и промптами — по запросу.
        </p>
      </footer>
    </article>
  );
}
