import { useState } from 'react'
import { Link } from 'react-router-dom'
import { NetworkGraph } from '../components/NetworkGraph.jsx'
import { ErrorMessage, Loading } from '../components/ui.jsx'
import { useI18n } from '../lib/i18n.jsx'
import { useApi } from '../lib/useApi.js'

export function HomePage() {
  const { t } = useI18n()
  const { data, error, loading, reload } = useApi('/network')
  const [selected, setSelected] = useState(null)
  const breslow = data?.cycles.find((c) => c.name === 'Breslow cycle')

  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <h1>{t('heroTitle')}</h1>
          <p>{t('heroText')}</p>
          <div className="actions">
            <Link className="button" to="/experiments">{t('openExperiments')}</Link>
            <Link className="button quiet" to="/research">{t('readResearch')}</Link>
          </div>
        </div>
        {loading && <Loading />}
        <ErrorMessage error={error} onRetry={reload} />
        {data && (
          <div>
            <NetworkGraph network={data} cycle={selected ? [] : breslow?.species_ids} selectedId={selected}
              onSelect={(id) => setSelected(id === selected ? null : id)} />
            <p className="caption">{t('heroCaption')}</p>
          </div>
        )}
      </section>
      <section className="page story">
        <div><h2>{t('story1Title')}</h2><p>{t('story1')}</p></div>
        <div><h2>{t('story2Title')}</h2><p>{t('story2')}</p></div>
        <div><h2>{t('story3Title')}</h2><p>{t('story3')}</p></div>
      </section>
    </>
  )
}
