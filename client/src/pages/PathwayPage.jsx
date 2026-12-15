import { Link, useParams } from 'react-router-dom'
import { Molecule3D } from '../components/Molecule3D.jsx'
import { Equation } from '../components/Molecules.jsx'
import { ErrorMessage, Loading } from '../components/ui.jsx'
import { useI18n } from '../lib/i18n.jsx'
import { useApi } from '../lib/useApi.js'
import { NotFoundPage } from './NotFoundPage.jsx'

export function PathwayPage() {
  const { slug } = useParams()
  const { t, lang } = useI18n()
  const { data, error, loading, reload } = useApi('/atlas')
  if (loading) return <Loading />
  if (error) return <section className="page"><ErrorMessage error={error} onRetry={reload} /></section>
  const pathway = data.pathways.find((p) => p.slug === slug)
  if (!pathway) return <NotFoundPage />
  const product = data.molecules.find((m) => m.id === pathway.product_id)

  return (
    <article className="page">
      <div className="route-head">
        <div>
          <h1>{pathway[`title_${lang}`]}</h1>
          <p className="lead">{pathway[`summary_${lang}`]}</p>
          <h3>{t('openQuestion')}</h3>
          <p>{pathway[`open_question_${lang}`]}</p>
          <div className="actions">
            {pathway.preset && <Link className="button" to={`/networks/new?route=${pathway.slug}`}>{t('buildThis')}</Link>}
            {pathway.slug === 'formose' && <Link className="button quiet" to="/reactor">{t('openReactor')}</Link>}
          </div>
        </div>
        <Molecule3D geometry={product.geometry} label={product[`name_${lang}`]} live />
      </div>
      <h2 className="spaced">{t('stepsTitle')}</h2>
      <p className="hint">{t('stepsHint')}</p>
      <ol className="steps">
        {pathway.steps.map((step) => <li key={step.id}><Equation step={step} molecules={data.molecules} /></li>)}
      </ol>
      <h2 className="spaced">{t('papers')}</h2>
      <ul className="sources">
        {pathway.sources.map((s) => (
          <li key={s.id}><a href={s.url} lang="en">{s.title}</a>. {s.authors}. {s.journal}, {s.year}</li>
        ))}
      </ul>
    </article>
  )
}
