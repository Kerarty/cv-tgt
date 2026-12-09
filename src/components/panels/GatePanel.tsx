'use client';

import { useMemo, useState } from 'react';
import s from './gate.module.css';
import type { GateRun, Project } from '@/data/projects';

/** Which build artefact the checker is looking at. The same source produces
 *  three files, and the rules differ per network — that is the whole point of
 *  the check. Only the SDK project has artefacts, so the selector is scoped. */
const ARTEFACTS = [
  { id: 'meta', label: 'meta.html', network: 'Meta', note: 'MRAID запрещён целиком' },
  { id: 'mraid', label: 'mraid.html', network: 'AppLovin · Unity · IronSource · Vungle', note: 'MRAID обязателен' },
  { id: 'index', label: 'index.html', network: 'разработка и симулятор', note: 'не загружается в сеть' },
] as const;

export function GatePanel({ project }: { project: Project }) {
  const [on, setOn] = useState(true);
  const [artefact, setArtefact] = useState<(typeof ARTEFACTS)[number]['id']>('meta');

  const isSdk = project.id === 'playble';

  /* The MRAID finding only applies to the Meta build — the checker itself
     scopes it that way. Reflect that instead of hard-coding one verdict. */
  const gates = useMemo<readonly GateRun[]>(() => {
    if (!isSdk) return project.gates;
    return project.gates.map((g) => ({
      ...g,
      findings: g.findings.filter(
        (f) => f.rule !== 'meta/mraid-present' || artefact === 'meta',
      ),
    }));
  }, [project, isSdk, artefact]);

  const totals = useMemo(() => {
    const all = gates.flatMap((g) => g.findings);
    return {
      pass: all.filter((f) => f.state === 'pass').length,
      warn: all.filter((f) => f.state === 'warn').length,
      fail: all.filter((f) => f.state === 'fail').length,
      all: all.length,
    };
  }, [gates]);

  const blocked = on && totals.fail > 0;

  return (
    <div className={s.wrap}>
      <div className={s.head}>
        <div>
          <h2 className={s.title}>Гейт сборки</h2>
          <p className={s.sub}>
            Проверка, которая стоит между «агент написал» и «это уходит людям».
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label="Проверка включена"
          className={on ? `${s.switch} ${s.switchOn}` : s.switch}
          onClick={() => setOn((v) => !v)}
        >
          <span className={s.switchTrack}>
            <span className={s.switchThumb} />
          </span>
          <span className={s.switchLabel}>{on ? 'Включена' : 'Выключена'}</span>
        </button>
      </div>

      {isSdk && (
        <div className={s.artefacts} role="group" aria-label="Артефакт сборки">
          {ARTEFACTS.map((a) => (
            <button
              key={a.id}
              type="button"
              className={artefact === a.id ? `${s.art} ${s.artOn}` : s.art}
              onClick={() => setArtefact(a.id)}
              aria-pressed={artefact === a.id}
            >
              <code className={s.artFile}>{a.label}</code>
              <span className={s.artNet}>{a.network}</span>
              <span className={s.artNote}>{a.note}</span>
            </button>
          ))}
        </div>
      )}

      <div className={s.summary} data-off={!on}>
        <span className={s.sumPass}>{totals.pass} прошло</span>
        <span className={s.sumWarn}>{totals.warn} предупр.</span>
        <span className={s.sumFail}>{totals.fail} отказ</span>
        {!on && <span className={s.sumOff}>проверка не запускается</span>}
      </div>

      <div className={blocked ? `${s.verdict} ${s.verdictBlock}` : `${s.verdict} ${s.verdictPass}`}>
        <span className={s.verdictMark} aria-hidden="true">
          {on ? (blocked ? '✕' : '✓') : '!'}
        </span>
        <div>
          <p className={s.verdictTitle}>
            {on
              ? blocked
                ? `Артефакт ${ARTEFACTS.find((a) => a.id === artefact)?.label} не проходит`
                : `Артефакт ${ARTEFACTS.find((a) => a.id === artefact)?.label} проходит`
              : 'Сборка уходит без проверки'}
          </p>
          <p className={s.verdictBody}>
            {on
              ? blocked
                ? 'Именно это и есть работа: агент вернул код, а гейт отказал. Чинить надо причину — или осознанно ослабить правило и записать почему.'
                : 'Ни одного отказа: этот артефакт можно отдавать в сеть. Тот же исходник под Meta — отказ, и это не противоречие, а разные контракты.'
              : `Отказов было ${totals.fail}, и теперь они ничем не удержаны. Так выглядит проект, где «ИИ всё проверил».`}
          </p>
        </div>
      </div>

      <details className={s.evidence} open>
        <summary className={s.evidenceSummary}>
          Доказательства: что именно напечатала проверка
        </summary>
        {gates.map((g) => (
          <GateBlock key={g.name} gate={g} on={on} />
        ))}
      </details>
    </div>
  );
}

function GateBlock({ gate, on }: { gate: GateRun; on: boolean }) {
  return (
    <section className={s.group}>
      <div className={s.groupHead}>
        <h3 className={s.groupName}>{gate.name}</h3>
        <code className={s.cmd}>{gate.command}</code>
      </div>

      <ul className={s.findings}>
        {gate.findings.map((f) => {
          const state = on ? f.state : f.state === 'pass' ? 'pass' : 'fail';
          return (
            <li key={f.rule + f.message} className={s.finding} data-state={state}>
              <div className={s.findingTop}>
                <span className={s.badge} data-state={state}>
                  {state === 'pass' ? 'прошло' : state === 'warn' ? 'внимание' : 'отказ'}
                </span>
                <code className={s.rule}>{f.rule}</code>
                {!on && f.state !== 'pass' && <span className={s.muted}>не проверено</span>}
              </div>
              <p className={s.message}>{f.message}</p>
              <p className={s.why}>
                <span className={s.whyLabel}>почему так</span> {f.why}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
