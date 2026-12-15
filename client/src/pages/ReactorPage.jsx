import { Link, useSearchParams } from 'react-router-dom'
import { ErrorMessage, Fate, Loading } from '../components/ui.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useI18n } from '../lib/i18n.jsx'
import { useApi } from '../lib/useApi.js'

export function ReactorPage() {
  const { t } = useI18n()
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const scopes = ['public', ...(user ? ['mine'] : []), ...(user?.role === 'admin' ? ['all'] : [])]
  const wanted = params.get('scope')
  const scope = scopes.includes(wanted) ? wanted : 'public'
  const { data, error, loading, reload } = useApi(`/experiments?scope=${scope}`)

  return (
    <section className="page">
      <div className="title-row">
        <h1>{t('reactorTitle')}</h1>
        <Link className="button" to="/reactor/new">{t('newExperiment')}</Link>
      </div>
      <p className="lead">{t('experimentsLead')}</p>
      <p><Link to="/reactor/network">{t('seeFormose')}</Link></p>
      {scopes.length > 1 && (
        <div className="chips" role="group" aria-label={t('show')}>
          {scopes.map((s) => (
            <button type="button" key={s} aria-pressed={s === scope} onClick={() => setParams({ scope: s })}>{t(`scope_${s}`)}</button>
          ))}
        </div>
      )}
      <ErrorMessage error={error} onRetry={reload} />
      {loading ? <Loading /> : data && <List experiments={data.experiments} />}
    </section>
  )
}

function List({ experiments }) {
  const { t, number } = useI18n()
  if (experiments.length === 0) return <p className="empty">{t('noExperiments')}</p>
  return (
    <div className="table-scroll">
      <table className="experiments">
        <thead>
          <tr>
            <th>{t('name')}</th><th>{t('temperature')}</th><th>{t('period_min')}</th><th>{t('tau_min')}</th>
            <th>{t('constantT')}</th><th>{t('cyclingT')}</th><th>{t('ratioShort')}</th>
          </tr>
        </thead>
        <tbody>
          {experiments.map((e) => (
            <tr key={e.id}>
              <td>
                <Link to={`/reactor/${e.id}`}>{e.name}</Link>
                <small>{e.author}{!e.is_public && `, ${t('private')}`}</small>
              </td>
              <td>{number(e.t_mean_c)} ± {number(e.amplitude_k)} °C</td>
              <td>{number(e.period_min)} {t('min')}</td>
              <td>{number(e.tau_min)} {t('min')}</td>
              {e.run_status === 'done' ? (
                <>
                  <td><Fate alive={e.sustained_constant} /></td>
                  <td><Fate alive={e.sustained_cycling} /></td>
                  <td>{number(e.ratio)}</td>
                </>
              ) : <td colSpan="3">{t(e.run_status ? `status_${e.run_status}` : 'notRun')}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
