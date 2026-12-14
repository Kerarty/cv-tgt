'use client';

import s from './resume.module.css';
import { CONTACTS, PROJECTS, REQUIREMENTS, SKILLS, SUMMARY, NOT_DONE } from '@/data/projects';

const counts = {
  covered: REQUIREMENTS.filter((r) => r.state === 'covered').length,
  partial: REQUIREMENTS.filter((r) => r.state === 'partial').length,
  gap: REQUIREMENTS.filter((r) => r.state === 'gap').length,
  total: REQUIREMENTS.length,
};

/**
 * The study-only line is built from the skill groups themselves. Written by hand
 * it drifted: the list said "Docker, PostgreSQL, Linux и JavaFX" while the data
 * had a different set, and nothing would have caught the disagreement.
 */
function studyOnlyNote(): string {
  const study = SKILLS.filter((g) => !g.inProduct).flatMap((g) =>
    g.items.split(',').map((s) => s.trim()),
  );
  if (study.length === 0) return '';
  return `${study.join(', ')} — только учебные стенды; в промышленной эксплуатации их не вёл.`;
}

/** What each project is in one line a recruiter can scan. Written as a resume
 *  entry: what it is, what was built, what proves it. */
const RESUME_PROJECTS = PROJECTS.map((p) => ({
  id: p.id,
  name: p.name,
  stack: p.stack.join(' · '),
  what: p.what,
  fact: p.fact,
  links: p.links,
}));

/**
 * The resume. A recruiter who opens this link must not have to learn the
 * interface first: name, contact details, what this person can do, and where to
 * verify it, before anything about how the page is built.
 *
 * The interactive panels next door are the evidence, not the pitch. Every
 * evidence button therefore carries both the project and the panel: without the
 * project id a button under SALON would open the diff of whichever project
 * happened to be selected in the tree.
 */
export function ResumePanel({
  onEvidence,
  onFit,
}: {
  onEvidence: (projectId: string, panel: 'diff' | 'gate' | 'prompt') => void;
  onFit: () => void;
}) {
  return (
    <article className={s.doc}>
      <header className={s.head}>
        <h2 className={s.name}>{CONTACTS.name}</h2>
        <p className={s.role}>{CONTACTS.role}</p>
        <ul className={s.contacts}>
          <li>{CONTACTS.city}</li>
          <li>
            <a href={`mailto:${CONTACTS.email}`}>{CONTACTS.email}</a>
          </li>
          <li>
            <a href={CONTACTS.telegram} target="_blank" rel="noreferrer noopener">
              t.me/Kerarty
            </a>
          </li>
          <li>
            <a href={CONTACTS.github} target="_blank" rel="noreferrer noopener">
              github.com/Kerarty
            </a>
          </li>
        </ul>
      </header>

      <section className={s.section}>
        <h3 className={s.h}>Коротко</h3>
        <p className={s.summary}>{SUMMARY}</p>
      </section>

      <section className={s.section}>
        <h3 className={s.h}>Проекты</h3>
        <ul className={s.projects}>
          {RESUME_PROJECTS.map((p) => (
            <li key={p.id} className={s.project}>
              <div className={s.projTop}>
                <h4 className={s.projName}>{p.name}</h4>
                <span className={s.projStack}>{p.stack}</span>
              </div>
              <p className={s.projWhat}>{p.what}</p>
              <p className={s.projFact}>
                <span className={s.proofLabel}>Чем подтверждено</span> {p.fact}
              </p>
              <div className={s.projActions}>
                <button
                  type="button"
                  className={s.evidence}
                  onClick={() => onEvidence(p.id, 'diff')}
                >
                  Дифф
                </button>
                <button
                  type="button"
                  className={s.evidence}
                  onClick={() => onEvidence(p.id, 'gate')}
                >
                  Гейт
                </button>
                <button
                  type="button"
                  className={s.evidence}
                  onClick={() => onEvidence(p.id, 'prompt')}
                >
                  Лог задач
                </button>
                {p.links.map((l) => (
                  <a
                    key={l.href}
                    href={l.href}
                    target="_blank"
                    rel="noreferrer noopener"
                    className={s.projLink}
                  >
                    {l.label}
                  </a>
                ))}
              </div>
            </li>
          ))}
        </ul>
        <p className={s.note}>
          «Дифф» и «Гейт» — настоящие правки и настоящие прогоны из этих репозиториев, не
          макеты. Кнопки работают.
        </p>
      </section>

      <section className={s.section}>
        <h3 className={s.h}>Навыки</h3>
        <dl className={s.skills}>
          {SKILLS.map((g) => (
            <div key={g.label} className={s.skillRow}>
              <dt className={s.skillLabel}>{g.label}</dt>
              <dd className={s.skillItems}>{g.items}</dd>
            </div>
          ))}
        </dl>
        {/* Derived from the data, not typed: if a group is ever moved into the
            product column, this sentence follows instead of going stale. */}
        <p className={s.note}>{studyOnlyNote()}</p>
      </section>

      <section className={s.section}>
        <h3 className={s.h}>Образование</h3>
        <p className={s.edu}>
          <b>БГУИР</b>, факультет информационных технологий и управления, кафедра
          вычислительных методов и программирования. Выпуск 2027.
        </p>
      </section>

      <section className={s.section}>
        <h3 className={s.h}>Соответствие вакансии</h3>
        <p className={s.fit}>
          Из {counts.total} требований ТГТ {counts.covered} закрыты артефактом, {counts.partial}{' '}
          частично, {counts.gap} — названный пробел.{' '}
          <button type="button" className={s.inline} onClick={onFit}>
            Разобрать по пунктам
          </button>
        </p>
        <p className={s.gaps}>
          <b>Чего не делал:</b> {NOT_DONE}
        </p>
      </section>
    </article>
  );
}
