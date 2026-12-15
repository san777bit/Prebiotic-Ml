import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { formaldehydeUnits, Molecule3D } from '../components/Molecule3D.jsx'
import { Network3D } from '../components/Network3D.jsx'
import { RouteList } from '../components/RouteList.jsx'
import { ErrorMessage, Loading } from '../components/ui.jsx'
import { useI18n } from '../lib/i18n.jsx'
import { nameMap } from '../lib/names.js'
import { withoutHydrogens } from '../lib/scene3d.js'
import { useApi } from '../lib/useApi.js'

const SAMPLE = '/networks/1' // formose, loaded by the seed

export function HomePage() {
  const { t } = useI18n()
  const { data, error, loading, reload } = useApi('/atlas')
  const ribose = useMemo(() => {
    const molecule = data?.molecules.find((m) => m.slug === 'ribose')
    if (!molecule) return null
    const geometry = withoutHydrogens(molecule.geometry)
    return { geometry, units: formaldehydeUnits(geometry) }
  }, [data])

  return (
    <>
      <section className="hero">
        <div>
          <p className="wordmark" lang="en">PREBIOTIC LAB</p>
          <h1>{t('heroTitle')}</h1>
          <p>{t('heroText')}</p>
          <div className="actions">
            <Link className="button" to="/atlas">{t('openAtlas')}</Link>
            <Link className="button quiet" to="/networks">{t('openBuilder')}</Link>
          </div>
        </div>
        <div>
          {loading && <Loading />}
          {ribose && <Molecule3D geometry={ribose.geometry} assemble={ribose.units} live label={t('riboseLabel')} />}
          {ribose && <p className="caption">{t('riboseCaption')}</p>}
        </div>
      </section>
      <section className="page">
        <h2>{t('routesTitle')}</h2>
        <ErrorMessage error={error} onRetry={reload} />
        {data && <RouteList {...data} />}
      </section>
      {data && <BuilderTeaser molecules={data.molecules} />}
      <section className="band">
        <div className="page">
          <h2>{t('reactorTitle')}</h2>
          <p>{t('reactorTeaser')}</p>
          <div className="actions">
            <Link className="button" to="/reactor">{t('openReactor')}</Link>
            <Link className="button quiet" to="/research">{t('readResearch')}</Link>
          </div>
        </div>
      </section>
    </>
  )
}

function BuilderTeaser({ molecules }) {
  const { t, lang } = useI18n()
  const { data } = useApi(SAMPLE)
  const result = data?.network.result
  const names = useMemo(() => (result ? nameMap(result.species, molecules, lang) : new Map()), [result, molecules, lang])
  return (
    <section className="band">
      <div className="page split">
        <div>
          <h2>{t('builderTitle')}</h2>
          <p>{t('builderTeaser')}</p>
          <Link className="button" to="/networks/new">{t('newNetwork')}</Link>
        </div>
        {result && <Network3D result={result} names={names} cycle={result.cycles[0]} className="small" />}
      </div>
    </section>
  )
}
