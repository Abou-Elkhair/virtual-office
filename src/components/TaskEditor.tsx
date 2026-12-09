import { useState } from 'react'
import Modal from './Modal'
import type { AppState, Task, TaskStatus } from '../types'
import { todayISO, uid } from '../util'

interface Props {
  task: Task | null
  state: AppState
  t: (k: string, v?: Record<string, string | number>) => string
  onClose: () => void
  onSave: (task: Task) => void
}

const STATUSES: TaskStatus[] = ['new', 'in_progress', 'in_review', 'done']

export default function TaskEditor({ task, state, t, onClose, onSave }: Props) {
  const [title, setTitle] = useState(task?.title ?? '')
  const [projectId, setProjectId] = useState(task?.projectId ?? state.projects[0]?.id ?? '')
  const [assigneeId, setAssigneeId] = useState(task?.assigneeId ?? '')
  const [departmentId, setDepartmentId] = useState(task?.departmentId ?? '')
  const [dueDate, setDueDate] = useState(task?.dueDate ?? todayISO())
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? 'new')
  const [requiredOutput, setRequiredOutput] = useState(task?.requiredOutput ?? '')
  const [needsOwnerDecision, setNeedsOwnerDecision] = useState(task?.needsOwnerDecision ?? false)
  const [error, setError] = useState('')

  const submit = () => {
    if (!title.trim()) {
      setError(t('editor.nameRequired'))
      return
    }
    const now = new Date().toISOString()
    const assignee = state.people.find((p) => p.id === assigneeId)
    const dept = departmentId || assignee?.departmentIds[0] || ''
    const next: Task = task
      ? {
          ...task,
          title: title.trim(),
          projectId,
          assigneeId,
          departmentId: dept,
          dueDate,
          status,
          requiredOutput: requiredOutput.trim(),
          needsOwnerDecision,
          updatedAt: now,
          updates: [...task.updates, { at: now, text: 'تم تعديل المهمة' }],
        }
      : {
          id: uid('t'),
          title: title.trim(),
          projectId,
          assigneeId,
          departmentId: dept,
          dueDate,
          status,
          requiredOutput: requiredOutput.trim(),
          needsOwnerDecision,
          handoffs: [],
          updates: [{ at: now, text: 'تم إنشاء المهمة' }],
          isDemo: false,
          createdAt: now,
          updatedAt: now,
        }
    onSave(next)
  }

  return (
    <Modal
      title={task ? t('editor.editTask') : t('editor.newTask')}
      onClose={onClose}
      footer={
        <>
          <button className="btn primary" onClick={submit}>
            {t('btn.save')}
          </button>
          <button className="btn ghost" onClick={onClose}>
            {t('btn.cancel')}
          </button>
        </>
      }
    >
      <div className="form-grid">
        <label className="field span-2">
          <span>{t('tasks.field.title')}</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
        </label>
        <label className="field">
          <span>{t('tasks.field.project')}</span>
          <select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">—</option>
            {state.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{t('tasks.field.assignee')}</span>
          <select
            value={assigneeId}
            onChange={(e) => {
              setAssigneeId(e.target.value)
              const person = state.people.find((p) => p.id === e.target.value)
              if (person && !departmentId) setDepartmentId(person.departmentIds[0] ?? '')
            }}
          >
            <option value="">{t('unassigned')}</option>
            {state.people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{t('tasks.field.department')}</span>
          <select value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
            <option value="">{t('undept')}</option>
            {state.departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{t('tasks.field.due')}</span>
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </label>
        <label className="field">
          <span>{t('tasks.field.status')}</span>
          <select value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`tasks.col.${s}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="field span-2">
          <span>{t('tasks.field.output')}</span>
          <input value={requiredOutput} onChange={(e) => setRequiredOutput(e.target.value)} />
        </label>
        <label className="checkbox span-2">
          <input
            type="checkbox"
            checked={needsOwnerDecision}
            onChange={(e) => setNeedsOwnerDecision(e.target.checked)}
          />
          <span>{t('tasks.field.ownerDecision')}</span>
        </label>
      </div>
      {error ? <p className="error">{error}</p> : null}

      {task && task.handoffs.length ? (
        <section className="handoff-log">
          <h4>{t('tasks.history')}</h4>
          <ol>
            {task.handoffs.map((h) => {
              const from = state.people.find((p) => p.id === h.fromPersonId)?.name ?? '—'
              const to = state.people.find((p) => p.id === h.toPersonId)?.name ?? '—'
              return (
                <li key={h.id}>
                  <p>
                    <strong>{from}</strong> ← <strong>{to}</strong>
                  </p>
                  <p className="muted small">{h.delivered}</p>
                  <p className="small">
                    {t('tasks.next')}: {h.nextStep}
                  </p>
                </li>
              )
            })}
          </ol>
        </section>
      ) : null}
    </Modal>
  )
}
