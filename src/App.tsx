import { useEffect, useMemo, useState } from 'react'
import { useStore } from './store'
import Office3D, { FocusTarget } from './components/Office3D'
import Office2D from './components/Office2D'
import PersonCard from './components/PersonCard'
import TaskBoard from './components/TaskBoard'
import TaskEditor from './components/TaskEditor'
import HandoffModal from './components/HandoffModal'
import Today from './components/Today'
import Leads from './components/Leads'
import Settings from './components/Settings'
import { zoneFor, FIXED } from './layout'
import type { Availability, Lead, PersonRole, Task, TaskStatus } from './types'

type Page = 'office' | 'tasks' | 'today' | 'leads' | 'settings'

function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

export default function App() {
  const { state, update, t, lang, savedAt, resetAll, deleteDemo } = useStore()
  const [page, setPage] = useState<Page>('office')
  const [personId, setPersonId] = useState<string | null>(null)
  const [deptId, setDeptId] = useState<string | null>(null)
  const [focus, setFocus] = useState<FocusTarget | null>(null)
  const [editTask, setEditTask] = useState<Task | null | undefined>(undefined)
  const [transferId, setTransferId] = useState<string | null>(null)
  const [filterDept, setFilterDept] = useState('')
  const [filterPerson, setFilterPerson] = useState('')
  const [webgl] = useState(() => hasWebGL())
  const [narrow, setNarrow] = useState(() => window.innerWidth < 860)
  useEffect(() => {
    const on = () => setNarrow(window.innerWidth < 860)
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])

  const { profile, viewAs } = state
  const isOwner = viewAs.role === 'owner'
  const isClient = viewAs.role === 'client'
  const salesOn = profile.goals.includes('sales')
  const mode = webgl && !narrow ? state.viewMode : '2d'

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    document.documentElement.style.setProperty('--primary', profile.primaryColor)
    document.documentElement.style.setProperty('--accent', profile.accentColor)
    document.title = `${profile.companyName} — ${t('app.name')}`
  }, [lang, profile.primaryColor, profile.accentColor, profile.companyName, t])

  useEffect(() => {
    if (page === 'leads' && (!salesOn || isClient)) setPage('office')
    if (page === 'settings' && !isOwner) setPage('office')
  }, [page, salesOn, isClient, isOwner])

  const visibleTasks = useMemo(() => {
    let list = state.tasks
    if (isClient) list = list.filter((x) => !!viewAs.projectId && x.projectId === viewAs.projectId)
    if (viewAs.role === 'member' && viewAs.personId) {
      const me = state.people.find((p) => p.id === viewAs.personId)
      list = list.filter((x) => x.assigneeId === me?.id || (me && me.departmentIds.includes(x.departmentId)))
    }
    if (filterDept) list = list.filter((x) => x.departmentId === filterDept)
    if (filterPerson) list = list.filter((x) => x.assigneeId === filterPerson)
    return list
  }, [state.tasks, state.people, viewAs, isClient, filterDept, filterPerson])

  const person = state.people.find((p) => p.id === personId) ?? null
  const dept = state.departments.find((d) => d.id === deptId) ?? null

  const saveTask = (task: Task) => {
    update((s) => {
      const exists = s.tasks.some((x) => x.id === task.id)
      return { ...s, tasks: exists ? s.tasks.map((x) => (x.id === task.id ? task : x)) : [...s.tasks, task] }
    })
    setEditTask(undefined)
    setTransferId(null)
  }
  const moveTask = (id: string, status: TaskStatus) =>
    update((s) => ({
      ...s,
      tasks: s.tasks.map((x) => {
        if (x.id !== id) return x
        const now = new Date().toISOString()
        return { ...x, status, updatedAt: now, updates: [...x.updates, { at: now, text: `→ ${t(`tasks.col.${status}`)}` }] }
      }),
    }))
  const deleteTask = (id: string) => update((s) => ({ ...s, tasks: s.tasks.filter((x) => x.id !== id) }))
  const setAvail = (id: string, value: Availability) =>
    update((s) => ({ ...s, people: s.people.map((p) => (p.id === id ? { ...p, availability: value, updatedAt: new Date().toISOString() } : p)) }))
  const saveLead = (lead: Lead) =>
    update((s) => ({ ...s, leads: s.leads.some((l) => l.id === lead.id) ? s.leads.map((l) => (l.id === lead.id ? lead : l)) : [...s.leads, lead] }))
  const deleteLead = (id: string) => update((s) => ({ ...s, leads: s.leads.filter((l) => l.id !== id) }))

  const focusDept = (id: string) => {
    const i = state.departments.findIndex((d) => d.id === id)
    if (i < 0) return
    const z = zoneFor(i, state.departments.length)
    setDeptId(id)
    setFocus({ key: id + Date.now(), x: z.x, z: z.z })
  }
  const resetCam = () => setFocus({ key: 'reset', x: 0, z: -1 })

  const nav: Array<{ id: Page; label: string; show: boolean }> = [
    { id: 'office', label: t('nav.office'), show: true },
    { id: 'tasks', label: isClient ? t('client.tasks') : t('nav.tasks'), show: true },
    { id: 'today', label: t('nav.today'), show: !isClient },
    { id: 'leads', label: t('nav.leads'), show: salesOn && !isClient },
    { id: 'settings', label: t('nav.settings'), show: isOwner },
  ]

  const setViewAs = (role: PersonRole) =>
    update((s) => {
      if (role === 'owner') return { ...s, viewAs: { role } }
      if (role === 'member') {
        const m = s.people.find((p) => p.role === 'member' && p.kind === 'employee') ?? s.people[0]
        return { ...s, viewAs: { role, personId: m?.id } }
      }
      const c = s.people.find((p) => p.role === 'client')
      return { ...s, viewAs: { role, personId: c?.id, projectId: c?.projectId || s.projects[0]?.id } }
    })

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo" style={{ background: profile.primaryColor }}>{profile.logoText || '•'}</span>
          <div>
            <strong>{profile.companyName}</strong>
            <small>{profile.field}</small>
          </div>
        </div>
        <div className="top-actions">
          <label className="field compact inline">
            <span>{t('viewAs.label')}</span>
            <select value={viewAs.role} onChange={(e) => setViewAs(e.target.value as PersonRole)} aria-label={t('viewAs.label')}>
              <option value="owner">{t('viewAs.owner')}</option>
              <option value="member">{t('viewAs.member')}</option>
              <option value="client">{t('viewAs.client')}</option>
            </select>
          </label>
          <span className="saved" title={t('save.storage')}>● {t('save.saved')}{savedAt ? '' : ''}</span>
        </div>
      </header>

      {state.people.some((p) => p.isDemo) ? <div className="demo-banner">{t('demo.banner')}</div> : null}

      <nav className="tabs">
        {nav.filter((n) => n.show).map((n) => (
          <button key={n.id} className={page === n.id ? 'active' : ''} onClick={() => setPage(n.id)}>
            {n.label}
          </button>
        ))}
      </nav>

      <main className="main">
        {page === 'office' && (
          <div className="office-page">
            <div className="office-toolbar">
              <div>
                <h1>{t('office.title')}</h1>
                <p className="muted small">{t('office.hint')}</p>
              </div>
              <div className="segmented">
                <button className={mode === '3d' ? 'active' : ''} disabled={!webgl || narrow} onClick={() => update((s) => ({ ...s, viewMode: '3d' }))}>{t('view.mode3d')}</button>
                <button className={mode === '2d' ? 'active' : ''} onClick={() => update((s) => ({ ...s, viewMode: '2d' }))}>{t('view.mode2d')}</button>
              </div>
            </div>
            <div className="office-layout">
              <aside className="quick-nav">
                <h3>{t('office.nav')}</h3>
                <button className="qn" onClick={() => { setDeptId(null); resetCam() }}>{t('office.all')}</button>
                {state.departments.map((d) => (
                  <button key={d.id} className={`qn ${deptId === d.id ? 'active' : ''}`} onClick={() => focusDept(d.id)}>
                    <i className="dot" style={{ background: d.color }} />{d.name}
                  </button>
                ))}
                <button className="qn" onClick={() => setFocus({ key: 'board' + Date.now(), x: FIXED.board.x, z: -4 })}>{t('office.board')}</button>
                <h3>{t('office.people')}</h3>
                {state.people.map((p) => (
                  <button key={p.id} className="qn" onClick={() => setPersonId(p.id)}>
                    <span className="avatar sm" style={{ background: p.color }}>{p.name.slice(0, 1)}</span>{p.name}
                  </button>
                ))}
              </aside>
              <section className="stage">
                {mode === '3d' ? (
                  <Office3D
                    state={state}
                    selectedDepartmentId={deptId}
                    focus={focus}
                    onSelectPerson={setPersonId}
                    onSelectDepartment={focusDept}
                    onOpenTasks={() => setPage('tasks')}
                    labels={{ reception: t('office.reception'), meeting: t('office.meeting'), board: t('office.board'), tasks: t('tasks.count') }}
                  />
                ) : (
                  <Office2D state={state} t={t} selectedDepartmentId={deptId} onSelectPerson={setPersonId} onSelectDepartment={setDeptId} onOpenTasks={() => setPage('tasks')} />
                )}
                {mode === '3d' ? <button className="btn tiny reset-cam" onClick={resetCam}>{t('office.resetView')}</button> : null}
                {dept ? (
                  <div className="dept-panel">
                    <header>
                      <h3><i className="dot" style={{ background: dept.color }} />{dept.name}</h3>
                      <button className="icon-btn" onClick={() => setDeptId(null)}>×</button>
                    </header>
                    <h4>{t('office.zonePeople')}</h4>
                    <div className="chip-row">
                      {state.people.filter((p) => p.departmentIds.includes(dept.id)).map((p) => (
                        <button key={p.id} className="chip" onClick={() => setPersonId(p.id)}>{p.name}</button>
                      ))}
                    </div>
                    <h4>{t('office.zoneTasks')}</h4>
                    <ul className="mini-tasks">
                      {state.tasks.filter((x) => x.departmentId === dept.id).map((x) => (
                        <li key={x.id}>
                          <button className="link-btn" onClick={() => setEditTask(x)}>{x.title}</button>
                          <span className={`status-pill status-${x.status}`}>{t(`tasks.col.${x.status}`)}</span>
                        </li>
                      ))}
                      {state.tasks.filter((x) => x.departmentId === dept.id).length === 0 ? <li className="muted small">{t('office.noTasks')}</li> : null}
                    </ul>
                  </div>
                ) : null}
              </section>
            </div>
          </div>
        )}

        {page === 'tasks' && (
          <TaskBoard
            state={state}
            tasks={visibleTasks}
            t={t}
            lang={lang}
            canEdit={!isClient}
            filterDept={filterDept}
            filterPerson={filterPerson}
            onFilterDept={setFilterDept}
            onFilterPerson={setFilterPerson}
            onOpenTask={(id) => setEditTask(state.tasks.find((x) => x.id === id) ?? undefined)}
            onNewTask={() => setEditTask(null)}
            onMove={moveTask}
            onTransfer={setTransferId}
            onDelete={deleteTask}
          />
        )}
        {page === 'today' && !isClient && (
          <Today state={state} tasks={visibleTasks} t={t} lang={lang} onOpenTask={(id) => setEditTask(state.tasks.find((x) => x.id === id) ?? undefined)} />
        )}
        {page === 'leads' && salesOn && !isClient && <Leads state={state} t={t} canEdit={isOwner} onSave={saveLead} onDelete={deleteLead} />}
        {page === 'settings' && isOwner && <Settings state={state} t={t} update={update} resetAll={resetAll} deleteDemo={deleteDemo} />}
      </main>

      {person ? (
        <PersonCard
          person={person}
          state={state}
          t={t}
          lang={lang}
          canEdit={isOwner}
          onClose={() => setPersonId(null)}
          onEdit={() => { setPersonId(null); setPage('settings') }}
          onOpenTask={(id) => { setEditTask(state.tasks.find((x) => x.id === id) ?? undefined) }}
          onSetAvailability={setAvail}
        />
      ) : null}
      {editTask !== undefined && !isClient ? <TaskEditor task={editTask} state={state} t={t} onClose={() => setEditTask(undefined)} onSave={saveTask} /> : null}
      {transferId ? (
        <HandoffModal task={state.tasks.find((x) => x.id === transferId)!} state={state} t={t} onClose={() => setTransferId(null)} onSave={saveTask} />
      ) : null}
    </div>
  )
}
