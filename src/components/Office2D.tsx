import type { AppState } from '../types'

interface Props {
  state: AppState
  t: (k: string, v?: Record<string, string | number>) => string
  selectedDepartmentId: string | null
  onSelectPerson: (id: string) => void
  onSelectDepartment: (id: string) => void
  onOpenTasks: () => void
}

export default function Office2D({
  state,
  t,
  selectedDepartmentId,
  onSelectPerson,
  onSelectDepartment,
  onOpenTasks,
}: Props) {
  const openTasks = (deptId: string) =>
    state.tasks.filter((x) => x.departmentId === deptId && x.status !== 'done').length

  return (
    <div className="office2d">
      <div className="map-grid">
        <div className="map-zone map-fixed">
          <div className="map-zone-head">
            <h3>{t('office.reception')}</h3>
          </div>
          <p className="muted small">{t('office.mapTitle')}</p>
        </div>

        <div className="map-zone map-fixed map-board" onClick={onOpenTasks} role="button" tabIndex={0}>
          <div className="map-zone-head">
            <h3>{t('office.board')}</h3>
          </div>
          <p className="muted small">
            {state.tasks.length} {t('tasks.count')}
          </p>
        </div>

        <div className="map-zone map-fixed">
          <div className="map-zone-head">
            <h3>{t('office.meeting')}</h3>
          </div>
          <p className="muted small">{t('office.mapTitle')}</p>
        </div>

        {state.departments.map((dept) => {
          const people = state.people.filter((p) => p.departmentIds.includes(dept.id))
          const count = openTasks(dept.id)
          return (
            <div
              key={dept.id}
              className={`map-zone ${selectedDepartmentId === dept.id ? 'selected' : ''}`}
              style={{ borderColor: dept.color }}
              onClick={() => onSelectDepartment(dept.id)}
            >
              <div className="map-zone-head">
                <h3>
                  <i className="dot" style={{ background: dept.color }} />
                  {dept.name}
                </h3>
                <span className="count">
                  {count} {t('tasks.count')}
                </span>
              </div>
              <div className="people-chips">
                {people.length ? (
                  people.map((p) => (
                    <button
                      key={p.id}
                      className="person-chip"
                      onClick={(e) => {
                        e.stopPropagation()
                        onSelectPerson(p.id)
                      }}
                    >
                      <span className="avatar sm" style={{ background: p.color }}>
                        {p.name.slice(0, 1)}
                      </span>
                      <span className="person-chip-name">{p.name}</span>
                    </button>
                  ))
                ) : (
                  <span className="muted small">{t('office.emptyPeople')}</span>
                )}
              </div>
            </div>
          )
        })}
      </div>
      {state.departments.length === 0 ? <p className="note">{t('office.empty')}</p> : null}
    </div>
  )
}
