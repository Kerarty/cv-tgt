'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import s from './shell.module.css';
import { PROJECTS, REQUIREMENTS, CONTACTS, type Project, type FitState } from '@/data/projects';
import { DiffPanel } from './panels/DiffPanel';
import { GatePanel } from './panels/GatePanel';
import { PromptPanel } from './panels/PromptPanel';
import { FitPanel } from './panels/FitPanel';
import { ResumePanel } from './panels/ResumePanel';

type PanelId = 'readme' | 'diff' | 'gate' | 'prompt' | 'fit';

/**
 * Panels in the order a stranger needs them: who is this, then the evidence.
 * `readme` stays as the internal id for the resume panel — renaming it would
 * churn the command palette keys and the audit scripts that click by label.
 */
const PANELS: readonly { id: PanelId; label: string; file: string }[] = [
  { id: 'readme', label: 'Резюме', file: 'резюме' },
  { id: 'diff', label: 'Дифф', file: 'diff' },
  { id: 'gate', label: 'Гейт', file: 'gate' },
  { id: 'prompt', label: 'Промпт', file: 'prompt' },
  { id: 'fit', label: 'Соответствие', file: 'fit' },
];

/** Counts for the status bar, derived from the data rather than typed in. */
const COUNT = {
  covered: REQUIREMENTS.filter((r) => r.state === 'covered').length,
  partial: REQUIREMENTS.filter((r) => r.state === 'partial').length,
  gap: REQUIREMENTS.filter((r) => r.state === 'gap').length,
  total: REQUIREMENTS.length,
};

/* A plain <a href> is not rewritten by basePath, so the prefix is added here.
   Without it the link 404s on the project Pages site and appears to work
   locally, which is the exact failure the fonts had. */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';
const PDF_HREF = `${BASE}/resume.pdf`;

export function Shell() {
  const [projectId, setProjectId] = useState<string>(PROJECTS[0]!.id);
  const [panel, setPanel] = useState<PanelId>('readme');
  const [explorerOpen, setExplorerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [merged, setMerged] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);

  const project = useMemo<Project>(
    () => PROJECTS.find((p) => p.id === projectId) ?? PROJECTS[0]!,
    [projectId],
  );

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const say = useCallback((text: string) => {
    setToast(text);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  /* Command palette: Cmd/Ctrl+K. It is the only keyboard surface the page adds,
     so it stays out of the way until asked for. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
      if (e.key === 'Escape') setPaletteOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const openProject = (id: string) => {
    setProjectId(id);
    setExplorerOpen(false);
    setPanel('readme');
  };

  const isMerged = Boolean(merged[project.id]);

  return (
    <div className={s.app}>
      <a href="#main" className={s.skip}>
        Перейти к содержимому
      </a>

      {/* One h1 for the document: the person and the role. The resume panel's
          name is h2 so the outline stays single-h1, but the h1 itself is now
          visible in the editor header instead of being screen-reader only —
          a page whose subject cannot be named at a glance is not a resume. */}
      <h1 className="sr-only">
        {CONTACTS.name} — Product Builder, разработка продуктов с использованием ИИ
      </h1>

      {/* ---------------------------------------------------------------- top */}
      <header className={s.topbar}>
        <div className={s.dots} aria-hidden="true">
          <i className={s.dotRed} />
          <i className={s.dotAmber} />
          <i className={s.dotGreen} />
        </div>

        <div className={s.crumbs}>
          <span className={s.crumbRoot}>пульт</span>
          <span className={s.crumbSep} aria-hidden="true">
            /
          </span>
          <span className={s.crumbCur}>{project.name}</span>
        </div>

        <nav className={s.tabs} aria-label="Разделы рабочей среды">
          {PANELS.map((p) => {
            /* A tab is a document in the editor: README belongs to the whole
               workspace, the other three belong to the open project. */
            const active = panel === p.id;
            const showDot =
              p.id === 'gate'
                ? project.gates.some((g) => g.findings.some((f) => f.state === 'fail'))
                : false;
            return (
              <button
                key={p.id}
                type="button"
                className={active ? `${s.tab} ${s.tabOn}` : s.tab}
                onClick={() => setPanel(p.id)}
                aria-current={active ? 'page' : undefined}
              >
                {showDot && <i className={s.tabDot} aria-hidden="true" />}
                {p.label}
              </button>
            );
          })}
        </nav>

        <div className={s.topRight}>
          <button
            type="button"
            className={s.kbdBtn}
            onClick={() => setPaletteOpen(true)}
            aria-label="Открыть список команд"
          >
            <kbd>⌘</kbd>
            <kbd>K</kbd>
          </button>
          <button
            type="button"
            className={s.explorerToggle}
            onClick={() => setExplorerOpen((v) => !v)}
            aria-expanded={explorerOpen}
            aria-controls="explorer"
          >
            Проекты
          </button>
        </div>
      </header>

      <div className={panel === 'readme' ? `${s.body} ${s.bodyDoc}` : s.body}>
        {/* ---------------------------------------------------------- explorer */}
        <aside
          id="explorer"
          className={explorerOpen ? `${s.explorer} ${s.explorerOn}` : s.explorer}
          aria-label="Проекты"
        >
          <div className={s.explorerHead}>
            <span>ПРОЕКТЫ</span>
            <span className={s.explorerNum}>{PROJECTS.length}</span>
          </div>

          <ul className={s.projList}>
            {PROJECTS.map((p) => {
              const on = p.id === project.id;
              const fails = p.gates.filter((g) =>
                g.findings.some((f) => f.state === 'fail'),
              ).length;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    className={on ? `${s.proj} ${s.projOn}` : s.proj}
                    onClick={() => openProject(p.id)}
                  >
                    <span className={s.projDot} data-fail={fails > 0} aria-hidden="true" />
                    <span className={s.projName}>{p.name}</span>
                    <span className={s.projKind}>{p.kind.split(' · ')[0]}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          {/* The file tree belongs to a selected project. On the resume screen
              no project is being read, and the tree only put a column of
              unrelated filenames next to the person's name. */}
          {panel !== 'readme' && (
            <>
              <div className={s.explorerHead}>
                <span>ФАЙЛЫ</span>
                <span className={s.explorerNum}>{project.files.length}</span>
              </div>
              <ul className={s.fileTree}>
                {project.files.map((f) => {
                  const leaf = !f.endsWith('/');
                  return (
                    <li key={f} className={leaf ? s.file : s.folder}>
                      <span className={s.fileIcon} aria-hidden="true">
                        {leaf ? '·' : '▾'}
                      </span>
                      {f}
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          <div className={s.explorerFoot}>
            <span className={s.branchDot} aria-hidden="true" />
            <code>main</code>
            <span className={s.clean}>чисто</span>
          </div>
        </aside>

        {explorerOpen && (
          <button
            type="button"
            className={s.scrim}
            onClick={() => setExplorerOpen(false)}
            aria-label="Закрыть список проектов"
          />
        )}

        {/* ------------------------------------------------------------ main */}
        <main id="main" className={s.main} tabIndex={-1}>
          <div className={s.editorHead}>
            <span className={s.filename}>
              {panel === 'readme'
                ? 'Резюме'
                : panel === 'diff'
                  ? project.diff.file
                  : panel === 'gate'
                    ? project.gates[0]?.command ?? 'gate'
                    : panel === 'prompt'
                      ? 'PROMPTS.md'
                      : 'соответствие.md'}
            </span>
            {panel === 'diff' && (
              <span className={s.diffStat}>
                <b className={s.plus}>+{project.diff.add}</b>
                <b className={s.minus}>−{project.diff.del}</b>
                {isMerged && <span className={s.mergedTag}>принято</span>}
              </span>
            )}
            {panel === 'readme' && (
              <a className={s.pdfLink} href={PDF_HREF} download>
                Скачать PDF
              </a>
            )}
          </div>

          <div className={s.scroll}>
            {panel === 'readme' && (
              <ResumePanel
                onEvidence={(id, p) => {
                  openProject(id);
                  setPanel(p);
                }}
                onFit={() => setPanel('fit')}
              />
            )}

            {panel === 'diff' && (
              <DiffPanel
                project={project}
                merged={isMerged}
                onMerge={() => {
                  setMerged((m) => ({ ...m, [project.id]: true }));
                  say(`Правка принята · ${project.diff.file}`);
                }}
                onRevert={() => {
                  setMerged((m) => ({ ...m, [project.id]: false }));
                  say(`Правка отклонена · ${project.diff.file}`);
                }}
              />
            )}

            {panel === 'gate' && <GatePanel project={project} />}

            {panel === 'prompt' && <PromptPanel project={project} />}

            {panel === 'fit' && <FitPanel onProject={openProject} />}
          </div>
        </main>

        {/* ---------------------------------------------------------- inspector */}
        <aside className={s.inspector} aria-label="Паспорт проекта">
          <div className={s.inspHead}>ПАСПОРТ</div>

          <p className={s.inspName}>{project.name}</p>
          <p className={s.inspKind}>{project.kind}</p>

          <p className={s.inspWhat}>{project.what}</p>

          <div className={s.inspBlock}>
            <div className={s.inspLabel}>СТЕК</div>
            <ul className={s.chips}>
              {project.stack.map((t) => (
                <li key={t} className={s.chip}>
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div className={s.inspBlock}>
            <div className={s.inspLabel}>ЧЕМ ПОДТВЕРЖДЕНО</div>
            <p className={s.inspFact}>{project.fact}</p>
          </div>

          <div className={s.inspBlock}>
            <div className={s.inspLabel}>ГЕЙТЫ</div>
            <ul className={s.gateList}>
              {project.gates.map((g) => {
                const fail = g.findings.some((f) => f.state === 'fail');
                const warn = g.findings.some((f) => f.state === 'warn');
                return (
                  <li key={g.name} className={s.gateRow}>
                    <i
                      className={s.gateLight}
                      data-state={fail ? 'fail' : warn ? 'warn' : 'pass'}
                      aria-hidden="true"
                    />
                    <span>{g.name}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          {project.links.length > 0 && (
            <div className={s.inspBlock}>
              <div className={s.inspLabel}>ОТКРЫТЬ</div>
              <ul className={s.links}>
                {project.links.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} target="_blank" rel="noreferrer noopener" className={s.link}>
                      {l.label}
                      <span aria-hidden="true"> ↗</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {/* ------------------------------------------------------------- status */}
      <footer className={s.status}>
        <span className={s.statusItem}>
          <i className={s.statusBranch} aria-hidden="true" />
          main
        </span>
        <span className={s.statusItem}>
          {COUNT.covered}/{COUNT.total} требований закрыто
        </span>
        <span className={`${s.statusItem} ${s.statusGap}`}>
          {COUNT.gap} пробела названы прямо
        </span>
        <span className={s.statusSpacer} />
        <a className={s.statusItem} href={`mailto:${CONTACTS.email}`}>
          {CONTACTS.email}
        </a>
        <a className={s.statusItem} href={CONTACTS.telegram} target="_blank" rel="noreferrer noopener">
          Telegram
        </a>
        <a className={s.statusItem} href={CONTACTS.github} target="_blank" rel="noreferrer noopener">
          GitHub
        </a>
      </footer>

      {/* ------------------------------------------------------------ palette */}
      {paletteOpen && (
        <Palette
          onClose={() => setPaletteOpen(false)}
          onProject={(id) => {
            openProject(id);
            setPaletteOpen(false);
          }}
          onPanel={(id) => {
            setPanel(id);
            setPaletteOpen(false);
          }}
        />
      )}

      <div className={s.toast} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------- */

function Palette({
  onClose,
  onProject,
  onPanel,
}: {
  onClose: () => void;
  onProject: (id: string) => void;
  onPanel: (id: PanelId) => void;
}) {
  const [q, setQ] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  type Cmd = { label: string; hint: string; run: () => void };
  const cmds: Cmd[] = [
    ...PROJECTS.map((p) => ({
      label: p.name,
      hint: 'открыть проект',
      run: () => onProject(p.id),
    })),
    ...PANELS.map((p) => ({
      label: p.label,
      hint: 'перейти',
      run: () => onPanel(p.id),
    })),
  ];

  const found = cmds.filter((c) => c.label.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className={s.paletteWrap} role="dialog" aria-modal="true" aria-label="Команды">
      <button type="button" className={s.scrim} onClick={onClose} aria-label="Закрыть" />
      <div className={s.palette}>
        <input
          ref={inputRef}
          className={s.paletteInput}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Проект или раздел…"
          aria-label="Поиск команды"
        />
        <ul className={s.paletteList}>
          {found.map((c) => (
            <li key={c.label + c.hint}>
              <button type="button" className={s.paletteRow} onClick={c.run}>
                <span>{c.label}</span>
                <span className={s.paletteHint}>{c.hint}</span>
              </button>
            </li>
          ))}
          {found.length === 0 && <li className={s.paletteEmpty}>Ничего не найдено</li>}
        </ul>
      </div>
    </div>
  );
}

export type { FitState };
