import type { AppState, Lead, LeadStage } from '../types'
import { addDaysISO, todayISO, uid } from '../util'

const STAGES: LeadStage[] = ['new', 'contacted', 'proposal', 'won', 'lost']

interface Props {
  state: AppState
  t: (k: string, v?: Record<string, string | number>) => string
  canEdit: boolean
  onSave: (lead: Lead) => void
  onDelete: (id: string) => void
}

export default function Leads({ state, t, canEdit, onSave, onDelete }: Props) {
  const add = () => {
    onSave({
      id: uid('l'),
      name: '',
      company: '',
      stage: 'new',
      lastContact: todayISO(),
      nextAction: '',
      nextActionDate: addDaysISO(3),
      isDemo: false,
    })
  }

  return (
    <div className="leads-page">
      <div className="page-head">
        <div>
          <h1>{t('leads.title')}</h1>
          <p className="muted small">{state.leads.length}</p>
        </div>
        {canEdit ? (
          <button className="btn primary" onClick={add}>
            + {t('leads.add')}
          </button>
        ) : null}
      </div>

      {state.leads.length === 0 ? (
        <p className="note">{t('leads.empty')}</p>
      ) : (
        <div className="table-wrap">
          <table className="leads-table">
            <thead>
              <tr>
                <th>{t('leads.name')}</th>
                <th>{t('leads.company')}</th>
                <th>{t('leads.stage')}</th>
                <th>{t('leads.lastContact')}</th>
                <th>{t('leads.nextAction')}</th>
                <th>{t('leads.nextDate')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {state.leads.map((lead) => {
                const late =
                  lead.nextActionDate < todayISO() && lead.stage !== 'won' && lead.stage !== 'lost'
                return (
                  <tr key={lead.id} className={late ? 'row-late' : ''}>
                    <td>
                      {canEdit ? (
                        <input
                          value={lead.name}
                          placeholder={t('leads.name')}
                          onChange={(e) => onSave({ ...lead, name: e.target.value })}
                        />
                      ) : (
                        lead.name
                      )}
                      {lead.isDemo ? <span className="badge badge-demo">{t('badge.demo')}</span> : null}
                    </td>
                    <td>
                      {canEdit ? (
                        <input
                          value={lead.company}
                          placeholder={t('leads.company')}
                          onChange={(e) => onSave({ ...lead, company: e.target.value })}
                        />
                      ) : (
                        lead.company
                      )}
                    </td>
                    <td>
                      <select
                        value={lead.stage}
                        disabled={!canEdit}
                        onChange={(e) => onSave({ ...lead, stage: e.target.value as LeadStage })}
                      >
                        {STAGES.map((s) => (
                          <option key={s} value={s}>
                            {t(`leads.stage.${s}`)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        type="date"
                        value={lead.lastContact}
                        disabled={!canEdit}
                        onChange={(e) => onSave({ ...lead, lastContact: e.target.value })}
                      />
                    </td>
                    <td>
                      {canEdit ? (
                        <input
                          value={lead.nextAction}
                          placeholder={t('leads.nextAction')}
                          onChange={(e) => onSave({ ...lead, nextAction: e.target.value })}
                        />
                      ) : (
                        lead.nextAction
                      )}
                    </td>
                    <td>
                      <input
                        type="date"
                        value={lead.nextActionDate}
                        disabled={!canEdit}
                        onChange={(e) => onSave({ ...lead, nextActionDate: e.target.value })}
                      />
                    </td>
                    <td>
                      {canEdit ? (
                        <button className="btn tiny ghost danger" onClick={() => onDelete(lead.id)}>
                          {t('btn.delete')}
                        </button>
                      ) : null}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
