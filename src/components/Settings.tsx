import { useState } from 'react'
import Modal from './Modal'
import Integrations from './Integrations'
import type { AppState, Availability, BusinessProfile, Department, Goal, Person, PersonKind, PersonRole, Project } from '../types'
import { DEMO_COLORS } from '../seed'
import { download, lines, uid } from '../util'

interface Props {
  state: AppState
  t: (k: string, v?: Record<string, string | number>) => string
  update: (recipe: (s: AppState) => AppState) => void
  resetAll: () => void
  deleteDemo: () => void
}

const KINDS: PersonKind[] = ['employee', 'persona', 'ai']
const ROLES: PersonRole[] = ['owner', 'member', 'client']
const AVAILS: Availability[] = ['available', 'busy', 'away']
const GOALS: Goal[] = ['delivery', 'team', 'sales', 'clients']

function PersonEditor({
  person,
  state,
  t,
  onClose,
  onSave,
}: {
  person: Person | null
  state: AppState
  t: Props['t']
  onClose: () => void
  onSave: (p: Person) => void
}) {
  const [draft, setDraft] = useState<Person>(
    person ?? {
      id: uid('p'),
      name: '',
      title: '',
      departmentIds: [],
      responsibilities: [],
      deliverables: [],
      kind: 'employee',
      role: 'member',
      availability: 'available',
      color: DEMO_COLORS[state.people.length % DEMO_COLORS.length],
      email: '',
      projectId: '',
      notes: '',
      isDemo: false,
      updatedAt: new Date().toISOString(),
    },
  )
  const [resp, setResp] = useState(person ? person.responsibilities.join('\n') : '')
  const [error, setError] = useState('')
  const set = <K extends keyof Person>(key: K, value: Person[K]) => setDraft((d) => ({ ...d, [key]: value }))

  const submit = () => {
    if (!draft.name.trim()) {
      setError(t('editor.nameRequired'))
      return
    }
    onSave({
      ...draft,
      name: draft.name.trim(),
      title: draft.title.trim(),
      responsibilities: lines(resp),
      deliverables: draft.deliverables.filter((d) => d.what.trim() || d.to.trim()),
      updatedAt: new Date().toISOString(),
    })
  }

  return (
    <Modal
      title={person ? t('editor.editPerson') : t('editor.newPerson')}
      onClose={onClose}
      size="lg"
      footer={
        <>
          <button className="btn primary" onClick={submit}>{t('btn.save')}</button>
          <button className="btn ghost" onClick={onClose}>{t('btn.cancel')}</button>
        </>
      }
    >
      <div className="form-grid">
        <label className="field">
          <span>{t('editor.name')}</span>
          <input value={draft.name} onChange={(e) => set('name', e.target.value)} autoFocus />
        </label>
        <label className="field">
          <span>{t('editor.title')}</span>
          <input value={draft.title} onChange={(e) => set('title', e.target.value)} />
        </label>
        <label className="field">
          <span>{t('editor.kind')}</span>
          <select value={draft.kind} onChange={(e) => set('kind', e.target.value as PersonKind)}>
            {KINDS.map((k) => <option key={k} value={k}>{t(`person.kind.${k}`)}</option>)}
          </select>
        </label>
        <label className="field">
          <span>{t('editor.role')}</span>
          <select value={draft.role} onChange={(e) => set('role', e.target.value as PersonRole)}>
            {ROLES.map((r) => <option key={r} value={r}>{t(`editor.role.${r}`)}</option>)}
          </select>
        </label>
        <label className="field">
          <span>{t('person.availability')}</span>
          <select value={draft.availability} onChange={(e) => set('availability', e.target.value as Availability)}>
            {AVAILS.map((a) => <option key={a} value={a}>{t(`person.avail.${a}`)}</option>)}
          </select>
        </label>
        <label className="field">
          <span>{t('editor.color')}</span>
          <input type="color" value={draft.color} onChange={(e) => set('color', e.target.value)} />
        </label>
        <div className="field span-2">
          <span>{t('editor.departments')}</span>
          <div className="chip-row">
            {state.departments.map((d) => {
              const active = draft.departmentIds.includes(d.id)
              return (
                <button
                  key={d.id}
                  type="button"
                  className={`toggle-chip ${active ? 'active' : ''}`}
                  onClick={() =>
                    set('departmentIds', active ? draft.departmentIds.filter((x) => x !== d.id) : [...draft.departmentIds, d.id])
                  }
                >
                  <i className="dot" style={{ background: d.color }} />
                  {d.name}
                </button>
              )
            })}
            {state.departments.length === 0 ? <span className="muted small">{t('settings.noDepartments')}</span> : null}
          </div>
        </div>
        <label className="field span-2">
          <span>{t('editor.responsibilities')}</span>
          <textarea rows={3} value={resp} onChange={(e) => setResp(e.target.value)} />
        </label>
        <div className="field span-2">
          <span>{t('editor.deliverables')}</span>
          <div className="deliverable-rows">
            {draft.deliverables.map((d, i) => (
              <div className="deliverable-row" key={i}>
                <input
                  placeholder={t('editor.what')}
                  value={d.what}
                  onChange={(e) => {
                    const next = [...draft.deliverables]
                    next[i] = { ...next[i], what: e.target.value }
                    set('deliverables', next)
                  }}
                />
                <input
                  placeholder={t('editor.to')}
                  value={d.to}
                  onChange={(e) => {
                    const next = [...draft.deliverables]
                    next[i] = { ...next[i], to: e.target.value }
                    set('deliverables', next)
                  }}
                />
                <button type="button" className="icon-btn" onClick={() => set('deliverables', draft.deliverables.filter((_, idx) => idx !== i))}>×</button>
              </div>
            ))}
            <button type="button" className="btn tiny" onClick={() => set('deliverables', [...draft.deliverables, { what: '', to: '' }])}>
              + {t('editor.addDeliverable')}
            </button>
          </div>
        </div>
        <label className="field">
          <span>{t('editor.email')}</span>
          <input value={draft.email} onChange={(e) => set('email', e.target.value)} dir="ltr" />
        </label>
        <label className="field">
          <span>{t('editor.project')}</span>
          <select value={draft.projectId ?? ''} onChange={(e) => set('projectId', e.target.value)}>
            <option value="">—</option>
            {state.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <label className="field span-2">
          <span>{t('editor.notes')}</span>
          <textarea rows={2} value={draft.notes} onChange={(e) => set('notes', e.target.value)} />
        </label>
      </div>
      {error ? <p className="error">{error}</p> : null}
    </Modal>
  )
}

export default function Settings({ state, t, update, resetAll, deleteDemo }: Props) {
  const [editingPerson, setEditingPerson] = useState<Person | null | undefined>(undefined)
  const [message, setMessage] = useState('')
  const profile = state.profile

  const setProfile = (patch: Partial<BusinessProfile>) =>
    update((s) => ({ ...s, profile: { ...s.profile, ...patch } }))

  const toggleGoal = (goal: Goal) =>
    update((s) => ({
      ...s,
      profile: {
        ...s.profile,
        goals: s.profile.goals.includes(goal) ? s.profile.goals.filter((g) => g !== goal) : [...s.profile.goals, goal],
      },
    }))

  const savePerson = (person: Person) => {
    update((s) => {
      const exists = s.people.some((p) => p.id === person.id)
      return { ...s, people: exists ? s.people.map((p) => (p.id === person.id ? person : p)) : [...s.people, person] }
    })
    setEditingPerson(undefined)
  }

  const removePerson = (id: string) => {
    if (!window.confirm(t('settings.deletePersonConfirm'))) return
    update((s) => ({
      ...s,
      people: s.people.filter((p) => p.id !== id),
      tasks: s.tasks.map((task) => (task.assigneeId === id ? { ...task, assigneeId: '' } : task)),
    }))
  }

  const addDepartment = () => {
    const dept: Department = {
      id: uid('dept'),
      name: t('editor.newDept'),
      color: DEMO_COLORS[state.departments.length % DEMO_COLORS.length],
      isDemo: false,
    }
    update((s) => ({ ...s, departments: [...s.departments, dept] }))
  }

  const patchDepartment = (id: string, patch: Partial<Department>) =>
    update((s) => ({ ...s, departments: s.departments.map((d) => (d.id === id ? { ...d, ...patch } : d)) }))

  const removeDepartment = (id: string) => {
    if (!window.confirm(t('settings.deleteDeptConfirm'))) return
    update((s) => ({
      ...s,
      departments: s.departments.filter((d) => d.id !== id),
      people: s.people.map((p) => ({ ...p, departmentIds: p.departmentIds.filter((x) => x !== id) })),
      tasks: s.tasks.map((task) => (task.departmentId === id ? { ...task, departmentId: '' } : task)),
    }))
  }

  const addProject = () => {
    const project: Project = { id: uid('prj'), name: t('settings.projectName'), isDemo: false }
    update((s) => ({ ...s, projects: [...s.projects, project] }))
  }
  const patchProject = (id: string, name: string) =>
    update((s) => ({ ...s, projects: s.projects.map((p) => (p.id === id ? { ...p, name } : p)) }))
  const removeProject = (id: string) =>
    update((s) => ({ ...s, projects: s.projects.filter((p) => p.id !== id) }))

  const onDeleteDemo = () => {
    if (!window.confirm(t('settings.deleteDemoConfirm'))) return
    deleteDemo()
    setMessage(t('settings.demoDeleted'))
  }

  return (
    <div className="settings-page">
      <div className="page-head">
        <div>
          <h1>{t('settings.title')}</h1>
          <p className="muted small">{t('settings.savedHint')}</p>
        </div>
      </div>
      {message ? <p className="note ok">{message}</p> : null}

      <section className="settings-section">
        <header className="section-head"><h2>{t('settings.profile')}</h2></header>
        <div className="form-grid">
          <label className="field">
            <span>{t('settings.company')}</span>
            <input value={profile.companyName} onChange={(e) => setProfile({ companyName: e.target.value })} />
          </label>
          <label className="field">
            <span>{t('settings.field')}</span>
            <input value={profile.field} placeholder={t('settings.field.placeholder')} onChange={(e) => setProfile({ field: e.target.value })} />
          </label>
          <div className="field span-2">
            <span>{t('settings.users')}</span>
            <div className="segmented">
              {(['solo', 'team', 'team_clients'] as const).map((mode) => (
                <button key={mode} className={profile.usersMode === mode ? 'active' : ''} onClick={() => setProfile({ usersMode: mode })}>
                  {t(`settings.users.${mode}`)}
                </button>
              ))}
            </div>
            {profile.usersMode === 'solo' ? <p className="note">{t('settings.soloHint')}</p> : null}
          </div>
          <div className="field span-2">
            <span>{t('settings.goals')}</span>
            <div className="chip-row">
              {GOALS.map((goal) => (
                <button key={goal} className={`toggle-chip ${profile.goals.includes(goal) ? 'active' : ''}`} onClick={() => toggleGoal(goal)}>
                  {t(`settings.goal.${goal}`)}
                </button>
              ))}
            </div>
          </div>
          <label className="field">
            <span>{t('settings.language')}</span>
            <select value={profile.language} onChange={(e) => setProfile({ language: e.target.value as 'ar' | 'en' })}>
              <option value="ar">{t('settings.lang.ar')}</option>
              <option value="en">{t('settings.lang.en')}</option>
            </select>
          </label>
          <label className="field">
            <span>{t('settings.logo')}</span>
            <input value={profile.logoText} maxLength={12} onChange={(e) => setProfile({ logoText: e.target.value })} />
          </label>
          <label className="field">
            <span>{t('settings.primary')}</span>
            <input type="color" value={profile.primaryColor} onChange={(e) => setProfile({ primaryColor: e.target.value })} />
          </label>
          <label className="field">
            <span>{t('settings.accent')}</span>
            <input type="color" value={profile.accentColor} onChange={(e) => setProfile({ accentColor: e.target.value })} />
          </label>
        </div>
      </section>

      <section className="settings-section">
        <header className="section-head">
          <h2>{t('settings.departments')}</h2>
          <button className="btn tiny" onClick={addDepartment}>+ {t('settings.addDepartment')}</button>
        </header>
        {state.departments.length === 0 ? <p className="note">{t('settings.noDepartments')}</p> : null}
        <ul className="row-list">
          {state.departments.map((dept) => (
            <li key={dept.id} className="row-item">
              <input className="inline-color" type="color" value={dept.color} onChange={(e) => patchDepartment(dept.id, { color: e.target.value })} aria-label={t('settings.deptColor')} />
              <input value={dept.name} onChange={(e) => patchDepartment(dept.id, { name: e.target.value })} aria-label={t('settings.deptName')} />
              {dept.isDemo ? <span className="badge badge-demo">{t('badge.demo')}</span> : null}
              <span className="muted small">{state.people.filter((p) => p.departmentIds.includes(dept.id)).length}</span>
              <button className="btn tiny ghost danger" onClick={() => removeDepartment(dept.id)}>{t('btn.delete')}</button>
            </li>
          ))}
        </ul>
      </section>

      <section className="settings-section">
        <header className="section-head">
          <h2>{t('settings.people')}</h2>
          <button className="btn tiny" onClick={() => setEditingPerson(null)}>+ {t('settings.addPerson')}</button>
        </header>
        <ul className="row-list">
          {state.people.map((person) => (
            <li key={person.id} className="row-item">
              <span className="avatar sm" style={{ background: person.color }}>{person.name.slice(0, 1)}</span>
              <div className="row-grow">
                <strong>{person.name}</strong>
                <span className="muted small">{person.title}</span>
              </div>
              <span className={`badge badge-kind-${person.kind}`}>{t(`person.kind.${person.kind}`)}</span>
              <span className={`badge badge-avail-${person.availability}`}>{t(`person.avail.${person.availability}`)}</span>
              {person.isDemo ? <span className="badge badge-demo">{t('badge.demo')}</span> : null}
              <button className="btn tiny" onClick={() => setEditingPerson(person)}>{t('btn.edit')}</button>
              <button className="btn tiny ghost danger" onClick={() => removePerson(person.id)}>{t('btn.delete')}</button>
            </li>
          ))}
        </ul>
      </section>

      <section className="settings-section">
        <header className="section-head">
          <h2>{t('settings.projects')}</h2>
          <button className="btn tiny" onClick={addProject}>+ {t('settings.addProject')}</button>
        </header>
        <ul className="row-list">
          {state.projects.map((project) => (
            <li key={project.id} className="row-item">
              <input value={project.name} onChange={(e) => patchProject(project.id, e.target.value)} aria-label={t('settings.projectName')} />
              {project.isDemo ? <span className="badge badge-demo">{t('badge.demo')}</span> : null}
              <button className="btn tiny ghost danger" onClick={() => removeProject(project.id)}>{t('btn.delete')}</button>
            </li>
          ))}
        </ul>
      </section>

      <Integrations t={t} />

      <section className="settings-section">
        <header className="section-head"><h2>{t('settings.data')}</h2></header>
        <p className="note">{t('settings.deleteDemoHint')}</p>
        <div className="button-row">
          <button className="btn danger" onClick={onDeleteDemo}>{t('settings.deleteDemo')}</button>
          <button className="btn" onClick={() => download('virtual-office.json', JSON.stringify(state, null, 2))}>{t('settings.export')}</button>
          <button className="btn ghost" onClick={() => { if (window.confirm(t('settings.resetConfirm'))) resetAll() }}>{t('settings.reset')}</button>
        </div>
      </section>

      {editingPerson !== undefined ? (
        <PersonEditor person={editingPerson} state={state} t={t} onClose={() => setEditingPerson(undefined)} onSave={savePerson} />
      ) : null}
    </div>
  )
}
