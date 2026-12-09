import type { AppState, Availability, Person, Task } from '../types'
import { fmtDateTime, initials } from '../util'

interface Props {
  person: Person
  state: AppState
  t: (k: string, v?: Record<string, string | number>) => string
  lang: 'ar' | 'en'
  canEdit: boolean
  onClose: () => void
  onEdit: (id: string) => void
  onOpenTask: (id: string) => void
  onSetAvailability: (id: string, value: Availability) => void
}

const AVAIL: Availability[] = ['available', 'busy', 'away']

export default function PersonCard({
  person,
  state,
  t,
  lang,
  canEdit,
  onClose,
  onEdit,
  onOpenTask,
  onSetAvailability,
}: Props) {
  const depts = state.departments.filter((d) => person.departmentIds.includes(d.id))
  const tasks: Task[] = state.tasks.filter((x) => x.assigneeId === person.id && x.status !== 'done')
  const lastUpdate =
    person.updatedAt ||
    tasks.map((x) => x.updatedAt).sort().slice(-1)[0] ||
    ''

  return (
    <div className="card-drawer" role="dialog" aria-label={person.name}>
      <header className="drawer-head">
        <div className="avatar" style={{ background: person.color }}>
          {initials(person.name)}
        </div>
        <div className="drawer-id">
          <h3>{person.name}</h3>
          <p className="muted">{person.title || t('person.none')}</p>
          <div className="chip-row">
            {person.isDemo ? <span className="badge badge-demo">{t('badge.demo')}</span> : null}
            <span className={`badge badge-kind-${person.kind}`}>{t(`person.kind.${person.kind}`)}</span>
            <span className={`badge badge-avail-${person.availability}`}>
              {t(`person.avail.${person.availability}`)}
            </span>
          </div>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label={t('btn.close')}>
          ×
        </button>
      </header>

      <div className="drawer-body">
        <section>
          <h4>{t('person.departments')}</h4>
          <div className="chip-row">
            {depts.length ? (
              depts.map((d) => (
                <span key={d.id} className="chip" style={{ borderColor: d.color }}>
                  <i className="dot" style={{ background: d.color }} />
                  {d.name}
                </span>
              ))
            ) : (
              <span className="muted">{t('undept')}</span>
            )}
          </div>
        </section>

        <section>
          <h4>{t('person.responsibilities')}</h4>
          {person.responsibilities.length ? (
            <ul className="plain-list">
              {person.responsibilities.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          ) : (
            <p className="muted">{t('person.none')}</p>
          )}
        </section>

        <section>
          <h4>{t('person.deliverables')}</h4>
          {person.deliverables.length ? (
            <ul className="deliverables">
              {person.deliverables.map((d, i) => (
                <li key={i}>
                  <span>{d.what}</span>
                  <span className="arrow">←</span>
                  <strong>{d.to || t('person.none')}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">{t('person.none')}</p>
          )}
        </section>

        <section>
          <h4>
            {t('person.tasks')} <span className="count">{tasks.length}</span>
          </h4>
          {tasks.length ? (
            <ul className="mini-tasks">
              {tasks.map((task) => (
                <li key={task.id}>
                  <button className="link-btn" onClick={() => onOpenTask(task.id)}>
                    {task.title}
                  </button>
                  <span className={`status-pill status-${task.status}`}>{t(`tasks.col.${task.status}`)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">{t('person.noTasks')}</p>
          )}
        </section>

        <section>
          <h4>{t('person.lastUpdate')}</h4>
          <p>{lastUpdate ? fmtDateTime(lastUpdate, lang) : t('person.none')}</p>
        </section>

        {person.email ? (
          <section>
            <h4>{t('editor.email')}</h4>
            <p dir="ltr" className="ltr">
              {person.email}
            </p>
          </section>
        ) : null}

        {person.notes ? (
          <section>
            <h4>{t('editor.notes')}</h4>
            <p className="muted">{person.notes}</p>
          </section>
        ) : null}

        <p className="note">{t('person.manualNote')}</p>
        {person.isDemo ? <p className="note">{t('person.demoNote')}</p> : null}
        {person.kind === 'ai' ? <p className="note warn">{t('integ.aiNote')}</p> : null}
      </div>

      <footer className="drawer-foot">
        {canEdit ? (
          <>
            <label className="field compact">
              <span>{t('person.availability')}</span>
              <select
                value={person.availability}
                onChange={(e) => onSetAvailability(person.id, e.target.value as Availability)}
              >
                {AVAIL.map((a) => (
                  <option key={a} value={a}>
                    {t(`person.avail.${a}`)}
                  </option>
                ))}
              </select>
            </label>
            <button className="btn" onClick={() => onEdit(person.id)}>
              {t('person.edit')}
            </button>
          </>
        ) : null}
        <button className="btn ghost" onClick={onClose}>
          {t('btn.close')}
        </button>
      </footer>
    </div>
  )
}
