'use client';

import s from './fit.module.css';
import { REQUIREMENTS, CONTACTS, type FitState } from '@/data/projects';

const STATE_LABEL: Record<FitState, string> = {
  covered: 'закрыто',
  partial: 'частично',
  gap: 'пробел',
};

const counts = {
  covered: REQUIREMENTS.filter((r) => r.state === 'covered').length,
  partial: REQUIREMENTS.filter((r) => r.state === 'partial').length,
  gap: REQUIREMENTS.filter((r) => r.state === 'gap').length,
};

/**
 * The vacancy, requirement by requirement. The gaps are here on purpose: a page
 * that claims to cover mobile signing and App Store release would be lying, and
 * a lie is found in the first interview.
 */
export function FitPanel({ onProject }: { onProject: (id: string) => void }) {
  return (
    <div className={s.wrap}>
      <div className={s.lede}>
        <h2 className={s.title}>Требования ТГТ к Product Builder</h2>
        <p className={s.sub}>
          {counts.covered} закрыто артефактом, {counts.partial} частично, {counts.gap} —
          названный пробел. Обещать закрытое «потом» я не буду.
        </p>
        <div className={s.legend}>
          <span className={s.lg} data-k="covered">
            <i />закрыто
          </span>
          <span className={s.lg} data-k="partial">
            <i />частично
          </span>
          <span className={s.lg} data-k="gap">
            <i />пробел
          </span>
        </div>
      </div>

      <ul className={s.list}>
        {REQUIREMENTS.map((r, i) => (
          <li key={r.text} className={s.req} data-k={r.state}>
            <span className={s.no}>{String(i + 1).padStart(2, '0')}</span>
            <div className={s.reqBody}>
              <div className={s.reqTop}>
                <p className={s.reqText}>{r.text}</p>
                <span className={s.state}>{STATE_LABEL[r.state]}</span>
              </div>
              <p className={s.ev}>{r.evidence}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className={s.close}>
        <p className={s.closeTitle}>Что я предлагаю вместо обещаний</p>
        <p className={s.closeBody}>
          Мобильную сборку, подпись и публикацию в сторах я не делал — это первый месяц
          работы, и он мне интересен. Зато приёмку чужого кода, гейты вместо доверия к
          отчёту агента и доведение продукта до релиза я делал руками, и это здесь можно
          проверить.
        </p>
        <div className={s.contacts}>
          <a className={s.contact} href={`mailto:${CONTACTS.email}`}>
            {CONTACTS.email}
          </a>
          <a
            className={s.contact}
            href={CONTACTS.telegram}
            target="_blank"
            rel="noreferrer noopener"
          >
            t.me/Kerarty
          </a>
          <a
            className={s.contact}
            href={CONTACTS.github}
            target="_blank"
            rel="noreferrer noopener"
          >
            github.com/Kerarty
          </a>
        </div>
        <p className={s.edu}>{CONTACTS.education}</p>
      </div>
    </div>
  );
}
