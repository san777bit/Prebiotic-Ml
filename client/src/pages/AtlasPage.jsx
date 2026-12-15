import { ElementLegend, MoleculeLink } from '../components/Molecules.jsx'
import { RouteList } from '../components/RouteList.jsx'
import { ErrorMessage, Loading } from '../components/ui.jsx'
import { useI18n } from '../lib/i18n.jsx'
import { useApi } from '../lib/useApi.js'

export function AtlasPage() {
  const { t } = useI18n()
  const { data, error, loading, reload } = useApi('/atlas')
  return (
    <section className="page">
      <h1>{t('atlas')}</h1>
      <p className="lead">{t('atlasLead')}</p>
      {loading && <Loading />}
      <ErrorMessage error={error} onRetry={reload} />
      {data && (
        <>
          <RouteList {...data} />
          <h2 className="spaced">{t('allMolecules', { n: data.molecules.length })}</h2>
          <ElementLegend />
          <ul className="shelf">
            {data.molecules.map((m) => <li key={m.id}><MoleculeLink molecule={m} /></li>)}
          </ul>
        </>
      )}
    </section>
  )
}
