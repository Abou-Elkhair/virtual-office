import type { AppState, Task } from '../types'
import { daysFromToday, fmtDate, fmtDateTime } from '../util'

interface Props {
  state: AppState
  tasks: Task[]
  t: (k: string, v?: Record<string, string | number>) => string
  lang: 'ar' | 'en'
  onOpenTask: (id: string) => void
}

export default function Today({ state, tasks, t, lang, onOpenTask }: Props) {
  const open = tasks.filter((x) => x.status !== 'done')
  const overdue = open.filter((x) => daysFromToday(x.dueDate) < 0).sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  const dueToday = open.filter((x) => daysFromToday(x.dueDate) === 0)
  const waiting = open.filter((x) => x.needsOwnerDecision)

  const handoffs = state.tasks
    .flatMap((task) => task.handoffs.map((h) => ({ task, h })))
    .sort((a, b) => b.h.at.localeCompare(a.h.at))
    .slice(0, 6)

  const personName = (id: string) => state.people.find((p) => p.id === id)?.name ?? t('unassigned')

  const renderList = (items: Task[], emptyText: string) => (
    <ul className="today-list">
      {items.length === 0 ? <li className="muted small">{emptyText}</li> : null}
      {items.map((task) => (
        <li key={task.id}>
          <button className="today-item" onClick={() => onOpenTask(task.id)}>
            <span className="today-item-title">{task.title}</span>
            <span className="today-item-meta">
              {personName(task.assigneeId)} · {fmtDate(task.dueDate, lang)}
            </span>
            <span className={`status-pill status-${task.status}`}>{t(`tasks.col.${task.status}`)}</span>
          </button>
        </li>
      ))}
    </ul>
  )

  return (
    <div className="today-page">
      <div className="page-head">
        <div>
          <h1>{t('today.title')}</h1>
          <p className="muted small">{fmtDate(new Date().toISOString().slice(0, 10), lang)}</p>
        </div>
      </div>

      <div className="today-grid">
        <section className="panel panel-overdue">
          <header>
            <h2>{t('today.overdue')}</h2>
            <span className="count">{overdue.length}</span>
          </header>
          {renderList(overdue, t('today.allClear'))}
        </section>
        <section className="panel panel-today">
          <header>
            <h2>{t('today.dueToday')}</h2>
            <span className="count">{dueToday.length}</span>
          </header>
          {renderList(dueToday, t('today.empty'))}
        </section>
        <section className="panel panel-owner">
          <header>
            <h2>{t('today.owner')}</h2>
            <span className="count">{waiting.length}</span>
          </header>
          {renderList(waiting, t('today.ownerEmpty'))}
        </section>
      </div>

      <section className="panel">
        <header>
          <h2>{t('today.handoffs')}</h2>
        </header>
        {handoffs.length === 0 ? (
          <p className="muted small">{t('tasks.noHandoffs')}</p>
        ) : (
          <ul className="handoff-list">
            {handoffs.map(({ task, h }) => (
              <li key={h.id}>
                <div className="handoff-top">
                  <strong>{task.title}</strong>
                  <span className="muted small">{fmtDateTime(h.at, lang)}</span>
                </div>
                <p className="small">
                  {personName(h.fromPersonId)} ← {personName(h.toPersonId)}
                </p>
                <p className="small muted">{h.delivered}</p>
                <p className="small">
                  {t('tasks.next')}: {h.nextStep}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
