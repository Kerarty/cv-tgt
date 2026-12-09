'use client';

import s from './prompt.module.css';
import type { Project } from '@/data/projects';

/**
 * The dialogue that produced the diff. Shown because the vacancy asks for
 * "ставить задачи ИИ, управлять контекстом" — and that skill is invisible
 * unless you show the actual instructions and what came back.
 */
export function PromptPanel({ project }: { project: Project }) {
  if (project.prompt.length === 0) {
    return (
      <div className={s.wrap}>
        <div className={s.empty}>
          <p className={s.emptyTitle}>Здесь диалога не было</p>
          <p className={s.emptyBody}>
            Этот проект собран до того, как я начал вести лог задач и ответов. Поэтому промптов
            нет — и я не буду их реконструировать задним числом, чтобы выглядело ровнее.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={s.wrap}>
      <div className={s.lede}>
        <p className={s.ledeText}>
          Дословно, без причёсывания. Видно, где задача поставлена требованием, где агент
          вернул «готово», и где пришлось не поверить.
        </p>
      </div>

      <ol className={s.log}>
        {project.prompt.map((p, i) => (
          <li key={i} className={p.role === 'engineer' ? s.turnEng : s.turnAgent}>
            <div className={s.who}>
              <span className={p.role === 'engineer' ? s.tagEng : s.tagAgent}>
                {p.role === 'engineer' ? 'инженер' : 'агент'}
              </span>
              <span className={s.seq}>{String(i + 1).padStart(2, '0')}</span>
            </div>
            <p className={s.said}>{p.text}</p>
          </li>
        ))}
      </ol>

      <div className={s.note}>
        <p className={s.noteTitle}>Что здесь важнее всего</p>
        <p className={s.noteBody}>
          Четвёртый ход — не просьба «сделай лучше», а проверка: агент обязан показать, что
          его результат отличается от прошлого. Это и есть управление контекстом — не
          накопление истории, а требование доказательства.
        </p>
      </div>
    </div>
  );
}
