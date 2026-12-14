import type { Metadata } from 'next';
import { PROJECTS, REQUIREMENTS, CONTACTS, SKILLS, SUMMARY, NOT_DONE } from '@/data/projects';
import './print.css';

export const metadata: Metadata = {
  title: 'Кукар Ярослав — Product Builder',
  robots: { index: false, follow: false },
};

const S = REQUIREMENTS.filter((r) => r.state === 'covered');
const P = REQUIREMENTS.filter((r) => r.state === 'partial');
const G = REQUIREMENTS.filter((r) => r.state === 'gap');

/**
 * The sheet a recruiter prints or forwards. It carries the same facts as the
 * web resume, in the order a printed resume expects: who, what, where to check.
 * Two columns on page one like the web version — a single wide column of prose
 * is what made the previous sheet hard to read on screen.
 *
 * The interactive page adds the diffs and the gate runs; this one has to stand
 * alone on paper, so nothing here points at a hover or a click.
 */
export default function PrintPage() {
  return (
    <article className="sheet">
      <header className="head">
        <h1>{CONTACTS.name}</h1>
        <p className="role">Product Builder · разработка продуктов с использованием ИИ</p>
        <p className="meta">
          {CONTACTS.city} · <a href={`mailto:${CONTACTS.email}`}>{CONTACTS.email}</a> ·
          t.me/Kerarty · github.com/Kerarty
        </p>
      </header>

      <div className="cols">
        <div className="main">
          <section>
            <h2>Кто я</h2>
            <p className="summary">{SUMMARY}</p>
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
                  <p className="stack">{p.links.map((l) => l.href).join(' · ')}</p>
                )}
              </div>
            ))}
          </section>
        </div>

        <aside className="side">
          <section>
            <h2>Навыки</h2>
            {SKILLS.map((g) => (
              <div key={g.label} className="skill">
                <p className="skillLabel">{g.label}</p>
                <p className="skillItems">{g.items}</p>
              </div>
            ))}
          </section>

          <section>
            <h2>Образование</h2>
            <p>
              <b>БГУИР</b>, факультет информационных технологий и управления, кафедра
              вычислительных методов и программирования. Выпуск 2027.
            </p>
          </section>

          <section>
            <h2>Чего не делал</h2>
            <p className="gaps">{NOT_DONE}</p>
          </section>
        </aside>
      </div>

      <section className="pagebreak">
        <h2>Соответствие требованиям ТГТ</h2>
        <div className="cols2">
          <div>
            <h4>Подтверждено работой ({S.length})</h4>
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

      <footer>
        <p>
          {CONTACTS.name} · {CONTACTS.education}
        </p>
        <p className="src">
          Интерактивная версия с настоящими правками, прогонами проверки и логом задач:
          kerarty.github.io/cv-tgt
        </p>
      </footer>
    </article>
  );
}
