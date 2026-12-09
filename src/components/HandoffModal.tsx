import { useState } from 'react'
import Modal from './Modal'
import type { AppState, Task } from '../types'
import { uid } from '../util'

interface Props {
  task: Task
  state: AppState
  t: (k: string, v?: Record<string, string | number>) => string
  onClose: () => void
  onSave: (task: Task) => void
}

export default function HandoffModal({ task, state, t, onClose, onSave }: Props) {
  const [toDepartmentId, setToDepartmentId] = useState(
    state.departments.find((d) => d.id !== task.departmentId)?.id ?? task.departmentId,
  )
  const candidates = state.people.filter((p) => p.departmentIds.includes(toDepartmentId))
  const [toPersonId, setToPersonId] = useState(candidates[0]?.id ?? '')
  const [delivered, setDelivered] = useState('')
  const [nextStep, setNextStep] = useState('')
  const [error, setError] = useState('')

  const fromPerson = state.people.find((p) => p.id === task.assigneeId)
  const fromDept = state.departments.find((d) => d.id === task.departmentId)

  const submit = () => {
    if (!delivered.trim() || !nextStep.trim()) {
      setError(t('handoff.required'))
      return
    }
    const now = new Date().toISOString()
    const handoff = {
      id: uid('h'),
      at: now,
      fromPersonId: task.assigneeId,
      fromDepartmentId: task.departmentId,
      toPersonId: toPersonId,
      toDepartmentId,
      delivered: delivered.trim(),
      nextStep: nextStep.trim(),
    }
    onSave({
      ...task,
      departmentId: toDepartmentId,
      assigneeId: toPersonId || task.assigneeId,
      handoffs: [...task.handoffs, handoff],
      updatedAt: now,
      updates: [...task.updates, { at: now, text: `تحويل إلى ${state.departments.find((d) => d.id === toDepartmentId)?.name ?? ''}` }],
    })
  }

  return (
    <Modal
      title={t('handoff.title')}
      subtitle={task.title}
      onClose={onClose}
      footer={
        <>
          <button className="btn primary" onClick={submit}>
            {t('handoff.save')}
          </button>
          <button className="btn ghost" onClick={onClose}>
            {t('btn.cancel')}
          </button>
        </>
      }
    >
      <p className="muted small">
        {t('handoff.from')}: <strong>{fromPerson?.name ?? t('unassigned')}</strong> ·{' '}
        {fromDept?.name ?? t('undept')}
      </p>
      <div className="form-grid">
        <label className="field">
          <span>{t('handoff.toDept')}</span>
          <select
            value={toDepartmentId}
            onChange={(e) => {
              setToDepartmentId(e.target.value)
              const first = state.people.find((p) => p.departmentIds.includes(e.target.value))
              setToPersonId(first?.id ?? '')
            }}
          >
            {state.departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{t('handoff.toPerson')}</span>
          <select value={toPersonId} onChange={(e) => setToPersonId(e.target.value)}>
            <option value="">{t('unassigned')}</option>
            {(candidates.length ? candidates : state.people).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field span-2">
          <span>{t('handoff.delivered')}</span>
          <textarea rows={3} value={delivered} onChange={(e) => setDelivered(e.target.value)} />
        </label>
        <label className="field span-2">
          <span>{t('handoff.nextStep')}</span>
          <textarea rows={2} value={nextStep} onChange={(e) => setNextStep(e.target.value)} />
        </label>
      </div>
      {error ? <p className="error">{error}</p> : null}
    </Modal>
  )
}
