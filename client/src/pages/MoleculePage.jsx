import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Molecule3D } from '../components/Molecule3D.jsx'
import { ElementLegend } from '../components/Molecules.jsx'
import { ErrorMessage, Loading } from '../components/ui.jsx'
import { useI18n } from '../lib/i18n.jsx'
import { prettyFormula } from '../lib/names.js'
import { useApi } from '../lib/useApi.js'
import { NotFoundPage } from './NotFoundPage.jsx'

export function MoleculePage() {
  const { slug } = useParams()
  const { t, lang } = useI18n()
  const [hydrogens, setHydrogens] = useState(true)
  const { data, error, loading, reload } = useApi('/atlas')
  if (loading) return <Loading />
  if (error) return <section className="page"><ErrorMessage error={error} onRetry={reload} /></section>
  const molecule = data.molecules.find((m) => m.slug === slug)
  if (!molecule) return <NotFoundPage />
  const name = molecule[`name_${lang}`]
  const elements = new Set(molecule.geometry.atoms.map(([element]) => element))

  /** Routes in which some step has this molecule on the given side. */
  const routes = (role, title) => {
    const found = data.pathways.filter((p) =>
      p.steps.some((s) => s.molecules.some((m) => m.molecule_id === molecule.id && m.role === role)))
    return found.length > 0 && (
      <>
        <h3>{title}</h3>
        <ul>{found.map((p) => <li key={p.id}><Link to={`/atlas/${p.slug}`}>{p[`title_${lang}`]}</Link></li>)}</ul>
      </>
    )
  }
  return (
    <section className="page molecule-page">
      <div>
        <Molecule3D geometry={molecule.geometry} label={name} live hydrogens={hydrogens} />
        <ElementLegend />
      </div>
      <div>
        <h1>{name}</h1>
        <dl className="facts">
          <dt>{t('formula')}</dt><dd className="formula">{prettyFormula(molecule.formula)}</dd>
          <dt>SMILES</dt><dd className="formula">{molecule.smiles}</dd>
        </dl>
        {elements.has('H') && elements.size > 1 && (
          <label className="check">
            <input type="checkbox" checked={hydrogens} onChange={(e) => setHydrogens(e.target.checked)} />{t('showHydrogens')}
          </label>
        )}
        <p className="hint">{t('geometryHint')}</p>
        {routes('product', t('madeIn'))}
        {routes('reactant', t('usedIn'))}
        {molecule.is_starter && <Link className="button" to={`/networks/new?start=${molecule.slug}`}>{t('startFrom')}</Link>}
      </div>
    </section>
  )
}
