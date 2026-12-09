interface Props {
  t: (k: string, v?: Record<string, string | number>) => string
}

const ITEMS = [
  { key: 'integ.calendar', icon: '📅' },
  { key: 'integ.crm', icon: '🗂' },
  { key: 'integ.tasks', icon: '✅' },
  { key: 'integ.files', icon: '📁' },
  { key: 'integ.chat', icon: '💬' },
  { key: 'integ.ai', icon: '🤖' },
]

export default function Integrations({ t }: Props) {
  return (
    <section className="settings-section">
      <header className="section-head">
        <h2>{t('integ.title')}</h2>
      </header>
      <p className="note">{t('integ.note')}</p>
      <div className="integ-grid">
        {ITEMS.map((item) => (
          <div key={item.key} className="integ-card">
            <span className="integ-icon" aria-hidden="true">
              {item.icon}
            </span>
            <div>
              <h3>{t(item.key)}</h3>
              <span className="badge badge-off">{t('integ.off')}</span>
            </div>
            <button className="btn tiny ghost" disabled title={t('integ.connectNote')}>
              {t('integ.connect')}
            </button>
          </div>
        ))}
      </div>
      <p className="note">{t('integ.aiNote')}</p>
    </section>
  )
}
