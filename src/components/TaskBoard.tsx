import type { AppState, Task, TaskStatus } from '../types'
import { daysFromToday, fmtDate } from '../util'

const COLUMNS: TaskStatus[] = ['new', 'in_progress', 'in_review', 'done']

interface Props {
  state: AppState
  tasks: Task[]
  t: (k: string, v?: Record<string, string | number>) => string
  lang: 'ar' | 'en'
  canEdit: boolean
  filterDept: string
  filterPerson: string
  onFilterDept: (id: string) => void
  onFilterPerson: (id: string) => void
  onOpenTask: (id: string) => void
  onNewTask: () => void
  onMove: (id: string, status: TaskStatus) => void
  onTransfer: (id: string) => void
  onDelete: (id: string) => void
}

function dueClass(task: Task): string {
  if (task.status === 'done') return 'due due-done'
  const diff = daysFromToday(task.dueDate)
  if (diff < 0) return 'due due-overdue'
  if (diff === 0) return 'due due-today'
  return 'due'
}

export default function TaskBoard({
  state,
  tasks,
  t,
  lang,
  canEdit,
  filterDept,
  filterPerson,
  onFilterDept,
  onFilterPerson,
  onOpenTask,
  onNewTask,
  onMove,
  onTransfer,
  onDelete,
}: Props) {
  const personName = (id: string) => state.people.find((p) => p.id === id)?.name ?? t('unassigned')
  const deptName = (id: string) => state.departments.find((d) => d.id === id)?.name ?? t('undept')
  const projectName = (id: string) => state.projects.find((p) => p.id === id)?.name ?? '—'

  return (
    <div className="tasks-page">
      <div className="page-head">
        <div>
          <h1>{t('tasks.title')}</h1>
          <p className="muted small">
            {tasks.length} {t('tasks.count')}
          </p>
        </div>
        <div className="page-actions">
          <label className="field compact">
            <span>{t('tasks.filterDept')}</span>
            <select value={filterDept} onChange={(e) => onFilterDept(e.target.value)}>
              <option value="">{t('tasks.all')}</option>
              {state.departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field compact">
            <span>{t('tasks.filterPerson')}</span>
            <select value={filterPerson} onChange={(e) => onFilterPerson(e.target.value)}>
              <option value="">{t('tasks.all')}</option>
              {state.people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          {canEdit ? (
            <button className="btn primary" onClick={onNewTask}>
              + {t('tasks.new')}
            </button>
          ) : null}
        </div>
      </div>

      <div className="board">
        {COLUMNS.map((col) => {
          const items = tasks.filter((x) => x.status === col)
          return (
            <section key={col} className={`board-col col-${col}`}>
              <header className="board-col-head">
                <h2>{t(`tasks.col.${col}`)}</h2>
                <span className="count">{items.length}</span>
              </header>
              <div className="board-col-body">
                {items.length === 0 ? <p className="muted small empty-col">{t('tasks.empty')}</p> : null}
                {items.map((task) => (
                  <article key={task.id} className="task-card">
                    <div className="task-card-top">
                      <h3>{task.title}</h3>
                      {task.needsOwnerDecision && task.status !== 'done' ? (
                        <span className="badge badge-warn">{t('tasks.field.ownerDecision')}</span>
                      ) : null}
                    </div>
                    <p className="muted small task-sub">
                      {projectName(task.projectId)} · {deptName(task.departmentId)}
                    </p>
                    <div className="task-meta">
                      <span className="chip chip-sm">{personName(task.assigneeId)}</span>
                      <span className={dueClass(task)}>{fmtDate(task.dueDate, lang)}</span>
                    </div>
                    {task.requiredOutput ? <p className="task-output">{task.requiredOutput}</p> : null}
                    <div className="task-actions">
                      <button className="btn tiny" onClick={() => onOpenTask(task.id)}>
                        {t('tasks.open')}
                      </button>
                      {canEdit ? (
                        <>
                          {col === 'new' || col === 'in_progress' ? (
                            <button className="btn tiny" onClick={() => onMove(task.id, 'in_review')}>
                              {t('tasks.moveToReview')}
                            </button>
                          ) : null}
                          {col === 'in_review' ? (
                            <button className="btn tiny primary" onClick={() => onMove(task.id, 'done')}>
                              {t('tasks.complete')}
                            </button>
                          ) : null}
                          {col === 'done' ? (
                            <button className="btn tiny" onClick={() => onMove(task.id, 'in_progress')}>
                              {t('tasks.reopen')}
                            </button>
                          ) : null}
                          <button className="btn tiny ghost" onClick={() => onTransfer(task.id)}>
                            {t('tasks.transfer')}
                          </button>
                          <button
                            className="btn tiny ghost danger"
                            onClick={() => {
                              if (window.confirm(t('tasks.deleteConfirm'))) onDelete(task.id)
                            }}
                          >
                            {t('btn.delete')}
                          </button>
                        </>
                      ) : null}
                    </div>
                    {task.handoffs.length ? (
                      <p className="handoff-hint">
                        ↪ {task.handoffs[task.handoffs.length - 1].nextStep}
                      </p>
                    ) : null}
                  </article>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
