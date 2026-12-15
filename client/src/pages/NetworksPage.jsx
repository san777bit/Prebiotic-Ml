import { Link, useSearchParams } from 'react-router-dom'
import { ErrorMessage, Loading } from '../components/ui.jsx'
import { useAuth } from '../lib/auth.jsx'
import { useI18n } from '../lib/i18n.jsx'
import { useApi } from '../lib/useApi.js'

export function NetworksPage() {
  const { t } = useI18n()
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const scopes = ['public', ...(user ? ['mine'] : []), ...(user?.role === 'admin' ? ['all'] : [])]
  const scope = scopes.includes(params.get('scope')) ? params.get('scope') : 'public'
  const { data, error, loading, reload } = useApi(`/networks?scope=${scope}`)
  const atlas = useApi('/atlas')
  return (
    <section className="page">
      <div className="title-row">
        <h1>{t('builderTitle')}</h1>
        <Link className="button" to="/networks/new">{t('newNetwork')}</Link>
      </div>
      <p className="lead">{t('builderLead')}</p>
      {scopes.length > 1 && (
        <div className="chips" role="group" aria-label={t('show')}>
          {scopes.map((s) => (
            <button type="button" key={s} aria-pressed={s === scope} onClick={() => setParams({ scope: s })}>{t(`scope_${s}`)}</button>
          ))}
        </div>
      )}
      <ErrorMessage error={error ?? atlas.error} onRetry={error ? reload : atlas.reload} />
      {loading || atlas.loading ? <Loading /> : data && atlas.data && <List networks={data.networks} molecules={atlas.data.molecules} />}
    </section>
  )
}

function List({ networks, molecules }) {
  const { t, lang } = useI18n()
  if (networks.length === 0) return <p className="empty">{t('noNetworks')}</p>
  const names = (ids) => ids.map((id) => molecules.find((m) => m.id === id)[`name_${lang}`]).join(', ')
  return (
    <div className="table-scroll">
      <table className="experiments">
        <thead>
          <tr><th>{t('name')}</th><th>{t('startsWith')}</th><th>{t('moleculesCount')}</th><th>{t('reactionsCount')}</th><th>{t('cyclesCount')}</th></tr>
        </thead>
        <tbody>
          {networks.map((n) => (
            <tr key={n.id}>
              <td><Link to={`/networks/${n.id}`}>{n.name}</Link><small>{n.author}{!n.is_public && `, ${t('privateNetwork')}`}</small></td>
              <td>{names(n.food)}{n.seeds.length > 0 && <small>{t('traceOf', { names: names(n.seeds) })}</small>}</td>
              <td>{n.species_count}</td><td>{n.reaction_count}</td><td>{n.cycle_count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
