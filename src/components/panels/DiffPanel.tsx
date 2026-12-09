'use client';

import s from './diff.module.css';
import type { Project } from '@/data/projects';

/**
 * A real unified diff from the project's history. The comment lines inside it
 * are the author's own — they are what makes a diff readable six months later,
 * which is the point the vacancy makes about technical documentation.
 */
export function DiffPanel({
  project,
  merged,
  onMerge,
  onRevert,
}: {
  project: Project;
  merged: boolean;
  onMerge: () => void;
  onRevert: () => void;
}) {
  const { diff } = project;

  return (
    <div className={s.wrap}>
      <div className={s.hunkBar}>
        <code className={s.hunk}>{diff.hunk}</code>
        <span className={s.fileName}>{diff.file}</span>
      </div>

      <pre className={s.code} aria-label={`Дифф файла ${diff.file}`}>
        <code>
          {diff.lines.map((l, i) => {
            const sign = l.kind === 'add' ? '+' : l.kind === 'del' ? '−' : ' ';
            const cls =
              l.kind === 'add'
                ? s.rowAdd
                : l.kind === 'del'
                  ? s.rowDel
                  : l.kind === 'meta'
                    ? s.rowMeta
                    : s.rowCtx;
            return (
              <span key={i} className={`${s.row} ${cls}`}>
                <span className={s.gutter} aria-hidden="true">
                  {i + 1}
                </span>
                <span className={s.sign} aria-hidden="true">
                  {sign}
                </span>
                <span className={s.text}>{l.text || '\u00a0'}</span>
              </span>
            );
          })}
        </code>
      </pre>

      <div className={s.actions}>
        <div className={s.actionText}>
          {merged ? (
            <p className={s.mergedNote}>
              Правка принята. В реальном проекте это коммит, после которого гейт обязан быть
              зелёным — иначе правка не готова, а не «почти готова».
            </p>
          ) : (
            <p className={s.pendingNote}>
              Правка открыта. Прочитайте её и решите: принять или отклонить. Кнопки работают.
            </p>
          )}
        </div>
        <div className={s.btns}>
          <button type="button" className={s.rejectBtn} onClick={onRevert} disabled={!merged}>
            Отклонить
          </button>
          <button type="button" className={s.acceptBtn} onClick={onMerge} disabled={merged}>
            Принять
          </button>
        </div>
      </div>

      {project.prompt.length > 0 && (
        <div className={s.whyBox}>
          <p className={s.whyTitle}>Почему эта правка появилась</p>
          <p className={s.whyBody}>
            {project.id === 'playble' &&
              'Доска упиралась в тупик: сливать нечего, но место есть — и уровень нельзя закончить. Нашлось прогоном собранного юнита в симуляторе, а не юнит-тестами: они были зелёные.'}
            {project.id === 'harness' &&
              'Гейт печатал ошибку и всегда возвращал 0. Merge разрешался по сигналу, который ничего не проверял — один баг отменял все остальные правила.'}
            {project.id === 'salon' &&
              'Отменённая запись оставалась в расписании мастера: запрос не фильтровал по cancelled_at. Тест написан до правки и видели его красным.'}
            {project.id === 'night' &&
              'Дубли появились при повторной вставке пачки конвейером. Удалять нельзя — это движение денег; корректирующая операция оставляет след в аудите.'}
          </p>
        </div>
      )}
    </div>
  );
}
